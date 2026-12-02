# Training materials: trainer review checklist

The four induction course decks, the in-app course pages and the overview video were drafted from official public sources on 2 Dec 2026.
Every deck is marked **DRAFT - trainer review required**. Remove that status (`"status"` in `content/training/<course>.json`) only after SDC's trainer has worked through the items below.

| Course | Slides (deck) | Lessons | Quick checks | Practicals | Sources |
|---|---|---|---|---|---|
| Karnataka guard basics: role, law and limits | 27 content slides | 7 | 18 | 3 | 6 |
| Access control, patrolling and report writing | 28 content slides | 7 | 18 | 3 | 4 |
| Fire, medical and emergency response | 32 content slides | 7 | 20 | 4 | 16 |
| Women and child safety, conduct and calming people down | 28 content slides | 7 | 17 | 3 | 7 |

## How to change content

1. Edit `content/training/<course>.json` (lessons, slides, checks, practicals, sources, review_notes).
2. Rebuild decks and PDFs: `NODE_PATH=<dir with pptxgenjs> APPLY_THEME=<pptx skill>/scripts/apply_theme.js tools/training-materials/build.sh <course>`.
3. Optional: `python3 tools/training-materials/balance-answers.py content/training/<course>.json` to spread correct answers over A-D.
4. Video: edit `content/training/overview-video.json`, then `node tools/training-materials/build-video.cjs` (macOS, Google Chrome, ffmpeg).

## Karnataka guard basics: role, law and limits

- [ ] PSARA AMENDED 15 MAY 2026: the Jan Vishwas (Amendment of Provisions) Act, 2026 changed PSARA from 15 May 2026 (S6). The amended text was NOT opened (India Code and MHA blocked automated access). PSARA was checked against the 2005 enacted text only. Penalty amounts and prison terms in ss.20-21 are therefore deliberately left out; the uniform slide says only that it is an offence. A trainer must open the current India Code text (updated to 15 May 2026) and confirm ss.20 and 21 before sign-off, and change the Lesson 3 slide 1 wording if s.21 was decriminalised.
- [ ] KARNATAKA RULES NOT VERIFIED: no official Karnataka copy could be opened. Secondary sources mention the Karnataka Private Security Agencies Rules, 2008 and a draft Karnataka Private Security Agencies Rules, 2022 (21 Nov 2022), but whether the 2022 rules were finally notified is unconfirmed. The course uses the Central Model Rules 2020 (S2) for training, ID card and uniform items. Confirm from the Karnataka Gazette / Home Department which rules apply, and whether they differ on ID card form, uniform items or training hours.
- [ ] KARNATAKA COMMON UNIFORM: a press report said Karnataka police proposed a common uniform for private guards. Not verified in any official order. Confirm whether any Karnataka uniform order exists.
- [ ] CONTROLLING AUTHORITY: Lesson 2 slide 1 has '[confirm]' for who the Controlling Authority is in Karnataka. Not verified; fill in from the Karnataka notification.
- [ ] TRAINING HOURS: S2 r.8(1) requires entry-level training of 100 hours classroom plus 60 hours field over at least 20 working days (condensed 40+16 hours for ex-servicemen/ex-police). This 7-hour course is one module of that, not the full training. Confirm the Karnataka syllabus.
- [ ] SEARCHING: no primary source was found that expressly says a private guard has no power to search. The lesson states that PSARA and the BNSS sections read give a guard no search power (true of what was read: PSARA has no search provision). Consent, same-gender checks, no strip search and no touching beyond policy are stated as SDC/site policy, not as statute. Have a lawyer confirm the wording. BNSS search provisions for police (e.g. search of a woman by a woman) were not opened and are not cited.
- [ ] WOMAN SUSPECT: BNSS s.43(1) proviso (no touching a woman for arrest) speaks of a police officer. The advice to private guards (call a woman guard and police, do not touch) is SDC good practice built on that rule, not a direct legal duty. Confirm wording.
- [ ] BNSS s.43(2) says a person making an arrest may use 'all means necessary' if the person resists. The course deliberately teaches minimum force and calling police instead. Trainer to confirm this stricter SDC stance.
- [ ] SOURCE HOSTING: India Code PDFs (PSARA, BNSS, BNS) returned HTTP 403 to automated fetch. Texts were read from: PRS-hosted PSARA 2005 enacted text, Delhi Police Academy BNSS handbook, BPR&D (MHA) BNS handbook hosted by WB Home Dept, and Rajasthan State Judicial Academy material reproducing the commencement notifications. Cross-check each cited section against India Code before printing.
- [ ] PLACEHOLDERS TO FILL: [SDC licence number] (Lesson 1 slide 2); [SDC uniform colours and items] (Lesson 3 slide 2, Practical 1); [client policy] for searches (Lesson 6 slide 1); [SDC policy] on phone and social media (Lesson 7 slide 3); [confirm] Controlling Authority (Lesson 2 slide 1); [confirm current rules] Karnataka rules (Lesson 2 slide 2).
- [ ] Lesson 7 slide 3 (everyday site secrets) has no legal source; it is SDC practice that applies PSARA s.18 to daily work.
- [ ] Lesson 1 slide 4 'write what happens in your notebook' relies on r.14(3) (carry notebook and pen); keeping an incident register is SDC practice, not a cited rule.
- [ ] Model Rules r.8(2)(m) still says 'Indian Penal Code'; the course teaches BNS since IPC was replaced on 1 July 2024.

