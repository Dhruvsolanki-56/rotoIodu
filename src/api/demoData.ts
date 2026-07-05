/**
 * Rich demo dataset — powers the app in DEMO_MODE with no backend.
 * Everything is generated to look realistic (ZLD / evaporation domain).
 */

const daysAgo = (n: number) => {
  const d = new Date();
  d.setDate(d.getDate() - n);
  return d.toISOString();
};
const dateAgo = (n: number) => daysAgo(n).slice(0, 10);
const pick = <T,>(arr: T[], i: number) => arr[i % arr.length];

// ── Master data ──────────────────────────────────────────────────────────────
export const SYSTEMS = [
  'MEE', 'MVR', 'ATFD', 'MEE+ATFD', 'MVR+ATFD', 'Stripper', 'RO', 'ETP', 'UF+RO',
  'Spray Dryer', 'Cooling Tower', 'Batch Evaporator', 'HAG', 'STP',
].map((name, i) => ({ id: i + 1, name }));

export const PLANTS = [
  '10 KLD MEE', '25 KLD MVR', '50 KLD MEE+ATFD', '100 KLD MVR', '15 M2 ATFD',
  '5 KLD MEE', '200 KLD MEE', '30 KLD Stripper', '75 KLD MVR', '12 M2 ATFD',
  '150 KLD MEE+ATFD', '40 KLD MVR', '20 KLD Spray Dryer', '60 KLD ETP+RO',
].map((name, i) => ({ id: i + 1, name, system_id: (i % SYSTEMS.length) + 1, system: SYSTEMS[i % SYSTEMS.length] }));

export const VENDORS = [
  'Grundfos Pumps', 'Kirloskar Brothers', 'ABB India', 'Siemens Ltd',
  'Alfa Laval', 'Thermax', 'Ion Exchange', 'Forbes Marshall', 'CRI Pumps',
  'Danfoss Industries',
].map((vendor_name, i) => ({ id: i + 1, vendor_name, phone: `+91 98${(210000000 + i * 111111).toString().slice(0, 8)}` }));

export const DISCIPLINES = [
  'Mechanical', 'Electrical', 'Instrumentation', 'Piping', 'Civil', 'Process',
].map((name, i) => ({ id: i + 1, name }));

export const TAGS = Array.from({ length: 24 }, (_, i) => ({
  id: i + 1,
  tag_no: `TAG-${String(i + 1).padStart(3, '0')}`,
  tag_name: pick(['Feed Pump', 'Circulation Pump', 'Vapour Compressor', 'Heat Exchanger', 'Condenser', 'Control Panel', 'Flow Meter', 'Pressure Transmitter'], i),
  is_active: true,
}));

export const CUSTOMER_TYPES = [
  'Pharmaceutical', 'Textile', 'Chemical', 'Distillery', 'Dairy', 'Automobile',
  'Paper & Pulp', 'Food Processing', 'Electroplating', 'Tannery',
];

export const LOCATIONS = [
  { area: 'MIDC', city: 'Pune', state: 'Maharashtra' },
  { area: 'GIDC', city: 'Ahmedabad', state: 'Gujarat' },
  { area: 'Sipcot', city: 'Chennai', state: 'Tamil Nadu' },
  { area: 'Baddi', city: 'Solan', state: 'Himachal Pradesh' },
  { area: 'Peenya', city: 'Bengaluru', state: 'Karnataka' },
  { area: 'Naroda', city: 'Ahmedabad', state: 'Gujarat' },
  { area: 'Ranipet', city: 'Vellore', state: 'Tamil Nadu' },
  { area: 'Bhiwadi', city: 'Alwar', state: 'Rajasthan' },
].map((l, i) => ({ id: i + 1, ...l, label: `${l.area}, ${l.city}, ${l.state}` }));

