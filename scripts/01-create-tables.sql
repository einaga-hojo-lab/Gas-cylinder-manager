-- ボンベ情報テーブル
CREATE TABLE cylinders (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  container_number VARCHAR(50) UNIQUE NOT NULL,
  gas_type VARCHAR(100) NOT NULL,
  location VARCHAR(100) NOT NULL,
  initial_pressure DECIMAL(5,2) NOT NULL,
  current_pressure DECIMAL(5,2) NOT NULL,
  return_deadline DATE NOT NULL,
  register_date TIMESTAMP DEFAULT NOW(),
  last_updated TIMESTAMP DEFAULT NOW(),
  created_by VARCHAR(100),
  deleted_at TIMESTAMP NULL
);

-- QRコードマスターテーブル
CREATE TABLE qr_codes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  qr_number INTEGER UNIQUE NOT NULL,
  url TEXT NOT NULL,
  is_available BOOLEAN DEFAULT true,
  created_at TIMESTAMP DEFAULT NOW()
);

-- QRコードとボンベの割り当て履歴
CREATE TABLE cylinder_qr_assignments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  cylinder_id UUID REFERENCES cylinders(id) ON DELETE CASCADE,
  qr_code_id UUID REFERENCES qr_codes(id),
  assigned_at TIMESTAMP DEFAULT NOW(),
  unassigned_at TIMESTAMP NULL,
  is_active BOOLEAN DEFAULT true
);

-- 残圧履歴テーブル
CREATE TABLE pressure_history (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  cylinder_id UUID REFERENCES cylinders(id) ON DELETE CASCADE,
  pressure DECIMAL(5,2) NOT NULL,
  recorded_by VARCHAR(100),
  recorded_at TIMESTAMP DEFAULT NOW()
);

-- システム設定テーブル
CREATE TABLE system_settings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  setting_key VARCHAR(50) UNIQUE NOT NULL,
  setting_value TEXT NOT NULL,
  updated_at TIMESTAMP DEFAULT NOW()
);

-- インデックス作成
CREATE INDEX idx_cylinders_gas_type ON cylinders(gas_type);
CREATE INDEX idx_cylinders_location ON cylinders(location);
CREATE INDEX idx_cylinders_deleted_at ON cylinders(deleted_at);
CREATE INDEX idx_qr_codes_number ON qr_codes(qr_number);
CREATE INDEX idx_qr_codes_available ON qr_codes(is_available);
CREATE INDEX idx_assignments_cylinder ON cylinder_qr_assignments(cylinder_id);
CREATE INDEX idx_assignments_qr_code ON cylinder_qr_assignments(qr_code_id);
CREATE INDEX idx_assignments_active ON cylinder_qr_assignments(is_active);
CREATE INDEX idx_pressure_cylinder ON pressure_history(cylinder_id);
CREATE INDEX idx_pressure_recorded_at ON pressure_history(recorded_at);
