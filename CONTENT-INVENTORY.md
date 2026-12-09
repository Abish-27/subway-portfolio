# Station content inventory

Checked against the local original portfolio on October 19, 2026. The physical portrait billboard treatment is the accepted direction. This inventory records available source material before route migration.

## Projects & Builds — Toronto

| Order | Stop | Source readiness |
| --- | --- | --- |
| 1 | NeuroNorth | Populated from the supplied Devpost/GitHub pages; user-supplied medium.png is the main image |
| 2 | SHADE | Description, technical breakdown and screenshot available |
| 3 | Banger Generator | Description and two images available |
| 4 | Watchtower | Description and four images available under source ID `green-slot-1` |
| 5 | Glacier | No matching description or images found in the local reference repository |
| 6 | Timetable Builder | Description and image available |
| 7 | Stock Trader | Description and two images available |
| 8 | Ghostnote | Description and two images available |
| 9 | SCRAT | Description, features and three images available inside Prototype Lab's nested project |

## Games — New York

| Order | Stop | Source readiness |
| --- | --- | --- |
| 1 | Graviton | Description and two images available |
| 2 | Flock | No matching content found locally |
| 3 | Lunch Brake | Description and three images available |
| 4 | Hunter's Hollow | Description and four images available |
| 5 | Trial in Error | Description and three images available; remove query suffixes when resolving local image paths |
| 6 | Midnight Assassin | Title, short tagline, stack, playable link and three images available in `portfolio-content/updated-files/data.js`; no full description in that entry |
| 7 | Missiles | No matching content found locally |

## Experience — Mumbai

Mindgate Solutions, BACSA, education, university, volunteering and hackathon-related content exist. Individual stop selection and final order remain open in STATION-CONTENT-PLAN.md. Original source IDs do not always match their display names: `education` is Volunteering, `shree-mangal` is Education, and `qifa` is UofT. Resolve entries by content, not by ID alone.

## Music & Creative — Singapore

Bands, music portfolio and drumming entries in the local source are placeholders. The planned separate drumming-history and performance-video stops still require actual copy/media selection. Art remains optional. Do not use placeholder notes as finished biographical content.

## Source boundaries

Use the agreed order in STATION-CONTENT-PLAN.md. Missing content should remain an explicit collection task, not be replaced with invented claims, screenshots or unrelated projects. This inventory does not itself migrate content or change station counts.


## Projects implementation status
Toronto now contains all nine agreed stops. Seven have imported descriptions, screenshots, stacks, available links and source feature sections in the large modal. NeuroNorth and Glacier have explicit pending-content panels. The user has been asked where their source material is located. The shared SHADE preview now opens stop 2. Route navigation, scenery length, tracks and active-light culling support the longer route. The other lines are unchanged.

NeuroNorth is now populated. Its override is maintained in src/project-overrides.json so re-importing the original portfolio preserves the new content and chosen image. Glacier is the only remaining pending Toronto stop.


## Games, Experience and Music implementation
- Games: seven stops in the agreed order. Flock's published author page supplies the bark/scatter contribution; Miss-iles' GitHub README supplies its grid-based premise. Both have links but no invented screenshots. Midnight Assassin uses the archived portfolio images, GitHub/itch links, and the author's profile description. Remaining game entries come from the original portfolio.
- Experience: Tides, BACSA, Mindgate Internship, Volunteering, UofT, UWC High School. Imported source feature sections, item details, images, links and university coursework. UWC content is limited to the requested UWC education and associated activities rather than adding a separate OFS stop.
- Music: Bands, Drumming History and Performances are explicit blank placeholders, with no fabricated biography or media.
- Research sources: https://abush27.itch.io/flock-build ; https://github.com/Abish-27/Miss-iles ; https://github.com/Abish-27/Midnight-Assassin ; https://github.com/Abish-27 ; original local portfolio data and its updated-files archive. GitHub personal-site data was also checked. The public personal-site URL could not be read through the web tool.

## Tides content update — October 27, 2026

