export interface Cylinder {
  id: string
  container_number: string
  gas_type: string
  location: string
  initial_pressure: number
  current_pressure: number
  return_deadline: string
  register_date: string
  last_updated: string
  created_by?: string
  deleted_at?: string
  qr_code?: QRCode
  current_qr_assignment?: QRAssignment
  rapid_decrease?: boolean // 追加
}

export interface QRCode {
  id: string
  qr_number: number
  url: string
  is_available: boolean
  created_at: string
}

export interface QRAssignment {
  id: string
  cylinder_id: string
  qr_code_id: string
  assigned_at: string
  unassigned_at?: string
  is_active: boolean
}

export interface PressureHistory {
  id: string
  cylinder_id: string
  pressure: number
  recorded_by?: string
  recorded_at: string
}

export interface SystemSettings {
  low_pressure_threshold: number
  expiry_warning_days: number
  rapid_decrease_monitoring_days: number
  rapid_decrease_pressure_threshold: number
  slack_webhook_url: string
  notification_day: number
  notification_hour: number
  shared_password: string
}

export interface SearchFilters {
  gas_type?: string
  location?: string
  pressure_range?: [number, number]
  expiry_date_range?: [string, string]
}

export interface SortOptions {
  field: "current_pressure" | "return_deadline" | "location" | "gas_type"
  order: "asc" | "desc"
}

export interface DashboardStats {
  total_cylinders: number
  low_pressure_count: number
  expiring_soon_count: number
  rapid_decrease_count: number
}

export interface User {
  id: string
  display_name: string
  registered_at: string
}
