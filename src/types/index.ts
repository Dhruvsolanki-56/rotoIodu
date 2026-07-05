// Shared types — mirrors the backend response shapes used by the mobile app.

export type BackendUserRole = 'super_admin' | 'admin' | 'staff' | 'sales_person';

export interface BackendUser {
  id: number;
  username: string;
  email: string;
  full_name: string;
  role: BackendUserRole;
  is_active: boolean;
  created_at: string;
  last_login: string | null;
  permissions: Record<string, boolean> | null;
}

export interface LoginResponse {
  access_token: string;
  token_type: string;
  token_expiry?: string;
  user: BackendUser;
}

export interface SearchPage<T> {
  items: T[];
  total: number;
  hasMore: boolean;
}

export interface DealsPaginated<T = Deal> {
  items: T[];
  total: number;
  hasMore?: boolean;
}

export interface Location {
  id: number;
  area: string | null;
  city: string | null;
  state: string | null;
  label?: string;
}

export interface Customer {
  id: number;
  name: string;
  customer_type: string | null;
  phone: string | null;
  email: string | null;
  gst_no?: string | null;
  is_active: boolean;
  location_id?: number | null;
  location?: Location | null;
  deals_count?: number;
  total_won_value?: number;
  locations?: string[];
}

export type DealStatus = 'pending' | 'win' | 'lose';

export interface Deal {
  id: number;
  deal_date: string | null;
  offer_no: number | string;
  capacity: string | null;
  tds: string | null;
  cod: string | null;
  evaporation: string | null;
  remarks: string | null;
  value: number | null;
  status: DealStatus;
  customer_id: number | null;
  plant_id: number | null;
  system_id: number | null;
  location_id: number | null;
  assigned_user_id: number | null;
  created_at: string;
  updated_at?: string | null;
  customer?: Customer;
  plant?: { id: number; name: string; system?: { id: number; name: string } };
  system?: { id: number; name: string };
  location?: Location | null;
  assigned_user?: { id: number; full_name: string; username?: string };
}

export interface DealStats {
  total: number;
  win_count: number;
  win_value: number;
  pending_count: number;
  win_ratio: number;
  this_week_count: number;
  last_week_count: number;
  week_trend: number;
  month_trend: number;
  total_month_trend: number;
}

export interface Project {
  id: number;
  customer_id: number;
  deal_id?: number | null;
  job_no: number;
  project_source?: 'offer' | 'customer' | null;
  created_at?: string;
  updated_at?: string;
  customer?: Customer;
  deal?: Deal;
}

export interface Task {
  id: number;
  title: string;
  description?: string | null;
  status: string;
  priority?: string | null;
  due_date?: string | null;
  assigned_to_user_id?: number | null;
  assigned_to?: { id: number; full_name: string } | null;
  created_by_user_id?: number | null;
  parent_task_id?: number | null;
  created_at: string;
  updated_at?: string | null;
}

export interface InvoiceLineItem {
  id: number;
  description: string;
  hsn_sac?: string;
  quantity: number;
  unit?: string;
  unit_price: number;
  amount: number;
}

export interface InvoicePayment {
  id: number;
  payment_date?: string;
  amount: number;
  utr_number?: string;
  payment_mode?: string;
  remarks?: string;
  recorded_by?: string;
  created_at: string;
}

export interface InvoiceWithDetails {
  id: number;
  project_id: number;
  invoice_number?: string;
  invoice_date?: string;
  status: 'draft' | 'finalized' | 'cancelled';
  subtotal: number;
  gst_rate: number;
  gst_amount: number;
  total_amount: number;
  due_date?: string;
  remarks?: string;
  billing_stage_label?: string;
  amount_paid: number;
  amount_outstanding: number;
  line_items?: InvoiceLineItem[];
  payments?: InvoicePayment[];
  project?: {
    id: number;
    job_no: number;
    customer?: { id: number; name: string };
    deal?: { id: number; offer_no: number | string; customer?: { id: number; name: string } };
  };
}

export interface FinanceSummary {
  total_invoiced: number;
  total_paid: number;
  total_outstanding: number;
  overdue_amount: number;
  overdue_count: number;
  draft_count: number;
  finalized_count: number;
  cancelled_count: number;
  total_invoices: number;
}

// ── Invoice Settings ────────────────────────────────────────────────────────

export interface GlobalInvoiceSettings {
  id: number;
  company_name?: string;
  company_address?: string;
  company_gstin?: string;
  company_pan?: string;
  company_state?: string;
  company_state_code?: string;
  company_email?: string;
  company_phone?: string;
  bank_name?: string;
  bank_account_holder?: string;
  bank_account_number?: string;
  bank_ifsc?: string;
  bank_branch?: string;
  invoice_prefix?: string;
  next_invoice_number?: number;
  default_gst_rate?: number;
  terms_and_conditions?: string;
  logo_url?: string;
  signature_url?: string;
  created_at: string;
  updated_at: string;
}

// ── Project Commercial & Milestones ─────────────────────────────────────────

export interface BillingMilestone {
  id: number;
  commercial_id: number;
  stage_name: string;
  percentage: number;
  amount: number;
  due_days: number;
  display_order: number;
  created_at: string;
}

export interface ProjectCommercial {
  id: number;
  project_id: number;
  po_number?: string;
  po_date?: string;
  po_amount?: number;
  gst_rate?: number;
  currency?: string;
  billing_terms?: string;
  milestones: BillingMilestone[];
  created_at: string;
  updated_at: string;
}

export const ROLE_LABEL: Record<BackendUserRole, string> = {
  super_admin: 'Super Admin',
  admin: 'Admin',
  staff: 'Staff',
  sales_person: 'Sales Person',
};