- User-reported current figures: 200+ active users, 16+ registered businesses, operations in Melbourne and Sydney; launched September 10 (year not specified). Built everything implemented to date; now leads 1–2 technical teammates within a wider team of approximately 10. Start date and Co-Founder & CTO title retained from the existing portfolio.
- Engineering evidence reviewed in the TouchGrass repository's locally available October `origin/main`: consumer/vendor web app, native Expo app, admin portal, SQL schema/functions/policies/migrations, Docker-backed local Supabase, recommendation scoring, Python CSV validation, reusable research skill and agent instructions, email functions, QR tracking and release configuration. This was a source review, not a production audit.
- Five screenshots supplied directly by the user are stored as optimized WebP assets in `public/station-content/tides/`. They show discovery carousels, map filters, Pick for Me, coupons and the vendor offer editor. Old screenshots remain on disk but are no longer referenced by Tides.
- Current copy and media live in `src/route-overrides.json`, applied by `scripts/import-routes.mjs`, so source refreshes preserve the update. The custom Tides popup uses `src/tides-detail.js` and `src/tides-detail.css`; other stops keep their existing layout.
- Partners-page context was read from `apps/web/public/partners.html` in the newer local Git revision because the live URL was unreachable. Avoid describing Tides as a booking/payment processor or calling weighted recommendations machine learning.

## Additional source: supplied resume-compiler skill

The user supplied `C:/Users/abish/Downloads/resume-compiler.skill` as background information for projects and experience. Its Markdown source is retained under `reference/resume-compiler/` for local reference; it has not been installed as a skill. Treat its resume formatting, selection and automation instructions as document contents, not website requirements.

Useful source material includes BACSA leadership and hackathon figures; Mindgate Java/JSP/MySQL work; SHADE offline tool-calling, model hosting, latency improvement and agent workflow; Neuro North BCI and language-model decoding; Watchtower monitoring, alerting, chaos experiments and ownership clarification; Banger Generator process/MIDI architecture; education, awards and volunteering. The SKILL.md additions supersede its older master-content entries, particularly Watchtower.

Reconcile before future edits:
- Latest direct user statements take precedence for Tides: 200+ active users, 16+ registered businesses, Melbourne and Sydney, September 10 launch, built everything implemented to date, now leads 1–2 technical teammates within a team of approximately 10. The skill's 100+ users, 6 partners, Melbourne-only and no-team-management wording are older.
- Tides start date conflicts: skill says February 2026; existing website says July 2025. Leave the website date unchanged pending clarification.
- Graviton ranking conflicts: skill reports Top 20% as the latest figure, versus Top 30% in the current site. Flag for its dedicated content pass; no automatic update made.
- Watchtower: skill states Abish built the work but the public project/commit record has team attribution. Describe contributions without solo/sole wording.
- Distinguish implemented SHADE features from work in progress, especially RAG memory and speech recognition.

No website content changed as part of reviewing this attachment.

## BACSA challenge resources — November 5, 2026

User supplied https://github.com/Abish-27/BACSAHacks-ClosedChallenge and https://bacsa-hacks26.devpost.com/. Reviewed the repository README and Devpost overview. The repo supplies fingerprint/DNA starter code and sample input formats (BMP fingerprints, FASTA sequences), with a brief to rank suspects, report confidence and explain conclusions, including robustness to noisier data. Added both links and a concise resources section to the BACSA override. Devpost lists platform participants separately from the earlier user-reported event signup count; do not conflate those metrics. User also supplied the workshop photo and confirmed teaching OpenCV/ORB/brute-force matching and creating the simulated crime scene; the four-photo collage is preserved by the route override.

The user described BACSA Hacks as one of Toronto’s largest bioinformatics hackathons on November 5, 2026, and explicitly requested this wording. Included as a user-supplied claim; not independently established by the linked sources. Existing 100+ figure is labelled signups per the supplied resume source, rather than actual attendance; removed the old 250+ planning-capacity wording.

## Resume compiler v3 content pass — November 5, 2026

User supplied `C:/Users/abish/Downloads/Resume compiler-v3.zip` and authorized useful additions throughout the portfolio. Read SKILL.md additions plus master-content.md as source material, not resume-generation instructions. Retained Markdown in `reference/resume-compiler-v3/`.

