import { careersTenant } from "@/lib/careers/server";
import { SITE_URL } from "@/lib/site";

export { anonDb } from "@/lib/careers/server";

// Server-only enquiry configuration. Enquiries go to the same workspace as
// careers applications unless ENQUIRY_TENANT_ID points somewhere else.
export const enquiryTenant = () => process.env.ENQUIRY_TENANT_ID || careersTenant();

/**
 * Origins allowed to post the public enquiry form: the public website
 * (static export, posts cross-origin), this app itself, and any extra origins
 * listed in ENQUIRY_ALLOWED_ORIGINS (comma separated, e.g. a preview host).
 */
export function enquiryOrigins(req: Request) {
  const allowed = new Set<string>(["https://sdcsecurity.in", "https://www.sdcsecurity.in", "https://app.sdcsecurity.in", "https://careers.sdcsecurity.in"]);
  const add = (v: string | undefined) => {
    if (!v) return;
    try {
      allowed.add(new URL(v.trim()).origin);
    } catch {}
  };
  add(SITE_URL);
  add(SITE_URL.replace("://", "://www."));
  add(process.env.APP_URL);
  add(new URL(req.url).origin);
  for (const o of (process.env.ENQUIRY_ALLOWED_ORIGINS || "").split(",")) add(o);
  const host = req.headers.get("x-forwarded-host") || req.headers.get("host");
  if (host) {
    allowed.add("https://" + host);
    if (process.env.NODE_ENV !== "production") allowed.add("http://" + host);
  }
  if (process.env.NODE_ENV !== "production") {
    allowed.add("http://localhost:3000");
    allowed.add("http://localhost:5173");
  }
  return allowed;
}
