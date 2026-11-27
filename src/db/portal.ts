import { and, asc, desc, eq, ilike, inArray, ne, or } from 'drizzle-orm';
import { db } from './index.ts';
import {
  bookings,
  chatMessages,
  chatRooms,
  contactLeads,
  integrations,
  invoices,
  paymentMethods,
  projectFiles,
  projectPhases,
  projects,
  roomMembers,
  testimonials,
  users,
} from './schema.ts';
import { ensureCatalogSeeded } from './seed.ts';

export const STANDARD_TIME_SLOTS = [
  '9:00 AM',
  '10:30 AM',
  '11:30 AM',
  '2:00 PM',
  '3:30 PM',
  '4:30 PM',
];

export async function listTestimonials() {
  await ensureCatalogSeeded();
  try {
    return await db
      .select()
      .from(testimonials)
      .orderBy(asc(testimonials.displayOrder), asc(testimonials.id));
  } catch (error) {
    console.error('Database query failed in listTestimonials:', error);
    throw new Error('Failed to load testimonials.', { cause: error });
  }
}

export async function listIntegrations(category?: string, search?: string) {
  await ensureCatalogSeeded();
  try {
    const conditions = [];
    if (category && category !== 'All') {
      conditions.push(eq(integrations.category, category));
    }
    if (search && search.trim()) {
      const pattern = `%${search.trim()}%`;
      conditions.push(
        or(
          ilike(integrations.name, pattern),
          ilike(integrations.description, pattern),
          ilike(integrations.category, pattern)
        )
      );
    }

    const query =
      conditions.length > 0
        ? db
            .select()
            .from(integrations)
            .where(and(...conditions))
        : db.select().from(integrations);

    return await query.orderBy(
      desc(integrations.featured),
      asc(integrations.category),
      asc(integrations.name)
    );
  } catch (error) {
    console.error('Database query failed in listIntegrations:', error);
    throw new Error('Failed to load integrations.', { cause: error });
  }
}

export async function getAvailabilityForDate(dateStr: string) {
  try {
    const existing = await db
      .select({
        bookingTime: bookings.bookingTime,
        status: bookings.status,
      })
      .from(bookings)
      .where(
        and(
          eq(bookings.bookingDate, dateStr),
          ne(bookings.status, 'Cancelled')
        )
      );

    const bookedTimes = new Set(existing.map((b) => b.bookingTime));
    return STANDARD_TIME_SLOTS.map((time) => ({
      time,
      available: !bookedTimes.has(time),
    }));
  } catch (error) {
    console.error('Database query failed in getAvailabilityForDate:', error);
    throw new Error('Failed to load date availability.', { cause: error });
  }
}

export async function createBookingRecord(input: {
  userUid?: string | null;
  clientName: string;
  clientEmail: string;
  clientPhone?: string | null;
  bookingDate: string;
  bookingTime: string;
  serviceType: string;
  notes?: string | null;
  confirmationStatus?: string;
}) {
  try {
    const conflict = await db
      .select({ id: bookings.id })
      .from(bookings)
      .where(
        and(
          eq(bookings.bookingDate, input.bookingDate),
          eq(bookings.bookingTime, input.bookingTime),
          ne(bookings.status, 'Cancelled')
        )
      )
      .limit(1);

    if (conflict.length > 0) {
      throw new Error('Selected time slot is no longer available.');
    }

    const [created] = await db
      .insert(bookings)
      .values({
        userUid: input.userUid || null,
        clientName: input.clientName,
        clientEmail: input.clientEmail,
        clientPhone: input.clientPhone || null,
        bookingDate: input.bookingDate,
        bookingTime: input.bookingTime,
        serviceType: input.serviceType || 'Strategy Consultation',
        notes: input.notes || null,
        status: 'Confirmed',
        confirmationStatus: input.confirmationStatus || 'Confirmed',
      })
      .returning();

    return created;
  } catch (error: any) {
    if (error?.message === 'Selected time slot is no longer available.') {
      throw error;
    }
    console.error('Database query failed in createBookingRecord:', error);
    throw new Error('Failed to create booking.', { cause: error });
  }
}

