"use client";

// The site survey form saves every enquiry to SDC Command (POST /api/enquiry
// on the app, cross-origin from the static public site) and shows a
// reference number. If saving fails, the visitor can still send the same
// message by WhatsApp, phone or email, which is how the form used to work.
import { useEffect, useRef, useState } from "react";
import { Mail, MessageCircle, Phone } from "lucide-react";
import { BASE, company, services, whatsappLink } from "./data";
import { enquiryHeadcounts, enquiryServices, headcountLabel, normaliseEnquiryPhone, serviceLabel } from "@/lib/enquiries/options";
import "./enquiry-form.css";

const REMOTE_ENDPOINT = `${process.env.NEXT_PUBLIC_ENQUIRY_ENDPOINT || "https://app.sdcsecurity.in/api/enquiry"}`;

/** Same host as the app (or local development): post to the relative path. */
function endpoint() {
  try {
    const remote = new URL(REMOTE_ENDPOINT);
    if (window.location.host === remote.host || /^(localhost|127\.0\.0\.1|\[::1\])$/.test(window.location.hostname)) return "/api/enquiry";
  } catch {}
  return REMOTE_ENDPOINT;
}

const value = (f: FormData, k: string) => String(f.get(k) ?? "").trim();

const enquiryText = (f: FormData) =>
  `Hello SDC,\n\nI would like to request a site survey.\n\nName: ${value(f, "name")}\nPhone: ${value(f, "phone")}\nOrganisation: ${value(f, "company")}\nService: ${serviceLabel(value(f, "service"))}\nSite location: ${value(f, "location")}\nApprox. headcount: ${headcountLabel(value(f, "headcount"))}\nMessage: ${value(f, "message") || "-"}\n`;

const mailtoLink = (body: string) => `mailto:${company.email}?subject=${encodeURIComponent("Site survey request")}&body=${encodeURIComponent(body)}`;

function payload(f: FormData, startedAt: number) {
  const sp = new URLSearchParams(window.location.search);
  return {
    enquiry: {
      name: value(f, "name"),
      phone: value(f, "phone"),
      organisation: value(f, "company"),
      service: value(f, "service"),
      headcount: value(f, "headcount"),
      location: value(f, "location"),
      message: value(f, "message"),
      page: window.location.pathname.slice(0, 300),
      utm_source: (sp.get("utm_source") || "").slice(0, 100),
      utm_medium: (sp.get("utm_medium") || "").slice(0, 100),
      utm_campaign: (sp.get("utm_campaign") || "").slice(0, 100),
      referrer: (document.referrer || "").slice(0, 500),
    },
    website: value(f, "website"),
    started_at: startedAt,
  };
}

type State =
  | { kind: "idle" }
  | { kind: "sending" }
  | { kind: "saved"; reference: string }
  | { kind: "whatsapp" }
  | { kind: "failed"; reason: string; body: string };

