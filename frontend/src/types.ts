export type EquipmentStatus = 'operational' | 'maintenance' | 'out_of_service';
export type MaintenanceType = 'preventive' | 'corrective';
export type MaintenanceStatus = 'scheduled' | 'in_progress' | 'completed' | 'cancelled';
export type OrderPriority = 'low' | 'medium' | 'high' | 'urgent';
export type OrderStatus = 'open' | 'in_progress' | 'waiting_parts' | 'resolved' | 'closed';
export type InspectionResult = 'approved' | 'non_conforming';
export type UserRole = 'admin' | 'technician';

export interface User {
  id: number;
  name: string;
  email: string;
  role: UserRole;
  active: boolean;
  created_at: string;
}

export interface AuthResponse {
  access_token: string;
  token_type: string;
  user: User;
}

export interface AuthStatus {
  needs_setup: boolean;
}

export interface Equipment {
  id: number;
  asset_tag: string;
  name: string;
  brand: string | null;
  model: string | null;
  serial_number: string | null;
  location: string;
  department: string;
  status: EquipmentStatus;
  acquisition_date: string | null;
  warranty_expiration: string | null;
  notes: string | null;
  created_at: string;
  updated_at: string;
}

export type EquipmentPayload = Omit<Equipment, 'id' | 'created_at' | 'updated_at'>;

export interface Maintenance {
  id: number;
  equipment_id: number;
  type: MaintenanceType;
  status: MaintenanceStatus;
  scheduled_date: string;
  performed_date: string | null;
  description: string;
  technician_name: string;
  cost: string | number;
  notes: string | null;
  created_at: string;
  updated_at: string;
}

export type MaintenancePayload = Omit<Maintenance, 'id' | 'created_at' | 'updated_at' | 'technician_name'>;

export interface ServiceOrder {
  id: number;
  equipment_id: number;
  priority: OrderPriority;
  status: OrderStatus;
  problem: string;
  solution: string | null;
  opened_by: string;
  opened_at: string;
  closed_at: string | null;
  created_at: string;
  updated_at: string;
}

export type ServiceOrderPayload = Omit<
  ServiceOrder,
  'id' | 'opened_at' | 'closed_at' | 'created_at' | 'updated_at' | 'opened_by'
>;

export interface Inspection {
  id: number;
  equipment_id: number;
  inspection_date: string;
  inspector_name: string;
  checklist: Record<string, string>;
  result: InspectionResult;
  nonconformities: string | null;
  notes: string | null;
  created_at: string;
}

export type InspectionPayload = Omit<Inspection, 'id' | 'created_at' | 'inspector_name'>;
