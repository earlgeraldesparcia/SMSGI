-- Create Locations Table
CREATE TABLE locations (
    id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
    name VARCHAR(255) NOT NULL UNIQUE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Insert some default locations if needed (optional)
INSERT INTO locations (name) VALUES 
('Lab 3A'), 
('Library'), 
('Room 101')
ON CONFLICT (name) DO NOTHING;

-- ALTER TABLE locations ENABLE ROW LEVEL SECURITY;
