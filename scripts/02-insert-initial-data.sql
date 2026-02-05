-- デフォルト設定値
INSERT INTO system_settings (setting_key, setting_value) VALUES
('low_pressure_threshold', '1.0'),
('expiry_warning_days', '60'),
('rapid_decrease_monitoring_days', '7'),
('rapid_decrease_pressure_threshold', '2.0'),
('slack_webhook_url', ''),
('notification_day', '1'),
('notification_hour', '9'),
('shared_password', 'lab2024');

-- QRコード初期生成（1-100番）
INSERT INTO qr_codes (qr_number, url)
SELECT 
  generate_series(1, 100) as qr_number,
  'https://your-app.vercel.app/qr/' || generate_series(1, 100) as url;