export const EQUIPMENT_CATEGORIES = [
  ['PUMP', 'Pump'], ['MOTOR', 'Motor'], ['MVR', 'MVR'], ['VFD', 'VFD'],
  ['COOLING_TOWER', 'Cooling Tower'], ['BLOWER', 'Blower'], ['FLOW_METER', 'Flow Meter'],
  ['CONTROL_VALVE', 'Control Valve'], ['CONTROL_PANEL', 'Control Panel'],
  ['PRESSURE_TRANSMITTER', 'Pressure Transmitter'],
].map(([code, name], i) => ({ id: i + 1, code, name, is_active: true }));

export const PRODUCTION_STAGES = [
  'Design', 'Material Procurement', 'Fabrication', 'Assembly', 'Testing', 'Dispatch',
].map((stage_name, i) => ({ id: i + 1, stage_name, display_order: i }));

// ── Users ────────────────────────────────────────────────────────────────────
const USER_NAMES = [
  ['Ashwin Solanki', 'ashwin', 'super_admin'],
  ['Priya Nair', 'priya', 'admin'],
  ['Rahul Mehta', 'rahul', 'staff'],
  ['Sneha Iyer', 'sneha', 'sales_person'],
  ['Vikram Singh', 'vikram', 'sales_person'],
  ['Anjali Rao', 'anjali', 'sales_person'],
  ['Karan Patel', 'karan', 'staff'],
  ['Divya Menon', 'divya', 'sales_person'],
];
export const USERS = USER_NAMES.map(([full_name, username, role], i) => ({
  id: i + 1,
  username,
  email: `${username}@rototech.in`,
  full_name,
  role,
  is_active: i !== 6,
  created_at: daysAgo(400 - i * 20),
  last_login: daysAgo(i),
  permissions: null,
}));

export const DEMO_USER = USERS[0];

// ── Customers ────────────────────────────────────────────────────────────────
const COMPANY_PREFIX = ['Aarti', 'Sun', 'Cipla', 'Meghmani', 'Grasim', 'Arvind', 'Deepak', 'Gujarat', 'Alkyl', 'Vardhman', 'Balaji', 'Shakti', 'Nectar', 'Divine', 'Orient', 'Sterling', 'Kohinoor', 'Nova', 'Pinnacle', 'Everest', 'Ganesh', 'Laxmi', 'Surya', 'Ocean'];
const COMPANY_SUFFIX = ['Industries', 'Pharma', 'Chemicals', 'Textiles', 'Labs', 'Organics', 'Processors', 'Enterprises'];

export const CUSTOMERS = Array.from({ length: 24 }, (_, i) => {
  const loc = LOCATIONS[i % LOCATIONS.length];
  return {
    id: i + 1,
    name: `${COMPANY_PREFIX[i]} ${pick(COMPANY_SUFFIX, i)}`,
    customer_type: pick(CUSTOMER_TYPES, i),
    phone: `+91 90${(400000000 + i * 1234567).toString().slice(0, 8)}`,
    email: `contact@${COMPANY_PREFIX[i].toLowerCase()}.com`,
    gst_no: `27ABCDE${1000 + i}F1Z${i % 9}`,
    is_active: true,
    location_id: loc.id,
    location: loc,
    locations: [loc.label],
    deals_count: 2 + (i % 5),
    total_won_value: (i % 4 === 0 ? 0 : (i * 1750000 + 3200000)),
  };
});

