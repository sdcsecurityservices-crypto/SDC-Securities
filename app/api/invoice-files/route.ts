import { identity, json, sameOrigin, databaseError, failure } from "@/lib/foundation/http";
import { cappedForm, cappedJson } from "@/lib/foundation/body";
import { z } from "zod";
export const dynamic = "force-dynamic";
const uuid = z.string().uuid(),
  month = z.string().regex(/^\d{4}-(0[1-9]|1[0-2])$/),
  bucket = "sdc-foundation";
// Invoices are files SDC uploads for a client. Row-level security decides who sees them.
export async function GET(req: Request) {
  try {
    const a = await identity();
    if (a.error) return a.error;
    const u = new URL(req.url),
      t = uuid.parse(u.searchParams.get("tenant"));
    const { data, error } = await a.db
      .from("foundation_documents")
      .select("id,client_id,file_name,size_bytes,billing_month,created_at,row_version,clients(name)")
      .eq("tenant_id", t)
      .eq("category", "invoice")
      .is("deleted_at", null)
      .order("billing_month", { ascending: false })
      .order("created_at", { ascending: false })
      .limit(100);
    return error ? databaseError(error) : json({ rows: data });
  } catch (e) {
    return failure(e, "Invoices could not be loaded.");
  }
}
export async function POST(req: Request) {
  try {
    if (!sameOrigin(req)) return json({ error: "Invalid request origin." }, 403);
    const a = await identity();
    if (a.error) return a.error;
    const f = await cappedForm(req, 11000000);
    if (!f) return json({ error: "Maximum file size is 10 MB." }, 413);
    const t = uuid.parse(f.get("tenant")),
      client = uuid.parse(f.get("client")),
      period = month.parse(f.get("month"));
    const { data: member } = await a.db
      .from("memberships")
      .select("role")
      .eq("tenant_id", t)
      .eq("user_id", a.user.id)
      .eq("active", true)
      .maybeSingle();
    if (!member || !["admin", "hr_payroll", "operations_manager", "senior_manager"].includes(member.role))
      return json({ error: "Only SDC finance and operations staff can upload invoices." }, 403);
    const file = f.get("file");
    if (
      !(file instanceof File) ||
      file.size < 1 ||
      file.size > 10485760 ||
      !["application/pdf", "image/jpeg", "image/png"].includes(file.type)
    )
      return json({ error: "Choose a PDF, PNG or JPEG up to 10 MB." }, 400);
    const bytes = new Uint8Array(await file.arrayBuffer());
    const valid =
      file.type === "application/pdf"
        ? Buffer.from(bytes.slice(0, 5)).toString() === "%PDF-"
        : file.type === "image/png"
          ? Buffer.from(bytes.slice(0, 8)).toString("hex") === "89504e470d0a1a0a"
          : bytes[0] === 255 && bytes[1] === 216 && bytes[2] === 255;
    if (!valid) return json({ error: "File content does not match its type." }, 400);
    const id = crypto.randomUUID(),
      path = `${t}/${id}/${file.name.replace(/[^a-zA-Z0-9._-]/g, "_").slice(-150)}`;
    const { error: uploaded } = await a.db.storage.from(bucket).upload(path, bytes, { contentType: file.type, upsert: false });
    if (uploaded) return json({ error: "The invoice could not be uploaded. Try again." }, 503);
    const { error } = await a.db.rpc("invoice_file_add", {
      p_tenant: t,
      p_id: id,
      p_client: client,
      p_month: `${period}-01`,
      p_name: file.name.slice(0, 150),
      p_mime: file.type,
      p_size: file.size,
      p_path: path,
    });
    if (error) {
      await a.db.storage.from(bucket).remove([path]);
      return databaseError(error);
    }
    return json({ id }, 201);
  } catch (e) {
    return failure(e, "Choose a client, month and file.");
  }
}
export async function DELETE(req: Request) {
  try {
    if (!sameOrigin(req)) return json({ error: "Invalid request origin." }, 403);
    const a = await identity();
    if (a.error) return a.error;
    const b = z
      .object({ tenant_id: uuid, id: uuid, row_version: z.number().int().nonnegative() })
      .parse(await cappedJson(req, 2000));
    const { data, error } = await a.db.rpc("invoice_file_remove", {
      p_tenant: b.tenant_id,
      p_id: b.id,
      p_version: b.row_version,
    });
    if (error) return databaseError(error);
    return data ? json({ ok: true }) : json({ error: "This invoice changed or is not yours to remove. Refresh and try again." }, 409);
  } catch (e) {
    return failure(e, "The invoice could not be removed.");
  }
}
