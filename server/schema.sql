CREATE TABLE IF NOT EXISTS devices (
  id SERIAL PRIMARY KEY,
  name TEXT NOT NULL,
  manufacturer TEXT,
  device TEXT,
  serial TEXT,
  status TEXT NOT NULL DEFAULT 'unavailable',
  location TEXT,
  other_info TEXT,
  notes TEXT,
  last_seen TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE devices ADD COLUMN IF NOT EXISTS manufacturer TEXT;
ALTER TABLE devices ADD COLUMN IF NOT EXISTS device TEXT;
ALTER TABLE devices ADD COLUMN IF NOT EXISTS other_info TEXT;
ALTER TABLE devices DROP COLUMN IF EXISTS model;

CREATE INDEX IF NOT EXISTS idx_devices_name ON devices(name);
CREATE INDEX IF NOT EXISTS idx_devices_manufacturer ON devices(manufacturer);
CREATE INDEX IF NOT EXISTS idx_devices_device ON devices(device);
CREATE INDEX IF NOT EXISTS idx_devices_status ON devices(status);