// ── Deals ────────────────────────────────────────────────────────────────────
const STATUSES = ['win', 'pending', 'lose'] as const;
export const DEALS = Array.from({ length: 42 }, (_, i) => {
  const cust = CUSTOMERS[i % CUSTOMERS.length];
  const plant = PLANTS[i % PLANTS.length];
  const user = USERS[3 + (i % 5)];
  const status = i % 7 === 0 ? 'lose' : i % 2 === 0 ? 'win' : 'pending';
  return {
    id: i + 1,
    offer_no: `RTC/${2024 + (i % 2)}/${(1200 + i)}`,
    deal_date: dateAgo(i * 7 + 3),
    capacity: pick(['10 KLD', '25 KLD', '50 KLD', '100 KLD', '15 M2', '200 KLD'], i),
    tds: `${25 + (i % 6) * 5}%`,
    cod: `${8 + (i % 5)}%`,
    evaporation: `${(2 + (i % 4)) * 500} kg/hr`,
    remarks: i % 3 === 0 ? 'Client requested revised BOQ with SS316 MOC.' : null,
    value: status === 'lose' ? (i * 800000 + 1500000) : (i * 1450000 + 2500000),
    status,
    customer_id: cust.id,
    plant_id: plant.id,
    system_id: plant.system_id,
    location_id: cust.location_id,
    assigned_user_id: user.id,
    created_at: daysAgo(i * 7 + 3),
    updated_at: daysAgo(i),
    customer: cust,
    plant: { id: plant.id, name: plant.name, system: plant.system },
    system: plant.system,
    location: cust.location,
    assigned_user: { id: user.id, full_name: user.full_name, username: user.username },
  };
});

// ── Projects ─────────────────────────────────────────────────────────────────
export const PROJECTS = Array.from({ length: 12 }, (_, i) => {
  const wonDeal = DEALS.filter((d) => d.status === 'win')[i] || DEALS[i];
  const cust = CUSTOMERS[i % CUSTOMERS.length];
  return {
    id: i + 1,
    customer_id: cust.id,
    deal_id: i % 4 === 3 ? null : wonDeal.id,
    job_no: 1000 + i,
    project_source: i % 4 === 3 ? 'customer' : 'offer',
    created_at: daysAgo(i * 12 + 5),
    updated_at: daysAgo(i * 2),
    customer: cust,
    deal: i % 4 === 3 ? null : { id: wonDeal.id, offer_no: wonDeal.offer_no, value: wonDeal.value, status: wonDeal.status, customer: cust },
  };
});

export const PROJECT_SYSTEMS: Record<number, any[]> = {};
PROJECTS.forEach((p) => {
  PROJECT_SYSTEMS[p.id] = Array.from({ length: 2 + (p.id % 2) }, (_, k) => ({
    id: p.id * 10 + k,
    project_id: p.id,
    system_name: pick(SYSTEMS, p.id + k).name,
    description: null,
    is_active: true,
    created_at: p.created_at,
  }));
});

// ── Equipment ────────────────────────────────────────────────────────────────
const DETAIL_FOR: Record<string, () => any> = {
  PUMP: () => ({ pump_details: { pump_type: 'Centrifugal', flow_m3_hr: 45, head_mt: 32, moc: 'SS316', rpm: 2900, hp: 15, vendor_model_no: 'CR-45' } }),
  MOTOR: () => ({ motor_details: { motor_capacity_hp: 20, motor_make: 'ABB', rpm: 1440, mounting_type: 'Foot', efficiency_class: 'IE3', motor_type: 'Induction' } }),
  MVR: () => ({ mvr_details: { flow_capacity: 5000, model_no: 'MVR-5K', hp: 150 } }),
  VFD: () => ({ vfd_details: { vfd_capacity_kw: 22, hp: 30, part_no: 'ACS580', make_name: 'ABB', nos: 2 } }),
  COOLING_TOWER: () => ({ cooling_tower_details: { capacity_tr: 120, fan_motor_type: 'Axial', fan_class: 'Class B', tower_fan_hp: 10, tower_fan_sr_no: 'CT-2201' } }),
  BLOWER: () => ({ blower_details: { blower_capacity_cmh: 3000, fan_motor_type: 'Twin Lobe', motor_capacity_hp: 25, vendor_model_no: 'TRB-300' } }),
  FLOW_METER: () => ({ flow_meter_details: { flow_meter_type: 'Magnetic', flow_kg_hr: 4500, flow_meter_size_nb: 'DN80', model_no: 'FM-80', max_flow: 6000, min_flow: 500 } }),
  CONTROL_VALVE: () => ({ control_valve_details: { media: 'Condensate', flow_kg_hr: 4000, operating_pressure_bar: 6, valve_type_moc: 'Globe / SS316', valve_size: 'DN50' } }),
  CONTROL_PANEL: () => ({ control_panel_details: { panel_vendor: 'Siemens', panel_po: 'PO-CP-2201', drive_price: 180000, plc_price: 220000, hmi_price: 90000, final_price: 640000 } }),
  PRESSURE_TRANSMITTER: () => ({ pressure_transmitter_details: { pressure_range: '0-10 bar', range_min: 0, range_max: 10, unit: 'bar', ibr_type: 'Non-IBR' } }),
};

