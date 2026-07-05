/**
 * Typed service wrappers around the backend REST API.
 * Endpoint paths match Backend/app/api/v1/* exactly — no backend changes.
 */
import { apiRequest } from './client';
import { API_BASE_URL } from '../config';
import { getToken } from './storage';
import type {
  BackendUser,
  LoginResponse,
  SearchPage,
  DealsPaginated,
  Deal,
  DealStats,
  Customer,
  Project,
  Task,
  InvoiceWithDetails,
  FinanceSummary,
  GlobalInvoiceSettings,
  ProjectCommercial,
} from '../types';

// ── Auth ───────────────────────────────────────────────────────────────────
export const authService = {
  login: (email: string, password: string) =>
    apiRequest<LoginResponse>('/auth/login', {
      method: 'POST',
      noAuth: true,
      body: { email: email.trim().toLowerCase(), password },
    }),

  me: () => apiRequest<BackendUser>('/auth/me'),

  logout: () => apiRequest<void>('/auth/logout', { method: 'POST' }),

  requestOtp: (email: string) =>
    apiRequest<{ message: string; wait_seconds?: number }>('/auth/request-otp', {
      method: 'POST',
      noAuth: true,
      body: { email },
    }),

  verifyOtp: (email: string, otp: string) =>
    apiRequest<LoginResponse>('/auth/verify-otp', {
      method: 'POST',
      noAuth: true,
      body: { email, otp },
    }),

  forgotPassword: (email: string) =>
    apiRequest<{ message: string; wait_seconds?: number }>('/auth/forgot-password', {
      method: 'POST',
      noAuth: true,
      body: { email },
    }),

  verifyResetOtp: (email: string, otp: string, newPassword: string) =>
    apiRequest<{ message: string }>('/auth/verify-reset-otp', {
      method: 'POST',
      noAuth: true,
      body: { email, otp, new_password: newPassword },
    }),

  changePassword: (oldPassword: string, newPassword: string) =>
    apiRequest<{ message: string }>('/auth/change-password', {
      method: 'POST',
      body: { old_password: oldPassword, new_password: newPassword },
    }),
};

// ── Deals ──────────────────────────────────────────────────────────────────
export interface DealQuery {
  skip?: number;
  limit?: number;
  status?: string | string[];
  search?: string;
  customerId?: number;
  customerType?: string | string[];
  salespersonName?: string | string[];
  plantName?: string | string[];
  locationName?: string | string[];
}

function buildQuery(params: Record<string, unknown>): string {
  const q = new URLSearchParams();
  for (const [key, val] of Object.entries(params)) {
    if (val === undefined || val === null || val === '') continue;
    if (Array.isArray(val)) val.forEach((v) => q.append(key, String(v)));
    else q.set(key, String(val));
  }
  const s = q.toString();
  return s ? `?${s}` : '';
}

