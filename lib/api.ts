import { auth } from '../src/lib/firebase';
import {
  Booking,
  ChatSession,
  Invoice,
  PaymentMethod,
  Project,
  ProjectFile,
  ProjectPhase,
  ServiceType,
  User,
  UserRole,
} from '../types';
import boniAvatar from '../assets/boni_avatar.jpg';

export interface TestimonialItem {
  id: number;
  handle: string;
  authorName: string;
  role: string;
  avatarUrl: string;
  quote: string;
  displayOrder: number;
}

export interface IntegrationItem {
  id: number;
  slug: string;
  name: string;
  category: string;
  iconKey: string;
  colorClass: string;
  description: string;
  featured: boolean;
}

export interface AvailabilitySlot {
  time: string;
  available: boolean;
}

async function getAuthHeaders(extra?: Record<string, string>): Promise<Record<string, string>> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...extra,
  };
  const currentUser = auth.currentUser;
  if (currentUser) {
    try {
      const token = await currentUser.getIdToken();
      if (token) {
        headers.Authorization = `Bearer ${token}`;
      }
    } catch (err) {
      console.warn('Could not read Firebase ID token:', err);
    }
  }
  return headers;
}

async function apiFetch<T>(url: string, options: RequestInit = {}): Promise<T> {
  const headers = await getAuthHeaders(
    (options.headers as Record<string, string>) || {}
  );
  const res = await fetch(url, {
    ...options,
    headers,
  });
  const text = await res.text();
  let data: any = null;
  if (text) {
    try {
      data = JSON.parse(text);
    } catch {
      data = null;
    }
  }
  if (!res.ok) {
    throw new Error(data?.error || `Request failed with status ${res.status}`);
  }
  return data as T;
}

function fileToBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        resolve(reader.result);
      } else {
        reject(new Error('Failed to read file.'));
      }
    };
    reader.onerror = () => reject(reader.error || new Error('File read error.'));
    reader.readAsDataURL(file);
  });
}

async function uploadBinaryFile(file: File): Promise<{
  url: string;
  name: string;
  fileType: string;
  fileSize: number;
}> {
  const contentBase64 = await fileToBase64(file);
  return apiFetch('/api/uploads', {
    method: 'POST',
    body: JSON.stringify({
      fileName: file.name,
      contentBase64,
    }),
  });
}

// --- PUBLIC DATA & LEAD CAPTURE ---

export const fetchTestimonials = async (): Promise<TestimonialItem[]> => {
  const data = await apiFetch<{ testimonials: TestimonialItem[] }>('/api/testimonials');
  return data.testimonials || [];
};

export const fetchIntegrations = async (
  category?: string,
  search?: string
): Promise<IntegrationItem[]> => {
  const params = new URLSearchParams();
  if (category && category !== 'All') params.set('category', category);
  if (search && search.trim()) params.set('search', search.trim());
  const qs = params.toString();
  const data = await apiFetch<{ integrations: IntegrationItem[] }>(
    `/api/integrations${qs ? `?${qs}` : ''}`
  );
  return data.integrations || [];
};

export const fetchAvailability = async (dateStr: string): Promise<AvailabilitySlot[]> => {
  const data = await apiFetch<{ slots: AvailabilitySlot[] }>(
    `/api/availability?date=${encodeURIComponent(dateStr)}`
  );
  return data.slots || [];
};

