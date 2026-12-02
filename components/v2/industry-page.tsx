// One landing page per industry (/industries/<slug>), so a search such as
// "hospital security services in Bengaluru" lands on a page about exactly that.
// The content is the industry's entry in data.ts plus the questions below.
import { Check, Moon } from "lucide-react";
import { JsonLd, pageMeta, serviceSchema } from "./seo";
import { BASE, SURVEY_URL, clients, industries, industryBySlug, serviceBySlug, type ClientFilter, type IndustrySlug, type PhotoKey } from "./data";
import { Accent, Btn, Chapter, CtaBand, Eyebrow, Faq, HeroCompact, Pic, Rule, ServiceLinks, industryIcons } from "./ui";

// Illustrative shifts, built only from how SDC works.
export const scenario: Record<IndustrySlug, { title: string; beats: [string, string][] }> = {
  healthcare: {
    title: "A night shift on a maternity ward",
    beats: [
      ["22:00", "A trained lady guard checks in at the ward entrance with a selfie and GPS."],
      ["23:40", "A late visitor is checked against the ward’s post orders and logged."],
      ["06:00", "Handover. The hospital sees the night’s check-ins and rounds in its portal."],
    ],
  },
  education: {
    title: "Evening at a ladies’ hostel",
    beats: [
      ["18:00", "Lady guards take over the hostel gate and check in on the guard app."],
      ["21:00", "Rounds of the blocks, each logged from the app as it happens."],
      ["07:00", "The campus administrator reads the night’s record the next morning."],
    ],
  },
  corporate: {
    title: "Monday morning at reception",
    beats: [
      ["07:30", "Housekeeping has floors, washrooms and pantries ready."],
      ["08:45", "Visitors are received, logged and given access as the post orders say."],
      ["10:00", "The facility team sees coverage for every post in one portal."],
    ],
  },
  industrial: {
    title: "A truck at the gate after dark",
    beats: [
      ["20:10", "The gate guard checks the vehicle and material and records it."],
      ["20:30", "A round of the perimeter, logged from the guard app."],
      ["02:00", "A guard practised in live fire drills holds the next round."],
    ],
  },
  residential: {
    title: "A night shift at a gated community",
    beats: [
      ["19:00", "The night guard checks in at the gate. Deliveries are logged."],
      ["23:00", "Rounds of the towers and parking, recorded from the guard app."],
      ["07:00", "The association sees the record, not just a register."],
    ],
  },
};

export const photoFor: Record<IndustrySlug, PhotoKey> = {
  healthcare: "fireDemoLine",
  education: "lineup",
  corporate: "trainer",
  industrial: "fireDrillTeam",
  residential: "fireBriefing",
};

/** What people search for, per industry, and the questions buyers ask. */
const industrySearch: Record<
  IndustrySlug,
  { title: string; description: string; h1: string; clientFilters: ClientFilter[]; faq: { q: string; a: string }[] }
