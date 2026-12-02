"use client";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { ArrowLeft, Check, ChevronRight, MessageCircle, Phone, RefreshCw, Search } from "lucide-react";
import { OperationsShell, useWorkspace, request } from "@/components/operations/shell";
import { CardChoice, ChipFilter, Crumbs, when } from "../recruitment/shared";
import {
  enquiryStatuses,
  enquiryStatusHelp,
  enquiryStatusLabels,
  headcountLabel,
  serviceLabel,
  type EnquiryStatus,
} from "@/lib/enquiries/options";

// Rows come from the website_list_enquiries / website_get_enquiry database
// functions, which check the caller's role.
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Row = Record<string, any>;

const statusLabel = (s: string) => enquiryStatusLabels[s as EnquiryStatus] || s;
const statusTone = (s: string) => (s === "won" ? "good" : s === "lost" || s === "spam" ? "bad" : s === "new" ? "warn" : "");

/** WhatsApp needs an international number; landlines are left to the call button. */
const waNumber = (phone: string) => {
  const d = phone.replace(/\D/g, "");
  return /^91[6-9]\d{9}$/.test(d) ? d : null;
};
const waLink = (phone: string, name: string, ref: string) =>
  `https://wa.me/${waNumber(phone)}?text=${encodeURIComponent(`Hello ${name}, this is SDC Security & Facility Services about your site survey request ${ref}.`)}`;

export default function Enquiries() {
  const id = useSearchParams().get("id");
  const valid = id && /^[0-9a-f-]{36}$/i.test(id) ? id : null;
  return (
    <OperationsShell title="Website enquiries" subtitle="Site survey requests sent from the website's enquiry form.">
      {valid ? <Detail id={valid} /> : <Inbox />}
    </OperationsShell>
  );
}

function Inbox() {
  const t = useWorkspace().tenant_id;
  const [status, setStatus] = useState("");
  const [query, setQuery] = useState("");
  const [search, setSearch] = useState("");
  const [offset, setOffset] = useState(0);
  const [rows, setRows] = useState<Row[]>([]);
  const [total, setTotal] = useState(0);
  const [fresh, setFresh] = useState(0);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const qs = new URLSearchParams({ tenant: t, offset: String(offset) });
      if (status) qs.set("status", status);
      if (query) qs.set("q", query);
      const d = await request(`/api/enquiry/staff?${qs}`);
      setRows(d.rows || []);
      setTotal(d.total ?? 0);
      setFresh(d.new_count ?? 0);
      setError("");
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  }, [t, offset, status, query]);
  useEffect(() => {
    // Synchronise with the API whenever the workspace or filters change.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void load();
  }, [load]);

  const active = Boolean(status || query);
  return (
    <>
      {error && (
        <p className="ops-error" role="alert">
          {error}
        </p>
      )}
      <section className="recruit-filter-panel" aria-label="Filter enquiries">
        <ChipFilter
          legend={fresh > 0 ? `Status · ${fresh} new` : "Status"}
          value={status}
          onChange={(v) => {
            setOffset(0);
            setStatus(v);
          }}
          options={enquiryStatuses.map((s) => [s, enquiryStatusLabels[s]])}
        />
        <div className="recruit-filter-foot">
          <form
            className="recruit-quick"
            onSubmit={(e) => {
              e.preventDefault();
              setOffset(0);
              setQuery(search.trim());
            }}
          >
            <label className="recruit-search-box small">
              <Search size={15} aria-hidden />
              <span className="sr-only">Find by name, company, phone or reference</span>
              <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Find a name, company, phone or SDC-ENQ number" />
            </label>
            <button className="ops-button secondary" type="submit">
              Find
            </button>
          </form>
          <div className="recruit-filter-actions">
            {active && (
              <button
                className="ops-button secondary"
                type="button"
                onClick={() => {
                  setSearch("");
                  setQuery("");
                  setStatus("");
                  setOffset(0);
                }}
              >
                Clear filters
              </button>
            )}
            <button className="ops-button secondary" type="button" onClick={() => void load()} aria-label="Refresh">
              <RefreshCw size={16} />
            </button>
          </div>
        </div>
      </section>
      <p className="recruit-count" aria-live="polite">
        {loading ? "Loading…" : `${total} enquir${total === 1 ? "y" : "ies"}${active ? " match" : ""}`}
      </p>
      {!loading && !rows.length ? (
        <div className="ops-empty">
          {active ? "No enquiries match these filters." : "No enquiries yet. They will appear here, with an alert in the bell, when someone sends the website's site survey form."}
        </div>
      ) : (
        <ul className="recruit-list">
          {rows.map((r) => (
            <li key={r.id} className={r.status === "new" ? "is-new" : undefined}>
              <Link href={`/enquiries?id=${r.id}`}>
                <span className="recruit-list-main">
                  <strong>
                    {r.name} · {r.organisation}
                  </strong>
                  <small>
                    {serviceLabel(r.service)} · {headcountLabel(r.headcount)} · {r.location}
                  </small>
                  <small>
                    {r.reference_code} · {r.phone} · {when(r.created_at)}
                  </small>
                </span>
                <span className="recruit-list-badges">
                  <span className={"ops-badge " + statusTone(r.status)}>{statusLabel(r.status)}</span>
                  {r.duplicate_of && <span className="ops-badge warn">Enquired before</span>}
                </span>
                <ChevronRight size={18} aria-hidden className="recruit-list-go" />
              </Link>
            </li>
          ))}
        </ul>
      )}
      {total > 50 && (
        <div className="recruit-pager">
          <button className="ops-button secondary" disabled={offset === 0} onClick={() => setOffset(Math.max(0, offset - 50))}>
            Previous
          </button>
          <span>
            {offset + 1}–{Math.min(offset + 50, total)} of {total}
          </span>
          <button className="ops-button secondary" disabled={offset + 50 >= total} onClick={() => setOffset(offset + 50)}>
            Next
          </button>
        </div>
      )}
    </>
  );
}

