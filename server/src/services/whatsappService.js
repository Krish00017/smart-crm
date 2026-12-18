const { makeWASocket, useMultiFileAuthState, DisconnectReason, fetchLatestBaileysVersion } = require('baileys');
const QRCode = require('qrcode');
const pino = require('pino');
const path = require('path');
const fs = require('fs');
const eventBus = require('./eventBus');

class WhatsAppService {
  constructor() {
    this.socket = null;
    this.qrCode = null;
    this.connectionStatus = 'disconnected'; // disconnected, connecting, connected
    this.connectedNumber = null;
    this.authFolder = path.join(process.cwd(), 'data', 'whatsapp-auth');
    this.messageLog = [];
    
    // Ensure auth folder exists
    if (!fs.existsSync(this.authFolder)) {
      fs.mkdirSync(this.authFolder, { recursive: true });
    }
  }

  /**
   * Initialize WhatsApp connection
   */
  async connect() {
    try {
      this.connectionStatus = 'connecting';
      this.qrCode = null;

      const { state, saveCreds } = await useMultiFileAuthState(this.authFolder);
      const { version } = await fetchLatestBaileysVersion();

      this.socket = makeWASocket({
        version,
        auth: state,
        printQRInTerminal: false,
        logger: pino({ level: 'silent' }),
        browser: ['Smart CRM', 'Chrome', '120.0.0'],
        connectTimeoutMs: 60000,
        defaultQueryTimeoutMs: 60000,
        keepAliveIntervalMs: 30000,
        emitOwnEvents: true,
        markOnlineOnConnect: false,
      });

      // Handle connection updates
      this.socket.ev.on('connection.update', async (update) => {
        const { connection, lastDisconnect, qr } = update;

        if (qr) {
          // Generate QR code as data URL
          this.qrCode = await QRCode.toDataURL(qr);
          this.connectionStatus = 'connecting';
          eventBus.emit('whatsapp.qr', { qr: this.qrCode });
          console.log('WhatsApp QR code generated');
        }

        if (connection === 'close') {
          const shouldReconnect = lastDisconnect?.error?.output?.statusCode !== DisconnectReason.loggedOut;
          
          console.log('WhatsApp connection closed:', lastDisconnect?.error?.message);
          
          if (shouldReconnect) {
            console.log('Reconnecting to WhatsApp...');
            setTimeout(() => this.connect(), 5000);
          } else {
            this.connectionStatus = 'disconnected';
            this.connectedNumber = null;
            this.qrCode = null;
            eventBus.emit('whatsapp.disconnected', {});
          }
        }

        if (connection === 'open') {
          this.connectionStatus = 'connected';
          this.qrCode = null;
          
          // Get connected number
          const user = this.socket.user;
          this.connectedNumber = user?.id?.split(':')[0] || user?.id?.split('@')[0];
          
          console.log('WhatsApp connected:', this.connectedNumber);
          eventBus.emit('whatsapp.connected', { number: this.connectedNumber });
        }
      });

      // Save credentials when updated
      this.socket.ev.on('creds.update', saveCreds);

      // Handle incoming messages (for future use)
      this.socket.ev.on('messages.upsert', async ({ messages, type }) => {
        if (type === 'notify') {
          for (const msg of messages) {
            if (!msg.key.fromMe && msg.message) {
              const phone = msg.key.remoteJid?.split('@')[0];
              const text = msg.message?.conversation || 
                          msg.message?.extendedTextMessage?.text || 
                          '[Media]';
              
              console.log(`WhatsApp message from ${phone}: ${text}`);
              eventBus.emit('whatsapp.message', { phone, text, message: msg });
            }
          }
        }
      });

      // Handle message status updates
      this.socket.ev.on('messages.update', (updates) => {
        for (const update of updates) {
          const status = update.update?.status;
          if (status) {
            const statusMap = {
              2: 'sent',
              3: 'delivered',
              4: 'read'
            };
            eventBus.emit('whatsapp.status', {
              messageId: update.key.id,
              status: statusMap[status] || 'unknown'
            });
          }
        }
      });

      return { success: true };
    } catch (error) {
      console.error('WhatsApp connection error:', error);
      this.connectionStatus = 'disconnected';
      throw error;
    }
  }

  /**
   * Disconnect WhatsApp
   */
  async disconnect() {
    try {
      if (this.socket) {
        await this.socket.logout();
        this.socket = null;
      }
      
      // Clear auth data
      if (fs.existsSync(this.authFolder)) {
        fs.rmSync(this.authFolder, { recursive: true, force: true });
        fs.mkdirSync(this.authFolder, { recursive: true });
      }
      
      this.connectionStatus = 'disconnected';
      this.connectedNumber = null;
      this.qrCode = null;
      
      return { success: true };
    } catch (error) {
      console.error('WhatsApp disconnect error:', error);
      throw error;
    }
  }

  /**
   * Get current connection status
   */
  getStatus() {
    return {
      status: this.connectionStatus,
      connectedNumber: this.connectedNumber,
      qrCode: this.qrCode
    };
  }