export const EQUIPMENT: any[] = [];
let eqId = 1;
PROJECTS.forEach((p) => {
  const count = 3 + (p.id % 3);
  for (let k = 0; k < count; k++) {
    const cat = EQUIPMENT_CATEGORIES[(p.id + k) % EQUIPMENT_CATEGORIES.length];
    const vendor = VENDORS[(p.id + k) % VENDORS.length];
    const tag = TAGS[(p.id + k) % TAGS.length];
    const unit = (p.id + k) % 5 === 0 ? 250000 : 120000 + k * 40000;
    EQUIPMENT.push({
      id: eqId++,
      project_id: p.id,
      equipment_category_id: cat.id,
      equipment_category: cat,
      tag_no: tag.tag_no,
      tag_registry: tag,
      tag_registry_id: tag.id,
      discipline_id: DISCIPLINES[k % DISCIPLINES.length].id,
      discipline: DISCIPLINES[k % DISCIPLINES.length],
      vendor_id: vendor.id,
      vendor,
      quantity: 1 + (k % 3),
      unit_price: unit,
      total_price: unit * (1 + (k % 3)),
      po_number: `PO-${p.job_no}-${k + 1}`,
      order_date: dateAgo(60 - k * 5),
      delivery_date: dateAgo(20 - k * 3),
      order_status: pick(['Ordered', 'In Production', 'Delivered'], k),
      delivery_status: pick(['Pending', 'In Transit', 'Delivered'], k),
      status_update: 'On schedule',
      location: 'Plant Site',
      remarks: k === 0 ? 'Critical long-lead item.' : null,
      is_active: true,
      created_at: daysAgo(60 - k),
      updated_at: daysAgo(5),
      ...DETAIL_FOR[cat.code](),
      documents: k === 0 ? [{ id: eqId * 100, equipment_id: eqId - 1, file_name: 'GA_Drawing.pdf', document_type: 'Drawing', file_url: '/demo/ga.pdf', uploaded_at: daysAgo(30) }] : [],
      activity_logs: [
        { id: eqId * 10 + 1, activity_type: 'created', activity_message: `Equipment initialized under ${cat.name}`, created_by: 'Priya Nair', created_at: daysAgo(60 - k) },
        { id: eqId * 10 + 2, activity_type: 'po_raised', activity_message: `PO ${`PO-${p.job_no}-${k + 1}`} raised to ${vendor.vendor_name}`, created_by: 'Rahul Mehta', created_at: daysAgo(45 - k) },
      ],
    });
  }
});

