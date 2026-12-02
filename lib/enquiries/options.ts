// Website enquiry values stored in the database. The same lists are checked by
// public.website_submit_enquiry (supabase/migrations/20261120090000_website_enquiries.sql);
// change both together.

export const enquiryServices = [
  { value: "security", label: "Security services" },
  { value: "facility-management", label: "Facility management" },
  { value: "housekeeping", label: "Housekeeping" },
  { value: "manpower", label: "Manpower supply" },
  { value: "payroll-compliance", label: "Payroll & compliance" },
  { value: "multiple", label: "More than one service" },
] as const;

export const enquiryHeadcounts = [
  { value: "1-5", label: "1 to 5 people" },
  { value: "6-20", label: "6 to 20 people" },
  { value: "21-50", label: "21 to 50 people" },
  { value: "50+", label: "More than 50 people" },
  { value: "unsure", label: "Not sure yet" },
] as const;

export const enquiryStatuses = ["new", "contacted", "survey_booked", "quoted", "won", "lost", "spam"] as const;
export type EnquiryStatus = (typeof enquiryStatuses)[number];

export const enquiryStatusLabels: Record<EnquiryStatus, string> = {
  new: "New",
  contacted: "Contacted",
  survey_booked: "Survey booked",
  quoted: "Quoted",
  won: "Won",
  lost: "Lost",
  spam: "Spam",
};

export const enquiryStatusHelp: Record<EnquiryStatus, string> = {
  new: "Not yet called",
  contacted: "Spoken to; next step agreed",
  survey_booked: "Site survey date fixed",
  quoted: "Proposal or quote sent",
  won: "Contract agreed",
  lost: "Went elsewhere or not going ahead",
  spam: "Not a real enquiry",
};

export const serviceValues = enquiryServices.map((s) => s.value) as [string, ...string[]];
export const headcountValues = enquiryHeadcounts.map((h) => h.value) as [string, ...string[]];

export const serviceLabel = (v: string | null | undefined) => enquiryServices.find((s) => s.value === v)?.label ?? (v || "—");
export const headcountLabel = (v: string | null | undefined) => enquiryHeadcounts.find((h) => h.value === v)?.label ?? (v || "—");

/**
 * Indian mobile numbers become +91XXXXXXXXXX. Anything else that looks like a
 * phone number (a landline with STD code, an international number) is kept as
 * typed with spaces tidied. Null when it is not a phone number at all.
 */
export function normaliseEnquiryPhone(raw: string): string | null {
  const v = (raw || "").trim().replace(/\s+/g, " ");
  if (!/^[0-9+ -]{6,20}$/.test(v) || /\+/.test(v.slice(1))) return null;
  let d = v.replace(/\D/g, "");
  if (d.length === 12 && d.startsWith("91")) d = d.slice(2);
  else if (d.length === 11 && d.startsWith("0")) d = d.slice(1);
  if (/^[6-9]\d{9}$/.test(d)) return "+91" + d;
  const digits = v.replace(/\D/g, "");
  return digits.length >= 6 && digits.length <= 15 ? v : null;
}
