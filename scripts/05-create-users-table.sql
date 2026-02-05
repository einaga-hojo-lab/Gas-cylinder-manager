-- ユーザー情報テーブル
CREATE TABLE users (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  display_name VARCHAR(100) UNIQUE NOT NULL,
  registered_at TIMESTAMP DEFAULT NOW()
);

-- display_nameにインデックスを作成
CREATE UNIQUE INDEX idx_users_display_name ON users(display_name);
