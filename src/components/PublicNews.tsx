import { queryOptions, useSuspenseQuery } from '@tanstack/react-query';
import { Newspaper } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';

export const publicNewsOptions = queryOptions({
  queryKey: ['public-school-news'],
  queryFn: async () => {
    const { data, error } = await supabase.from('public_school_news')
      .select('id,title,body,published_at').order('published_at', { ascending: false }).order('id').limit(20);
    if (error) throw error;
    return data ?? [];
  },
  staleTime: 60_000,
});

export function PublicNews({ compact = false }: { compact?: boolean }) {
  const { data } = useSuspenseQuery(publicNewsOptions);
  const stories = compact ? data.slice(0, 1) : data;
  return stories.length ? <div className="divide-y border-y">{stories.map(story => <article key={story.id} className="py-7">
    <Newspaper size={24} className="mb-3 text-primary" aria-hidden="true"/>
    <h3 className="text-xl font-bold">{story.title}</h3>
    {compact ? <p className="mt-3 leading-relaxed text-muted-foreground">{story.body.split('\n\n').slice(0, 3).join('\n\n')}</p>
      : <p className="mt-4 whitespace-pre-wrap break-words leading-relaxed text-muted-foreground">{story.body}</p>}
  </article>)}</div> : <p className="py-7 leading-relaxed text-muted-foreground">No public school news has been posted yet. Families can read announcements in their private portal.</p>;
}
