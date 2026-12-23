import { Link } from "@tanstack/react-router";
import { queryOptions, useQuery } from "@tanstack/react-query";
import { ArrowRight } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";

export const publicNewsOptions = queryOptions({
  queryKey: ["public-school-news"],
  queryFn: async () => {
    const { data, error } = await supabase
      .from("public_school_news")
      .select("id,title,body,published_at")
      .order("published_at", { ascending: false })
      .order("id")
      .limit(20);
    if (error) throw error;
    return data ?? [];
  },
  staleTime: 60_000,
});

export function PublicNews({ compact = false }: { compact?: boolean }) {
  const { data, isLoading, isError, refetch } = useQuery({ ...publicNewsOptions, retry: 1 });
  if (isLoading) return <p role="status">Loading news…</p>;
  if (isError)
    return (
      <p>
        News is unavailable.{" "}
        <button className="underline" onClick={() => refetch()}>
          Try again
        </button>
      </p>
    );
  if (!data?.length)
    return <p>There are no new notices. Check the school portal for messages to your class.</p>;
  return (
    <>
      {data.slice(0, compact ? 1 : undefined).map((s) => (
        <article key={s.id}>
          <time dateTime={s.published_at}>
            {new Date(s.published_at).toLocaleDateString("en-GB", {
              day: "numeric",
              month: "long",
              year: "numeric",
              timeZone: "Africa/Accra",
            })}
          </time>
          <h3>{s.title}</h3>
          <p className={compact ? "line-clamp-3" : "whitespace-pre-wrap"}>
            {compact ? s.body.replace(/\s+/g, " ") : s.body}
          </p>
          {compact && (
            <Link to="/news" className="line-link">
              Read the full message <ArrowRight />
            </Link>
          )}
        </article>
      ))}
    </>
  );
}