export async function listBookingsForUser(userUid: string, isAdmin: boolean) {
  try {
    const rows = isAdmin
      ? await db.select().from(bookings).orderBy(asc(bookings.bookingDate))
      : await db
          .select()
          .from(bookings)
          .where(eq(bookings.userUid, userUid))
          .orderBy(asc(bookings.bookingDate));

    return rows.map((b) => ({
      id: String(b.id),
      userId: b.userUid || '',
      clientName: b.clientName,
      clientEmail: b.clientEmail,
      date: b.bookingDate,
      time: b.bookingTime,
      status: b.status,
      serviceType: b.serviceType,
      createdAt: b.createdAt?.toISOString(),
    }));
  } catch (error) {
    console.error('Database query failed in listBookingsForUser:', error);
    throw new Error('Failed to load bookings.', { cause: error });
  }
}

export async function rescheduleBookingRecord(params: {
  bookingId: number;
  userUid: string;
  isAdmin: boolean;
  bookingDate: string;
  bookingTime: string;
}) {
  try {
    const [existing] = await db
      .select()
      .from(bookings)
      .where(eq(bookings.id, params.bookingId))
      .limit(1);

    if (!existing) {
      return { notFound: true as const };
    }
    if (!params.isAdmin && existing.userUid !== params.userUid) {
      return { forbidden: true as const };
    }

    const conflict = await db
      .select({ id: bookings.id })
      .from(bookings)
      .where(
        and(
          eq(bookings.bookingDate, params.bookingDate),
          eq(bookings.bookingTime, params.bookingTime),
          ne(bookings.status, 'Cancelled'),
          ne(bookings.id, params.bookingId)
        )
      )
      .limit(1);

    if (conflict.length > 0) {
      return { conflict: true as const };
    }

    const [updated] = await db
      .update(bookings)
      .set({
        bookingDate: params.bookingDate,
        bookingTime: params.bookingTime,
        status: 'Confirmed',
        updatedAt: new Date(),
      })
      .where(eq(bookings.id, params.bookingId))
      .returning();

    return { booking: updated };
  } catch (error) {
    console.error('Database query failed in rescheduleBookingRecord:', error);
    throw new Error('Failed to reschedule booking.', { cause: error });
  }
}

export async function cancelBookingRecord(
  bookingId: number,
  userUid: string,
  isAdmin: boolean
) {
  try {
    const [existing] = await db
      .select()
      .from(bookings)
      .where(eq(bookings.id, bookingId))
      .limit(1);

    if (!existing) return { notFound: true as const };
    if (!isAdmin && existing.userUid !== userUid) {
      return { forbidden: true as const };
    }

    const [updated] = await db
      .update(bookings)
      .set({ status: 'Cancelled', updatedAt: new Date() })
      .where(eq(bookings.id, bookingId))
      .returning();

    return { booking: updated };
  } catch (error) {
    console.error('Database query failed in cancelBookingRecord:', error);
    throw new Error('Failed to cancel booking.', { cause: error });
  }
}

export async function createContactLeadRecord(input: {
  name: string;
  email: string;
  company?: string | null;
  serviceType: string;
  budget?: string | null;
  message: string;
  source?: string;
}) {
  try {
    const [lead] = await db
      .insert(contactLeads)
      .values({
        name: input.name,
        email: input.email,
        company: input.company || null,
        serviceType: input.serviceType,
        budget: input.budget || null,
        message: input.message,
        source: input.source || 'Start Project',
        status: 'New',
      })
      .returning();
    return lead;
  } catch (error) {
    console.error('Database query failed in createContactLeadRecord:', error);
    throw new Error('Failed to save inquiry.', { cause: error });
  }
}