  /**
   * Normalize phone number to WhatsApp format
   */
  normalizePhone(phone) {
    if (!phone) return null;
    
    // Remove all non-digits
    let cleaned = phone.replace(/\D/g, '');
    
    // Handle Indian numbers
    if (cleaned.length === 10) {
      cleaned = '91' + cleaned;
    } else if (cleaned.startsWith('0')) {
      cleaned = '91' + cleaned.slice(1);
    } else if (!cleaned.startsWith('91') && cleaned.length === 10) {
      cleaned = '91' + cleaned;
    }
    
    return cleaned;
  }

  /**
   * Send text message
   */
  async sendText(phone, message) {
    if (this.connectionStatus !== 'connected') {
      throw new Error('WhatsApp is not connected');
    }

    const normalizedPhone = this.normalizePhone(phone);
    if (!normalizedPhone) {
      throw new Error('Invalid phone number');
    }

    const jid = `${normalizedPhone}@s.whatsapp.net`;

    try {
      const result = await this.socket.sendMessage(jid, { text: message });
      
      const logEntry = {
        id: result.key.id,
        phone: normalizedPhone,
        message,
        type: 'text',
        status: 'sent',
        sentAt: new Date(),
        direction: 'outbound'
      };
      
      this.messageLog.push(logEntry);
      
      return {
        success: true,
        messageId: result.key.id,
        phone: normalizedPhone
      };
    } catch (error) {
      console.error('WhatsApp send error:', error);
      
      const logEntry = {
        id: Date.now().toString(),
        phone: normalizedPhone,
        message,
        type: 'text',
        status: 'failed',
        error: error.message,
        sentAt: new Date(),
        direction: 'outbound'
      };
      
      this.messageLog.push(logEntry);
      
      throw error;
    }
  }

  /**
   * Send document/file
   */
  async sendDocument(phone, filePath, caption = '', mimetype = null) {
    if (this.connectionStatus !== 'connected') {
      throw new Error('WhatsApp is not connected');
    }

    const normalizedPhone = this.normalizePhone(phone);
    if (!normalizedPhone) {
      throw new Error('Invalid phone number');
    }

    const jid = `${normalizedPhone}@s.whatsapp.net`;
    const fileName = path.basename(filePath);

    try {
      const fileBuffer = fs.readFileSync(filePath);
      
      const result = await this.socket.sendMessage(jid, {
        document: fileBuffer,
        fileName,
        mimetype: mimetype || 'application/octet-stream',
        caption
      });

      const logEntry = {
        id: result.key.id,
        phone: normalizedPhone,
        message: caption || fileName,
        type: 'document',
        fileName,
        status: 'sent',
        sentAt: new Date(),
        direction: 'outbound'
      };
      
      this.messageLog.push(logEntry);

      return {
        success: true,
        messageId: result.key.id,
        phone: normalizedPhone
      };
    } catch (error) {
      console.error('WhatsApp document send error:', error);
      throw error;
    }
  }

  /**
   * Send image
   */
  async sendImage(phone, imagePath, caption = '') {
    if (this.connectionStatus !== 'connected') {
      throw new Error('WhatsApp is not connected');
    }

    const normalizedPhone = this.normalizePhone(phone);
    if (!normalizedPhone) {
      throw new Error('Invalid phone number');
    }

    const jid = `${normalizedPhone}@s.whatsapp.net`;

    try {
      const imageBuffer = fs.readFileSync(imagePath);
      
      const result = await this.socket.sendMessage(jid, {
        image: imageBuffer,
        caption
      });

      const logEntry = {
        id: result.key.id,
        phone: normalizedPhone,
        message: caption || '[Image]',
        type: 'image',
        status: 'sent',
        sentAt: new Date(),
        direction: 'outbound'
      };
      
      this.messageLog.push(logEntry);

      return {
        success: true,
        messageId: result.key.id,
        phone: normalizedPhone
      };
    } catch (error) {
      console.error('WhatsApp image send error:', error);
      throw error;
    }
  }

  /**
   * Send template message (renders placeholders)
   */
  async sendTemplate(phone, templateText, data = {}) {
    // Replace placeholders like {{contact_name}}, {{deal.title}}
    let message = templateText;
    
    for (const [key, value] of Object.entries(data)) {
      const regex = new RegExp(`\\{\\{${key}\\}\\}`, 'gi');
      message = message.replace(regex, value || '');
    }
    
    // Handle nested keys like deal.title
    message = message.replace(/\{\{(\w+)\.(\w+)\}\}/gi, (match, obj, prop) => {
      return data[obj]?.[prop] || match;
    });

    return this.sendText(phone, message);
  }

  /**
   * Get message log
   */
  getMessageLog(limit = 50) {
    return this.messageLog.slice(-limit).reverse();
  }

  /**
   * Check if a number is on WhatsApp
   */
  async isOnWhatsApp(phone) {
    if (this.connectionStatus !== 'connected') {
      throw new Error('WhatsApp is not connected');
    }

    const normalizedPhone = this.normalizePhone(phone);
    if (!normalizedPhone) {
      return false;
    }

    try {
      const [result] = await this.socket.onWhatsApp(normalizedPhone);
      return result?.exists || false;
    } catch (error) {
      console.error('WhatsApp check error:', error);
      return false;
    }
  }
}

// Singleton instance
const whatsappService = new WhatsAppService();

module.exports = whatsappService;
