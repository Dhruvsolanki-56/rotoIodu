/**
 * In-memory mock backend for DEMO_MODE. Maps every endpoint used by the app to
 * demo data, with working create/update/delete so the UI feels alive — no server.
 */
import * as D from './demoData';

const clone = <T,>(x: T): T => JSON.parse(JSON.stringify(x));

// Mutable session stores (reset on reload)
const store = {
  users: clone(D.USERS) as any[],
  customers: clone(D.CUSTOMERS) as any[],
  deals: clone(D.DEALS) as any[],
  projects: clone(D.PROJECTS) as any[],
  equipment: clone(D.EQUIPMENT) as any[],
  production: clone(D.PRODUCTION_ITEMS) as any[],
  tasks: clone(D.TASKS) as any[],
  invoices: clone(D.INVOICES) as any[],
  vendors: clone(D.VENDORS) as any[],
  disciplines: clone(D.DISCIPLINES) as any[],
  tags: clone(D.TAGS) as any[],
  systems: clone(D.SYSTEMS) as any[],
  plants: clone(D.PLANTS) as any[],
  notifications: clone(D.NOTIFICATIONS) as any[],
  projectSystems: clone(D.PROJECT_SYSTEMS) as Record<number, any[]>,
  commercials: clone(D.COMMERCIALS) as Record<number, any>,
  folderPerms: clone(D.FOLDER_PERMISSIONS) as Record<number, any[]>,
  invoiceSettings: clone(D.INVOICE_SETTINGS) as any,
  procurement: [] as any[],
  dealDocs: {} as Record<number, any[]>,
  customerDocs: {} as Record<number, any[]>,
  projectDocs: {} as Record<number, any[]>,
};

let nextId = 100000;
const genId = () => ++nextId;

function page(items: any[], params: URLSearchParams) {
  const skip = Number(params.get('skip') || 0);
  const limit = Number(params.get('limit') || 50);
  const slice = items.slice(skip, skip + limit);
  return { items: slice, total: items.length, hasMore: skip + slice.length < items.length };
}

function matchAny(values: string[], list?: string[]) {
  if (!list || list.length === 0) return true;
  return values.some((v) => list.includes(v));
}

const delay = (ms: number) => new Promise((r) => setTimeout(r, ms));

export async function mockRequest<T>(endpoint: string, method: string, body: any): Promise<T> {
  await delay(180);
  const [rawPath, qs] = endpoint.split('?');
  const path = rawPath.replace(/\/+$/, '');
  const params = new URLSearchParams(qs || '');
  const m = method.toUpperCase();
  const seg = path.split('/').filter(Boolean); // e.g. ['deals','12','status']

  const res = route(path, seg, m, params, body);
  if (res === undefined) {
    // Unknown endpoint — return an empty-ish shape so the UI doesn't crash.
    console.warn('[demo] unhandled', m, path);
    return ([] as unknown) as T;
  }
  return res as T;
}

function withCustomer(d: any) {
  return { ...d, customer: store.customers.find((c) => c.id === d.customer_id) };
}