function Detail({ id }: { id: string }) {
  const tenant = useWorkspace().tenant_id;
  const [d, setD] = useState<Row | null>(null);
  const [error, setError] = useState("");
  const [status, setStatus] = useState("");
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");

  const load = useCallback(async () => {
    try {
      const r = await request(`/api/enquiry/staff?tenant=${tenant}&id=${id}`);
      setD(r);
      setStatus(r.record.status);
      setError("");
    } catch (e) {
      setError((e as Error).message);
    }
  }, [tenant, id]);
  useEffect(() => {
    // Load the enquiry whenever the id or workspace changes.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setD(null);
    setNote("");
    setNotice("");
    void load();
  }, [load]);

  const save = async () => {
    if (!d) return;
    setBusy(true);
    setError("");
    try {
      await request("/api/enquiry/staff", { tenant_id: tenant, id: d.record.id, status, note });
      setNote("");
      setNotice(status === d.record.status ? "Note added to the history." : `Moved to ${statusLabel(status)}.`);
      await load();
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  const e = d?.record;
  const facts: [string, [string, string][]][] = e
    ? [
        [
          "Contact",
          [
            ["Name", e.name],
            ["Phone", e.phone],
            ["Company or property", e.organisation],
          ],
        ],
        [
          "Request",
          [
            ["Service", serviceLabel(e.service)],
            ["Approx. headcount", headcountLabel(e.headcount)],
            ["Site location", e.location],
            ["Message", e.message || "—"],
          ],
        ],
        [
          "Where it came from",
          [
            ["Page", e.page || "—"],
            ["Referrer", e.referrer || "—"],
            ["Campaign", [e.utm_source, e.utm_medium, e.utm_campaign].filter(Boolean).join(" · ") || "—"],
            ["Received", when(e.created_at)],
          ],
        ],
      ]
    : [];
  const wa = e ? waNumber(e.phone) : null;

  return (
    <div className="recruit-page">
      <div className="recruit-page-top">
        <Crumbs items={[["Website enquiries", "/enquiries"], [e ? e.reference_code : "Enquiry", null]]} />
      </div>
      {error && (
        <p className="ops-error" role="alert">
          {error}
        </p>
      )}
      {!e ? (
        !error && <span className="ops-skeleton" style={{ height: 320, display: "block" }} />
      ) : (
        <>
          <header className="recruit-person">
            <div>
              <h2>{e.organisation}</h2>
              <p>
                {e.name} · {e.reference_code} · received {when(e.created_at)}
              </p>
              <p className="recruit-list-badges">
                <span className={"ops-badge " + statusTone(e.status)}>{statusLabel(e.status)}</span>
                {e.duplicate_of && <span className="ops-badge warn">Enquired before</span>}
              </p>
            </div>
            <div className="recruit-contact">
              <a className="ops-button" href={"tel:" + e.phone.replace(/[^\d+]/g, "")}>
                <Phone size={16} /> Call {e.phone}
              </a>
              {wa && (
                <a className="ops-button accent" href={waLink(e.phone, e.name.split(" ")[0], e.reference_code)} target="_blank" rel="noopener noreferrer">
                  <MessageCircle size={16} /> WhatsApp
                </a>
              )}
            </div>
          </header>

          {d!.related.length > 0 && (
            <div className="ops-note recruit-dup">
              <strong>Same phone number sent {d!.related.length === 1 ? "one other enquiry" : d!.related.length + " other enquiries"}.</strong>
              {d!.related.map((r: Row) => (
                <Link key={r.id} className="recruit-link" href={`/enquiries?id=${r.id}`}>
                  {r.reference_code} · {serviceLabel(r.service)} · {statusLabel(r.status)} · {when(r.created_at)}
                </Link>
              ))}
            </div>
          )}

          <div className="recruit-columns">
            <div className="recruit-col">
              {facts.map(([title, rows]) => (
                <section key={title} className="ops-card recruit-section">
                  <h3>{title}</h3>
                  <dl className="recruit-facts">
                    {rows.map(([k, v]) => (
                      <div key={k}>
                        <dt>{k}</dt>
                        <dd style={k === "Message" || k === "Referrer" ? { whiteSpace: "pre-wrap", overflowWrap: "anywhere" } : undefined}>{v}</dd>
                      </div>
                    ))}
                  </dl>
                </section>
              ))}
            </div>
            <div className="recruit-col">
              <section className="ops-card recruit-section">
                <h3>Change status</h3>
                <CardChoice
                  name="status"
                  legend="Choose the status"
                  columns="wide"
                  value={status}
                  onChange={(v) => {
                    setStatus(v);
                    setNotice("");
                  }}
                  options={enquiryStatuses.map((s) => ({ value: s, title: enquiryStatusLabels[s] + (s === e.status ? " (current)" : ""), hint: enquiryStatusHelp[s] }))}
                />
                <label className="recruit-note">
                  <span>Note (optional)</span>
                  <textarea rows={3} maxLength={1000} value={note} onChange={(ev) => setNote(ev.target.value)} placeholder="e.g. Called; survey on Monday 11 am at the site" />
                </label>
                {notice && (
                  <p className="ops-success" role="status">
                    {notice}
                  </p>
                )}
                <button className="ops-button" disabled={busy || (status === e.status && !note.trim())} onClick={() => void save()}>
                  <Check size={16} /> {status === e.status ? "Add note" : `Move to ${statusLabel(status)}`}
                </button>
              </section>

              <section className="ops-card recruit-section">
                <h3>History</h3>
                <ol className="recruit-history">
                  {d!.events.map((v: Row) => (
                    <li key={v.id}>
                      <strong>
                        {v.action === "submitted"
                          ? "Sent from the website"
                          : v.action === "status_changed"
                            ? `${statusLabel(v.from_status)} → ${statusLabel(v.to_status)}`
                            : "Note"}
                      </strong>
                      {v.note && <span>{v.note}</span>}
                      <small>
                        {when(v.created_at)}
                        {v.actor_name ? " · " + v.actor_name : ""}
                      </small>
                    </li>
                  ))}
                </ol>
              </section>
            </div>
          </div>
          <div className="recruit-page-foot">
            <Link className="ops-button secondary" href="/enquiries">
              <ArrowLeft size={16} /> Back to enquiries
            </Link>
          </div>
        </>
      )}
    </div>
  );
}