export async function listProjectsForUser(userUid: string, isAdmin: boolean) {
  try {
    const projectRows = isAdmin
      ? await db.select().from(projects).orderBy(desc(projects.createdAt))
      : await db
          .select()
          .from(projects)
          .where(eq(projects.userUid, userUid))
          .orderBy(desc(projects.createdAt));

    if (projectRows.length === 0) return [];

    const projectIds = projectRows.map((p) => p.id);
    const phaseRows = await db
      .select()
      .from(projectPhases)
      .where(inArray(projectPhases.projectId, projectIds))
      .orderBy(asc(projectPhases.orderIndex), asc(projectPhases.createdAt));

    const fileRows = await db
      .select()
      .from(projectFiles)
      .where(inArray(projectFiles.projectId, projectIds))
      .orderBy(asc(projectFiles.createdAt));

    const filesByPhase = new Map<string, any[]>();
    for (const f of fileRows) {
      let type: 'pdf' | 'img' | 'doc' | 'csv' | 'zip' = 'doc';
      if (f.fileType === 'image') type = 'img';
      else if (f.fileType === 'pdf') type = 'pdf';
      else if (f.fileType === 'spreadsheet') type = 'csv';
      else if (f.fileType === 'zip') type = 'zip';

      const list = filesByPhase.get(f.phaseId) || [];
      list.push({
        id: String(f.id),
        name: f.name,
        url: f.url,
        type,
        uploadedBy: f.uploadedBy,
        date: f.createdAt ? f.createdAt.toLocaleDateString() : '',
      });
      filesByPhase.set(f.phaseId, list);
    }

    const phasesByProject = new Map<string, any[]>();
    for (const ph of phaseRows) {
      const list = phasesByProject.get(ph.projectId) || [];
      list.push({
        id: ph.id,
        title: ph.title,
        description: ph.description,
        status: ph.status,
        startDate: ph.startDate || undefined,
        endDate: ph.endDate || undefined,
        files: filesByPhase.get(ph.id) || [],
      });
      phasesByProject.set(ph.projectId, list);
    }

    return projectRows.map((p) => ({
      id: p.id,
      title: p.title,
      clientName: p.clientName,
      serviceType: p.serviceType,
      budget: p.budget,
      status: p.status,
      deadline: p.deadline,
      lastUpdated: (p.updatedAt || p.createdAt || new Date()).toLocaleDateString(),
      phases: phasesByProject.get(p.id) || [],
    }));
  } catch (error) {
    console.error('Database query failed in listProjectsForUser:', error);
    throw new Error('Failed to load projects.', { cause: error });
  }
}

export async function createProjectRecord(input: {
  userUid: string;
  clientName: string;
  title: string;
  budget: number;
  description: string;
  serviceType: string;
  initialFile?: { name: string; url: string; fileType: string; fileSize: number };
}) {
  try {
    const projectId = `PRJ-${new Date().getFullYear()}-${Date.now()
      .toString()
      .slice(-4)}`;
    const deadline = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000)
      .toISOString()
      .split('T')[0];

    const [createdProject] = await db
      .insert(projects)
      .values({
        id: projectId,
        userUid: input.userUid,
        title: input.title,
        clientName: input.clientName,
        serviceType: input.serviceType,
        budget: Math.round(input.budget),
        status: 'Pending',
        deadline,
      })
      .returning();

    const phaseId = `ph-${Date.now()}`;
    await db.insert(projectPhases).values({
      id: phaseId,
      projectId,
      title: 'Discovery & Requirements',
      description:
        input.description || 'Initial project scope and requirements gathering.',
      status: 'Pending',
      orderIndex: 0,
    });

    const attachedFiles = [];
    if (input.initialFile) {
      const [fileRow] = await db
        .insert(projectFiles)
        .values({
          projectId,
          phaseId,
          name: input.initialFile.name,
          url: input.initialFile.url,
          fileType: input.initialFile.fileType,
          fileSize: input.initialFile.fileSize,
          uploadedBy: input.clientName,
        })
        .returning();

      attachedFiles.push({
        id: String(fileRow.id),
        name: fileRow.name,
        url: fileRow.url,
        type:
          fileRow.fileType === 'image'
            ? 'img'
            : fileRow.fileType === 'pdf'
            ? 'pdf'
            : fileRow.fileType === 'spreadsheet'
            ? 'csv'
            : 'doc',
        uploadedBy: fileRow.uploadedBy,
        date: new Date().toLocaleDateString(),
      });
    }

    const depositAmount = Math.round(input.budget * 0.2);
    const invoiceId = `INV-${new Date().getFullYear()}-${Date.now()
      .toString()
      .slice(-4)}`;
    await db.insert(invoices).values({
      id: invoiceId,
      projectId,
      clientUid: input.userUid,
      clientName: input.clientName,
      amount: depositAmount,
      issueDate: new Date().toISOString().split('T')[0],
      dueDate: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000)
        .toISOString()
        .split('T')[0],
      status: 'Pending',
    });

    // Notify admin chat room if an admin user exists
    const [adminRow] = await db
      .select({ uid: users.uid })
      .from(users)
      .where(eq(users.role, 'ADMIN'))
      .limit(1);

    if (adminRow && adminRow.uid !== input.userUid) {
      const roomId = await ensureSupportChatRoom(input.userUid, adminRow.uid);
      await db.insert(chatMessages).values({
        roomId,
        userUid: input.userUid,
        content: `I've just submitted a new project: "${input.title}". Looking forward to discussing the requirements.`,
        messageType: 'text',
        isRead: false,
      });
    }

    return {
      id: createdProject.id,
      title: createdProject.title,
      clientName: createdProject.clientName,
      serviceType: createdProject.serviceType,
      budget: createdProject.budget,
      status: createdProject.status,
      deadline: createdProject.deadline,
      lastUpdated: new Date().toLocaleDateString(),
      phases: [
        {
          id: phaseId,
          title: 'Discovery & Requirements',
          description:
            input.description ||
            'Initial project scope and requirements gathering.',
          status: 'Pending',
          files: attachedFiles,
        },
      ],
    };
  } catch (error) {
    console.error('Database query failed in createProjectRecord:', error);
    throw new Error('Failed to create project.', { cause: error });
  }
}

