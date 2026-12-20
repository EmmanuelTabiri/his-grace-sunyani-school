CREATE TABLE public.public_school_news (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), title text NOT NULL, body text NOT NULL, published_at timestamptz NOT NULL DEFAULT now());
GRANT SELECT ON public.public_school_news TO anon, authenticated;
GRANT ALL ON public.public_school_news TO service_role;
ALTER TABLE public.public_school_news ENABLE ROW LEVEL SECURITY;
CREATE POLICY "read published school news" ON public.public_school_news FOR SELECT TO anon, authenticated USING (true);
CREATE INDEX public_school_news_published_idx ON public.public_school_news (published_at DESC, id);
COMMENT ON TABLE public.public_school_news IS 'Explicitly approved public copies of school news; never automatically mirrors private announcements.';