"use client";

// Vercel Web Analytics for the public website: page views, plus one event per
// lead action (a call, WhatsApp or email tap, or an enquiry saved by the form),
// tagged with the page it came from. No cookies; nothing personal is sent.
import { useEffect } from "react";

type Va = (kind: "event", props: { name: string; data?: Record<string, string> }) => void;

function track(name: string, data: Record<string, string>) {
  const w = window as unknown as { va?: Va; vaq?: unknown[][] };
  // The script may still be loading: queue the call the way Vercel's snippet does.
  if (!w.va) w.va = (...args: unknown[]) => void (w.vaq = w.vaq || []).push(args);
  w.va("event", { name, data });
}

export function LeadTracking() {
  useEffect(() => {
    const page = () => window.location.pathname;
    const onClick = (e: MouseEvent) => {
      const a = (e.target as Element | null)?.closest?.("a[href]");
      if (!a) return;
      const href = a.getAttribute("href") || "";
      const kind = href.startsWith("tel:")
        ? "Call"
        : /^https:\/\/(wa\.me|api\.whatsapp\.com)\//.test(href)
          ? "WhatsApp"
          : href.startsWith("mailto:")
            ? "Email"
            : null;
      if (kind) track(`Lead: ${kind}`, { page: page() });
    };
    const onLead = (e: Event) => {
      const kind = (e as CustomEvent<{ kind?: string }>).detail?.kind || "form";
      track(kind === "form" ? "Lead: Enquiry form" : `Lead: ${kind}`, { page: page() });
    };
    document.addEventListener("click", onClick, { capture: true });
    window.addEventListener("sdc:lead", onLead);
    return () => {
      document.removeEventListener("click", onClick, { capture: true });
      window.removeEventListener("sdc:lead", onLead);
    };
  }, []);
  return <script async src="/_vercel/insights/script.js" />;
}