export const createPublicBooking = async (payload: {
  clientName: string;
  clientEmail: string;
  clientPhone?: string;
  bookingDate: string;
  bookingTime: string;
  serviceType?: string;
  notes?: string;
}): Promise<{
  booking: Booking;
  confirmation: { emailSent: boolean; smsSent: boolean; channelsSummary: string };
}> => {
  return apiFetch('/api/bookings', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
};

export const submitContactForm = async (payload: {
  name: string;
  email: string;
  company?: string;
  serviceType: string;
  budget?: string;
  message: string;
  source?: string;
}): Promise<{ lead: { id: number; status: string }; emailSent: boolean; message: string }> => {
  return apiFetch('/api/contact', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
};

// --- USER PROFILE ---

export const fetchCurrentUser = async (): Promise<User | null> => {
  try {
    const data = await apiFetch<{ user: any }>('/api/me');
    const u = data.user;
    if (!u) return null;
    return {
      id: u.id,
      name: u.name,
      email: u.email,
      role: (u.role as UserRole) || UserRole.CLIENT,
      avatarUrl:
        u.avatarUrl ||
        (u.role === UserRole.ADMIN
          ? boniAvatar
          : `https://picsum.photos/seed/${u.id}/200/200`),
      dailyDigestOptIn: u.dailyDigestOptIn !== false,
    };
  } catch (err) {
    console.error('fetchCurrentUser error:', err);
    return null;
  }
};

export const updateUserProfile = async (
  _userId: string,
  updates: {
    full_name?: string;
    fullName?: string;
    displayCurrency?: string;
    bio?: string;
    dailyDigestOptIn?: boolean;
  }
): Promise<boolean> => {
  try {
    await apiFetch('/api/me', {
      method: 'PATCH',
      body: JSON.stringify(updates),
    });
    return true;
  } catch (err) {
    console.error('updateUserProfile error:', err);
    return false;
  }
};

// --- PROJECTS & PHASES ---

export const fetchProjects = async (
  _userId?: string,
  _isAdmin?: boolean
): Promise<Project[]> => {
  try {
    const data = await apiFetch<{ projects: Project[] }>('/api/projects');
    return data.projects || [];
  } catch (err) {
    console.error('Error fetching projects:', err);
    return [];
  }
};

export const createProject = async (
  title: string,
  budget: number,
  description: string,
  serviceType: ServiceType,
  _userId: string,
  _clientName: string,
  initialFile?: File
): Promise<Project | null> => {
  let uploadedInitial:
    | { name: string; url: string; fileType: string; fileSize: number }
    | undefined;
  if (initialFile) {
    uploadedInitial = await uploadBinaryFile(initialFile);
  }
  const data = await apiFetch<{ project: Project }>('/api/projects', {
    method: 'POST',
    body: JSON.stringify({
      title,
      budget,
      description,
      serviceType,
      initialFile: uploadedInitial,
    }),
  });
  return data.project;
};

export const updateProjectPhase = async (
  phaseId: string,
  updates: Partial<ProjectPhase>
): Promise<boolean> => {
  try {
    await apiFetch(`/api/phases/${encodeURIComponent(phaseId)}`, {
      method: 'PATCH',
      body: JSON.stringify(updates),
    });
    return true;
  } catch (err) {
    console.error('Error updating phase:', err);
    return false;
  }
};

export const createProjectPhase = async (
  phase: ProjectPhase,
  projectId: string
): Promise<boolean> => {
  try {
    await apiFetch(`/api/projects/${encodeURIComponent(projectId)}/phases`, {
      method: 'POST',
      body: JSON.stringify(phase),
    });
    return true;
  } catch (err) {
    console.error('Error creating phase:', err);
    return false;
  }
};

export const deleteProjectPhase = async (phaseId: string): Promise<boolean> => {
  try {
    await apiFetch(`/api/phases/${encodeURIComponent(phaseId)}`, {
      method: 'DELETE',
    });
    return true;
  } catch (err) {
    console.error('Error deleting phase:', err);
    return false;
  }
};

export const reorderProjectPhases = async (
  projectId: string,
  phaseIds: string[]
): Promise<boolean> => {
  try {
    await apiFetch(`/api/projects/${encodeURIComponent(projectId)}/phases/reorder`, {
      method: 'PUT',
      body: JSON.stringify({ phaseIds }),
    });
    return true;
  } catch (err) {
    console.error('Error reordering phases:', err);
    return false;
  }
};

export const uploadProjectFile = async (
  file: File,
  phaseId: string,
  _userName: string
): Promise<ProjectFile | null> => {
  try {
    const uploaded = await uploadBinaryFile(file);
    const data = await apiFetch<{ file: ProjectFile }>(
      `/api/phases/${encodeURIComponent(phaseId)}/files`,
      {
        method: 'POST',
        body: JSON.stringify(uploaded),
      }
    );
    return data.file;
  } catch (err) {
    console.error('Error uploading project file:', err);
    return null;
  }
};

// --- INVOICES & PAYMENT METHODS ---

export const fetchInvoices = async (
  _clientName?: string,
  _isAdmin?: boolean
): Promise<Invoice[]> => {
  try {
    const data = await apiFetch<{ invoices: Invoice[] }>('/api/invoices');
    return data.invoices || [];
  } catch (err) {
    console.error('Error fetching invoices:', err);
    return [];
  }
};

export const markInvoiceAsPaid = async (
  invoiceId: string,
  _projectId: string
): Promise<boolean> => {
  try {
    await apiFetch(`/api/invoices/${encodeURIComponent(invoiceId)}/pay`, {
      method: 'POST',
    });
    return true;
  } catch (err) {
    console.error('Error marking invoice paid:', err);
    return false;
  }
};

export const fetchPaymentMethods = async (_userId: string): Promise<PaymentMethod[]> => {
  try {
    const data = await apiFetch<{ paymentMethods: PaymentMethod[] }>(
      '/api/payment-methods'
    );
    return data.paymentMethods || [];
  } catch (err) {
    console.error('Error fetching payment methods:', err);
    return [];
  }
};

export const createPaymentMethod = async (
  pm: Omit<PaymentMethod, 'id'>,
  _userId: string
): Promise<PaymentMethod | null> => {
  try {
    const data = await apiFetch<{ paymentMethod: PaymentMethod }>(
      '/api/payment-methods',
      {
        method: 'POST',
        body: JSON.stringify(pm),
      }
    );
    return data.paymentMethod;
  } catch (err) {
    console.error('Error creating payment method:', err);
    return null;
  }
};

// --- BOOKINGS ---

export const fetchBookings = async (
  _userId?: string,
  _isAdmin?: boolean
): Promise<Booking[]> => {
  try {
    const data = await apiFetch<{ bookings: Booking[] }>('/api/bookings');
    return data.bookings || [];
  } catch (err) {
    console.error('Error fetching bookings:', err);
    return [];
  }
};

export const createBooking = async (
  _userId: string,
  name: string,
  date: string,
  time: string,
  service: string = 'Consultation',
  email?: string,
  phone?: string
): Promise<Booking | null> => {
  const data = await createPublicBooking({
    clientName: name,
    clientEmail: email || auth.currentUser?.email || '',
    clientPhone: phone,
    bookingDate: date,
    bookingTime: time,
    serviceType: service,
  });
  return data.booking;
};

export const rescheduleBooking = async (
  bookingId: string,
  bookingDate: string,
  bookingTime: string
): Promise<Booking> => {
  const data = await apiFetch<{ booking: Booking }>(
    `/api/bookings/${encodeURIComponent(bookingId)}`,
    {
      method: 'PUT',
      body: JSON.stringify({ bookingDate, bookingTime }),
    }
  );
  return data.booking;
};

export const cancelBooking = async (bookingId: string): Promise<boolean> => {
  await apiFetch(`/api/bookings/${encodeURIComponent(bookingId)}`, {
    method: 'DELETE',
  });
  return true;
};

// --- CHATS ---

export const startSupportChat = async (_userId: string): Promise<string | null> => {
  try {
    const data = await apiFetch<{ roomId: string | null }>('/api/chats/support', {
      method: 'POST',
    });
    return data.roomId;
  } catch (err) {
    console.error('Error starting support chat:', err);
    return null;
  }
};

export const fetchUserChats = async (_userId: string): Promise<ChatSession[]> => {
  try {
    const data = await apiFetch<{ sessions: ChatSession[] }>('/api/chats');
    return data.sessions || [];
  } catch (err) {
    console.error('Error fetching user chats:', err);
    return [];
  }
};

export const markRoomAsRead = async (roomId: string, _userId: string) => {
  try {
    await apiFetch(`/api/chats/${encodeURIComponent(roomId)}/read`, {
      method: 'POST',
    });
  } catch (err) {
    console.error('Error marking room read:', err);
  }
};

export const sendMessage = async (
  roomId: string,
  _userId: string,
  content: string,
  file?: File
) => {
  let fileUrl: string | undefined;
  let messageType = 'text';
  if (file) {
    const uploaded = await uploadBinaryFile(file);
    fileUrl = uploaded.url;
    messageType = uploaded.fileType === 'image' ? 'image' : 'file';
  }
  await apiFetch(`/api/chats/${encodeURIComponent(roomId)}/messages`, {
    method: 'POST',
    body: JSON.stringify({
      content: content || (file ? 'Sent a file' : ''),
      fileUrl,
      messageType,
    }),
  });
};

// --- SAMPLE DATA & AI CHAT ---

export const generateSampleData = async (_userId?: string, _userName?: string) => {
  await apiFetch('/api/seed-sample', { method: 'POST' });
  return true;
};

export const sendAIChatMessage = async (payload: {
  message: string;
  history: { role: 'user' | 'model'; text: string }[];
  model: 'gemini-4-hydrogen' | 'gemini-3.1-flash-lite';
  role: 'assistant' | 'strategist' | 'analyst';
}): Promise<{ reply: string; model: string }> => {
  return apiFetch('/api/ai/chat', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
};

// --- PROJECT SUMMARY DAILY DIGEST ---

export interface ProjectDigestResponse {
  config: {
    projectId: string;
    enabled: boolean;
    stakeholderEmails: string[];
    sendHourUtc: number;
    lastSentDate: string | null;
    lastSentAt: string | null;
  };
  resolvedStakeholders: string[];
  summary: {
    projectId: string;
    projectTitle: string;
    clientName: string;
    serviceType: string;
    projectStatus: string;
    deadline: string;
    budget: number;
    progressPercent: number;
    completedPhasesCount: number;
    totalPhasesCount: number;
    digestDateLabel: string;
    windowLabel: string;
    recentActivity: Array<{
      id: string;
      category: 'update' | 'upload' | 'message';
      title: string;
      detail: string;
      actor: string;
      timestampLabel: string;
    }>;
    pendingTasks: Array<{
      id: string;
      title: string;
      description: string;
      status: 'Pending' | 'In Progress';
      dueDate?: string;
    }>;
    pendingInvoices: Array<{
      id: string;
      amount: number;
      status: string;
      dueDate: string;
    }>;
    portalUrl: string;
  };
  recentDeliveries: Array<{
    id: number;
    recipientEmail: string;
    subject: string;
    provider: string;
    status: string;
    createdAt: string;
  }>;
}

export interface SendProjectDigestResponse {
  sentCount: number;
  failedCount: number;
  recipients: string[];
  provider: string;
  configuredProviderAvailable: boolean;
  subject: string;
  lastSentDate: string;
  lastSentAt: string;
}

export const fetchProjectDigest = async (
  projectId: string
): Promise<ProjectDigestResponse> => {
  return apiFetch(`/api/projects/${encodeURIComponent(projectId)}/digest`);
};

export const updateProjectDigestConfig = async (
  projectId: string,
  payload: {
    enabled?: boolean;
    stakeholderEmails?: string[];
    sendHourUtc?: number;
  }
): Promise<ProjectDigestResponse> => {
  return apiFetch(`/api/projects/${encodeURIComponent(projectId)}/digest`, {
    method: 'PUT',
    body: JSON.stringify(payload),
  });
};

export const sendProjectDigestNow = async (
  projectId: string,
  recipients?: string[]
): Promise<SendProjectDigestResponse> => {
  return apiFetch(`/api/projects/${encodeURIComponent(projectId)}/digest/send`, {
    method: 'POST',
    body: JSON.stringify(recipients ? { recipients } : {}),
  });
};

export const runAllDailyDigests = async (): Promise<{
  checkedProjects: number;
  dispatchedProjects: number;
  totalEmailsSent: number;
}> => {
  return apiFetch('/api/digests/run-daily', {
    method: 'POST',
  });
};