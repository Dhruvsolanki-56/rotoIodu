/**
 * Per-category equipment detail-block specs. Maps an equipment category code to
 * its detail key (the payload field the backend expects) and the list of fields
 * with their input types. Drives the dynamic detail section of the equipment form.
 */
export type FieldType = 'text' | 'number' | 'date';

export interface SpecField {
  key: string;
  label: string;
  type: FieldType;
}

export interface DetailSpec {
  detailKey: string;
  fields: SpecField[];
}

const n = (key: string, label: string): SpecField => ({ key, label, type: 'number' });
const t = (key: string, label: string): SpecField => ({ key, label, type: 'text' });
const d = (key: string, label: string): SpecField => ({ key, label, type: 'date' });

export const EQUIPMENT_SPECS: Record<string, DetailSpec> = {
  PUMP: {
    detailKey: 'pump_details',
    fields: [
      t('pump_type', 'Pump Type'),
      n('flow_m3_hr', 'Flow (m³/hr)'),
      n('head_mt', 'Head (m)'),
      t('vendor_model_no', 'Vendor Model No.'),
      t('pump_size', 'Pump Size'),
      t('impeller_size', 'Impeller Size'),
      t('moc', 'MOC'),
      t('suction_size', 'Suction Size'),
      t('discharge_size', 'Discharge Size'),
      n('rpm', 'RPM'),
      n('hp', 'HP'),
    ],
  },
  MOTOR: {
    detailKey: 'motor_details',
    fields: [
      n('motor_capacity_hp', 'Capacity (HP)'),
      t('motor_make', 'Make'),
      n('rpm', 'RPM'),
      t('mounting_type', 'Mounting Type'),
      t('efficiency_class', 'Efficiency Class'),
      t('motor_type', 'Motor Type'),
    ],
  },
  MVR: {
    detailKey: 'mvr_details',
    fields: [n('flow_capacity', 'Flow Capacity'), t('model_no', 'Model No.'), n('hp', 'HP')],
  },
  VFD: {
    detailKey: 'vfd_details',
    fields: [
      n('vfd_capacity_kw', 'Capacity (kW)'),
      n('hp', 'HP'),
      t('part_no', 'Part No.'),
      t('make_name', 'Make'),
      n('nos', 'Nos.'),
    ],
  },
  COOLING_TOWER: {
    detailKey: 'cooling_tower_details',
    fields: [
      n('capacity_tr', 'Capacity (TR)'),
      t('fan_motor_type', 'Fan Motor Type'),
      t('fan_class', 'Fan Class'),
      n('tower_fan_hp', 'Tower Fan HP'),
      t('tower_fan_sr_no', 'Tower Fan Sr. No.'),
    ],
  },
  BLOWER: {
    detailKey: 'blower_details',
    fields: [
      n('blower_capacity_cmh', 'Capacity (CMH)'),
      t('fan_motor_type', 'Fan Motor Type'),
      t('fan_class', 'Fan Class'),
      n('motor_capacity_hp', 'Motor Capacity (HP)'),
      t('motor_sr_no', 'Motor Sr. No.'),
      t('vendor_model_no', 'Vendor Model No.'),
      t('blower_sr_no', 'Blower Sr. No.'),
    ],
  },
  FLOW_METER: {
    detailKey: 'flow_meter_details',
    fields: [
      t('flow_meter_type', 'Type'),
      n('flow_kg_hr', 'Flow (kg/hr)'),
      t('flow_meter_size_nb', 'Size (NB)'),
      t('model_no', 'Model No.'),
      n('max_flow', 'Max Flow'),
      n('min_flow', 'Min Flow'),
      t('material_stock', 'Material'),
    ],
  },
  CONTROL_VALVE: {
    detailKey: 'control_valve_details',
    fields: [
      t('media', 'Media'),
      n('flow_kg_hr', 'Flow (kg/hr)'),
      n('operating_pressure_bar', 'Operating Pressure (bar)'),
      t('valve_type_moc', 'Valve Type / MOC'),
      t('ibr_type', 'IBR Type'),
      t('valve_size', 'Valve Size'),
    ],
  },
  CONTROL_PANEL: {
    detailKey: 'control_panel_details',
    fields: [
      t('panel_vendor', 'Panel Vendor'),
      t('panel_po', 'Panel PO'),
      n('drive_price', 'Drive Price'),
      n('plc_price', 'PLC Price'),
      n('hmi_price', 'HMI Price'),
      n('module_price', 'Module Price'),
      n('hmi_box_price', 'HMI Box Price'),
      n('misc_price', 'Misc Price'),
      n('final_price', 'Final Price'),
      d('issue_date', 'Issue Date'),
    ],
  },
  PRESSURE_TRANSMITTER: {
    detailKey: 'pressure_transmitter_details',
    fields: [
      t('pressure_range', 'Pressure Range'),
      n('range_min', 'Range Min'),
      n('range_max', 'Range Max'),
      t('unit', 'Unit'),
      t('ibr_type', 'IBR Type'),
    ],
  },
};

/** Detail key for a given category code, if any. */
export function detailKeyForCode(code?: string | null): string | undefined {
  return code ? EQUIPMENT_SPECS[code]?.detailKey : undefined;
}