export const dealService = {
  list: (params: DealQuery = {}) => {
    const qs = buildQuery({
      skip: params.skip,
      limit: params.limit,
      search: params.search,
      status: params.status,
      customer_id: params.customerId,
      customer_type: params.customerType,
      salesperson_name: params.salespersonName,
      plant_name: params.plantName,
      location_name: params.locationName,
    });
    return apiRequest<DealsPaginated<Deal>>(`/deals${qs}`);
  },

  get: (id: number) => apiRequest<Deal>(`/deals/${id}`),

  stats: (salespersonId?: number) =>
    apiRequest<DealStats>(`/deals/stats${salespersonId ? `?salesperson_id=${salespersonId}` : ''}`),

  filterOptions: () => apiRequest<any>('/deals/filter-options'),

  updateStatus: (id: number, status: string) =>
    apiRequest<Deal>(`/deals/${id}/status`, { method: 'PATCH', body: { status } }),

  create: (data: Record<string, unknown>) =>
    apiRequest<Deal>('/deals', { method: 'POST', body: data }),

  update: (id: number, data: Record<string, unknown>) =>
    apiRequest<Deal>(`/deals/${id}`, { method: 'PUT', body: data }),

  remove: (id: number) => apiRequest<void>(`/deals/${id}`, { method: 'DELETE' }),

  nextOfferNumber: () => apiRequest<{ next_offer_no: string }>('/deals/next-offer-number'),

  revise: (id: number) => apiRequest<Deal>(`/deals/${id}/revise`, { method: 'POST' }),

  // pickers
  searchPlants: (search = '', systemId?: number, limit = 20) =>
    apiRequest<SearchPage<{ id: number; name: string; system?: { id: number; name: string } | null }>>(
      `/deals/plants${buildQuery({ search, system_id: systemId, skip: 0, limit })}`,
    ),
  searchSystems: (search = '', limit = 50) =>
    apiRequest<SearchPage<{ id: number; name: string }>>(
      `/deals/systems${buildQuery({ search, skip: 0, limit })}`,
    ),
  searchLocations: (search = '', limit = 20) =>
    apiRequest<SearchPage<{ id: number; area: string | null; city: string | null; state: string | null; label: string }>>(
      `/locations${buildQuery({ search, skip: 0, limit })}`,
    ),
  lookupCustomers: (search = '', limit = 20) =>
    apiRequest<SearchPage<{ id: number; name: string; customer_type: string | null }>>(
      `/customers/lookup${buildQuery({ search, skip: 0, limit })}`,
    ),

  // documents
  documents: (id: number) => apiRequest<any[]>(`/deals/${id}/documents`),
  addDocument: (id: number, doc: Record<string, unknown>) =>
    apiRequest<any>(`/deals/${id}/documents`, { method: 'POST', body: doc }),
  deleteDocument: (id: number, docId: number) =>
    apiRequest<void>(`/deals/${id}/documents/${docId}`, { method: 'DELETE' }),
};

// ── Customers ──────────────────────────────────────────────────────────────
export interface CustomerQuery {
  skip?: number;
  limit?: number;
  search?: string;
  customerType?: string | string[];
  activeOnly?: boolean;
}

export const customerService = {
  list: (params: CustomerQuery = {}) => {
    const qs = buildQuery({
      skip: params.skip,
      limit: params.limit,
      search: params.search,
      customer_type: params.customerType,
      active_only: params.activeOnly ? 'true' : undefined,
    });
    return apiRequest<SearchPage<Customer>>(`/customers${qs}`);
  },

  get: (id: number) => apiRequest<Customer>(`/customers/${id}`),

  types: () => apiRequest<string[]>('/customers/types'),

  projects: (id: number) => apiRequest<Project[]>(`/customers/${id}/projects`),

  deals: (id: number, skip = 0, limit = 50) =>
    apiRequest<DealsPaginated<Deal>>(`/deals${buildQuery({ customer_id: id, skip, limit })}`),

  create: (data: Record<string, unknown>) =>
    apiRequest<Customer>('/customers', { method: 'POST', body: data }),

  update: (id: number, data: Record<string, unknown>) =>
    apiRequest<Customer>(`/customers/${id}`, { method: 'PUT', body: data }),

  remove: (id: number) => apiRequest<void>(`/customers/${id}`, { method: 'DELETE' }),

  // documents
  documents: (id: number) => apiRequest<any[]>(`/customers/${id}/documents`),
  addDocument: (id: number, doc: Record<string, unknown>) =>
    apiRequest<any>(`/customers/${id}/documents`, { method: 'POST', body: doc }),
};

// ── Projects ───────────────────────────────────────────────────────────────
export const projectService = {
  // /projects returns a plain array (List[Project]); supports skip/limit + customer_id.
  list: (skip = 0, limit = 100, customerId?: number) =>
    apiRequest<Project[]>(`/projects${buildQuery({ skip, limit, customer_id: customerId })}`),

  get: (id: number) => apiRequest<Project>(`/projects/${id}`),

  create: (data: { customer_id: number; job_no: number; deal_id?: number | null }) =>
    apiRequest<Project>('/projects', { method: 'POST', body: data }),

  update: (id: number, data: Record<string, unknown>) =>
    apiRequest<Project>(`/projects/${id}`, { method: 'PUT', body: data }),

  remove: (id: number) => apiRequest<void>(`/projects/${id}`, { method: 'DELETE' }),

  linkDeal: (id: number, dealId: number) =>
    apiRequest<Project>(`/projects/${id}/link-deal`, { method: 'POST', body: { deal_id: dealId } }),

  // WIN deals for a customer, to link — reuse deals list filtered by customer + status.
  winDeals: (customerId: number) =>
    apiRequest<DealsPaginated<Deal>>(`/deals${buildQuery({ customer_id: customerId, status: 'win', limit: 100 })}`),

  // Project documents
  documents: (id: number) => apiRequest<any[]>(`/projects/${id}/documents`),
  addDocument: (id: number, doc: Record<string, unknown>) =>
    apiRequest<any>(`/projects/${id}/documents`, { method: 'POST', body: doc }),
  deleteDocument: (docId: number) =>
    apiRequest<void>(`/project-documents/${docId}`, { method: 'DELETE' }),
};