> = {
  healthcare: {
    title: "Hospital Security Services in Bengaluru | SDC Security",
    description:
      "Security guards, lady guards and housekeeping for hospitals, medical colleges and care homes in Bengaluru and Karnataka. Trained for wards, ICUs, maternity and OPD.",
    h1: "Hospital security services",
    clientFilters: ["healthcare"],
    faq: [
      {
        q: "Are your guards trained for hospital work?",
        a: "Yes. Hospital guards are trained for patient dignity, calm de-escalation with distressed families, and Code Pink drills for infant safety, on top of PSARA basic training and a site induction on your wards and contacts.",
      },
      {
        q: "Can you staff wards, maternity and OPD with lady guards?",
        a: "Yes. Women’s posts such as wards, maternity and OPD are staffed by trained lady guards, day and night. When a post is marked as a women’s post, our deployment planner will not roster anyone else on it.",
      },
      {
        q: "Do you also provide hospital housekeeping?",
        a: "Yes. Hospital housekeeping is supervised every shift, and infection control and biomedical waste segregation are part of the training path.",
      },
      {
        q: "Which hospitals do you work with?",
        a: "Our healthcare clients include R. L. Jalappa Hospital and Sri Devaraj Urs Medical College in Kolar. References are available on request.",
      },
      {
        q: "How do we get started?",
        a: "Book a free site survey. We walk the hospital, assess entrances, wards, ICUs, maternity and night routes, and give you a written post plan with posts, shifts and headcount.",
      },
    ],
  },
  education: {
    title: "School & College Security Services in Bengaluru | SDC",
    description:
      "Security guards and lady guards for schools, colleges, universities and hostels in Bengaluru: gate control, visitor records, campus patrols and housekeeping.",
    h1: "School and college security services",
    clientFilters: ["education"],
    faq: [
      {
        q: "Do you provide lady guards for ladies’ hostels?",
        a: "Yes. Ladies’ hostels and libraries are staffed by trained lady guards, including at night. Our deployment planner will not roster anyone else on a women’s post.",
      },
      {
        q: "How do you keep track of who enters the campus?",
        a: "Guards run visitor management and gate control at every entrance, and patrols across blocks, hostels and grounds are recorded on the SDC guard app, so the administration can see the record the next morning.",
      },
      {
        q: "Can you also handle campus housekeeping?",
        a: "Yes. Classrooms, washrooms and common areas can be cleaned by SDC housekeeping staff under the same supervisor as your security team.",
      },
      {
        q: "Which schools do you work with?",
        a: "Our education clients include National Public School at Sarjapur Road and M.S. Palya, and Sri Devaraj Urs Medical College in Kolar.",
      },
      {
        q: "How do we get started?",
        a: "Book a free site survey. We walk the campus, assess gates, blocks, hostels and night routes, and give you a written post plan with posts, shifts and headcount.",
      },
    ],
  },
  corporate: {
    title: "Corporate & Office Security Services in Bengaluru | SDC",
    description:
      "Professional security guards, front office staff and housekeeping for offices, IT parks and corporate campuses in Bengaluru, with a client portal for every post.",
    h1: "Corporate and office security services",
    clientFilters: ["retail"],
    faq: [
      {
        q: "Are your guards suited to a corporate reception?",
        a: "Yes. Corporate guards are trained in courteous front-of-house manner, visitor coordination and access control as set out in your post orders.",
      },
      {
        q: "Can you provide reception and front office staff too?",
        a: "Yes. Front office and reception staff are available through our manpower supply service, along with office cleaning and facility upkeep.",
      },
      {
        q: "How will our facility team know every post is covered?",
        a: "Guards check in with a selfie and GPS at the start of every shift, and your team sees coverage, incidents and reports for your sites in the SDC client portal.",
      },
      {
        q: "Who pays PF and ESI for the staff?",
        a: "SDC does. Every person we deploy is on SDC’s payroll, with EPF and ESI paid and a payslip every month.",
      },
      {
        q: "How do we get started?",
        a: "Book a free site survey. We walk your office or campus and give you a written post plan with posts, shifts and headcount.",
      },
    ],
  },
  industrial: {
    title: "Factory & Warehouse Security Services in Bengaluru | SDC",
    description:
      "Industrial security guards for factories, warehouses and construction sites in Bengaluru and Karnataka: perimeter patrols, vehicle and material checks, fire readiness.",
    h1: "Factory and warehouse security services",
    clientFilters: ["industry", "infrastructure"],
    faq: [
      {
        q: "Do your guards check vehicles and material at the gate?",
        a: "Yes. Gate guards check and record vehicles and material in and out, and perimeter rounds are logged on the SDC guard app as they happen.",
      },
      {
        q: "Are your guards trained for fire emergencies?",
        a: "Yes. Our guards practise with extinguishers and fire hoses in live fire drills as part of their training.",
      },
      {
        q: "Can you supply workers for loading and the shop floor?",
        a: "Yes. Industrial, factory and loading workforce is available through our manpower supply service, along with industrial and warehouse cleaning.",
      },
      {
        q: "Which industrial sites do you guard?",
        a: "Our clients include Universal Textile Mills, Milky Mist, Geltec, Asal Foods, Saify Ind, KPTCL and construction companies such as Power Hills Construction and Ramalingam Construction.",
      },
      {
        q: "How do we get started?",
        a: "Book a free site survey. We walk the perimeter, gates and yards and give you a written post plan with posts, shifts and headcount.",
      },
    ],
  },
  residential: {
    title: "Apartment Security Services in Bengaluru | SDC Security",
    description:
      "Security guards for apartments, gated communities and villas in Bengaluru: gate and visitor control, night patrols the association can see, housekeeping and upkeep.",
    h1: "Apartment and gated community security",
    clientFilters: ["homes"],
    faq: [
      {
        q: "How do you handle visitors and deliveries at the gate?",
        a: "The gate guard receives residents, visitors and deliveries as your association’s post orders say, and logs them, so there is a record rather than just a register.",
      },
      {
        q: "Can the association see the night patrols?",
        a: "Yes. Rounds of the towers, parking and common areas are recorded from the SDC guard app, and the association can see the record.",
      },
      {
        q: "Do you also provide housekeeping and maintenance for apartments?",
        a: "Yes. Apartment housekeeping, landscaping and garden maintenance, and facility upkeep such as electrical, plumbing and pest control, can all come from SDC as one accountable partner.",
      },
      {
        q: "Which residential clients do you serve?",
        a: "Our residential and real-estate clients include VBHC, Vedaanta Senior Living, RK Gardenia, Indya Estates and Subha Builders & Developers.",
      },
      {
        q: "How do we get started?",
        a: "Book a free site survey. We walk the community, assess gates, towers, parking and night routes, and give you a written post plan with posts, shifts and headcount.",
      },
    ],
  },
};