export function EnquiryForm() {
  const [state, setState] = useState<State>({ kind: "idle" });
  const serviceRef = useRef<HTMLSelectElement>(null);
  const startedAt = useRef(0);
  useEffect(() => {
    startedAt.current = Date.now();
    // Preselect the service when arriving from a service page (?service=slug).
    const slug = new URLSearchParams(window.location.search).get("service");
    const name = services.find((s) => s.slug === slug)?.name;
    const match = enquiryServices.find((s) => s.value === slug || s.label === name);
    if (match && serviceRef.current) serviceRef.current.value = match.value;
  }, []);

  const send = async (form: HTMLFormElement, f: FormData) => {
    const body = enquiryText(f);
    if (!normaliseEnquiryPhone(value(f, "phone"))) {
      setState({ kind: "failed", reason: "Please check the phone number, for example 98450 12345 or 080 2345 6789.", body: "" });
      (form.elements.namedItem("phone") as HTMLInputElement | null)?.focus();
      return;
    }
    setState({ kind: "sending" });
    try {
      const r = await fetch(endpoint(), {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(payload(f, startedAt.current)),
      });
      const d = (await r.json().catch(() => ({}))) as { reference?: string; code?: string; message?: string };
      if (r.status === 201 && d.reference) {
        setState({ kind: "saved", reference: d.reference });
        form.reset();
        window.dispatchEvent(new CustomEvent("sdc:lead", { detail: { kind: "form" } }));
        return;
      }
      const reason =
        d.code === "throttled"
          ? "We already have your enquiry from this number and will call you soon."
          : d.code === "invalid" && d.message
            ? `${d.message}. Please check the form, or send it another way.`
            : d.code === "captcha"
              ? "We could not confirm the form was filled in by a person."
              : "We could not save your enquiry just now.";
      setState({ kind: "failed", reason, body });
    } catch {
      setState({ kind: "failed", reason: "We could not reach SDC just now.", body });
    }
  };

  return (
    <form
      className="v2-form"
      onSubmit={(e) => {
        e.preventDefault();
        if (state.kind === "sending") return;
        const form = e.currentTarget;
        const f = new FormData(form);
        if ((e.nativeEvent as SubmitEvent).submitter?.getAttribute("value") === "whatsapp") {
          window.open(whatsappLink(enquiryText(f)), "_blank", "noopener,noreferrer");
          setState({ kind: "whatsapp" });
          return;
        }
        void send(form, f);
      }}
    >
      <div className="v2-form-grid">
        <label>
          <span>Your name</span>
          <input name="name" required minLength={2} maxLength={100} autoComplete="name" />
        </label>
        <label>
          <span>Phone</span>
          <input name="phone" type="tel" required maxLength={20} autoComplete="tel" inputMode="tel" />
        </label>
        <label className="v2-form-wide">
          <span>Company or property</span>
          <input name="company" required minLength={2} maxLength={100} autoComplete="organization" />
        </label>
        <label>
          <span>Service</span>
          <select name="service" ref={serviceRef} defaultValue="" required>
            <option value="" disabled>
              Choose a service
            </option>
            {enquiryServices.map((s) => (
              <option key={s.value} value={s.value}>
                {s.label}
              </option>
            ))}
          </select>
        </label>
        <label>
          <span>Approx. headcount</span>
          <select name="headcount" defaultValue="" required>
            <option value="" disabled>
              Choose a range
            </option>
            {enquiryHeadcounts.map((h) => (
              <option key={h.value} value={h.value}>
                {h.label}
              </option>
            ))}
          </select>
        </label>
        <label className="v2-form-wide">
          <span>Site location</span>
          <input name="location" required minLength={2} maxLength={120} placeholder="Area and city, for example Whitefield, Bengaluru" />
        </label>
        <label className="v2-form-wide">
          <span>
            Message <small>(optional)</small>
          </span>
          <textarea name="message" rows={3} maxLength={1000} />
        </label>
        {/* Left empty by people; filled in by many automated scripts. */}
        <div className="v2-form-trap" aria-hidden="true">
          <label>
            Website
            <input name="website" type="text" tabIndex={-1} autoComplete="off" defaultValue="" />
          </label>
        </div>
      </div>
      <p className="v2-form-help">
        &ldquo;Request a site survey&rdquo; sends your details to SDC and we call you back. &ldquo;Send on WhatsApp
        instead&rdquo; opens WhatsApp with the message ready, and you review it before it goes. By sending, you agree that
        SDC may contact you about this request.
      </p>
      <div className="v2-form-actions">
        <button className="v2-btn v2-btn--primary" type="submit" value="survey" disabled={state.kind === "sending"}>
          <Mail size={17} aria-hidden="true" />
          <span>{state.kind === "sending" ? "Sending…" : "Request a site survey"}</span>
        </button>
        <button className="v2-btn v2-btn--secondary" type="submit" value="whatsapp" disabled={state.kind === "sending"}>
          <MessageCircle size={17} aria-hidden="true" />
          <span>Send on WhatsApp instead</span>
        </button>
      </div>
      <p className="v2-form-privacy">
        We save your details to respond to your enquiry and use them for nothing else. See our{" "}
        <a href={`${BASE}/privacy`}>Privacy Policy</a>.
      </p>
      <div role="status" aria-live="polite">
        {state.kind === "saved" && (
          <p className="v2-form-note">
            Thank you. Your reference is <strong>{state.reference}</strong>. We will call you within one working day. If
            it is urgent, call {company.phoneDisplay}.
          </p>
        )}
        {state.kind === "whatsapp" && (
          <p className="v2-form-note">
            Your message is ready in WhatsApp. If nothing opened, call {company.phoneDisplay} or email {company.email}.
          </p>
        )}
        {state.kind === "failed" && (
          <div className="v2-form-note v2-form-note--error">
            <p>{state.reason}</p>
            {state.body && (
              <>
                <p>Please send it another way. Your message is filled in for you.</p>
                <p className="v2-form-fallback">
                  <a className="v2-btn v2-btn--secondary" href={whatsappLink(state.body)} target="_blank" rel="noopener noreferrer">
                    <MessageCircle size={17} aria-hidden="true" />
                    <span>WhatsApp</span>
                  </a>
                  <a className="v2-btn v2-btn--secondary" href={`tel:${company.phone}`}>
                    <Phone size={17} aria-hidden="true" />
                    <span>Call {company.phoneDisplay}</span>
                  </a>
                  <a className="v2-btn v2-btn--secondary" href={mailtoLink(state.body)}>
                    <Mail size={17} aria-hidden="true" />
                    <span>Email</span>
                  </a>
                </p>
              </>
            )}
          </div>
        )}
      </div>
    </form>
  );
}
