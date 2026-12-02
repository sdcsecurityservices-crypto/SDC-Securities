import type { Metadata } from "next";
import { Check } from "lucide-react";
import { BASE, SURVEY_URL, company, industryBySlug, serviceBySlug } from "@/components/v2/data";
import { industryPath } from "@/components/v2/industry-page";
import { JsonLd, pageMeta, serviceSchema } from "@/components/v2/seo";
import { Accent, Btn, Chapter, CtaBand, Eyebrow, Faq, HeroCompact, Pic, Rule, ServiceLinks, Ticks } from "@/components/v2/ui";

// "Lady security guards in Bengaluru" is one of the most common searches for a
// security agency, so it has a page of its own. Facts only from how SDC works.
const title = "Lady Security Guards in Bengaluru | SDC Security";
const description =
  "Trained lady security guards in Bengaluru for hospital wards, maternity and OPD, ladies’ hostels, schools, offices and apartments. PSARA-licensed, ex-servicemen-led.";

export const metadata: Metadata = pageMeta("/lady-guards", title, description);

const posts = [
  { where: "Hospitals", text: "Wards, maternity and OPD, day and night.", href: industryPath("healthcare") },
  { where: "Colleges and schools", text: "Ladies’ hostels and libraries, including night shifts.", href: industryPath("education") },
  { where: "Offices", text: "Reception, visitor coordination and access control.", href: industryPath("corporate") },
  { where: "Apartments", text: "Gates and common areas in residential communities.", href: industryPath("residential") },
];

const promises = [
  "Trained lady guards on every post you mark as a women’s post",
  "Our deployment planner will not roster anyone else on a women’s post",
  "PSARA basic training and a site induction before the first shift",
  "Selfie and GPS check-in every shift, visible in your client portal",
  "EPF and ESI paid for every guard, a payslip every month",
];

const faq = [
  {
    q: "Do you provide lady security guards in Bengaluru?",
    a: "Yes. SDC deploys trained lady guards across Bengaluru and Karnataka for hospitals, colleges and hostels, offices and residential communities.",
  },
  {
    q: "Are lady guards available for night shifts?",
    a: "Yes. Women’s posts such as wards, maternity, OPD and ladies’ hostels are staffed by lady guards on every shift, including nights.",
  },
  {
    q: "How are your lady guards trained?",
    a: "Every guard completes PSARA basic training and a site induction on your layout, codes and contacts before the first shift, with refreshers every 6 to 12 months. Hospital posts add patient dignity, de-escalation and Code Pink drills.",
  },
  {
    q: "Can you guarantee only women on a women’s post?",
    a: "Yes. When a post is marked as a women’s post, SDC’s deployment planner will not roster anyone else on it.",
  },
  {
    q: "Is SDC licensed?",
    a: `Yes. SDC holds PSARA licence ${company.psara} and is ISO 9001:2015 certified for security, housekeeping and manpower supply.`,
  },
  {
    q: "How do we get started?",
    a: "Book a free site survey. We walk your site with you, mark the women’s posts, and give you a written post plan with posts, shifts and headcount.",
  },
];

export default function LadyGuardsPage() {
  const survey = `${SURVEY_URL.replace("#survey", "")}?service=security#survey`;
  return (
    <>
      <JsonLd data={serviceSchema("/lady-guards", "Lady security guards", description)} />
      <HeroCompact
        crumbs={[{ label: "Services", href: `${BASE}/services` }, { label: "Lady guards" }]}
        eyebrow="Women’s safety · Bengaluru and Karnataka"
        title={
          <>
            Lady security guards in Bengaluru. <Accent>Women’s spaces, guarded by women.</Accent>
          </>
        }
        lead="Wards, maternity, OPD, ladies’ hostels and libraries need trained women officers on every shift. SDC staffs them with trained lady guards as a matter of course."
        actions={
          <>
            <Btn href={survey}>Request a free site survey</Btn>
            <Btn href={`tel:${company.phone}`} variant="ghost" icon="phone">
              Call {company.phoneDisplay}
            </Btn>
          </>
        }
      />

      <Chapter tone="paper" labelledBy="lg-where">
        <div className="v2-split v2-split--top">
          <div>
            <Rule />
            <Eyebrow>Where they work</Eyebrow>
            <h2 className="v2-h2" id="lg-where">
              The posts that <Accent>need a woman on them.</Accent>
            </h2>
            <ul className="v2-ticks v2-ticks--1" style={{ marginTop: 22 }}>
              {posts.map((p) => (
                <li key={p.where}>
                  <Check size={17} strokeWidth={2.4} aria-hidden="true" />
                  <span>
                    <a className="v2-link" href={p.href}>
                      {p.where}
                    </a>
                    : {p.text}
                  </span>
                </li>
              ))}
            </ul>
          </div>
          <div className="v2-scan-host">
            <Pic photo="classroom" sizes="(min-width: 900px) 45vw, 100vw" />
          </div>
        </div>
      </Chapter>

      <Chapter tone="stone" labelledBy="lg-promise">
        <div className="v2-split v2-split--top">
          <div className="v2-scan-host">
            <Pic photo="lineup" sizes="(min-width: 900px) 45vw, 100vw" />
          </div>
          <div>
            <Rule />
            <Eyebrow>What you can count on</Eyebrow>
            <h2 className="v2-h2" id="lg-promise">
              A rule, <Accent>not a request.</Accent>
            </h2>
            <div style={{ marginTop: 22 }}>
              <Ticks items={promises} />
            </div>
          </div>
        </div>
      </Chapter>

      <Chapter tone="canvas" labelledBy="faq-title">
        <div className="v2-split v2-split--top">
          <div>
            <Rule />
            <Eyebrow>Questions</Eyebrow>
            <p className="v2-h2" aria-hidden="true">
              Asked <Accent>and answered.</Accent>
            </p>
          </div>
          <Faq items={faq} />
        </div>
      </Chapter>

      <Chapter tone="paper" labelledBy="lg-related" className="v2-ch--tight">
        <h2 className="v2-h3" id="lg-related" style={{ marginBottom: 22 }}>
          Related services
        </h2>
        <ServiceLinks list={[serviceBySlug("security"), serviceBySlug("housekeeping"), serviceBySlug("manpower")]} />
        <p style={{ marginTop: 18 }}>
          <a className="v2-link" href={industryPath("healthcare")}>
            {industryBySlug("healthcare").name}: hospital security
          </a>
        </p>
      </Chapter>

      <CtaBand
        title={
          <>
            Mark your women’s posts. <Accent>We’ll staff them.</Accent>
          </>
        }
      >
        <Btn href={survey}>Request a free site survey</Btn>
      </CtaBand>
    </>
  );
}
