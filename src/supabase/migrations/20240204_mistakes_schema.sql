CREATE TABLE IF NOT EXISTS mistakes (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    question TEXT NOT NULL,
    answer TEXT NOT NULL,
    user_answer TEXT,
    timestamp TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    source TEXT,
    subject TEXT,
    feedback TEXT,
    grade TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

ALTER TABLE mistakes ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can all their own mistakes" ON mistakes FOR ALL USING (auth.uid() = user_id);