export async function assertProjectAccess(
  projectId: string,
  userUid: string,
  isAdmin: boolean
): Promise<'ok' | 'not_found' | 'forbidden'> {
  try {
    const [row] = await db
      .select({ userUid: projects.userUid })
      .from(projects)
      .where(eq(projects.id, projectId))
      .limit(1);
    if (!row) return 'not_found';
    if (!isAdmin && row.userUid !== userUid) return 'forbidden';
    return 'ok';
  } catch (error) {
    console.error('Database query failed in assertProjectAccess:', error);
    throw new Error('Failed to verify project access.', { cause: error });
  }
}

export async function assertPhaseAccess(
  phaseId: string,
  userUid: string,
  isAdmin: boolean
): Promise<{ status: 'ok'; projectId: string } | { status: 'not_found' | 'forbidden' }> {
  try {
    const [row] = await db
      .select({
        projectId: projectPhases.projectId,
        ownerUid: projects.userUid,
      })
      .from(projectPhases)
      .innerJoin(projects, eq(projectPhases.projectId, projects.id))
      .where(eq(projectPhases.id, phaseId))
      .limit(1);
    if (!row) return { status: 'not_found' };
    if (!isAdmin && row.ownerUid !== userUid) return { status: 'forbidden' };
    return { status: 'ok', projectId: row.projectId };
  } catch (error) {
    console.error('Database query failed in assertPhaseAccess:', error);
    throw new Error('Failed to verify phase access.', { cause: error });
  }
}

export async function addPhaseRecord(
  projectId: string,
  phase: {
    id: string;
    title: string;
    description: string;
    status: string;
    orderIndex?: number;
    startDate?: string;
    endDate?: string;
  }
) {
  try {
    const [created] = await db
      .insert(projectPhases)
      .values({
        id: phase.id,
        projectId,
        title: phase.title,
        description: phase.description,
        status: phase.status,
        orderIndex: phase.orderIndex ?? 0,
        startDate: phase.startDate || null,
        endDate: phase.endDate || null,
      })
      .returning();
    return created;
  } catch (error) {
    console.error('Database query failed in addPhaseRecord:', error);
    throw new Error('Failed to create project phase.', { cause: error });
  }
}

export async function updatePhaseRecord(
  phaseId: string,
  updates: {
    title?: string;
    description?: string;
    status?: string;
    orderIndex?: number;
    startDate?: string | null;
    endDate?: string | null;
  }
) {
  try {
    const payload: Partial<typeof projectPhases.$inferInsert> = {};
    if (updates.title !== undefined) payload.title = updates.title;
    if (updates.description !== undefined) payload.description = updates.description;
    if (updates.status !== undefined) payload.status = updates.status;
    if (updates.orderIndex !== undefined) payload.orderIndex = updates.orderIndex;
    if (updates.startDate !== undefined) payload.startDate = updates.startDate;
    if (updates.endDate !== undefined) payload.endDate = updates.endDate;

    const [updated] = await db
      .update(projectPhases)
      .set(payload)
      .where(eq(projectPhases.id, phaseId))
      .returning();
    return updated || null;
  } catch (error) {
    console.error('Database query failed in updatePhaseRecord:', error);
    throw new Error('Failed to update project phase.', { cause: error });
  }
}

export async function deletePhaseRecord(phaseId: string) {
  try {
    await db.delete(projectPhases).where(eq(projectPhases.id, phaseId));
    return true;
  } catch (error) {
    console.error('Database query failed in deletePhaseRecord:', error);
    throw new Error('Failed to delete project phase.', { cause: error });
  }
}