function route(path: string, seg: string[], m: string, params: URLSearchParams, body: any): any {
  // ── AUTH ──
  if (path === '/auth/login')
    return { access_token: 'demo-token', token_type: 'bearer', token_expiry: new Date(Date.now() + 30 * 864e5).toISOString(), user: D.DEMO_USER };
  if (path === '/auth/me') return D.DEMO_USER;
  if (path === '/auth/logout') return null;
  if (path === '/auth/request-otp') return { message: 'OTP sent (demo: any 6 digits work)' };
  if (path === '/auth/verify-otp')
    return { access_token: 'demo-token', token_type: 'bearer', token_expiry: new Date(Date.now() + 30 * 864e5).toISOString(), user: D.DEMO_USER };
  if (path === '/auth/forgot-password') return { message: 'Reset code sent (demo)' };
  if (path === '/auth/verify-reset-otp') return { message: 'Password reset (demo)' };
  if (path === '/auth/change-password') return { message: 'Password updated (demo)' };

  // ── DEALS ──
  if (path === '/deals/stats') return D.dealStats();
  if (path === '/deals/filter-options') return D.filterOptions();
  if (path === '/deals/next-offer-number') return { next_offer_no: `RTC/2025/${1300 + store.deals.length}` };
  if (path === '/deals/plants') {
    let list = store.plants;
    const s = params.get('search')?.toLowerCase();
    if (s) list = list.filter((p) => p.name.toLowerCase().includes(s));
    const sysId = params.get('system_id');
    if (sysId) list = list.filter((p) => String(p.system_id) === sysId);
    return page(list, params);
  }
  if (path === '/deals/systems') {
    if (m === 'POST') {
      const sysNew = { id: genId(), name: body.name };
      store.systems.push(sysNew);
      return sysNew;
    }
    let list = store.systems;
    const s = params.get('search')?.toLowerCase();
    if (s) list = list.filter((x) => x.name.toLowerCase().includes(s));
    return page(list, params);
  }
  if (seg[0] === 'deals' && seg[1] === 'systems' && seg[2] && m === 'PUT') {
    const sy = store.systems.find((x) => x.id === Number(seg[2]));
    if (sy) sy.name = body.name;
    return sy;
  }
  if (seg[0] === 'deals' && seg[1] === 'offer' && seg[2]) {
    return store.deals.find((d) => String(d.offer_no) === decodeURIComponent(seg[2]));
  }
  if (path === '/deals' && m === 'GET') {
    let list = store.deals.slice();
    const s = params.get('search')?.toLowerCase();
    if (s) list = list.filter((d) => `${d.offer_no} ${d.customer?.name} ${d.plant?.name}`.toLowerCase().includes(s));
    const statuses = params.getAll('status');
    if (statuses.length) list = list.filter((d) => statuses.includes(d.status));
    const custId = params.get('customer_id');
    if (custId) list = list.filter((d) => String(d.customer_id) === custId);
    if (!matchAny([], [])) {} // noop
    const ct = params.getAll('customer_type');
    if (ct.length) list = list.filter((d) => matchAny([d.customer?.customer_type].filter(Boolean), ct));
    const sp = params.getAll('salesperson_name');
    if (sp.length) list = list.filter((d) => matchAny([d.assigned_user?.full_name].filter(Boolean), sp));
    const pl = params.getAll('plant_name');
    if (pl.length) list = list.filter((d) => matchAny([d.plant?.name].filter(Boolean), pl));
    const loc = params.getAll('location_name');
    if (loc.length) list = list.filter((d) => matchAny([d.location?.area, d.location?.city, d.location?.state].filter(Boolean), loc));
    return page(list, params);
  }
  if (path === '/deals' && m === 'POST') {
    const cust = store.customers.find((c) => c.id === Number(body.customer_id));
    const plant = store.plants.find((p) => p.id === Number(body.plant_id));
    const user = store.users.find((u) => u.id === Number(body.assigned_user_id));
    const d = {
      id: genId(),
      offer_no: `RTC/2025/${1300 + store.deals.length}`,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
      ...body,
      customer: cust,
      plant: plant ? { id: plant.id, name: plant.name, system: plant.system } : undefined,
      system: store.systems.find((s) => s.id === Number(body.system_id)),
      assigned_user: user ? { id: user.id, full_name: user.full_name, username: user.username } : undefined,
      location: cust?.location,
    };
    store.deals.unshift(d);
    return d;
  }
  if (seg[0] === 'deals' && seg[1] && seg[2] === 'status') {
    const d = store.deals.find((x) => x.id === Number(seg[1]));
    if (d) d.status = body.status;
    return d;
  }
  if (seg[0] === 'deals' && seg[1] && seg[2] === 'revise' && m === 'POST') {
    const d = store.deals.find((x) => x.id === Number(seg[1]));
    return d;
  }
  if (seg[0] === 'deals' && seg[1] && seg[2] === 'documents') {
    const id = Number(seg[1]);
    store.dealDocs[id] = store.dealDocs[id] || [];
    if (m === 'POST') {
      const doc = { id: genId(), deal_id: id, uploaded_at: new Date().toISOString(), ...body };
      store.dealDocs[id].push(doc);
      return doc;
    }
    if (m === 'DELETE') { store.dealDocs[id] = store.dealDocs[id].filter((x) => x.id !== Number(seg[3])); return null; }
    return store.dealDocs[id];
  }
  if (seg[0] === 'deals' && seg[1] && !seg[2]) {
    const id = Number(seg[1]);
    const idx = store.deals.findIndex((x) => x.id === id);
    if (m === 'GET') return store.deals[idx];
    if (m === 'PUT') { store.deals[idx] = { ...store.deals[idx], ...body, customer: store.customers.find((c) => c.id === Number(body.customer_id)) || store.deals[idx].customer }; return store.deals[idx]; }
    if (m === 'DELETE') { store.deals.splice(idx, 1); return null; }
  }

  // ── LOCATIONS ──
  if (path === '/locations') {
    let list = D.LOCATIONS as any[];
    const s = params.get('search')?.toLowerCase();
    if (s) list = list.filter((l) => l.label.toLowerCase().includes(s));
    return page(list, params);
  }

  // ── CUSTOMERS ──
  if (path === '/customers/types') return D.CUSTOMER_TYPES;
  if (path === '/customers/lookup') {
    let list = store.customers;
    const s = params.get('search')?.toLowerCase();
    if (s) list = list.filter((c) => c.name.toLowerCase().includes(s));
    return page(list.map((c) => ({ id: c.id, name: c.name, customer_type: c.customer_type, phone: c.phone, email: c.email })), params);
  }
  if (path === '/customers' && m === 'GET') {
    let list = store.customers.slice();
    const s = params.get('search')?.toLowerCase();
    if (s) list = list.filter((c) => c.name.toLowerCase().includes(s));
    const ct = params.getAll('customer_type');
    if (ct.length) list = list.filter((c) => ct.includes(c.customer_type));
    return page(list, params);
  }
  if (path === '/customers' && m === 'POST') {
    const c = { id: genId(), is_active: true, deals_count: 0, total_won_value: 0, ...body, location: body.city ? { id: genId(), area: body.area, city: body.city, state: body.state, label: [body.area, body.city, body.state].filter(Boolean).join(', ') } : null, locations: body.city ? [[body.area, body.city, body.state].filter(Boolean).join(', ')] : [] };
    store.customers.unshift(c);
    return c;
  }
  if (seg[0] === 'customers' && seg[1] && seg[2] === 'projects') {
    return store.projects.filter((p) => p.customer_id === Number(seg[1]));
  }
  if (seg[0] === 'customers' && seg[1] && seg[2] === 'documents') {
    const id = Number(seg[1]);
    store.customerDocs[id] = store.customerDocs[id] || [];
    if (m === 'POST') { const doc = { id: genId(), customer_id: id, created_at: new Date().toISOString(), ...body }; store.customerDocs[id].push(doc); return doc; }
    return store.customerDocs[id];
  }
  if (seg[0] === 'customers' && seg[1] && seg[2] === 'accessible-folders') return D.FOLDER_DEFS;
  if (seg[0] === 'customers' && seg[1] && !seg[2]) {
    const id = Number(seg[1]);
    const idx = store.customers.findIndex((x) => x.id === id);
    if (m === 'GET') return store.customers[idx];
    if (m === 'PUT') { store.customers[idx] = { ...store.customers[idx], ...body }; return store.customers[idx]; }
    if (m === 'DELETE') { store.customers.splice(idx, 1); return null; }
  }
  if (seg[0] === 'customer-documents' && seg[1]) return null;

  // ── PROJECTS ──
  if (path === '/projects' && m === 'GET') {
    let list = store.projects.slice();
    const custId = params.get('customer_id');
    if (custId) list = list.filter((p) => String(p.customer_id) === custId);
    return list;
  }
  if (path === '/projects' && m === 'POST') {
    const cust = store.customers.find((c) => c.id === Number(body.customer_id));
    const p = { id: genId(), created_at: new Date().toISOString(), updated_at: new Date().toISOString(), project_source: body.deal_id ? 'offer' : 'customer', ...body, customer: cust, deal: body.deal_id ? store.deals.find((d) => d.id === Number(body.deal_id)) : null };
    store.projects.unshift(p);
    store.projectSystems[p.id] = [];
    return p;
  }
  if (seg[0] === 'projects' && seg[1] && seg[2] === 'link-deal') {
    const p = store.projects.find((x) => x.id === Number(seg[1]));
    if (p) { p.deal_id = body.deal_id; p.deal = store.deals.find((d) => d.id === Number(body.deal_id)); }
    return p;
  }
  if (seg[0] === 'projects' && seg[1] && seg[2] === 'systems') {
    const id = Number(seg[1]);
    store.projectSystems[id] = store.projectSystems[id] || [];
    if (m === 'POST') { const sy = { id: genId(), project_id: id, system_name: body.system_name, is_active: true, created_at: new Date().toISOString() }; store.projectSystems[id].push(sy); return sy; }
    return store.projectSystems[id];
  }
  if (seg[0] === 'projects' && seg[1] && seg[2] === 'production-items') {
    const id = Number(seg[1]);
    if (m === 'POST') {
      const tag = store.tags.find((t) => t.id === Number(body.tag_registry_id));
      const item = { id: genId(), project_id: id, created_at: new Date().toISOString(), updated_at: new Date().toISOString(), status: 'In Progress', progress: D.PRODUCTION_STAGES.map((st, si) => ({ id: genId(), production_item_id: 0, stage_id: st.id, stage: st, status: 'Pending' })), drawings: [], dispatches: [], attachments: [], activity_logs: [{ id: genId(), activity_type: 'item_created', activity_message: 'Item created', created_by: 'You', created_at: new Date().toISOString() }], ...body, tag_registry: tag };
      store.production.unshift(item);
      return item;
    }
    return store.production.filter((x) => x.project_id === id);
  }
  if (seg[0] === 'projects' && seg[1] && seg[2] === 'documents') {
    const id = Number(seg[1]);
    store.projectDocs[id] = store.projectDocs[id] || [];
    if (m === 'POST') { const doc = { id: genId(), project_id: id, uploaded_at: new Date().toISOString(), ...body }; store.projectDocs[id].push(doc); return doc; }
    return store.projectDocs[id];
  }
  if (seg[0] === 'projects' && seg[1] && seg[2] === 'commercial') {
    const id = Number(seg[1]);
    if (m === 'POST') { store.commercials[id] = { id, project_id: id, created_at: new Date().toISOString(), updated_at: new Date().toISOString(), ...body, milestones: (body.milestones || []).map((ms: any, k: number) => ({ id: genId(), commercial_id: id, created_at: new Date().toISOString(), ...ms })) }; return store.commercials[id]; }
    return store.commercials[id];
  }
  if (seg[0] === 'projects' && seg[1] && seg[2] === 'invoices') {
    return store.invoices.filter((iv) => iv.project_id === Number(seg[1]));
  }
  if (seg[0] === 'projects' && seg[1] && !seg[2]) {
    const id = Number(seg[1]);
    const idx = store.projects.findIndex((x) => x.id === id);
    if (m === 'GET') return store.projects[idx];
    if (m === 'PUT') { store.projects[idx] = { ...store.projects[idx], ...body }; return store.projects[idx]; }
    if (m === 'DELETE') { store.projects.splice(idx, 1); return null; }
  }

  // ── PRODUCTION ──
  if (path === '/production-stages') return D.PRODUCTION_STAGES.map((s) => ({ id: s.id, stage_name: s.stage_name, display_order: s.display_order }));
  if (seg[0] === 'production-items' && seg[1] && seg[2] === 'stages' && seg[3]) {
    const item = store.production.find((x) => x.id === Number(seg[1]));
    if (item) { const pr = item.progress.find((p: any) => p.stage_id === Number(seg[3])); if (pr) Object.assign(pr, body); }
    return item;
  }
  if (seg[0] === 'production-items' && seg[1] && seg[2] === 'drawings' && m === 'POST') {
    const item = store.production.find((x) => x.id === Number(seg[1]));
    const drw = { id: genId(), production_item_id: item?.id, created_at: new Date().toISOString(), ...body };
    item?.drawings.push(drw);
    return drw;
  }
  if (seg[0] === 'production-items' && seg[1] && seg[2] === 'dispatches' && m === 'POST') {
    const item = store.production.find((x) => x.id === Number(seg[1]));
    const dp = { id: genId(), production_item_id: item?.id, created_at: new Date().toISOString(), ...body };
    item?.dispatches.push(dp);
    return dp;
  }
  if (seg[0] === 'production-items' && seg[1] && seg[2] === 'attachments' && m === 'POST') {
    const item = store.production.find((x) => x.id === Number(seg[1]));
    const at = { id: genId(), production_item_id: item?.id, created_at: new Date().toISOString(), ...body };
    item?.attachments.push(at);
    return at;
  }
  if (seg[0] === 'production-items' && seg[1] && !seg[2]) {
    return store.production.find((x) => x.id === Number(seg[1]));
  }

  // ── EQUIPMENT ──
  if (path === '/equipment-categories') return D.EQUIPMENT_CATEGORIES;
  if (path === '/equipment' && m === 'GET') {
    const pid = params.get('project_id');
    return store.equipment.filter((e) => !pid || String(e.project_id) === pid);
  }
  if (path === '/equipment' && m === 'POST') {
    const cat = D.EQUIPMENT_CATEGORIES.find((c) => c.id === Number(body.equipment_category_id));
    const e = { id: genId(), created_at: new Date().toISOString(), updated_at: new Date().toISOString(), is_active: true, documents: [], activity_logs: [{ id: genId(), activity_type: 'created', activity_message: `Equipment initialized under ${cat?.name}`, created_by: 'You', created_at: new Date().toISOString() }], ...body, equipment_category: cat, tag_registry: store.tags.find((t) => t.id === Number(body.tag_registry_id)), discipline: store.disciplines.find((d) => d.id === Number(body.discipline_id)), vendor: store.vendors.find((v) => v.id === Number(body.vendor_id)) };
    store.equipment.unshift(e);
    return e;
  }
  if (seg[0] === 'equipment' && seg[1] && seg[2] === 'documents' && m === 'POST') {
    const e = store.equipment.find((x) => x.id === Number(seg[1]));
    const doc = { id: genId(), equipment_id: e?.id, uploaded_at: new Date().toISOString(), ...body };
    e?.documents.push(doc);
    return doc;
  }
  if (seg[0] === 'equipment-documents' && seg[1]) return null;
  if (seg[0] === 'equipment' && seg[1] && !seg[2]) {
    const id = Number(seg[1]);
    const idx = store.equipment.findIndex((x) => x.id === id);
    if (m === 'GET') return store.equipment[idx];
    if (m === 'PUT') { store.equipment[idx] = { ...store.equipment[idx], ...body }; return store.equipment[idx]; }
    if (m === 'DELETE') { store.equipment.splice(idx, 1); return null; }
  }

  // ── PROCUREMENT ──
  if (path === '/procurement' && m === 'GET') return store.procurement.filter((p) => String(p.equipment_id) === params.get('equipment_id'));
  if (path === '/procurement' && m === 'POST') { const p = { id: genId(), total_price: (body.unit_price || 0) * (body.quantity || 1), ...body, vendor: store.vendors.find((v) => v.id === Number(body.vendor_id)) }; store.procurement.push(p); return p; }
  if (seg[0] === 'procurement' && seg[1]) {
    const id = Number(seg[1]);
    const idx = store.procurement.findIndex((x) => x.id === id);
    if (m === 'PUT') { store.procurement[idx] = { ...store.procurement[idx], ...body, total_price: (body.unit_price || 0) * (body.quantity || 1), vendor: store.vendors.find((v) => v.id === Number(body.vendor_id)) }; return store.procurement[idx]; }
    if (m === 'DELETE') { store.procurement.splice(idx, 1); return null; }
  }

  // ── TASKS ──
  if (path === '/tasks' && m === 'GET') {
    let list = store.tasks.slice();
    const st = params.get('status');
    if (st) list = list.filter((t) => t.status === st);
    return list;
  }
  if (path === '/tasks' && m === 'POST') { const t = { id: genId(), status: 'pending', created_at: new Date().toISOString(), ...body, assigned_to: store.users.find((u) => u.id === Number(body.assigned_to_id)) ? { id: Number(body.assigned_to_id), full_name: store.users.find((u) => u.id === Number(body.assigned_to_id))?.full_name } : null }; store.tasks.unshift(t); return t; }
  if (seg[0] === 'tasks' && seg[1] && seg[2] === 'complete') { const t = store.tasks.find((x) => x.id === Number(seg[1])); if (t) t.status = 'completed'; return t; }
  if (seg[0] === 'tasks' && seg[1] && !seg[2]) {
    const id = Number(seg[1]);
    const idx = store.tasks.findIndex((x) => x.id === id);
    if (m === 'GET') return store.tasks[idx];
    if (m === 'PUT') { store.tasks[idx] = { ...store.tasks[idx], ...body, assigned_to: body.assigned_to_id ? { id: Number(body.assigned_to_id), full_name: store.users.find((u) => u.id === Number(body.assigned_to_id))?.full_name } : store.tasks[idx].assigned_to }; return store.tasks[idx]; }
    if (m === 'DELETE') { store.tasks.splice(idx, 1); return null; }
  }

  // ── USERS ──
  if (path === '/users' && m === 'GET') return store.users;
  if (path === '/users' && m === 'POST') { const u = { id: genId(), is_active: true, created_at: new Date().toISOString(), last_login: null, permissions: null, username: body.email?.split('@')[0], ...body }; store.users.push(u); return u; }
  if (seg[0] === 'users' && seg[1] && seg[2] === 'activate') { const u = store.users.find((x) => x.id === Number(seg[1])); if (u) u.is_active = true; return u; }
  if (seg[0] === 'users' && seg[1] && seg[2] === 'deactivate') { const u = store.users.find((x) => x.id === Number(seg[1])); if (u) u.is_active = false; return u; }
  if (seg[0] === 'users' && seg[1] && seg[2] === 'permissions') {
    const id = Number(seg[1]);
    const u = store.users.find((x) => x.id === id);
    if (m === 'PUT') { if (u) u.permissions = body.permissions; return { user_id: id, role: u?.role, effective: body.permissions }; }
    const effective: Record<string, boolean> = {};
    ['view_deals', 'manage_deals', 'view_customers', 'manage_customers', 'view_projects', 'manage_projects', 'view_production', 'manage_production', 'view_equipment', 'manage_equipment', 'view_finance', 'manage_invoices', 'record_payments', 'view_reports', 'view_tasks', 'manage_tasks', 'view_items_analytics'].forEach((k) => (effective[k] = u?.role !== 'sales_person'));
    return { user_id: id, role: u?.role, defaults: effective, overrides: u?.permissions || {}, effective: { ...effective, ...(u?.permissions || {}) } };
  }
  if (seg[0] === 'users' && seg[1] && seg[2] === 'folder-permissions') {
    const id = Number(seg[1]);
    store.folderPerms[id] = store.folderPerms[id] || [];
    if (seg[3] && m === 'DELETE') { store.folderPerms[id] = store.folderPerms[id].filter((p) => p.id !== Number(seg[3])); return null; }
    if (m === 'POST') { const def = D.FOLDER_DEFS.find((f) => f.folder_number === Number(body.folder_number)); const perm = { id: genId(), user_id: id, folder_number: body.folder_number, folder_name: def?.folder_name, project_id: body.project_id ?? null, granted_by_name: D.DEMO_USER.full_name }; store.folderPerms[id].push(perm); return perm; }
    return store.folderPerms[id];
  }
  if (seg[0] === 'users' && seg[1] && !seg[2]) {
    const id = Number(seg[1]);
    const idx = store.users.findIndex((x) => x.id === id);
    if (m === 'GET') return store.users[idx];
    if (m === 'PUT') { store.users[idx] = { ...store.users[idx], ...body }; return store.users[idx]; }
    if (m === 'DELETE') { store.users.splice(idx, 1); return null; }
  }

  // ── MASTER DATA ──
  if (path === '/vendors' && m === 'GET') return store.vendors;
  if (path === '/vendors' && m === 'POST') { const v = { id: genId(), ...body }; store.vendors.push(v); return v; }
  if (seg[0] === 'vendors' && seg[1]) { const idx = store.vendors.findIndex((x) => x.id === Number(seg[1])); if (m === 'PUT') { store.vendors[idx] = { ...store.vendors[idx], ...body }; return store.vendors[idx]; } if (m === 'DELETE') { store.vendors.splice(idx, 1); return null; } }
  if (path === '/disciplines' && m === 'GET') return store.disciplines;
  if (path === '/disciplines' && m === 'POST') { const d = { id: genId(), ...body }; store.disciplines.push(d); return d; }
  if (seg[0] === 'disciplines' && seg[1]) { const idx = store.disciplines.findIndex((x) => x.id === Number(seg[1])); if (m === 'PATCH') { store.disciplines[idx] = { ...store.disciplines[idx], ...body }; return store.disciplines[idx]; } if (m === 'DELETE') { store.disciplines.splice(idx, 1); return null; } }
  if (path === '/tag-registry/search') { let list = store.tags; const s = params.get('search')?.toLowerCase(); if (s) list = list.filter((t) => `${t.tag_no} ${t.tag_name}`.toLowerCase().includes(s)); return list; }
  if (path === '/tag-registry' && m === 'POST') { const t = { id: genId(), is_active: true, ...body }; store.tags.push(t); return t; }
  if (seg[0] === 'tag-registry' && seg[1]) { const idx = store.tags.findIndex((x) => x.id === Number(seg[1])); if (m === 'PATCH') { store.tags[idx] = { ...store.tags[idx], ...body }; return store.tags[idx]; } if (m === 'DELETE') { store.tags.splice(idx, 1); return null; } }
  if (path === '/plants' && m === 'POST') { const p = { id: genId(), ...body, system: store.systems.find((s) => s.id === Number(body.system_id)) }; store.plants.push(p); return p; }
  if (seg[0] === 'plants' && seg[1]) { const idx = store.plants.findIndex((x) => x.id === Number(seg[1])); if (m === 'PUT') { store.plants[idx] = { ...store.plants[idx], ...body }; return store.plants[idx]; } if (m === 'DELETE') { store.plants.splice(idx, 1); return null; } }

  // ── FINANCE ──
  if (path === '/finance/summary') return D.financeSummary();
  if (path === '/invoices' && m === 'GET') { const st = params.get('status'); return store.invoices.filter((iv) => !st || iv.status === st); }
  if (seg[0] === 'invoices' && seg[1] && seg[2] === 'finalize') { const iv = store.invoices.find((x) => x.id === Number(seg[1])); if (iv) { iv.status = 'finalized'; iv.invoice_number = iv.invoice_number || `RT/INV/2025/${200 + iv.id}`; } return iv; }
  if (seg[0] === 'invoices' && seg[1] && seg[2] === 'cancel') { const iv = store.invoices.find((x) => x.id === Number(seg[1])); if (iv) iv.status = 'cancelled'; return iv; }
  if (seg[0] === 'invoices' && seg[1] && seg[2] === 'payments' && m === 'POST') {
    const iv = store.invoices.find((x) => x.id === Number(seg[1]));
    const pay = { id: genId(), created_at: new Date().toISOString(), recorded_by: D.DEMO_USER.full_name, ...body };
    if (iv) { iv.payments.push(pay); iv.amount_paid += Number(body.amount || 0); iv.amount_outstanding = Math.max(0, iv.total_amount - iv.amount_paid); }
    return pay;
  }
  if (seg[0] === 'projects' && seg[1] && seg[2] === 'invoices' && m === 'POST') {
    const proj = store.projects.find((p) => p.id === Number(seg[1]));
    const subtotal = (body.line_items || []).reduce((s: number, li: any) => s + (li.amount || 0), 0) || 500000;
    const gst = Math.round(subtotal * ((body.gst_rate || 18) / 100));
    const iv = { id: genId(), project_id: proj?.id, status: 'draft', subtotal, gst_rate: body.gst_rate || 18, gst_amount: gst, total_amount: subtotal + gst, amount_paid: 0, amount_outstanding: subtotal + gst, line_items: body.line_items || [], payments: [], invoice_date: new Date().toISOString().slice(0, 10), ...body, project: { id: proj?.id, job_no: proj?.job_no, customer: proj?.customer } };
    store.invoices.unshift(iv);
    return iv;
  }
  if (seg[0] === 'invoices' && seg[1] && !seg[2]) {
    const idx = store.invoices.findIndex((x) => x.id === Number(seg[1]));
    if (m === 'PUT') { store.invoices[idx] = { ...store.invoices[idx], ...body }; return store.invoices[idx]; }
    if (m === 'DELETE') { store.invoices.splice(idx, 1); return null; }
    return store.invoices[idx];
  }
  if (path === '/invoice-settings') { if (m === 'PUT') { store.invoiceSettings = { ...store.invoiceSettings, ...body }; } return store.invoiceSettings; }

  // ── ANALYTICS / NOTIFICATIONS / FOLDERS / UPLOAD ──
  if (path === '/analytics/items') return D.itemAnalytics();
  if (path === '/notifications' && m === 'GET') { const unread = store.notifications.filter((n) => !n.is_read).length; return { notifications: store.notifications, unread_count: unread }; }
  if (path === '/notifications' && m === 'DELETE') { store.notifications = store.notifications.filter((n) => !n.is_read); return null; }
  if (path === '/notifications/read-all') { store.notifications.forEach((n) => (n.is_read = true)); return null; }
  if (seg[0] === 'notifications' && seg[1] === 'read-all') { store.notifications.forEach((n) => (n.is_read = true)); return null; }
  if (seg[0] === 'notifications' && seg[1] && seg[2] === 'read') { const n = store.notifications.find((x) => x.id === Number(seg[1])); if (n) n.is_read = true; return null; }
  if (seg[0] === 'notifications' && seg[1] && m === 'DELETE') { store.notifications = store.notifications.filter((n) => n.id !== Number(seg[1])); return null; }
  if (path === '/folder-defs') return D.FOLDER_DEFS;
  if (path === '/upload' || path === '/upload/settings') return { url: `/demo/uploads/file_${genId()}.pdf`, file_name: 'demo-file.pdf', size: 123456 };

  return undefined;
}