## Access control, patrolling and report writing

- [ ] Lesson titles are proposed; match them to the course card in SDC Command before sign-off.
- [ ] Fill these placeholders before use: [Site post orders], [Site visitor register format], [Site visitor pass format], [Site vehicle search rules], [Site inward material register format], [Site gate pass format], [List of authorised gate pass signatories], [Site key list and authorised holders], [Site emergency key procedure], [Site patrol route and checkpoints], [Site patrol system, e.g. QR tags or paper checkpoint sheet], [Site emergency and control room numbers], [SDC procedure for detaining a person], [Site occurrence book format], [SDC incident report format].
- [ ] Rule 8(2) of the 2020 Model Rules (guard syllabus) does not name access control, patrolling or report writing as subjects. It names physical security, examining ID papers, reading English letters and numbers on ID documents, FIR procedure and security equipment. Access control, patrolling and post duties appear in rule 4(3), the licensee's syllabus. The course content on these topics rests on the NSQF Security Guard qualification (S4) and SDC procedure.
- [ ] The registers named in PSARA s.15 and Form X (Registers A-D) are kept by the agency, not at the gate. Visitor, vehicle, material, key and occurrence-book registers are not set by PSARA or the Model Rules; they are SDC/client procedure. The 'say' text states this; confirm SDC's register set and formats.
- [ ] Slides with no source (Keep keys safe; Example incident report) are SDC procedure or fictional; confirm they match SDC practice.
- [ ] Changing patrol timing, both guards signing the occurrence book, and the no-tear/no-whitener rule are presented as SDC procedure, not law; confirm.
- [ ] Karnataka's own rules under PSARA s.25 were not checked; the Central Model Rules 2020 were used. Confirm the Karnataka rules say the same on photo ID display, notebook and badges (rule 14 of the Model Rules).
- [ ] The 'Stopping a person' slide (BNSS s.40) and the 'Facts, not opinions' reference to BNSS s.173 should be read by SDC's legal adviser before the course is delivered. SDC must decide its detention procedure; guards should not be encouraged to arrest.
- [ ] Rule 8(1) of the Model Rules requires 100 hours of classroom training and 60 hours of field training for entry-level guards. This 12-hour course covers only part of that; confirm how it fits SDC's full induction.
- [ ] The QG-03-OA-04021-2025-V2-MEPSC qualification file is listed on the NQR as valid until 08/05/2028 and shows 'Adopted Qualification: No'; confirm it is the right national reference for SDC.
- [ ] The example incident report is fictional (name 'R. Kumar', ID 0000, 'Store B'); keep the 'EXAMPLE ONLY' label on every format (slide, app, video).
- [ ] Pass mark and validity are not yet known (null); set them from the course card.

