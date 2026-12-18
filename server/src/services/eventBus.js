const EventEmitter = require('events');

/**
 * Simple event bus for decoupled communication between services
 * Emits events that can be listened to by other services, Socket.IO, etc.
 */
class EventBus extends EventEmitter {
  constructor() {
    super();
    this.setMaxListeners(50); // Increase if needed
  }

  /**
   * Emit an event and log it in development
   */
  emit(event, data) {
    if (process.env.NODE_ENV === 'development') {
      console.log(`[EventBus] ${event}`, data?.deal?._id || data?.activity?._id || '');
    }
    return super.emit(event, data);
  }
}

module.exports = new EventBus();
