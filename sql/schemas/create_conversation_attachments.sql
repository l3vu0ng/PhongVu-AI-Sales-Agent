-- Create conversation_attachments table
CREATE TABLE IF NOT EXISTS public.conversation_attachments (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    conversation_id UUID NOT NULL REFERENCES public.conversations(id) ON DELETE CASCADE,
    session_id TEXT NOT NULL,
    storage_bucket TEXT NOT NULL,
    storage_path TEXT NOT NULL,
    original_file_name TEXT,
    content_type TEXT NOT NULL,
    byte_size INTEGER NOT NULL,
    width INTEGER,
    height INTEGER,
    sha256 TEXT,
    status TEXT NOT NULL DEFAULT 'processing',
    analysis JSONB,
    expires_at TIMESTAMPTZ,
    deleted_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ DEFAULT now(),
    updated_at TIMESTAMPTZ DEFAULT now()
);

-- Create indexes for faster lookups
CREATE INDEX IF NOT EXISTS idx_conv_attachments_conversation_id ON public.conversation_attachments(conversation_id);
CREATE INDEX IF NOT EXISTS idx_conv_attachments_session_id ON public.conversation_attachments(session_id);
CREATE INDEX IF NOT EXISTS idx_conv_attachments_status ON public.conversation_attachments(status);

-- Add trigger to automatically update updated_at
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = now();
    RETURN NEW;
END;
$$ language 'plpgsql';

DROP TRIGGER IF EXISTS update_conversation_attachments_updated_at ON public.conversation_attachments;
CREATE TRIGGER update_conversation_attachments_updated_at
    BEFORE UPDATE ON public.conversation_attachments
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();