// ── Procurement ──────────────────────────────────────────────────────────────
export const procurementService = {
  list: (equipmentId: number) =>
    apiRequest<any[]>(`/procurement${buildQuery({ equipment_id: equipmentId })}`),
  create: (data: Record<string, unknown>) =>
    apiRequest<any>('/procurement', { method: 'POST', body: data }),
  update: (id: number, data: Record<string, unknown>) =>
    apiRequest<any>(`/procurement/${id}`, { method: 'PUT', body: data }),
  remove: (id: number) => apiRequest<void>(`/procurement/${id}`, { method: 'DELETE' }),
};

// ── Customer folders & per-user folder permissions ───────────────────────────
export interface FolderDef {
  folder_number: number;
  folder_name: string;
  is_active: boolean;
}
export interface FolderPermission {
  id: number;
  user_id: number;
  folder_number: number;
  folder_name?: string | null;
  project_id?: number | null;
  project_label?: string | null;
  granted_by_name?: string | null;
}
export const folderService = {
  folderDefs: () => apiRequest<FolderDef[]>('/folder-defs'),
  accessibleFolders: (customerId: number) =>
    apiRequest<FolderDef[]>(`/customers/${customerId}/accessible-folders`),
  userPermissions: (userId: number) =>
    apiRequest<FolderPermission[]>(`/users/${userId}/folder-permissions`),
  grant: (userId: number, folderNumber: number, projectId?: number | null) =>
    apiRequest<FolderPermission>(`/users/${userId}/folder-permissions`, {
      method: 'POST',
      body: { folder_number: folderNumber, project_id: projectId ?? null },
    }),
  revoke: (userId: number, permId: number) =>
    apiRequest<void>(`/users/${userId}/folder-permissions/${permId}`, { method: 'DELETE' }),
};

// ── Tasks ──────────────────────────────────────────────────────────────────
export const taskService = {
  list: (params: { status?: string; skip?: number; limit?: number } = {}) =>
    apiRequest<Task[] | SearchPage<Task>>(`/tasks${buildQuery(params as Record<string, unknown>)}`),

  get: (id: number) => apiRequest<Task>(`/tasks/${id}`),

  updateStatus: (id: number, status: string) =>
    apiRequest<Task>(`/tasks/${id}`, { method: 'PUT', body: { status } }),

  create: (data: Record<string, unknown>) =>
    apiRequest<Task>('/tasks', { method: 'POST', body: data }),

  update: (id: number, data: Record<string, unknown>) =>
    apiRequest<Task>(`/tasks/${id}`, { method: 'PUT', body: data }),

  remove: (id: number) => apiRequest<void>(`/tasks/${id}`, { method: 'DELETE' }),

  complete: (id: number) => apiRequest<Task>(`/tasks/${id}/complete`, { method: 'POST' }),
};

// ── Users & permissions (admin) ──────────────────────────────────────────────
export interface AppUser extends BackendUser {}

