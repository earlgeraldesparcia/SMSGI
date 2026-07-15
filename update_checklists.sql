-- Drop existing table if it exists to allow the clean recreation
DROP TABLE IF EXISTS checklists CASCADE;

-- Create the table from scratch with the correct simplified hardware schema
CREATE TABLE IF NOT EXISTS checklists (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  workstation_id UUID NOT NULL REFERENCES workstations(id) ON DELETE CASCADE UNIQUE,
  status TEXT NOT NULL DEFAULT 'Pending' CHECK (status IN ('Completed', 'Pending', 'Failed')),
  monitor_functioning TEXT NOT NULL DEFAULT 'NA',
  keyboard_working TEXT NOT NULL DEFAULT 'NA',
  mouse_working TEXT NOT NULL DEFAULT 'NA',
  cables_tidy TEXT NOT NULL DEFAULT 'NA',
  notes TEXT,
  technician_name TEXT,
  date_of_check TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);
