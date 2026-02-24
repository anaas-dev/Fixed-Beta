CREATE TABLE IF NOT EXISTS schedule_blocks (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    title TEXT NOT NULL,
    date TEXT NOT NULL, -- YYYY-MM-DD
    start_time TEXT NOT NULL, -- HH:MM
    duration REAL NOT NULL,
    type TEXT NOT NULL,
    tasks JSONB DEFAULT '[]'::jsonb,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

ALTER TABLE schedule_blocks ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users can all their own schedule" ON schedule_blocks FOR ALL USING (auth.uid() = user_id);
