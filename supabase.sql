-- Run this SQL in your Supabase SQL Editor

-- 1. Create Workstations Table
CREATE TABLE workstations (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  asset_tag TEXT NOT NULL UNIQUE,
  location TEXT NOT NULL,
  status TEXT NOT NULL CHECK (status IN ('Active', 'Down', 'Maintenance')),
  specifications TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 2. Create Maintenance Logs Table
CREATE TABLE maintenance_logs (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  workstation_id UUID NOT NULL REFERENCES workstations(id) ON DELETE CASCADE,
  technician_name TEXT NOT NULL,
  date_of_fix TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  problem_description TEXT NOT NULL,
  action_taken TEXT NOT NULL,
  status TEXT NOT NULL CHECK (status IN ('Resolved', 'Pending Parts')),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 3. Create Checklists Table
CREATE TABLE checklists (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  log_id UUID NOT NULL REFERENCES maintenance_logs(id) ON DELETE CASCADE UNIQUE,
  keyboard_functional BOOLEAN NOT NULL DEFAULT FALSE,
  mouse_functional BOOLEAN NOT NULL DEFAULT FALSE,
  monitor_functional BOOLEAN NOT NULL DEFAULT FALSE,
  os_updated BOOLEAN NOT NULL DEFAULT FALSE,
  notes TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Enable Row Level Security (optional but recommended)
-- ALTER TABLE workstations ENABLE ROW LEVEL SECURITY;
-- ALTER TABLE maintenance_logs ENABLE ROW LEVEL SECURITY;
-- ALTER TABLE checklists ENABLE ROW LEVEL SECURITY;

-- If you enable RLS, you can create a policy to allow all access for now (for development):
-- CREATE POLICY "Allow all access" ON workstations FOR ALL USING (true);
-- CREATE POLICY "Allow all access" ON maintenance_logs FOR ALL USING (true);
-- CREATE POLICY "Allow all access" ON checklists FOR ALL USING (true);
