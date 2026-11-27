import { eq } from 'drizzle-orm';
import { db } from './index.ts';
import { users } from './schema.ts';

const ADMIN_EMAILS = new Set(['kalongboniface97@gmail.com']);

export async function getOrCreateUser(
  uid: string,
  email: string,
  fullName?: string,
  avatarUrl?: string
) {
  try {
    const normalizedEmail = (email || '').trim().toLowerCase();
    const isInitialAdmin = ADMIN_EMAILS.has(normalizedEmail);

    const existing = await db
      .select()
      .from(users)
      .where(eq(users.uid, uid))
      .limit(1);

    if (existing.length > 0) {
      const current = existing[0];
      const nextRole =
        isInitialAdmin || current.role === 'ADMIN' ? 'ADMIN' : 'CLIENT';
      if (current.email !== email || current.role !== nextRole) {
        const updated = await db
          .update(users)
          .set({
            email: email || current.email,
            role: nextRole,
          })
          .where(eq(users.uid, uid))
          .returning();
        return updated[0];
      }
      return current;
    }

    const derivedName =
      fullName?.trim() || (email ? email.split('@')[0] : 'User');
    const result = await db
      .insert(users)
      .values({
        uid,
        email: email || '',
        fullName: derivedName,
        role: isInitialAdmin ? 'ADMIN' : 'CLIENT',
        avatarUrl: avatarUrl || null,
      })
      .onConflictDoUpdate({
        target: users.uid,
        set: {
          email: email || '',
        },
      })
      .returning();

    return result[0];
  } catch (error) {
    console.error('Database query failed in getOrCreateUser:', error);
    throw new Error('Failed to synchronize user profile.', { cause: error });
  }
}

export async function getUserByUid(uid: string) {
  try {
    const rows = await db
      .select()
      .from(users)
      .where(eq(users.uid, uid))
      .limit(1);
    return rows[0] || null;
  } catch (error) {
    console.error('Database query failed in getUserByUid:', error);
    throw new Error('Failed to load user profile.', { cause: error });
  }
}

export async function updateUserByUid(
  uid: string,
  updates: {
    fullName?: string;
    displayCurrency?: string;
    bio?: string;
    dailyDigestOptIn?: boolean;
  }
) {
  try {
    const payload: Partial<typeof users.$inferInsert> = {};
    if (updates.fullName !== undefined) payload.fullName = updates.fullName;
    if (updates.displayCurrency !== undefined) {
      payload.displayCurrency = updates.displayCurrency;
    }
    if (updates.bio !== undefined) payload.bio = updates.bio;
    if (updates.dailyDigestOptIn !== undefined) {
      payload.dailyDigestOptIn = updates.dailyDigestOptIn;
    }

    const rows = await db
      .update(users)
      .set(payload)
      .where(eq(users.uid, uid))
      .returning();
    return rows[0] || null;
  } catch (error) {
    console.error('Database query failed in updateUserByUid:', error);
    throw new Error('Failed to update user profile.', { cause: error });
  }
}
