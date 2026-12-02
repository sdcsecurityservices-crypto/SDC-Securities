import { z } from "zod";
import { identity, json, sameOrigin, databaseError, failure } from "@/lib/foundation/http";
import { cappedJson } from "@/lib/foundation/body";
import { enquiryStatuses } from "@/lib/enquiries/options";
export const dynamic = "force-dynamic";

// Staff view of website enquiries. Every call runs as the signed-in user; the
// database functions check sdc_private.is_operator (admin, operations
// manager, senior manager) and record every change.
const uuid = z.string().uuid();

const notFound = (error: { code?: string; message: string }) =>
  error.code === "P0002" ? json({ error: "Enquiry not found." }, 404) : databaseError(error);

export async function GET(req: Request) {
  try {
    const a = await identity();
    if (a.error) return a.error;
    const u = new URL(req.url),
      p = (k: string) => u.searchParams.get(k) || "",
      t = uuid.parse(p("tenant"));
    if (p("id")) {
      const { data, error } = await a.db.rpc("website_get_enquiry", { p_tenant: t, p_enquiry: uuid.parse(p("id")) });
      return error ? notFound(error) : json(data);
    }
    const { data, error } = await a.db.rpc("website_list_enquiries", {
      p_tenant: t,
      p_status: p("status") ? z.enum(enquiryStatuses).parse(p("status")) : "",
      p_search: p("q").slice(0, 60),
      p_offset: Math.min(100000, Math.max(0, Number(p("offset")) || 0)),
      p_limit: 50,
    });
    return error ? databaseError(error) : json(data);
  } catch (e) {
    return failure(e, "Enquiries unavailable");
  }
}

export async function POST(req: Request) {
  try {
    if (!sameOrigin(req)) return json({ error: "Invalid origin" }, 403);
    const a = await identity();
    if (a.error) return a.error;
    const b = await cappedJson<Record<string, unknown>>(req, 8000);
    if (b === null) return json({ error: "Request too large" }, 413);
    const { data, error } = await a.db.rpc("website_set_enquiry_status", {
      p_tenant: uuid.parse(b.tenant_id),
      p_enquiry: uuid.parse(b.id),
      p_status: z.enum(enquiryStatuses).parse(b.status),
      p_note: z.string().max(1000).default("").parse(b.note ?? ""),
    });
    return error ? notFound(error) : json({ record: data });
  } catch (e) {
    if (e instanceof z.ZodError) return json({ error: e.issues.map((x) => x.message).join(" · ") }, 400);
    return failure(e, "Enquiry update failed");
  }
}
