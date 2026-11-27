import { relations } from 'drizzle-orm';
import {
  boolean,
  integer,
  pgTable,
  serial,
  text,
  timestamp,
} from 'drizzle-orm/pg-core';

// Users linked to Firebase Auth UID
export const users = pgTable('users', {
  id: serial('id').primaryKey(),
  uid: text('uid').notNull().unique(),
  email: text('email').notNull(),
  fullName: text('full_name').notNull(),
  role: text('role').notNull().default('CLIENT'),
  avatarUrl: text('avatar_url'),
  displayCurrency: text('display_currency').default('USD'),
  bio: text('bio'),
  dailyDigestOptIn: boolean('daily_digest_opt_in').notNull().default(true),
  createdAt: timestamp('created_at').defaultNow(),
});

// Client & Admin Projects
export const projects = pgTable('projects', {
  id: text('id').primaryKey(),
  userUid: text('user_uid')
    .references(() => users.uid, { onDelete: 'cascade' })
    .notNull(),
  title: text('title').notNull(),
  clientName: text('client_name').notNull(),
  serviceType: text('service_type').notNull(),
  budget: integer('budget').notNull(),
  status: text('status').notNull().default('Pending'),
  deadline: text('deadline').notNull(),
  createdAt: timestamp('created_at').defaultNow(),
  updatedAt: timestamp('updated_at').defaultNow(),
});

// Project Phases & Milestones
export const projectPhases = pgTable('project_phases', {
  id: text('id').primaryKey(),
  projectId: text('project_id')
    .references(() => projects.id, { onDelete: 'cascade' })
    .notNull(),
  title: text('title').notNull(),
  description: text('description').notNull().default(''),
  status: text('status').notNull().default('Pending'),
  orderIndex: integer('order_index').notNull().default(0),
  startDate: text('start_date'),
  endDate: text('end_date'),
  createdAt: timestamp('created_at').defaultNow(),
});

// Phase Deliverables / Files
export const projectFiles = pgTable('project_files', {
  id: serial('id').primaryKey(),
  projectId: text('project_id')
    .references(() => projects.id, { onDelete: 'cascade' })
    .notNull(),
  phaseId: text('phase_id')
    .references(() => projectPhases.id, { onDelete: 'cascade' })
    .notNull(),
  name: text('name').notNull(),
  url: text('url').notNull(),
  fileType: text('file_type').notNull().default('document'),
  fileSize: integer('file_size').default(0),
  uploadedBy: text('uploaded_by').notNull().default('User'),
  createdAt: timestamp('created_at').defaultNow(),
});

// Invoices
export const invoices = pgTable('invoices', {
  id: text('id').primaryKey(),
  projectId: text('project_id')
    .references(() => projects.id, { onDelete: 'cascade' })
    .notNull(),
  clientUid: text('client_uid')
    .references(() => users.uid, { onDelete: 'cascade' })
    .notNull(),
  clientName: text('client_name').notNull(),
  amount: integer('amount').notNull(),
  issueDate: text('issue_date').notNull(),
  dueDate: text('due_date').notNull(),
  status: text('status').notNull().default('Pending'),
  createdAt: timestamp('created_at').defaultNow(),
});

// Saved Payment Methods (tokenized last4/brand metadata only)
export const paymentMethods = pgTable('payment_methods', {
  id: serial('id').primaryKey(),
  userUid: text('user_uid')
    .references(() => users.uid, { onDelete: 'cascade' })
    .notNull(),
  last4: text('last4').notNull(),
  brand: text('brand').notNull(),
  expiryMonth: integer('expiry_month').notNull(),
  expiryYear: integer('expiry_year').notNull(),
  isDefault: boolean('is_default').notNull().default(false),
  createdAt: timestamp('created_at').defaultNow(),
});

// Consultation Bookings
export const bookings = pgTable('bookings', {
  id: serial('id').primaryKey(),
  userUid: text('user_uid').references(() => users.uid, { onDelete: 'set null' }),
  clientName: text('client_name').notNull(),
  clientEmail: text('client_email').notNull(),
  clientPhone: text('client_phone'),
  bookingDate: text('booking_date').notNull(),
  bookingTime: text('booking_time').notNull(),
  serviceType: text('service_type').notNull().default('Strategy Consultation'),
  notes: text('notes'),
  status: text('status').notNull().default('Confirmed'),
  confirmationStatus: text('confirmation_status').default('Confirmed'),
  createdAt: timestamp('created_at').defaultNow(),
  updatedAt: timestamp('updated_at').defaultNow(),
});

// Contact / Project Discovery Leads
export const contactLeads = pgTable('contact_leads', {
  id: serial('id').primaryKey(),
  name: text('name').notNull(),
  email: text('email').notNull(),
  company: text('company'),
  serviceType: text('service_type').notNull(),
  budget: text('budget'),
  message: text('message').notNull(),
  source: text('source').notNull().default('Start Project'),
  status: text('status').notNull().default('New'),
  createdAt: timestamp('created_at').defaultNow(),
});