## Fire, medical and emergency response

- [ ] PLACEHOLDERS to fill per site before use: [Site control room number], [Site address and landmark], [Fire alarm point locations], [Main switch location], [Extinguisher types and locations at this site], [Extinguisher check register], [Assembly point location], [Exit routes and floor plan], [Head count list and who holds it], [Site plan for people needing help], [First aid kit location].
- [ ] Emergency numbers: 112 verified on MHA ERSS 2.0 guidelines (S1) and PIB (S2). 101 verified on the KSFES home page notice (S4, Kannada text, viewed 2 Dec 2026). 108 in Karnataka, and 181/1098 running alongside 112 there, come from a PTI news report (S5), not a government page; 181 and 1098 themselves are verified on PIB (S2, S3). Trainer to test-dial or confirm 108, 181 and 1098 from a Bengaluru phone before sign-off.
- [ ] CPR rate: the Indian COLS guideline (S6) states 120 compressions a minute and depth at least 5 cm, not more than 6 cm. The Indian First Aid Manual (S7) says 100 a minute, not more than 120, and 5-6 cm. Slides teach '100-120 a minute, about 2 a second' and state the COLS figure of 120 in the narration. Medical reviewer to confirm which figure SDC wants on the slide.
- [ ] COLS (S6) says compression-only CPR may be less effective after drowning, trauma, asphyxia and in children, where CPR with breaths may help. The course teaches adult COLS only; decide whether to add a referral to fuller CPR training.
- [ ] AED (defibrillator) use is not taught: COLS (S6) does not include it. If any site has an AED, add a site-specific slide and practical step.
- [ ] PASS (S14) comes from a Canadian government fire marshal page because no Indian official page giving PASS could be opened. The steps match the operating instructions IS 15683 requires on every extinguisher label (S9). Trainer to show the actual labels on the site's extinguishers and confirm with the fire officer.
- [ ] IS 2190:2010 (S8) and IS 15683:2006 (S9) were read; BIS lists IS 15683:2018 as current and a 2024 revision of IS 2190 exists. Check the classes, Table 3 suitability, colour (red) and inspection intervals against the current editions before sign-off. Class F (kitchen oil) is named only as a class; no extinguisher advice is given for it. Add if any site has a kitchen.
- [ ] IS 2190 (S8, 11.12) says trained, competent persons inspect extinguishers at least monthly; guards only do a visual check on rounds. Confirm who does the formal monthly and annual checks at each site.
- [ ] National Building Code of India 2016 Part 4 could not be opened (no public copy found). NDMA's fire-safety page is image-only. Evacuation slides rely on Delhi Fire Service (S12), Goa Fire Services (S13), NIDM/MHA (S11) and the Indian First Aid Manual (S7). Align with each site's fire NOC and evacuation plan.
- [ ] SDC procedure, not quoted from a source: 'Guide visitors; they do not know the way', the head-count method and list, and who gives the all-clear to re-enter. Confirm these match SDC's emergency SOP.
- [ ] Goa Fire Services (S13) says do not switch off the whole building's power in a fire, while Delhi Fire Service (S12) says switch off power to the burning equipment. Slides teach both (equipment off, building on). Confirm with the site's electrical/fire officer, especially where there is a single main switch.
- [ ] Good Samaritan point (Lesson 1) is from the Indian First Aid Manual's summary of the MoRTH Good Samaritan guidelines of May 2015 (S7), which cover road accidents. The later Supreme Court ruling was not opened. Legal reviewer to confirm wording.
- [ ] Tourniquets: the Indian First Aid Manual (S7) allows them only when direct pressure fails or there are many casualties, and only for well-trained first aiders. The course does not teach tourniquets; decide whether to add.
- [ ] Earthquake advice is from NIDM (S11). Flood advice is from NDMA urban floods (S16). Bomb threat, suspicious object and crowd crush are not covered; decide whether 'Other emergencies' needs them, with an official source.
- [ ] Check answers are 0-based indexes (the app shows 'ABCD'[answer]). Run tools/training-materials/balance-answers.py if a balanced answer spread is wanted.
- [ ] This file replaced an earlier fire-medical.json written at 18:11 the same day by another session. That version cited sources not re-opened here (Karnataka State Police site, NCW helplines page, CBSE Class XII first-aid text); compare if anything from it should be kept.
- [ ] All content is plain English draft. Kannada and Hindi versions need a native-speaker check, especially every number and step.

