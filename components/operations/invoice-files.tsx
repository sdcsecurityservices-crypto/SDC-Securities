"use client";
import { useCallback, useEffect, useState } from "react";
import { Download, FileText, Trash2, Upload } from "lucide-react";
import { request, useWorkspace } from "./shell";
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Row = Record<string, any>;
const monthLabel = (d: string) =>
  new Date(d + "T00:00:00+05:30").toLocaleDateString("en-IN", { month: "long", year: "numeric", timeZone: "Asia/Kolkata" });
/** Invoice files. SDC staff upload and remove them; client users view and download. */
export function InvoiceFiles({ limit }: { limit?: number }) {
  const m = useWorkspace(),
    t = m.tenant_id,
    staff = ["admin", "hr_payroll", "operations_manager", "senior_manager"].includes(m.role);
  const [rows, setRows] = useState<Row[] | null>(null),
    [clients, setClients] = useState<Row[]>([]),
    [client, setClient] = useState(""),
    [month, setMonth] = useState(() => new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" }).slice(0, 7)),
    [file, setFile] = useState<File | null>(null),
    [busy, setBusy] = useState(false),
    [error, setError] = useState(""),
    [notice, setNotice] = useState(""),
    [fileKey, setFileKey] = useState(0);
  const load = useCallback(
    () =>
      request(`/api/invoice-files?tenant=${t}`)
        .then((d) => setRows(d.rows))
        .catch((e) => setError((e as Error).message)),
    [t],
  );
  useEffect(() => {
    void load();
  }, [load]);
  useEffect(() => {
    if (!staff) return;
    request(`/api/foundation/clients?tenant=${t}&limit=100`)
      .then((d) => setClients(d.rows))
      .catch((e) => setError((e as Error).message));
  }, [t, staff]);
  const send = async (init: RequestInit, done: string) => {
    setBusy(true);
    setError("");
    setNotice("");
    try {
      const r = await fetch("/api/invoice-files", init),
        d = (await r.json()) as { error?: string };
      if (!r.ok) throw Error(d.error || "Request failed");
      setNotice(done);
      await load();
      return true;
    } catch (e) {
      setError((e as Error).message);
      return false;
    } finally {
      setBusy(false);
    }
  };
  const upload = async () => {
    if (!file) return;
    const f = new FormData();
    f.set("tenant", t);
    f.set("client", client);
    f.set("month", month);
    f.set("file", file);
    if (await send({ method: "POST", body: f }, "Invoice uploaded. The client can see it now.")) {
      setFile(null);
      setFileKey((k) => k + 1);
    }
  };
  const open = async (id: string) => {
    try {
      const d = await request(`/api/foundation-files?tenant=${t}&download=${id}`);
      window.location.assign(d.url);
    } catch (e) {
      setError((e as Error).message);
    }
  };
  return (
    <>
      {staff && !limit && (
        <form
          className="ops-card invoice-upload"
          onSubmit={(e) => {
            e.preventDefault();
            void upload();
          }}
        >
          <label>
            Client
            <select required value={client} onChange={(e) => setClient(e.target.value)}>
              <option value="">Select…</option>
              {clients.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </label>
          <label>
            Billing month
            <input type="month" required value={month} onChange={(e) => setMonth(e.target.value)} />
          </label>
          <label>
            Invoice file (PDF, PNG or JPEG, up to 10 MB)
            <input
              key={fileKey}
              type="file"
              required
              accept="application/pdf,image/png,image/jpeg"
              onChange={(e) => setFile(e.target.files?.[0] || null)}
            />
          </label>
          <button className="ops-button" disabled={busy || !file || !client}>
            <Upload size={16} /> {busy ? "Uploading…" : "Upload invoice"}
          </button>
        </form>
      )}
      {error && (
        <p className="ops-error" role="alert">
          {error}
        </p>
      )}
      {notice && (
        <p className="ops-success" role="status">
          {notice}
        </p>
      )}
      <ul className="invoice-list">
        {(rows || []).slice(0, limit).map((r) => (
          <li key={r.id}>
            <FileText size={20} aria-hidden />
            <div>
              <strong>{monthLabel(r.billing_month)}</strong>
              <small>
                {staff && r.clients?.name ? `${r.clients.name} · ` : ""}
                {r.file_name} · {Math.max(1, Math.round(r.size_bytes / 1024))} KB
              </small>
            </div>
            <button className="ops-button secondary" onClick={() => void open(r.id)}>
              <Download size={15} /> Download
            </button>
            {staff && !limit && (
              <button
                className="ops-button secondary"
                disabled={busy}
                aria-label={`Remove ${r.file_name}`}
                onClick={() => {
                  if (window.confirm(`Remove ${r.file_name}? The client will no longer see it.`))
                    void send(
                      {
                        method: "DELETE",
                        headers: { "Content-Type": "application/json" },
                        body: JSON.stringify({ tenant_id: t, id: r.id, row_version: r.row_version }),
                      },
                      "Invoice removed.",
                    );
                }}
              >
                <Trash2 size={15} />
              </button>
            )}
          </li>
        ))}
      </ul>
      {rows && !rows.length && (
        <p className="ops-empty">{staff ? "No invoices uploaded yet." : "No invoices yet. They appear here when SDC uploads them."}</p>
      )}
    </>
  );
}