export async function reorderPhasesRecord(projectId: string, phaseIds: string[]) {
  try {
    await Promise.all(
      phaseIds.map((id, index) =>
        db
          .update(projectPhases)
          .set({ orderIndex: index })
          .where(
            and(eq(projectPhases.id, id), eq(projectPhases.projectId, projectId))
          )
      )
    );
    return true;
  } catch (error) {
    console.error('Database query failed in reorderPhasesRecord:', error);
    throw new Error('Failed to reorder project phases.', { cause: error });
  }
}

export async function addProjectFileRecord(input: {
  phaseId: string;
  name: string;
  url: string;
  fileType: string;
  fileSize: number;
  uploadedBy: string;
}) {
  try {
    const [phase] = await db
      .select({ projectId: projectPhases.projectId })
      .from(projectPhases)
      .where(eq(projectPhases.id, input.phaseId))
      .limit(1);

    if (!phase) {
      throw new Error('Phase not found.');
    }

    const [created] = await db
      .insert(projectFiles)
      .values({
        projectId: phase.projectId,
        phaseId: input.phaseId,
        name: input.name,
        url: input.url,
        fileType: input.fileType,
        fileSize: input.fileSize,
        uploadedBy: input.uploadedBy,
      })
      .returning();

    let mappedType: 'pdf' | 'img' | 'doc' | 'csv' | 'zip' = 'doc';
    if (created.fileType === 'image') mappedType = 'img';
    else if (created.fileType === 'pdf') mappedType = 'pdf';
    else if (created.fileType === 'spreadsheet') mappedType = 'csv';
    else if (created.fileType === 'zip') mappedType = 'zip';

    return {
      id: String(created.id),
      name: created.name,
      url: created.url,
      type: mappedType,
      uploadedBy: created.uploadedBy,
      date: created.createdAt ? created.createdAt.toLocaleDateString() : '',
    };
  } catch (error) {
    console.error('Database query failed in addProjectFileRecord:', error);
    throw new Error('Failed to save project file.', { cause: error });
  }
}

export async function listInvoicesForUser(userUid: string, isAdmin: boolean) {
  try {
    const rows = isAdmin
      ? await db.select().from(invoices).orderBy(desc(invoices.createdAt))
      : await db
          .select()
          .from(invoices)
          .where(eq(invoices.clientUid, userUid))
          .orderBy(desc(invoices.createdAt));

    return rows.map((inv) => ({
      id: inv.id,
      projectId: inv.projectId,
      clientName: inv.clientName,
      amount: inv.amount,
      date: inv.issueDate,
      status: inv.status,
    }));
  } catch (error) {
    console.error('Database query failed in listInvoicesForUser:', error);
    throw new Error('Failed to load invoices.', { cause: error });
  }
}

export async function markInvoicePaidRecord(
  invoiceId: string,
  userUid: string,
  isAdmin: boolean
) {
  try {
    const [inv] = await db
      .select()
      .from(invoices)
      .where(eq(invoices.id, invoiceId))
      .limit(1);

    if (!inv) return { notFound: true as const };
    if (!isAdmin && inv.clientUid !== userUid) {
      return { forbidden: true as const };
    }

    await db
      .update(invoices)
      .set({ status: 'Paid' })
      .where(eq(invoices.id, invoiceId));

    await db
      .update(projects)
      .set({ status: 'In Progress', updatedAt: new Date() })
      .where(
        and(eq(projects.id, inv.projectId), eq(projects.status, 'Pending'))
      );

    return { success: true };
  } catch (error) {
    console.error('Database query failed in markInvoicePaidRecord:', error);
    throw new Error('Failed to update invoice payment.', { cause: error });
  }
}

export async function listPaymentMethodsForUser(userUid: string) {
  try {
    const rows = await db
      .select()
      .from(paymentMethods)
      .where(eq(paymentMethods.userUid, userUid))
      .orderBy(desc(paymentMethods.createdAt));

    return rows.map((pm) => ({
      id: String(pm.id),
      last4: pm.last4,
      brand: pm.brand,
      expiry: `${String(pm.expiryMonth).padStart(2, '0')}/${String(
        pm.expiryYear
      ).slice(-2)}`,
      isDefault: pm.isDefault,
    }));
  } catch (error) {
    console.error('Database query failed in listPaymentMethodsForUser:', error);
    throw new Error('Failed to load payment methods.', { cause: error });
  }
}