// Unique Testimonials
export const testimonials = pgTable('testimonials', {
  id: serial('id').primaryKey(),
  handle: text('handle').notNull().unique(),
  authorName: text('author_name').notNull(),
  role: text('role').notNull(),
  avatarUrl: text('avatar_url').notNull(),
  quote: text('quote').notNull(),
  displayOrder: integer('display_order').notNull().default(0),
});

// Integrations Catalog (50+ tools)
export const integrations = pgTable('integrations', {
  id: serial('id').primaryKey(),
  slug: text('slug').notNull().unique(),
  name: text('name').notNull(),
  category: text('category').notNull(),
  iconKey: text('icon_key').notNull(),
  colorClass: text('color_class').notNull(),
  description: text('description').notNull(),
  featured: boolean('featured').notNull().default(false),
});

// Direct Messaging Rooms & Messages
export const chatRooms = pgTable('chat_rooms', {
  id: text('id').primaryKey(),
  name: text('name').notNull(),
  type: text('type').notNull().default('direct'),
  createdAt: timestamp('created_at').defaultNow(),
});

export const roomMembers = pgTable('room_members', {
  id: serial('id').primaryKey(),
  roomId: text('room_id')
    .references(() => chatRooms.id, { onDelete: 'cascade' })
    .notNull(),
  userUid: text('user_uid')
    .references(() => users.uid, { onDelete: 'cascade' })
    .notNull(),
});

export const chatMessages = pgTable('chat_messages', {
  id: serial('id').primaryKey(),
  roomId: text('room_id')
    .references(() => chatRooms.id, { onDelete: 'cascade' })
    .notNull(),
  userUid: text('user_uid')
    .references(() => users.uid, { onDelete: 'cascade' })
    .notNull(),
  content: text('content').notNull().default(''),
  messageType: text('message_type').notNull().default('text'),
  fileUrl: text('file_url'),
  isRead: boolean('is_read').notNull().default(false),
  createdAt: timestamp('created_at').defaultNow(),
});

// Outbound Email Logs (Resend 100/day & 3,000/month cap guard + 30-day retention + webhook status)
export const emailLogs = pgTable('email_logs', {
  id: serial('id').primaryKey(),
  resendEmailId: text('resend_email_id'),
  provider: text('provider').notNull().default('Resend'),
  senderEmail: text('sender_email').notNull(),
  recipientEmail: text('recipient_email').notNull(),
  subject: text('subject').notNull(),
  templateName: text('template_name').notNull().default('generic'),
  status: text('status').notNull().default('sent'),
  lastEvent: text('last_event'),
  createdAt: timestamp('created_at').defaultNow(),
  updatedAt: timestamp('updated_at').defaultNow(),
});

// Project Summary Daily Digest Settings & Stakeholder Recipients
export const projectDigestConfigs = pgTable('project_digest_configs', {
  id: serial('id').primaryKey(),
  projectId: text('project_id')
    .references(() => projects.id, { onDelete: 'cascade' })
    .notNull()
    .unique(),
  enabled: boolean('enabled').notNull().default(true),
  stakeholderEmails: text('stakeholder_emails').notNull().default(''),
  sendHourUtc: integer('send_hour_utc').notNull().default(8),
  lastSentDate: text('last_sent_date'),
  lastSentAt: timestamp('last_sent_at'),
  updatedAt: timestamp('updated_at').defaultNow(),
});

// Relations
export const usersRelations = relations(users, ({ many }) => ({
  projects: many(projects),
  invoices: many(invoices),
  bookings: many(bookings),
  paymentMethods: many(paymentMethods),
}));

export const projectsRelations = relations(projects, ({ one, many }) => ({
  owner: one(users, {
    fields: [projects.userUid],
    references: [users.uid],
  }),
  phases: many(projectPhases),
  invoices: many(invoices),
}));

export const projectPhasesRelations = relations(projectPhases, ({ one, many }) => ({
  project: one(projects, {
    fields: [projectPhases.projectId],
    references: [projects.id],
  }),
  files: many(projectFiles),
}));

export const projectFilesRelations = relations(projectFiles, ({ one }) => ({
  phase: one(projectPhases, {
    fields: [projectFiles.phaseId],
    references: [projectPhases.id],
  }),
}));

export const chatRoomsRelations = relations(chatRooms, ({ many }) => ({
  members: many(roomMembers),
  messages: many(chatMessages),
}));

export const roomMembersRelations = relations(roomMembers, ({ one }) => ({
  room: one(chatRooms, {
    fields: [roomMembers.roomId],
    references: [chatRooms.id],
  }),
  user: one(users, {
    fields: [roomMembers.userUid],
    references: [users.uid],
  }),
}));

export const chatMessagesRelations = relations(chatMessages, ({ one }) => ({
  room: one(chatRooms, {
    fields: [chatMessages.roomId],
    references: [chatRooms.id],
  }),
}));