export const userService = {
  list: () => apiRequest<AppUser[]>('/users'),
  get: (id: number) => apiRequest<AppUser>(`/users/${id}`),
  create: (data: { email: string; full_name: string; password: string; role: string }) =>
    apiRequest<AppUser>('/users', { method: 'POST', body: data }),
  update: (id: number, data: Record<string, unknown>) =>
    apiRequest<AppUser>(`/users/${id}`, { method: 'PUT', body: data }),
  remove: (id: number) => apiRequest<void>(`/users/${id}`, { method: 'DELETE' }),
  activate: (id: number) => apiRequest<AppUser>(`/users/${id}/activate`, { method: 'POST' }),
  deactivate: (id: number) => apiRequest<AppUser>(`/users/${id}/deactivate`, { method: 'POST' }),
  // Returns { user_id, role, defaults, overrides, effective }
  getPermissions: (id: number) =>
    apiRequest<{
      role: string;
      defaults: Record<string, boolean>;
      overrides: Record<string, boolean>;
      effective: Record<string, boolean>;
    }>(`/users/${id}/permissions`),
  setPermissions: (id: number, permissions: Record<string, boolean>) =>
    apiRequest<Record<string, boolean>>(`/users/${id}/permissions`, {
      method: 'PUT',
      body: { permissions },
    }),
};

// ── Master data (systems, plants, vendors, disciplines, tags) ─────────────────
export interface NamedRow {
  id: number;
  name: string;
}
export interface VendorRow {
  id: number;
  vendor_name: string;
  phone?: string | null;
}
export interface DisciplineRow {
  id: number;
  name: string;
}
export interface TagRow {
  id: number;
  tag_no: string;
  tag_name: string;
  is_active: boolean;
}

export const masterService = {
  // Systems
  systems: (search = '') =>
    apiRequest<SearchPage<NamedRow>>(`/deals/systems${buildQuery({ search, skip: 0, limit: 500 })}`),
  createSystem: (name: string) =>
    apiRequest<NamedRow>('/deals/systems', { method: 'POST', body: { name } }),
  updateSystem: (id: number, name: string) =>
    apiRequest<NamedRow>(`/deals/systems/${id}`, { method: 'PUT', body: { name } }),

  // Plants
  plants: (search = '') =>
    apiRequest<SearchPage<{ id: number; name: string; system?: { id: number; name: string } | null }>>(
      `/deals/plants${buildQuery({ search, skip: 0, limit: 500 })}`,
    ),
  createPlant: (data: { name: string; system_id?: number }) =>
    apiRequest<any>('/plants', { method: 'POST', body: data }),
  updatePlant: (id: number, data: { name: string; system_id?: number }) =>
    apiRequest<any>(`/plants/${id}`, { method: 'PUT', body: data }),
  deletePlant: (id: number) => apiRequest<void>(`/plants/${id}`, { method: 'DELETE' }),

  // Vendors
  vendors: (search = '') =>
    apiRequest<VendorRow[] | SearchPage<VendorRow>>(`/vendors${buildQuery({ search, skip: 0, limit: 500 })}`),
  createVendor: (data: { vendor_name: string; phone?: string }) =>
    apiRequest<VendorRow>('/vendors', { method: 'POST', body: data }),
  updateVendor: (id: number, data: { vendor_name: string; phone?: string }) =>
    apiRequest<VendorRow>(`/vendors/${id}`, { method: 'PUT', body: data }),
  deleteVendor: (id: number) => apiRequest<void>(`/vendors/${id}`, { method: 'DELETE' }),

  // Disciplines
  disciplines: () => apiRequest<DisciplineRow[]>('/disciplines'),
  createDiscipline: (name: string) =>
    apiRequest<DisciplineRow>('/disciplines', { method: 'POST', body: { name } }),
  updateDiscipline: (id: number, name: string) =>
    apiRequest<DisciplineRow>(`/disciplines/${id}`, { method: 'PATCH', body: { name } }),
  deleteDiscipline: (id: number) => apiRequest<void>(`/disciplines/${id}`, { method: 'DELETE' }),

  // Tags
  tags: (search = '') =>
    apiRequest<TagRow[] | SearchPage<TagRow>>(`/tag-registry/search${buildQuery({ search, skip: 0, limit: 500 })}`),
  createTag: (data: { tag_no: string; tag_name: string }) =>
    apiRequest<TagRow>('/tag-registry', { method: 'POST', body: data }),
  updateTag: (id: number, data: { tag_no?: string; tag_name?: string }) =>
    apiRequest<TagRow>(`/tag-registry/${id}`, { method: 'PATCH', body: data }),
  deleteTag: (id: number) => apiRequest<void>(`/tag-registry/${id}`, { method: 'DELETE' }),
};