export const industryPath = (slug: IndustrySlug) => `${BASE}/industries/${slug}`;

export function industryMetadata(slug: IndustrySlug) {
  const s = industrySearch[slug];
  return pageMeta(`/industries/${slug}`, s.title, s.description);
}

export function IndustryPage({ slug }: { slug: IndustrySlug }) {
  const ind = industryBySlug(slug);
  const search = industrySearch[slug];
  const Icon = industryIcons[ind.icon];
  const sc = scenario[slug];
  const survey = `${SURVEY_URL.replace("#survey", "")}?service=${ind.services[0]}#survey`;
  const served = clients.filter((c) => search.clientFilters.includes(c.filter));
  const others = industries.filter((i) => i.slug !== slug);
  return (
    <>
      <JsonLd data={serviceSchema(`/industries/${slug}`, `${search.h1} in Bengaluru`, search.description)} />
      <HeroCompact
        crumbs={[{ label: "Industries", href: `${BASE}/industries` }, { label: ind.name }]}
        eyebrow={`${ind.name} · Bengaluru and Karnataka`}
        title={
          <>
            {search.h1} in Bengaluru. <Accent>{ind.line}</Accent>
          </>
        }
        lead={ind.text}
        actions={
          <>
            <Btn href={survey}>Request a free site survey</Btn>
            <Btn href="#how" variant="ghost">
              How SDC serves it
            </Btn>
          </>
        }
      />

      <section id="how" className="v2-ind" aria-labelledby="ind-how">
        <div className="v2-ind-media">
          <div className="v2-ind-photo">
            <Pic photo={photoFor[slug]} sizes="(min-width: 900px) 50vw, 100vw" scan={false} />
          </div>
          <aside className="v2-shift-card v2-dark" aria-label={`Scenario: ${sc.title}`}>
            <p className="v2-mono-cap">
              <Moon size={14} aria-hidden="true" /> Scenario · illustrative
            </p>
            <h3>{sc.title}</h3>
            <ol>
              {sc.beats.map(([t, d]) => (
                <li key={t}>
                  <span className="v2-mono">{t}</span>
                  <span>{d}</span>
                </li>
              ))}
            </ol>
          </aside>
        </div>
        <div className="v2-ind-copy">
          <div className="v2-ind-head">
            <span className="v2-ind-icon" aria-hidden="true">
              <Icon size={26} strokeWidth={1.5} />
            </span>
            <span className="v2-mono-cap">{ind.name}</span>
          </div>
          <Rule />
          <h2 className="v2-h2" id="ind-how">
            What your site needs, <Accent>and how we serve it.</Accent>
          </h2>
          <div className="v2-vs">
            <div className="v2-vs-col">
              <p className="v2-vs-head">Typical risks and needs</p>
              <ul>
                {ind.needs.map((n) => (
                  <li key={n}>{n}</li>
                ))}
              </ul>
            </div>
            <div className="v2-vs-col v2-vs-col--sdc">
              <p className="v2-vs-head">How SDC serves it</p>
              <ul>
                {ind.serve.map((n) => (
                  <li key={n}>
                    <Check size={17} strokeWidth={2.4} aria-hidden="true" />
                    <span>{n}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
          {served.length > 0 && (
            <>
              <p className="v2-mono-cap v2-mix-label">Trusted by</p>
              <ul className="v2-women-posts" aria-label={`${ind.name} clients`}>
                {served.map((c) => (
                  <li key={c.name + (c.place || "")} className="v2-chip">
                    {c.name}
                    {c.place ? `, ${c.place}` : ""}
                  </li>
                ))}
              </ul>
            </>
          )}
        </div>
      </section>

      <Chapter tone="stone" labelledBy="ind-services" className="v2-ch--tight">
        <h2 className="v2-h3" id="ind-services" style={{ marginBottom: 22 }}>
          Recommended service mix
        </h2>
        <ServiceLinks list={ind.services.map(serviceBySlug)} heading="Recommended service mix" />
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
          <Faq items={search.faq} />
        </div>
      </Chapter>

      <Chapter tone="paper" labelledBy="ind-others" className="v2-ch--tight">
        <h2 className="v2-h3" id="ind-others" style={{ marginBottom: 18 }}>
          Other industries we serve
        </h2>
        <div className="v2-mix">
          {others.map((o) => (
            <Btn key={o.slug} href={industryPath(o.slug)} variant="secondary" className="v2-btn--sm">
              {o.name}
            </Btn>
          ))}
          <Btn href={`${BASE}/lady-guards`} variant="secondary" className="v2-btn--sm">
            Lady security guards
          </Btn>
        </div>
      </Chapter>

      <CtaBand
        title={
          <>
            Your site next. <Accent>Let’s walk it together.</Accent>
          </>
        }
      >
        <Btn href={survey}>Request a free site survey</Btn>
      </CtaBand>
    </>
  );
}
