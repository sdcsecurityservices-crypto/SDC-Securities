import {
  identity,
  json,
  databaseError,
  sameOrigin,
  clientIp,
} from "@/lib/foundation/http";
import { z } from "zod";
import { cappedJson } from "@/lib/foundation/body";
export const dynamic = "force-dynamic";
export async function GET(req: Request) {
  try {
    const a = await identity();
    if (a.error) return a.error;
    const tenant = z
      .string()
      .uuid()
      .parse(new URL(req.url).searchParams.get("tenant"));
    const today = new Date().toLocaleDateString("en-CA", {
      timeZone: "Asia/Kolkata",
    });
    const month = today.slice(0, 7),
      start = `${month}-01`,
      end = new Date(
        Number(month.slice(0, 4)),
        Number(month.slice(5, 7)),
        0,
        12,
      ).toLocaleDateString("en-CA");
    const [summary, analytics, findings, incidents, roster, guards, courses, notifications] =
      await Promise.all([
        a.db.rpc("command_summary", { p_tenant: tenant }),
        a.db.rpc("service_analytics", {
          p_tenant: tenant,
          p_from: start,
          p_to: end,
          p_site: null,
        }),
        a.db
          .from("field_findings")
          .select(
            "id,site_id,title,kind,severity,status,target_date,updated_at,row_version",
          )
          .eq("tenant_id", tenant)
          .eq("kind", "weakness")
          .not("status", "in", "(closed,verified)")
          .is("deleted_at", null)
          .order("target_date", { ascending: true })
          .limit(50),
        a.db
          .from("field_incidents")
          .select("id,site_id,title,severity,status,occurred_at,row_version")
          .eq("tenant_id", tenant)
          .not("status", "eq", "closed")
          .is("deleted_at", null)
          .order("occurred_at", { ascending: false })
          .limit(25),
        a.db.rpc("roster_board", {
          p_tenant: tenant,
          p_site: null,
          p_from: today,
          p_days: 1,
        }),
        a.db.rpc("client_guard_training", { p_tenant: tenant }),
        a.db
          .from("training_courses")
          .select("id,title,duration_hours,field_hours")
          .eq("tenant_id", tenant)
          .is("deleted_at", null)
          .order("title")
          .limit(100),
        a.db
          .from("workforce_notifications")
          .select("id,title,body,href,created_at,read_at")
          .eq("tenant_id", tenant)
          .order("created_at", { ascending: false })
          .limit(12),
      ]);
    for (const result of [
      summary,
      analytics,
      findings,
      incidents,
      roster,
      guards,
      courses,
      notifications,
    ])
      if (result.error) return databaseError(result.error);
    return json({
      summary: summary.data,
      analytics: analytics.data,
      findings: findings.data,
      incidents: incidents.data,
      // Only what the portal shows: no employee record fields beyond the roster name.
      roster: (roster.data || []).map((r: Record<string, unknown>) => ({
        id: r.id,
        site_name: r.site_name,
        post_name: r.post_name,
        shift_name: r.shift_name,
        full_name: r.full_name,
        starts_at: r.starts_at,
        attendance: r.attendance,
      })),
      guards: guards.data,
      courses: courses.data,
      notifications: notifications.data,
    });
  } catch {
    return json(
      { error: "Client portal data is temporarily unavailable." },
      400,
    );
  }
}

export async function POST(req: Request) {
  try {
    if (!sameOrigin(req)) return json({ error: "Invalid origin" }, 403);
    const a = await identity();
    if (a.error) return a.error;
    const b = z.object({
      tenant_id: z.string().uuid(),
      action: z.enum(["notification_read", "risk_transition"]),
      id: z.string().uuid(),
      row_version: z.number().int().nonnegative().optional(),
      status: z.enum(["acknowledged", "risk_accepted"]).optional(),
      comment: z.string().min(3).max(4000).optional(),
      signoff: z.string().min(3).max(150).optional(),
    }).parse(await cappedJson(req, 10000));
    const tenant = b.tenant_id;
    const action = b.action;
    if (action === "notification_read") {
      const { data, error } = await a.db.rpc("notification_read", {
        p_tenant: tenant,
        p_id: b.id,
      });
      return error ? databaseError(error) : json({ record: data });
    }
    const status = b.status!;
    const { data, error } = await a.db.rpc("field_transition", {
      p_tenant: tenant,
      p_kind: "findings",
      p_id: b.id,
      p_version: b.row_version!,
      p_status: status,
      p_comment: b.comment!,
      p_signoff: b.signoff!,
      p_ip: clientIp(req),
    });
    return error ? databaseError(error) : json({ record: data });
  } catch (e) {
    return json(
      { error: e instanceof z.ZodError ? e.issues.map((x) => x.message).join(" · ") : "Client action could not be completed" },
      400,
    );
  }
}