// ── Production items ─────────────────────────────────────────────────────────
export const PRODUCTION_ITEMS: any[] = [];
let piId = 1;
PROJECTS.forEach((p) => {
  const count = 2 + (p.id % 3);
  for (let k = 0; k < count; k++) {
    const tag = TAGS[(p.id * 2 + k) % TAGS.length];
    const sys = PROJECT_SYSTEMS[p.id][k % PROJECT_SYSTEMS[p.id].length];
    const progress = PRODUCTION_STAGES.map((st, si) => ({
      id: piId * 100 + si,
      production_item_id: piId,
      stage_id: st.id,
      stage: st,
      status: si < (k % 6) ? 'Completed' : si === (k % 6) ? 'In Progress' : 'Pending',
      completed_at: si < (k % 6) ? daysAgo(40 - si * 5) : null,
      created_at: daysAgo(50),
      updated_at: daysAgo(5),
    }));
    PRODUCTION_ITEMS.push({
      id: piId++,
      project_id: p.id,
      tag_registry_id: tag.id,
      tag_registry: tag,
      project_system_id: sys.id,
      project_system: { id: sys.id, system_name: sys.system_name },
      discipline_id: DISCIPLINES[k % DISCIPLINES.length].id,
      discipline: DISCIPLINES[k % DISCIPLINES.length],
      weight_kg: 500 + k * 250,
      value_inr: 350000 + k * 120000,
      location: 'Fabrication Bay',
      remarks: null,
      is_active: true,
      status: progress.every((x) => x.status === 'Completed') ? 'Completed' : 'In Progress',
      created_at: daysAgo(50),
      updated_at: daysAgo(3),
      progress,
      drawings: k === 0 ? [{ id: piId * 10, drawing_number: `DRG-${p.job_no}-01`, revision_no: 'R2', issued_by: 'Design Cell', drawing_issue_date: dateAgo(48), drawing_file_url: '/demo/drg.pdf' }] : [],
      dispatches: progress[5]?.status === 'Completed' ? [{ id: piId * 20, dispatch_date: dateAgo(10), transporter_name: 'VRL Logistics', vehicle_no: 'MH12 AB 1234', lr_no: 'LR-9921', destination: 'Plant Site' }] : [],
      attachments: [],
      activity_logs: [
        { id: piId * 30, activity_type: 'item_created', activity_message: 'Item created', created_by: 'Karan Patel', created_at: daysAgo(50) },
      ],
    });
  }
});

// ── Tasks ────────────────────────────────────────────────────────────────────
const TASK_TITLES = [
  'Follow up on revised BOQ', 'Site survey for MVR install', 'Prepare GA drawings',
  'Vendor PO for pumps', 'Client meeting - ATFD scope', 'Submit inspection report',
  'FAT for control panel', 'Update commercial offer', 'Coordinate dispatch',
  'Review P&ID', 'Commissioning checklist', 'Payment follow-up',
  'Material reconciliation', 'Safety audit', 'Handover documentation',
];
export const TASKS = TASK_TITLES.map((title, i) => ({
  id: i + 1,
  title,
  description: i % 3 === 0 ? 'Coordinate with the client team and share updated timeline.' : null,
  status: i % 5 === 0 ? 'completed' : i % 3 === 0 ? 'in_progress' : 'pending',
  priority: pick(['high', 'medium', 'low'], i),
  due_date: dateAgo(-(i % 10) - 1),
  assigned_to_id: USERS[3 + (i % 5)].id,
  assigned_to: { id: USERS[3 + (i % 5)].id, full_name: USERS[3 + (i % 5)].full_name },
  created_by_user_id: 1,
  created_at: daysAgo(i + 2),
  updated_at: daysAgo(i),
}));

// ── Invoices / finance ───────────────────────────────────────────────────────
export const INVOICES = Array.from({ length: 14 }, (_, i) => {
  const proj = PROJECTS[i % PROJECTS.length];
  const cust = proj.customer;
  const subtotal = 800000 + i * 175000;
  const gst = Math.round(subtotal * 0.18);
  const total = subtotal + gst;
  const status = i % 6 === 0 ? 'draft' : i % 5 === 0 ? 'cancelled' : 'finalized';
  const paid = status === 'finalized' ? (i % 3 === 0 ? total : Math.round(total * 0.5)) : 0;
  return {
    id: i + 1,
    project_id: proj.id,
    invoice_number: status === 'draft' ? undefined : `RT/INV/${2024}/${100 + i}`,
    invoice_date: dateAgo(i * 9 + 2),
    status,
    subtotal,
    gst_rate: 18,
    gst_amount: gst,
    total_amount: total,
    due_date: dateAgo(i * 9 - 28),
    billing_stage_label: pick(['Advance', 'On Delivery', 'After Commissioning', 'Retention'], i),
    amount_paid: paid,
    amount_outstanding: total - paid,
    line_items: [
      { id: i * 10 + 1, description: `${pick(SYSTEMS, i).name} System — Supply`, hsn_sac: '8419', quantity: 1, unit: 'Lot', unit_price: subtotal, amount: subtotal },
    ],
    payments: paid > 0 ? [{ id: i * 20 + 1, payment_date: dateAgo(i * 9 - 5), amount: paid, utr_number: `UTR${900000 + i}`, payment_mode: 'NEFT', recorded_by: 'Priya Nair', created_at: dateAgo(i * 9 - 5) }] : [],
    project: { id: proj.id, job_no: proj.job_no, customer: { id: cust.id, name: cust.name }, deal: proj.deal ? { id: proj.deal.id, offer_no: proj.deal.offer_no, customer: { id: cust.id, name: cust.name } } : undefined },
  };
});