// ── Equipment ────────────────────────────────────────────────────────────────
export const equipmentService = {
  list: (projectId: number) =>
    apiRequest<any[]>(`/equipment${buildQuery({ project_id: projectId, limit: 500 })}`),
  get: (id: number) => apiRequest<any>(`/equipment/${id}`),
  categories: () => apiRequest<{ id: number; code: string; name: string }[]>('/equipment-categories'),
  create: (data: Record<string, unknown>) =>
    apiRequest<any>('/equipment', { method: 'POST', body: data }),
  update: (id: number, data: Record<string, unknown>) =>
    apiRequest<any>(`/equipment/${id}`, { method: 'PUT', body: data }),
  remove: (id: number) => apiRequest<void>(`/equipment/${id}`, { method: 'DELETE' }),

  // Documents
  addDocument: (id: number, doc: { document_type?: string; file_name?: string; file_url?: string }) =>
    apiRequest<any>(`/equipment/${id}/documents`, { method: 'POST', body: doc }),
  deleteDocument: (docId: number) =>
    apiRequest<void>(`/equipment-documents/${docId}`, { method: 'DELETE' }),
};

// ── Production ───────────────────────────────────────────────────────────────
export const productionService = {
  systems: (projectId: number) => apiRequest<any[]>(`/projects/${projectId}/systems`),
  createSystem: (projectId: number, data: { system_name: string; description?: string }) =>
    apiRequest<any>(`/projects/${projectId}/systems`, { method: 'POST', body: { ...data, project_id: projectId } }),
  items: (projectId: number) => apiRequest<any[]>(`/projects/${projectId}/production-items`),
  item: (id: number) => apiRequest<any>(`/production-items/${id}`),
  createItem: (projectId: number, data: Record<string, unknown>) =>
    apiRequest<any>(`/projects/${projectId}/production-items`, { method: 'POST', body: { ...data, project_id: projectId } }),
  projectDetails: (projectId: number) => apiRequest<any>(`/projects/${projectId}/details`),
  stages: () => apiRequest<{ id: number; stage_name: string; display_order: number }[]>('/production-stages'),

  updateStage: (itemId: number, stageId: number, body: { status?: string; completed_at?: string; remarks?: string; assigned_to?: string }) =>
    apiRequest<any>(`/production-items/${itemId}/stages/${stageId}`, { method: 'PUT', body }),

  addDrawing: (itemId: number, body: Record<string, unknown>) =>
    apiRequest<any>(`/production-items/${itemId}/drawings`, { method: 'POST', body }),
  addDispatch: (itemId: number, body: Record<string, unknown>) =>
    apiRequest<any>(`/production-items/${itemId}/dispatches`, { method: 'POST', body }),
  addAttachment: (itemId: number, body: Record<string, unknown>) =>
    apiRequest<any>(`/production-items/${itemId}/attachments`, { method: 'POST', body }),
};

// ── Analytics ────────────────────────────────────────────────────────────────
export const analyticsService = {
  items: () => apiRequest<any>('/analytics/items'),
};

// ── Settings (Invoice / Company config) ─────────────────────────────────────
export const settingsService = {
  getInvoiceSettings: () =>
    apiRequest<GlobalInvoiceSettings>('/invoice-settings'),

  updateInvoiceSettings: (data: Partial<GlobalInvoiceSettings>) =>
    apiRequest<GlobalInvoiceSettings>('/invoice-settings', {
      method: 'PUT',
      body: data,
    }),

  /**
   * Upload a settings image (logo or signature) via FormData.
   * Cannot use the standard apiRequest because it always sets Content-Type to JSON.
   */
  uploadSettingsImage: async (
    field: string,
    imageUri: string,
  ): Promise<{ url: string }> => {
    const token = await getToken();
    const formData = new FormData();
    // React Native's FormData accepts {uri, name, type} as "file"
    const ext = imageUri.split('.').pop()?.toLowerCase() || 'jpg';
    const mime = ext === 'png' ? 'image/png' : ext === 'svg' ? 'image/svg+xml' : 'image/jpeg';
    formData.append('file', {
      uri: imageUri,
      name: `${field}.${ext}`,
      type: mime,
    } as any);
    formData.append('field', field);

    const res = await fetch(`${API_BASE_URL}/upload/settings`, {
      method: 'POST',
      headers: token ? { Authorization: `Bearer ${token}` } : {},
      body: formData,
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.detail || 'Upload failed');
    }
    return res.json();
  },
};

