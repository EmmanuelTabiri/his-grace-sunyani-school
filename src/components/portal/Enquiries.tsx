import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Mail, Phone, RotateCw } from "lucide-react";
const perPage = 20;
export function Enquiries() {
  const [page, setPage] = useState(0);
  const [query, search] = useState("");
  const entries = useQuery({
    queryKey: ["contact-enquiries", page],
    queryFn: async () => {
      const { error, data } = await supabase
        .from("contact_enquiries")
        .select("id, full_name, phone, email, message, created_at")
        .order("created_at", { ascending: false })
        .order("id")
        .range(page * perPage, (page + 1) * perPage);
      if (error) throw error;
      return data;
    },
  });
  const shown = entries.data
    ?.slice(0, perPage)
    .filter((m) =>
      [m.full_name, m.message, m.email, m.phone].some((t) =>
        t.toLowerCase().includes(query.toLowerCase().trim()),
      ),
    );
  return (
    <section className="portal-panel">
      <div className="portal-toolbar enquiry-filters">
        <input
          className="portal-search rounded-md border p-2"
          aria-label="Filter this page"
          placeholder="Name, topic or message"
          value={query}
          onChange={(e) => search(e.target.value)}
        />
        <button
          className="portal-btn"
          disabled={entries.isFetching}
          onClick={() => entries.refetch()}
        >
          <RotateCw size={17} />
          Refresh
        </button>
      </div>
      {entries.isError ? (
        <p role="alert" className="portal-empty">
          We couldn’t load enquiries. Refresh to try again.
        </p>
      ) : entries.isPending ? (
        <p className="portal-empty">Checking for enquiries…</p>
      ) : !shown?.length ? (
        <p className="portal-empty">{query ? "No matches on this page." : "No enquiries yet."}</p>
      ) : (
        shown.map((m) => (
          <article className="enquiry-row" key={m.id}>
            <div>
              <div className="flex flex-wrap justify-between gap-2">
                <h3>{m.full_name}</h3>
                <time>
                  {new Date(m.created_at).toLocaleDateString("en-GB", {
                    day: "numeric",
                    month: "short",
                    year: "numeric",
                  })}
                </time>
              </div>
              <p className="mt-2 whitespace-pre-wrap">{m.message}</p>
              <div className="mt-4 flex flex-wrap gap-4">
                <a href={"mailto:" + encodeURIComponent(m.email).replace("%40", "@")}>
                  <Mail size={17} />
                  {m.email}
                </a>
                {m.phone && (
                  <a href={"tel:" + m.phone.replace(/[^+0-9]/g, "")}>
                    <Phone size={17} />
                    {m.phone}
                  </a>
                )}
              </div>
            </div>
          </article>
        ))
      )}
      <div className="portal-table-foot">
        <button
          className="portal-btn"
          disabled={!page}
          onClick={() => {
            search("");
            setPage(page - 1);
          }}
        >
          Previous
        </button>{" "}
        Page {page + 1}
        <button
          className="portal-btn"
          disabled={(entries.data?.length ?? 0) <= perPage}
          onClick={() => {
            search("");
            setPage(page + 1);
          }}
        >
          Next
        </button>
      </div>
    </section>
  );
}