export async function createPaymentMethodRecord(input: {
  userUid: string;
  last4: string;
  brand: string;
  expiry: string;
  isDefault: boolean;
}) {
  try {
    const [monthStr, yearStr] = input.expiry.split('/');
    const expiryMonth = Math.min(12, Math.max(1, parseInt(monthStr, 10) || 1));
    const parsedYear = parseInt(yearStr, 10) || 28;
    const expiryYear = parsedYear < 100 ? 2000 + parsedYear : parsedYear;

    const [created] = await db
      .insert(paymentMethods)
      .values({
        userUid: input.userUid,
        last4: input.last4.slice(-4),
        brand: input.brand,
        expiryMonth,
        expiryYear,
        isDefault: input.isDefault,
      })
      .returning();

    return {
      id: String(created.id),
      last4: created.last4,
      brand: created.brand,
      expiry: `${String(created.expiryMonth).padStart(2, '0')}/${String(
        created.expiryYear
      ).slice(-2)}`,
      isDefault: created.isDefault,
    };
  } catch (error) {
    console.error('Database query failed in createPaymentMethodRecord:', error);
    throw new Error('Failed to save payment method.', { cause: error });
  }
}

export async function ensureSupportChatRoom(
  userUid: string,
  adminUid: string
): Promise<string> {
  const myMemberships = await db
    .select({ roomId: roomMembers.roomId })
    .from(roomMembers)
    .where(eq(roomMembers.userUid, userUid));

  if (myMemberships.length > 0) {
    const myRoomIds = myMemberships.map((m) => m.roomId);
    const [common] = await db
      .select({ roomId: roomMembers.roomId })
      .from(roomMembers)
      .where(
        and(
          eq(roomMembers.userUid, adminUid),
          inArray(roomMembers.roomId, myRoomIds)
        )
      )
      .limit(1);

    if (common) return common.roomId;
  }

  const roomId = `room-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
  await db.insert(chatRooms).values({
    id: roomId,
    name: 'Support',
    type: 'direct',
  });
  await db.insert(roomMembers).values([
    { roomId, userUid },
    { roomId, userUid: adminUid },
  ]);

  return roomId;
}

export async function startSupportChatForUser(userUid: string) {
  try {
    const [adminRow] = await db
      .select({ uid: users.uid })
      .from(users)
      .where(eq(users.role, 'ADMIN'))
      .limit(1);

    if (!adminRow || adminRow.uid === userUid) return null;
    return await ensureSupportChatRoom(userUid, adminRow.uid);
  } catch (error) {
    console.error('Database query failed in startSupportChatForUser:', error);
    throw new Error('Failed to start support chat.', { cause: error });
  }
}

export async function listUserChats(userUid: string) {
  try {
    const myRooms = await db
      .select({ roomId: roomMembers.roomId })
      .from(roomMembers)
      .where(eq(roomMembers.userUid, userUid));

    if (myRooms.length === 0) return [];
    const roomIds = myRooms.map((r) => r.roomId);

    const allMembers = await db
      .select()
      .from(roomMembers)
      .where(inArray(roomMembers.roomId, roomIds));

    const participantUids = Array.from(new Set(allMembers.map((m) => m.userUid)));
    const userProfiles =
      participantUids.length > 0
        ? await db
            .select()
            .from(users)
            .where(inArray(users.uid, participantUids))
        : [];
    const profileMap = new Map(userProfiles.map((u) => [u.uid, u]));

    const messages = await db
      .select()
      .from(chatMessages)
      .where(inArray(chatMessages.roomId, roomIds))
      .orderBy(asc(chatMessages.createdAt));

    const sessions = roomIds.map((roomId) => {
      const roomMem = allMembers.filter((m) => m.roomId === roomId);
      const otherUid =
        roomMem.find((m) => m.userUid !== userUid)?.userUid || userUid;
      const otherProfile = profileMap.get(otherUid);
      const roomMsgs = messages.filter((m) => m.roomId === roomId);

      const mappedMessages = roomMsgs.map((m) => ({
        id: String(m.id),
        senderId: m.userUid,
        content: m.content,
        timestamp: (m.createdAt || new Date()).toLocaleTimeString([], {
          hour: '2-digit',
          minute: '2-digit',
        }),
        createdAt: m.createdAt?.toISOString(),
        isRead: m.isRead,
        attachments: m.fileUrl
          ? [
              {
                name: 'Attachment',
                type: (m.messageType === 'image' ? 'img' : 'pdf') as 'img' | 'pdf',
                url: m.fileUrl,
              },
            ]
          : undefined,
      }));

      const lastMsg = mappedMessages[mappedMessages.length - 1];
      const unreadCount = roomMsgs.filter(
        (m) => m.userUid !== userUid && !m.isRead
      ).length;

      return {
        id: roomId,
        participantId: otherUid,
        participantName: otherProfile?.fullName || 'Support Agent',
        participantAvatar:
          otherProfile?.avatarUrl ||
          `https://picsum.photos/seed/${otherUid}/200/200`,
        lastMessage:
          lastMsg?.content ||
          (lastMsg?.attachments ? 'Sent a file' : 'Start a conversation...'),
        unreadCount,
        timestamp: lastMsg?.timestamp || '',
        lastMessageDate: lastMsg?.createdAt,
        messages: mappedMessages,
      };
    });

    return sessions.sort((a, b) => {
      const tA = a.lastMessageDate ? new Date(a.lastMessageDate).getTime() : 0;
      const tB = b.lastMessageDate ? new Date(b.lastMessageDate).getTime() : 0;
      return tB - tA;
    });
  } catch (error) {
    console.error('Database query failed in listUserChats:', error);
    throw new Error('Failed to load chats.', { cause: error });
  }
}

