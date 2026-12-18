/**
 * Database seed script
 * Run with: npm run seed
 */
require('dotenv').config();
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const User = require('../models/User');
const Stage = require('../models/Stage');
const Tag = require('../models/Tag');
const Team = require('../models/Team');
const LostReason = require('../models/LostReason');
const Deal = require('../models/Deal');
const Contact = require('../models/Contact');
const Activity = require('../models/Activity');

async function seed() {
  try {
    console.log('Connecting to MongoDB...');
    await mongoose.connect(process.env.MONGODB_URI);
    console.log('Connected!');

    // Clear existing data
    console.log('Clearing existing data...');
    await Promise.all([
      User.deleteMany({}),
      Stage.deleteMany({}),
      Tag.deleteMany({}),
      Team.deleteMany({}),
      LostReason.deleteMany({}),
      Deal.deleteMany({}),
      Contact.deleteMany({}),
      Activity.deleteMany({})
    ]);

    // Create Users
    console.log('Creating users...');
    const admin = await User.create({
      name: 'Admin User',
      email: 'admin@smartcrm.com',
      password: 'admin123',
      role: 'admin'
    });

    const manager = await User.create({
      name: 'Sales Manager',
      email: 'manager@smartcrm.com',
      password: 'manager123',
      role: 'manager'
    });

    const sales1 = await User.create({
      name: 'John Smith',
      email: 'john@smartcrm.com',
      password: 'sales123',
      role: 'salesperson'
    });

    const sales2 = await User.create({
      name: 'Jane Doe',
      email: 'jane@smartcrm.com',
      password: 'sales123',
      role: 'salesperson'
    });

    // Create Team
    console.log('Creating teams...');
    const team = await Team.create({
      name: 'Enterprise Sales',
      description: 'Enterprise accounts team',
      leaderId: manager._id,
      members: [manager._id, sales1._id, sales2._id]
    });

    // Update users with team
    await User.updateMany(
      { _id: { $in: [manager._id, sales1._id, sales2._id] } },
      { teamId: team._id }
    );

    // Create Stages
    console.log('Creating stages...');
    const stages = await Stage.create([
      { name: 'New', type: 'active', order: 1, color: '#6B7280', probability: 10, dealType: 'both' },
      { name: 'Qualified', type: 'active', order: 2, color: '#3B82F6', probability: 25, dealType: 'both' },
      { name: 'Proposal', type: 'active', order: 3, color: '#8B5CF6', probability: 50, dealType: 'opportunity',
        stageTasks: [
          { title: 'Send proposal', activityType: 'email', offsetDays: 0 },
          { title: 'Follow up call', activityType: 'call', offsetDays: 3 }
        ]
      },
      { name: 'Negotiation', type: 'active', order: 4, color: '#F59E0B', probability: 75, dealType: 'opportunity' },
      { name: 'Won', type: 'won', order: 100, color: '#10B981', probability: 100 },
      { name: 'Lost', type: 'lost', order: 101, color: '#EF4444', probability: 0 }
    ]);

    const newStage = stages[0];
    const qualifiedStage = stages[1];
    const proposalStage = stages[2];
    const negotiationStage = stages[3];
    const wonStage = stages[4];
    const lostStage = stages[5];

    // Create Tags
    console.log('Creating tags...');
    const tags = await Tag.create([
      { name: 'Hot', color: '#EF4444' },
      { name: 'Enterprise', color: '#8B5CF6' },
      { name: 'SMB', color: '#3B82F6' },
      { name: 'Referral', color: '#10B981' },
      { name: 'Inbound', color: '#F59E0B' },
      { name: 'VIP', color: '#EC4899' }
    ]);

    // Create Lost Reasons
    console.log('Creating lost reasons...');
    await LostReason.create([
      { name: 'Price too high' },
      { name: 'Went with competitor' },
      { name: 'No budget' },
      { name: 'Timing not right' },
      { name: 'No decision made' },
      { name: 'Feature missing' }
    ]);

    // Create Contacts
    console.log('Creating contacts...');
    const contacts = await Contact.create([
      {
        name: 'Rahul Sharma',
        email: 'rahul@techcorp.com',
        phone: '+91 98765 43210',
        companyName: 'TechCorp India',
        jobTitle: 'CTO',
        source: 'Website',
        ownerId: sales1._id
      },
      {
        name: 'Priya Patel',
        email: 'priya@growthstartup.in',
        phone: '+91 87654 32109',
        companyName: 'Growth Startup',
        jobTitle: 'CEO',
        source: 'Referral',
        ownerId: sales1._id
      },
      {
        name: 'Amit Kumar',
        email: 'amit@bigenterprise.com',
        phone: '+91 76543 21098',
        companyName: 'Big Enterprise Ltd',
        jobTitle: 'VP Operations',
        source: 'Trade Show',
        ownerId: sales2._id
      },
      {
        name: 'Sneha Gupta',
        email: 'sneha@digitalsolutions.co',
        phone: '+91 65432 10987',
        companyName: 'Digital Solutions',
        jobTitle: 'Head of IT',
        source: 'Cold Call',
        ownerId: sales2._id
      },
      {
        name: 'Vikram Singh',
        email: 'vikram@manufacturing.in',
        phone: '+91 54321 09876',
        companyName: 'Singh Manufacturing',
        jobTitle: 'MD',
        source: 'Website',
        ownerId: manager._id
      }
    ]);

    // Create Deals
    console.log('Creating deals...');
    const now = new Date();
    const deals = await Deal.create([
      // Opportunities
      {
        title: 'TechCorp ERP Implementation',
        type: 'opportunity',
        contactId: contacts[0]._id,
        contactName: contacts[0].name,
        email: contacts[0].email,
        phone: contacts[0].phone,
        companyName: contacts[0].companyName,
        value: 500000,
        priority: 'high',
        currentStage: proposalStage._id,
        source: 'Website',
        salesperson: sales1.name,
        salespersonUserId: sales1._id,
        salesTeamId: team._id,
        tags: [tags[0]._id, tags[1]._id],
        expectedCloseDate: new Date(now.getTime() + 15 * 24 * 60 * 60 * 1000),
        probability: 50,
        score: 85,
        lastActivityAt: new Date(now.getTime() - 2 * 24 * 60 * 60 * 1000)
      },
      {
        title: 'Growth Startup CRM License',
        type: 'opportunity',
        contactId: contacts[1]._id,
        contactName: contacts[1].name,
        email: contacts[1].email,
        phone: contacts[1].phone,
        companyName: contacts[1].companyName,
        value: 120000,
        priority: 'medium',
        currentStage: qualifiedStage._id,
        source: 'Referral',
        salesperson: sales1.name,
        salespersonUserId: sales1._id,
        salesTeamId: team._id,
        tags: [tags[2]._id, tags[3]._id],
        expectedCloseDate: new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000),
        probability: 25,
        score: 60,
        lastActivityAt: new Date()
      },
      {
        title: 'Big Enterprise Full Suite',
        type: 'opportunity',
        contactId: contacts[2]._id,
        contactName: contacts[2].name,
        email: contacts[2].email,
        phone: contacts[2].phone,
        companyName: contacts[2].companyName,
        value: 1200000,
        priority: 'high',
        currentStage: negotiationStage._id,
        source: 'Trade Show',
        salesperson: sales2.name,
        salespersonUserId: sales2._id,
        salesTeamId: team._id,
        tags: [tags[0]._id, tags[1]._id, tags[5]._id],
        expectedCloseDate: new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000),
        probability: 75,
        score: 95,
        lastActivityAt: new Date(now.getTime() - 1 * 24 * 60 * 60 * 1000)
      },
      {
        title: 'Digital Solutions Starter Pack',
        type: 'opportunity',
        contactId: contacts[3]._id,
        contactName: contacts[3].name,
        email: contacts[3].email,
        phone: contacts[3].phone,
        companyName: contacts[3].companyName,
        value: 50000,
        priority: 'low',
        currentStage: newStage._id,
        source: 'Cold Call',
        salesperson: sales2.name,
        salespersonUserId: sales2._id,
        salesTeamId: team._id,
        tags: [tags[2]._id, tags[4]._id],
        expectedCloseDate: new Date(now.getTime() + 45 * 24 * 60 * 60 * 1000),
        probability: 10,
        score: 30,
        lastActivityAt: new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000)
      },
      // Won deal
      {
        title: 'Manufacturing ERP - Phase 1',
        type: 'opportunity',
        contactId: contacts[4]._id,
        contactName: contacts[4].name,
        email: contacts[4].email,
        phone: contacts[4].phone,
        companyName: contacts[4].companyName,
        value: 350000,
        priority: 'high',
        currentStage: wonStage._id,
        source: 'Website',
        salesperson: manager.name,
        salespersonUserId: manager._id,
        salesTeamId: team._id,
        tags: [tags[1]._id],
        wonAt: new Date(now.getTime() - 5 * 24 * 60 * 60 * 1000),
        probability: 100,
        score: 100
      },
      // Leads
      {
        title: 'Lead: New inquiry from website',
        type: 'lead',
        contactName: 'Website Visitor',
        email: 'visitor@unknown.com',
        phone: '+91 99887 76655',
        companyName: 'Unknown Company',
        value: 0,
        priority: 'medium',
        currentStage: newStage._id,
        source: 'Website Form',
        salesperson: sales1.name,
        salespersonUserId: sales1._id,
        tags: [tags[4]._id],
        score: 20
      },
      {
        title: 'Lead: Referral from TechCorp',
        type: 'lead',
        contactName: 'Referral Contact',
        email: 'referral@newclient.com',
        phone: '+91 88776 65544',
        companyName: 'New Client Pvt Ltd',
        value: 0,
        priority: 'high',
        currentStage: qualifiedStage._id,
        source: 'Referral',
        salesperson: sales2.name,
        salespersonUserId: sales2._id,
        tags: [tags[0]._id, tags[3]._id],
        score: 70,
        lastActivityAt: new Date()
      }
    ]);

    // Create Activities
    console.log('Creating activities...');
    const tomorrow = new Date(now.getTime() + 24 * 60 * 60 * 1000);
    const yesterday = new Date(now.getTime() - 24 * 60 * 60 * 1000);
    const twoDaysAgo = new Date(now.getTime() - 2 * 24 * 60 * 60 * 1000);

    await Activity.create([
      {
        type: 'call',
        title: 'Follow up on proposal',
        dealId: deals[0]._id,
        contactId: contacts[0]._id,
        assignedTo: sales1._id,
        createdBy: sales1._id,
        dueDate: tomorrow,
        status: 'pending',
        priority: 'high'
      },
      {
        type: 'meeting',
        title: 'Demo presentation',
        dealId: deals[2]._id,
        contactId: contacts[2]._id,
        assignedTo: sales2._id,
        createdBy: sales2._id,
        dueDate: now,
        dueTime: '14:00',
        duration: 60,
        status: 'pending',
        priority: 'high'
      },
      {
        type: 'email',
        title: 'Send pricing details',
        dealId: deals[1]._id,
        contactId: contacts[1]._id,
        assignedTo: sales1._id,
        createdBy: sales1._id,
        dueDate: yesterday,
        status: 'pending',
        priority: 'medium'
      },
      {
        type: 'task',
        title: 'Prepare contract',
        dealId: deals[2]._id,
        contactId: contacts[2]._id,
        assignedTo: sales2._id,
        createdBy: manager._id,
        dueDate: twoDaysAgo,
        status: 'completed',
        completedAt: yesterday,
        outcomeNote: 'Contract prepared and sent for legal review'
      },
      {
        type: 'follow_up',
        title: 'Check on decision',
        dealId: deals[3]._id,
        contactId: contacts[3]._id,
        assignedTo: sales2._id,
        createdBy: sales2._id,
        dueDate: new Date(now.getTime() + 3 * 24 * 60 * 60 * 1000),
        status: 'pending',
        priority: 'low'
      },
      {
        type: 'call',
        title: 'Qualify new lead',
        dealId: deals[5]._id,
        assignedTo: sales1._id,
        createdBy: sales1._id,
        dueDate: now,
        status: 'pending'
      }
    ]);

    console.log('\n✅ Seed completed successfully!');
    console.log('\n📧 Demo Credentials:');
    console.log('   Admin:    admin@smartcrm.com / admin123');
    console.log('   Manager:  manager@smartcrm.com / manager123');
    console.log('   Sales 1:  john@smartcrm.com / sales123');
    console.log('   Sales 2:  jane@smartcrm.com / sales123');
    console.log('\n📊 Created:');
    console.log(`   ${await User.countDocuments()} users`);
    console.log(`   ${await Team.countDocuments()} teams`);
    console.log(`   ${await Stage.countDocuments()} stages`);
    console.log(`   ${await Tag.countDocuments()} tags`);
    console.log(`   ${await LostReason.countDocuments()} lost reasons`);
    console.log(`   ${await Contact.countDocuments()} contacts`);
    console.log(`   ${await Deal.countDocuments()} deals`);
    console.log(`   ${await Activity.countDocuments()} activities`);

  } catch (error) {
    console.error('Seed error:', error);
  } finally {
    await mongoose.disconnect();
    console.log('\nDisconnected from MongoDB');
  }
}

seed();