export function financeSummary() {
  const totalInvoiced = INVOICES.reduce((s, i) => s + i.total_amount, 0);
  const totalPaid = INVOICES.reduce((s, i) => s + i.amount_paid, 0);
  const totalOutstanding = INVOICES.reduce((s, i) => s + i.amount_outstanding, 0);
  const overdue = INVOICES.filter((i) => i.amount_outstanding > 0 && new Date(i.due_date) < new Date());
  return {
    total_invoiced: totalInvoiced,
    total_paid: totalPaid,
    total_outstanding: totalOutstanding,
    overdue_amount: overdue.reduce((s, i) => s + i.amount_outstanding, 0),
    overdue_count: overdue.length,
    draft_count: INVOICES.filter((i) => i.status === 'draft').length,
    finalized_count: INVOICES.filter((i) => i.status === 'finalized').length,
    cancelled_count: INVOICES.filter((i) => i.status === 'cancelled').length,
    total_invoices: INVOICES.length,
  };
}

export const COMMERCIALS: Record<number, any> = {};
PROJECTS.forEach((p) => {
  COMMERCIALS[p.id] = {
    id: p.id,
    project_id: p.id,
    po_number: `CPO-${p.job_no}`,
    po_date: dateAgo(90),
    po_amount: 8500000 + p.id * 500000,
    gst_rate: 18,
    currency: 'INR',
    billing_terms: '30% advance, 60% on delivery, 10% after commissioning',
    milestones: [
      { id: p.id * 10 + 1, commercial_id: p.id, stage_name: 'Advance', percentage: 30, amount: (8500000 + p.id * 500000) * 0.3, due_days: 0, display_order: 0, created_at: daysAgo(90) },
      { id: p.id * 10 + 2, commercial_id: p.id, stage_name: 'On Delivery', percentage: 60, amount: (8500000 + p.id * 500000) * 0.6, due_days: 30, display_order: 1, created_at: daysAgo(90) },
      { id: p.id * 10 + 3, commercial_id: p.id, stage_name: 'After Commissioning', percentage: 10, amount: (8500000 + p.id * 500000) * 0.1, due_days: 60, display_order: 2, created_at: daysAgo(90) },
    ],
    created_at: daysAgo(90),
    updated_at: daysAgo(10),
  };
});

// ── Deal stats + filter options ──────────────────────────────────────────────
export function dealStats() {
  const win = DEALS.filter((d) => d.status === 'win');
  const pending = DEALS.filter((d) => d.status === 'pending');
  return {
    total: DEALS.length,
    win_count: win.length,
    win_value: win.reduce((s, d) => s + (d.value || 0), 0),
    pending_count: pending.length,
    win_ratio: Math.round((win.length / DEALS.length) * 100),
    this_week_count: 6,
    last_week_count: 4,
    week_trend: 50,
    month_trend: 18,
    total_month_trend: 12,
  };
}

export function filterOptions() {
  return {
    customer_types: CUSTOMER_TYPES,
    plants: PLANTS.map((p) => p.name),
    salespersons: USERS.filter((u) => u.role === 'sales_person').map((u) => u.full_name),
    cities: [...new Set(LOCATIONS.map((l) => l.city))],
    areas: [...new Set(LOCATIONS.map((l) => l.area))],
    states: [...new Set(LOCATIONS.map((l) => l.state))],
    locations: LOCATIONS.map((l) => l.label),
  };
}