export async function markChatRoomRead(roomId: string, userUid: string) {
  try {
    await db
      .update(chatMessages)
      .set({ isRead: true })
      .where(
        and(
          eq(chatMessages.roomId, roomId),
          ne(chatMessages.userUid, userUid),
          eq(chatMessages.isRead, false)
        )
      );
    return true;
  } catch (error) {
    console.error('Database query failed in markChatRoomRead:', error);
    throw new Error('Failed to mark messages read.', { cause: error });
  }
}

export async function sendChatMessageRecord(input: {
  roomId: string;
  userUid: string;
  content: string;
  fileUrl?: string | null;
  messageType?: string;
}) {
  try {
    const [membership] = await db
      .select()
      .from(roomMembers)
      .where(
        and(eq(roomMembers.roomId, input.roomId), eq(roomMembers.userUid, input.userUid))
      )
      .limit(1);

    if (!membership) {
      throw new Error('Forbidden: Not a member of this chat room.');
    }

    const [created] = await db
      .insert(chatMessages)
      .values({
        roomId: input.roomId,
        userUid: input.userUid,
        content: input.content || (input.fileUrl ? 'Sent a file' : ''),
        messageType: input.messageType || 'text',
        fileUrl: input.fileUrl || null,
        isRead: false,
      })
      .returning();

    return created;
  } catch (error) {
    console.error('Database query failed in sendChatMessageRecord:', error);
    throw new Error('Failed to send message.', { cause: error });
  }
}

export async function seedSampleProjects(userUid: string, clientName: string) {
  const existing = await listProjectsForUser(userUid, false);
  if (existing.length > 0) return true;

  const p1 = await createProjectRecord({
    userUid,
    clientName,
    title: 'AI Sentiment Analysis',
    budget: 15000,
    description: 'Analyze customer feedback using NLP and Gemini pipelines.',
    serviceType: 'AI Integration',
  });

  await db
    .update(projects)
    .set({ status: 'In Progress' })
    .where(eq(projects.id, p1.id));

  if (p1.phases[0]) {
    await updatePhaseRecord(p1.phases[0].id, {
      status: 'Completed',
      title: 'Data Collection',
    });
  }

  await addPhaseRecord(p1.id, {
    id: `ph-${Date.now()}-2`,
    title: 'Model Training',
    description: 'Training classification model on labeled dataset.',
    status: 'In Progress',
    orderIndex: 1,
  });

  await addPhaseRecord(p1.id, {
    id: `ph-${Date.now()}-3`,
    title: 'Deployment & Dashboard',
    description: 'Deploy API endpoints and live sentiment dashboard.',
    status: 'Pending',
    orderIndex: 2,
  });

  const [inv] = await db
    .select()
    .from(invoices)
    .where(eq(invoices.projectId, p1.id))
    .limit(1);
  if (inv) {
    await markInvoicePaidRecord(inv.id, userUid, true);
  }

  await createProjectRecord({
    userUid,
    clientName,
    title: 'E-commerce Recommendation Engine',
    budget: 25000,
    description: 'Personalized product suggestions model.',
    serviceType: 'Data Science',
  });

  return true;
}
