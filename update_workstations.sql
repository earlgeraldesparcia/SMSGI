-- Update script for workstations table
-- 1. If the table exists, add the new native columns
ALTER TABLE workstations ADD COLUMN IF NOT EXISTS device_type TEXT;
ALTER TABLE workstations ADD COLUMN IF NOT EXISTS serial_number TEXT;
ALTER TABLE workstations ADD COLUMN IF NOT EXISTS cpu TEXT;
ALTER TABLE workstations ADD COLUMN IF NOT EXISTS ram TEXT;
ALTER TABLE workstations ADD COLUMN IF NOT EXISTS storage TEXT;
ALTER TABLE workstations ADD COLUMN IF NOT EXISTS gpu TEXT;
ALTER TABLE workstations ADD COLUMN IF NOT EXISTS os TEXT;
ALTER TABLE workstations ADD COLUMN IF NOT EXISTS purchase_date TIMESTAMP WITH TIME ZONE;
ALTER TABLE workstations ADD COLUMN IF NOT EXISTS notes TEXT;

-- 2. If the table doesn't exist at all, you can run this to create it fully:
CREATE TABLE IF NOT EXISTS workstations (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  asset_tag TEXT NOT NULL UNIQUE,
  location TEXT NOT NULL,
  status TEXT NOT NULL CHECK (status IN ('Active', 'Down', 'Maintenance')),
  
  -- New native columns
  device_type TEXT,
  serial_number TEXT,
  cpu TEXT,
  ram TEXT,
  storage TEXT,
  gpu TEXT,
  os TEXT,
  purchase_date TIMESTAMP WITH TIME ZONE,
  notes TEXT,
  
  specifications TEXT, -- Keeping for backwards compatibility with old data
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Note: The status values allowed in Supabase for this table are 'Active', 'Down', and 'Maintenance'.
-- The UI shows "Under Maintenance" but sends "Maintenance" behind the scenes to match this schema.