// ── Finance ────────────────────────────────────────────────────────────────
export const financeService = {
  summary: () => apiRequest<FinanceSummary>('/finance/summary'),

  invoices: (params: { status?: string; skip?: number; limit?: number } = {}) =>
    apiRequest<InvoiceWithDetails[] | SearchPage<InvoiceWithDetails>>(
      `/invoices${buildQuery(params as Record<string, unknown>)}`,
    ),

  // No single-invoice GET on the backend — fetch the list and find by id.
  getInvoice: async (id: number): Promise<InvoiceWithDetails | undefined> => {
    const res = await apiRequest<InvoiceWithDetails[] | SearchPage<InvoiceWithDetails>>('/invoices');
    const list = Array.isArray(res) ? res : res.items || [];
    return list.find((i) => i.id === id);
  },

  recordPayment: (
    invoiceId: number,
    body: { amount: number; payment_date?: string; utr_number?: string; payment_mode?: string; remarks?: string },
  ) => apiRequest<any>(`/invoices/${invoiceId}/payments`, { method: 'POST', body }),

  finalize: (invoiceId: number) =>
    apiRequest<InvoiceWithDetails>(`/invoices/${invoiceId}/finalize`, { method: 'POST' }),

  cancel: (invoiceId: number, reason?: string) =>
    apiRequest<InvoiceWithDetails>(`/invoices/${invoiceId}/cancel`, {
      method: 'POST',
      body: reason ? { reason } : {},
    }),

  // ── Invoice CRUD (create/edit/delete drafts) ──
  createInvoice: (projectId: number, data: Record<string, unknown>) =>
    apiRequest<InvoiceWithDetails>(`/projects/${projectId}/invoices`, {
      method: 'POST',
      body: data,
    }),

  updateInvoice: (invoiceId: number, data: Record<string, unknown>) =>
    apiRequest<InvoiceWithDetails>(`/invoices/${invoiceId}`, {
      method: 'PUT',
      body: data,
    }),

  deleteInvoice: (invoiceId: number) =>
    apiRequest<void>(`/invoices/${invoiceId}`, { method: 'DELETE' }),

  // ── Project Commercial (milestones) ──
  getProjectCommercial: (projectId: number) =>
    apiRequest<ProjectCommercial>(`/projects/${projectId}/commercial`),

  saveProjectCommercial: (projectId: number, data: Record<string, unknown>) =>
    apiRequest<ProjectCommercial>(`/projects/${projectId}/commercial`, { method: 'POST', body: data }),

  getProjectInvoices: (projectId: number) =>
    apiRequest<InvoiceWithDetails[]>(`/projects/${projectId}/invoices`),
};

// ── Notifications ─────────────────────────────────────────────────────────
export interface AppNotification {
  id: number;
  user_id: number;
  type: string; // task_assigned | task_updated | task_completed | task_overdue | user_login | user_logout
  title: string;
  message: string;
  is_read: boolean;
  meta: Record<string, unknown> | null;
  created_at: string; // ISO UTC datetime from server
}

export interface NotificationsResponse {
  notifications: AppNotification[];
  unread_count: number;
}

export const notificationService = {
  list: (unreadOnly = false, limit = 40) => {
    const qs = buildQuery({ unread_only: unreadOnly ? 'true' : undefined, limit });
    return apiRequest<NotificationsResponse>(`/notifications${qs}`);
  },

  markRead: (id: number) =>
    apiRequest<void>(`/notifications/${id}/read`, { method: 'PUT' }),

  markAllRead: () =>
    apiRequest<void>('/notifications/read-all', { method: 'PUT' }),

  deleteNotification: (id: number) =>
    apiRequest<void>(`/notifications/${id}`, { method: 'DELETE' }),

  clearRead: () =>
    apiRequest<void>('/notifications', { method: 'DELETE' }),
};