## Women and child safety, conduct and calming people down

- [ ] PLACEHOLDERS to fill per site before use: [Client IC contact], [SDC IC contact], [Site escalation contact], [Site child-protection contact], [Site search rule], [SDC use-of-force rule], [Event booth location], [SDC hand-over rule], [SDC welfare contact].
- [ ] Lesson 1 slide 2 says a woman guard checks a woman visitor and bags are checked in open view. These are presented as site practice, not law; I did not verify a legal source. Confirm against SDC SOPs and each client's search rule.
- [ ] Childline 1098 is NOT on any slide. I could not open an official page confirming it (PIB release PRID 1933794 and the Lok Sabha/Rajya Sabha answers blocked automated access). Search excerpts of those pages say 1098 is the 24x7 Child Helpline under Mission Vatsalya, integrated with ERSS-112 and functional in all States/UTs. The trainer should confirm and, if confirmed, add 1098 to Lesson 4 slide 4 and the child role-play.
- [ ] Karnataka helplines left out: Vanitha Sahayavani 1091 (Bengaluru City Police) appears only in news and NGO pages; I could not confirm current status on an official Karnataka Police page. Confirm with Bengaluru City Police before adding. The Tele-MANAS check question uses 1091 only as a wrong option; replace it if 1091 is added as a real helpline.
- [ ] POSH Act text: indiacode.nic.in blocked the fetcher, so sections were read from a reproduced copy of the Act (iimshillong.ac.in). Sections cited (2(n), 2(o), 3, 4, 9(1), 16, 19) should be spot-checked against the India Code text.
- [ ] POCSO sections (2(1)(d), 19(1), 21(1), 23(2)) were verified through the MWCD Model Guidelines (2013), which quote them; the Act text itself could not be opened. POCSO was amended in 2019; my understanding is the amendment did not change ss.19, 21 or 23, but confirm against the current India Code text. s.21(2) (head of an institution failing to report a subordinate) was not verified and is not used.
- [ ] BNS sections 74, 75, 77, 78, 79 are verified by heading only (UP Police comparative table). Penalties were not verified and are deliberately not stated.
- [ ] NDMA crowd guide (2014): ndma.gov.in links returned 404 and the Goa SDMA copy had an expired certificate. Crowd content is cited from the Government of Punjab SOP, which states it was made after referring to the NDMA guide. Swap in the NDMA original if SDC can obtain it.
- [ ] No NIMHANS de-escalation document was opened. Lesson 5 relies on WHO Psychological First Aid communication and calming guidance, adapted for security work (distance, hands visible, standing to the side, offering choices are general practice, not from the WHO text). Trainer should confirm these against SDC's own de-escalation SOP.
- [ ] POCSO wording: the slide says not reporting 'can mean up to 6 months jail, or fine' (s.21(1): imprisonment up to six months, or fine, or both). Keep this wording; do not overstate.
- [ ] Child-abuse content is kept non-graphic. Role-play 2 instructs the child-player to use no graphic details; trainers should brief role-players beforehand and allow any trainee to step out.
- [ ] Kannada/Hindi versions: the English is kept short for translation. Have a native speaker check legal terms (Internal Committee, voyeurism, stalking) in any translation.