// ── Item analytics ───────────────────────────────────────────────────────────
export function itemAnalytics() {
  const byCategory = EQUIPMENT_CATEGORIES.map((c) => {
    const items = EQUIPMENT.filter((e) => e.equipment_category_id === c.id);
    return {
      category: c.name,
      item_type: 'equipment',
      count: items.length,
      total_quantity: items.reduce((s, e) => s + (e.quantity || 0), 0),
      total_value: items.reduce((s, e) => s + (e.total_price || 0), 0),
    };
  }).filter((c) => c.count > 0);
  const totalItems = EQUIPMENT.length + PRODUCTION_ITEMS.length;
  return {
    total_items: totalItems,
    total_quantity: EQUIPMENT.reduce((s, e) => s + (e.quantity || 0), 0) + PRODUCTION_ITEMS.length,
    by_status: [
      { status: 'Completed', count: Math.round(totalItems * 0.4) },
      { status: 'In Progress', count: Math.round(totalItems * 0.45) },
      { status: 'Pending', count: Math.round(totalItems * 0.15) },
    ],
    by_category: byCategory,
  };
}

// ── Notifications ────────────────────────────────────────────────────────────
export const NOTIFICATIONS = [
  { id: 1, user_id: 1, type: 'task_assigned', title: 'New task assigned', message: 'Follow up on revised BOQ for Aarti Industries', is_read: false, meta: null, created_at: daysAgo(0) },
  { id: 2, user_id: 1, type: 'deal_won', title: 'Deal won', message: 'Offer RTC/2024/1204 marked as Won (₹42L)', is_read: false, meta: null, created_at: daysAgo(1) },
  { id: 3, user_id: 1, type: 'payment', title: 'Payment received', message: '₹8.5L received against RT/INV/2024/103', is_read: false, meta: null, created_at: daysAgo(1) },
  { id: 4, user_id: 1, type: 'task_completed', title: 'Task completed', message: 'Sneha completed "Site survey for MVR install"', is_read: true, meta: null, created_at: daysAgo(2) },
  { id: 5, user_id: 1, type: 'task_overdue', title: 'Task overdue', message: 'Payment follow-up is past its due date', is_read: true, meta: null, created_at: daysAgo(3) },
];

// ── Invoice settings ─────────────────────────────────────────────────────────
export const INVOICE_SETTINGS = {
  id: 1,
  company_name: 'Rototech Engineering Systems',
  company_address: 'Plot 42, MIDC Industrial Area, Pune, Maharashtra 411018',
  company_gstin: '27AABCR1234F1Z5',
  company_pan: 'AABCR1234F',
  company_state: 'Maharashtra',
  company_state_code: '27',
  company_email: 'accounts@rototech.in',
  company_phone: '+91 20 2712 3456',
  bank_name: 'HDFC Bank',
  bank_account_holder: 'Rototech Engineering Systems Pvt Ltd',
  bank_account_number: '50200012345678',
  bank_ifsc: 'HDFC0000123',
  bank_branch: 'MIDC Pune',
  invoice_prefix: 'RT',
  next_invoice_number: 115,
  default_gst_rate: 18,
  terms_and_conditions: 'Payment due within 30 days. Goods once sold will not be taken back.',
  logo_url: null,
  signature_url: null,
  created_at: daysAgo(500),
  updated_at: daysAgo(10),
};

// ── Folders ──────────────────────────────────────────────────────────────────
export const FOLDER_DEFS = [
  'Proposals', 'Purchase Orders', 'Drawings', 'Invoices', 'Test Certificates', 'Correspondence',
].map((folder_name, i) => ({ folder_number: i + 1, folder_name, is_active: true }));

export const FOLDER_PERMISSIONS: Record<number, any[]> = {
  4: [{ id: 1, user_id: 4, folder_number: 1, folder_name: 'Proposals', project_id: null, project_label: null, granted_by_name: 'Ashwin Solanki' }],
};