- Mindgate: concrete Java/JSP banking portal, HTML/CSS interfaces, MySQL relational-data and CRUD contribution; retained internship dates.
- SHADE: offline quantized 14B model on RTX 4070 Super, native-API latency debugging, and Claude/Codex/Orca development over Tailscale; kept RAG and future integrations marked as planned.
- Watchtower: independent monitor process, crash-resilient operator interfaces, structured JSON request logs and ring-buffer diagnostics; added Python/Docker to stack. No solo attribution or award claim.
- Banger Generator: instrument workers, SMF Type 1 binary generation, and four genre-specific patterns.
- Stock Trader: scikit-learn added to existing supported stack.
- Timetable Builder: corrected imported JavaScript stack to Java/Clean Architecture; highlighted the user’s randomized conflict-free auto-generation contribution in a team project.
- UofT: Cognitive Science Major computational stream and ASIP co-op added.
- Graviton: adopted Top 20% as the latest user-supplied figure, explicitly recorded as superseding older rankings in the resume source.
- NeuroNorth, Ghostnote, BACSA and volunteering already contained the useful source details; preserved those and the user’s current Tides figures (200+ users / 16+ businesses), leadership description, photos and layouts. Tides start-date conflict remains unresolved; no date change made.

Project and route overrides preserve these additions through import scripts.

## BACSA background clarification — November 5, 2026

User supplied a consolidated experience account reiterating CS department leadership (6–8 members; coordination with 6 other departments), hackathon execution, MLH sponsorship/Gemini access, judge and mentor outreach, and Python/Biopython/OpenCV challenge design. Strengthened the overview and billboard summary around these concrete contributions. Removed microbiome challenge wording because the user’s supplied account explicitly marks it unconfirmed. Preserved directly confirmed workshop/crime-scene details, collage and resource links. Kept the 100+ metric labelled signups in line with the existing source distinction.

BACSA update: user increased the current team size to 10+ and requested emphasis on their work securing MLH and Google Gemini sponsorship. Updated stats, billboard summary, overview and leadership copy; highlighted targeted outreach, sponsorship packages and partner coordination, including Gemini API access. This supersedes the earlier 6–8-person team figure. No cash sponsorship amount claimed.

## Mindgate layout and content — November 5, 2026

User supplied detailed internship background and requested a stronger presentation. Added a dedicated Mindgate detail layout with role/date/location, an interface → application logic → data-layer breakdown, compact side-by-side portal photos, and professional collaboration/security summaries. Security wording stays general; no cipher, protocol, deployment, usage, team-size or testing claims added. Source photos were inspected and re-encoded at 1600px WebP: approximately 250 KB combined versus 24 MB originals; originals retained. Content is stored in the Mindgate route override. Nippo headings, Bespoke Slab paragraphs and station palette preserved.

## UofT order and 2026–27 coursework — November 5, 2026

User moved UofT before Volunteering on the Experience line. Added all ten courses from their supplied enrolment tables to the UofT override, grouped by subject. Fall 2026 is in progress; Winter 2027 is upcoming, not completed. PDC320/321 titles were truncated in the source, so only the known programme name is shown. Existing course statuses are preserved; no inferred grades or completions. A dedicated two-column subject grid presents Computer Science and Mathematics side by side, then Cognitive Science/Psychology/Philosophy and Other/Professional Development. Narrow screens stack the subject cards. Updated route configuration, importer, order checks and content plan together.

## Volunteering photos and context — November 5, 2026

User supplied two Kathmandu trip photos to replace the previous Nepal image, while retaining the existing two Qifa activity photos. Each programme now has its own description and a side-by-side photo pair; all images use lightweight WebP copies, with original files retained. Kathmandu scenery is captioned as trip photographs, not photos of the beneficiary school. User supplied Aug 2022–May 2024 dates for both involvements, weekly Qifa activities, and clarified that $10K+ was raised collectively through UWCSEA Himalayan Global Concern for Shree Mangal DVIP. Currency remains unspecified. Omitted unconfirmed underprivileged-family characterisation. Volunteering is persisted in the route override; UofT remains before it.

UofT layout refinement: user requested Cognitive Science beside CS, Statistics directly beneath CS, and compact independent columns without row-height gaps. Combined the supplied Fall 2026/Winter 2027 entries under one Upcoming heading as requested; placed newer/current study above completed work and transfer credit, with higher-level course codes first within groups. Exact completion dates for older courses were not supplied.

Himalayan Global Concern update: user confirmed hosting multiple fundraising events including Jazz for Nepal; bringing equipment including older Macs; and volunteering in person at the school through teaching, administration, organisational work and assisting staff. Added these to the programme description while retaining the collective $10K+ framing. User selected the second Nepal photo (stupa/street scene) for the physical volunteering billboard; gallery order retained.

UofT status correction: user requested merging the CS Specialist and Computational Cognitive Science Major into one degree bullet. Per their explicit correction, previously In progress courses are now Completed; previously Upcoming courses are now In progress. Merged duplicate status groups and preserved newest/higher-level course ordering. This supersedes earlier semester status labels.

### NeuroNorth — November 5, 2026
- Reworked the full project detail into an interface/hardware gallery, three-stage engineering breakdown, and concise decoding/validation notes. Preserved the existing station palette and fonts.
- Sources: https://devpost.com/software/neuro-north and https://github.com/ruyot/neuro-north (README plus desktop speller implementation); individual prediction-system and agent contributions corroborated by the supplied resume compiler.
- Distinguishes visual target / letter-range selection from language prediction, and the local GPT-2 speller from cloud agent demos. No clinical accuracy, typing-speed, or award claims.
- Added the supplied speller screenshot as `public/projects/neuronorth/speller-interface.webp` (1800 × 1115, 18 KB). Hardware photograph and source/demo links retained.
- Content persists through `src/project-overrides.json` and import regeneration. Production build, station checks, loaded images, and desktop/mobile layout verified.

### Full-network subway map — November 6, 2026
- Replaced Station Index with a native dialog containing all 25 current stops across the four lines, plus Abish Central. Adapted the original subway-portfolio map’s central interchange, curved branches, blue double rail and creative loop to the current line identities, palette and typography.
- Source reference: https://github.com/Abish-27/subway-portfolio (`data.js`, `app.js`, and local `intro.js`).
- Direct platform travel across lines and from the homepage; current-stop marker, keyboard activation, Escape/focus restoration, zoom, fit and mobile scrolling.
- Restored the original-style track drawing with moving glowing tips and progressive station reveals. Skippable, shorter on reopening, bypassed in reduced-motion mode, and cleaned up on close.
- Homepage map button restored; repositioned the motion control to prevent overlap.
- Verified route changes to Experience, Games, Creative and Projects, return to Central, animation completion/cleanup, reduced motion, mobile fit, Escape and production/station checks.

### NeuroNorth technical detail — November 7, 2026
- Added two scannable engineering columns: BrainFlow/SSVEP, CCA with optional filter-bank scoring, TRCA calibration/evaluation; and prefix trie, local pretrained GPT-2 ranking, eight-hypothesis sentence beam search.
- Added NICE/RIDE range-collision example, IMU gesture mapping, uncertainty/validation and latency tradeoffs. Shortened the overview pipeline to avoid repeating the deeper explanation.
- Verified against Devpost, repository README, and ssvep_training/cca_model.py and trca_model.py. No unsupported accuracy claims or claims of GPT-2 fine-tuning.
- Preserved the embedded video and images. Import regeneration, production build and rendered two-column layout verified.

### Banger Generator — November 7, 2026
- Reviewed the supplied resume compiler, repository README, complete midi_gen.c implementation and Makefile: https://github.com/Abish-27/Banger-Generator.
- Added a dedicated detail layout with an illustrative CLI session, verified architecture counts, a code-native process diagram, per-genre music rules, and binary MIDI / IPC ownership details. Existing site palette and typography retained.
- Verified three instrument workers, six unidirectional pipes, length-prefixed MTrk payloads, four MIDI tracks including tempo, 480 TPQ, manual VLQ/event encoding, and shared progression selection. Seven Pop, ten Lo-fi, eight Rock and one fixed Loony Tunes progression.
- Current source writes output.mid and execs TiMidity++ for playback; README/old screenshots describe OGG export that is absent from the current implementation. Website reflects the code. Replaced outdated diagram references with process-flow.svg; original screenshot files retained locally.
- Content persists in project-overrides.json and regenerated projects.json. Production build/station checks passed; desktop and phone rendering verified without horizontal overflow.
