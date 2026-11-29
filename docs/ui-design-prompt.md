# Design brief: the complete Polaris UI

## 0. Your task

Design the entire user interface of **Polaris**, a responsive web app. This document is the only brief. It lists every screen, element, state, dialog and message.

**Deliver**
1. A small design system: type scale, spacing, layout grid, icons and every component in section 6, with all its states.
2. Every screen in section 9, at desktop (1440 px) and phone (390 px) widths.
3. Every state in section 7, shown at least once per screen type.
4. Every dialog, drawer and popover in section 10.
5. Every toast, banner and message pattern in section 11.
6. Clickable flows for the core journey (section 1.3), from the landing page to a downloaded resume and a practised question.

**Rules**
- Use the colours and typefaces in section 4. The rest of the visual style, including imagery, is yours to decide. Provide a light and a dark appearance.
- Include everything listed here and nothing else. Don't invent features, pages, metrics or navigation items. In particular there is no global search, no notification centre, no chat support, no payments and no team features.
- Use the sample data in section 3, so that all screens agree with each other.
- Text in "quotes" is final wording. Text in `{braces}` is filled in from data.
- Where something isn't specified, choose the simplest clear option.

**Suggested order:** design system, app frame, core journey screens, remaining screens, states, dialogs and messages.

---

## 1. The product

### 1.1 What it is

Polaris keeps one verified record of what a software engineer can demonstrate, drawn from their resume, GitHub, LeetCode and LinkedIn. For any job description it then produces:
- how well they match it, with the evidence and the gaps
- a tailored resume that uses only claims the evidence supports
- an interview kit whose questions are tied to their own projects and experience

**One line:** one verified source of truth about you, so any job description turns into a tailored resume and a targeted interview plan, without inventing a single claim.

### 1.2 Who uses it

Students and early- to mid-career software engineers applying to several roles. They arrive with a specific job in mind and days or weeks to prepare. They value accuracy, speed and knowing what to practise.

### 1.3 Core journey

1. Create an account.
2. Connect sources: resume (required), GitHub, LeetCode, LinkedIn.
3. Review and confirm the profile.
4. Add a job description.
5. See the match and the gaps.
6. Generate, review and download a tailored resume.
7. Generate an interview kit and practise.

A new user should finish this in under 15 minutes. It is the most important flow in the product.

### 1.4 Trust principles (the design must make these visible)

- **Nothing invented.** AI wording that goes beyond the record is clearly flagged and needs the user's confirmation.
- **Traceable.** Every skill, claim and generated line can be opened to show its source.
- **User control.** Nothing is changed or downloaded without the user seeing it.
- **Honest failure.** When the AI is unavailable, the calculated parts still show, with a clear notice.
- **Honest numbers.** Every score explains how it is worked out. No decorative or placeholder data.
- **Own data.** The user can download or delete everything.

---

## 2. Concepts, scores and labels

| Term | Meaning |
|---|---|
| Evidence record | All experiences, projects, education, skills and certificates Polaris knows about, each with its sources |
| Source | Resume, GitHub, LinkedIn, LeetCode or Certificate |
| Review state | Needs review, Confirmed, Edited by you, Hidden |
| Job | A saved job description and what was extracted from it |
| Primary target | The one job the app puts first everywhere |
| Match | How the record compares with a job |
| Gap | A job requirement the record doesn't fully show |
| Tailored resume | A versioned resume built for one job |
| Interview kit | A versioned set of questions for one job |
| Practice coach | A chat that drafts and critiques answers to any question |

| Score or label | Values |
|---|---|
| Skill confidence | High, Medium, Low (a skill counts as met from 60%, partly from 30%) |
| Evidence strength | Strong, Medium, Weak |
| Job match | 0–100%: Strong Match (75+), Good Match (50+), Partial Match (25+), Weak Match |
| Requirement type | Required, Implied, Nice to have |
| Requirement status | Have, Partial, Missing |
| Gap severity | Critical, Moderate, Minor |
| Seniority | Intern, Junior, Mid-level, Senior, Staff / Principal, Not specified |
| Extraction confidence | High, Medium, Low |
| ATS score | 0–100, grade A+ to F, label Excellent, Strong, Good, Fair, Needs Work, Weak |
| ATS categories and weights | Parsing and compatibility 25, Completeness 20, Content quality 25, Structure 15, Keyword coverage 10, Professionalism 5 |
| Project type | Flagship, Career, Learning, Prototype, Archived |
| Project health (one at most) | Unsupported claims, Claim mismatch, Resume this, Consider retiring, Undersold, Interview ready |
| Project rating | 1–5 stars |
| Repository score | 0–100: Activity 25, Engineering 30, Maintenance 20, Documentation 15, Commit messages 5, Collaboration 5 |
| Technology level | Deep expertise, Working proficiency, Applied exposure, Surface (score 0–100: Breadth 25, Recency 25, Architecture 30, Commit habits 20) |
| Architecture maturity | 0–100; Well architected, Layered, Basic structure, Flat script |
| LeetCode mastery | Not practiced, Introduced, Some practice, Consistent practice, Extensive practice |
| Engineering quadrant | Well-Rounded, Builder (GitHub stronger), Solver (LeetCode stronger), Foundational |
| Role fit | 1–5 stars |
| Readiness | Percentage estimate from topic practice |
| Practice score | Percentage of an answer's expected points covered. It does not judge truth or style |

---

## 3. Sample data

All fictional.

**User:** Asha Rao, asha.rao@example.com, GitHub `asharao-dev`, LeetCode `asha_r`, target roles "Backend Engineer", location "Pune".

**Education:** B.Tech, Computer Science, Westfield Institute of Technology, 2027.

**Experience:** Backend Intern at Brightline (Jun 2025 – Aug 2025; Python, FastAPI, PostgreSQL). Teaching Assistant at Westfield Institute (Jan 2026 – Present).

**Projects**
| Name | Type | Score | Note |
|---|---|---|---|
| ledger-api | Flagship | 82 | Interview ready; resume and GitHub |
| study-planner | Career | 68 | Undersold; GitHub only |
| pixel-sort | Prototype | 34 | Consider retiring |
| Campus Events Portal | Career | — | Resume only, no repository, unverified |

**Skills:** High: Python, FastAPI, PostgreSQL. Medium: Docker, React, Git. Low: Redis, AWS.

**Jobs**
| Role | Company | Seniority | Match |
|---|---|---|---|
| Backend Engineer (primary) | Northwind Labs | Junior | 72%, Good Match |
| Platform Engineer | Cobalt Systems | Mid-level | 58%, Good Match |
| Full-Stack Developer | Juniper Health | Junior | 41%, Partial Match |

**Northwind gaps:** Kubernetes (Critical, about 4 weeks), Kafka (Moderate, 3 weeks), GraphQL (Minor, 1 week).

**Resume:** `asha-rao-resume.pdf`, version 2, ATS 74 (C+, Good). Tailored version for Northwind: ATS 86 (B+, Strong), keywords 7 of 11 before and 9 of 11 after.

**Rewrite needing confirmation:** original "Worked on the API and made it faster." Suggested "Cut response times in the ledger API by adding database indexes." Warning: "Your record doesn't mention database indexes."

**LeetCode:** 214 solved (112 Easy, 88 Medium, 14 Hard), contest rating 1520, 6 contests, 9-day streak.

**Interview kit:** 20 questions, 12 practised, weakest area System design.

**Goal:** "Become a strong Backend Engineer candidate at Northwind Labs", High priority, 21 days.

Also design each screen's empty version for a brand-new account.

---

## 4. General requirements

**Responsive:** desktop, tablet and phone. Columns stack on phones; wide tables scroll inside their own area; touch targets at least 44 px.

**Accessibility (WCAG 2.2 AA):** keyboard operation everywhere, visible focus, labels on every field, text alternatives for charts, meaning never carried by colour alone, reduced-motion support, screen-reader announcements for messages and results.

**Writing:** plain, short sentences. Buttons name the action ("Delete job", not "OK"). No technical terms, internal IDs or raw data.

**Every screen:** shows only real data, offers a next action, and keeps working if one section fails.

### 4.1 Colour

**Base colours (light)**

| Colour | Use |
|---|---|
| `#F5EFE6` cream | Page background |
| `#E8DFCA` beige | Sidebar, table headers, subtle panels |
| `#CBDCEB` light blue | Selected items, active navigation, accent backgrounds |
| `#6D94C5` mid blue | Decoration only: illustrations, labelled chart fills, large graphics on the card surface |

`#6D94C5` is too light for text. Never use it for text, links, buttons, focus rings or input borders.

**Tokens**

| Token | Light | Dark |
|---|---|---|
| Page background | `#F5EFE6` | `#141920` |
| Card surface | `#FFFDF9` | `#1C232C` |
| Subtle surface | `#E8DFCA` | `#27303B` |
| Divider | `#E8DFCA` | `#333D4A` |
| Divider on the subtle surface | `#D6CBB0` | `#333D4A` |
| Input border | `#7A705C` | `#738091` |
| Text | `#1F2A37` | `#F5EFE6` |
| Muted text | `#4A5361` | `#BDB6A8` |
| Action: buttons, links, focus | `#2F5A8F` | `#9BBCE3` |
| Action hover | `#244874` | `#B8D0EC` |
| Text on an action button | `#FFFFFF` | `#141920` |
| Selected background | `#CBDCEB` | `#243B57` |

**Status colours** (foreground / soft background)

| Status | Used for | Light | Dark |
|---|---|---|---|
| Success | Have, met, strong, saved | `#17613A` / `#DFF0E3` | `#6BCF93` / `#14301F` |
| Warning | Partial, moderate, needs confirmation, out of date | `#7D4700` / `#FBE3B8` | `#E8B04B` / `#38290E` |
| Danger | Missing, critical, errors, destructive buttons | `#A8231C` / `#F9E0DC` | `#FF8F85` / `#3F1A18` |
| AI-written | AI-written content only | `#5F35A0` / `#EAE2F6` | `#BFA6F0` / `#2B2146` |

**Rules**
- Screens are mostly cream and card surface. Colour carries meaning.
- The action colour is only for actions, links, focus and selection, never status.
- A flagged AI suggestion shows both the AI-written and the warning treatment.
- Every status has an icon or word as well as colour.
- Warnings must not blend into beige: give them an icon, a label and a left border in the warning foreground colour.
- Information notices use text and the subtle surface with an icon, not blue.
- Source badges are neutral with an icon.
- Score bands use success, warning and danger for good, middle and weak.
- Text meets 4.5:1 contrast; input borders, focus rings and icons meet 3:1. Check any new pairing.
- The tailored resume preview looks like the downloaded document (white page, dark text) in both appearances.

### 4.2 Type

- **IBM Plex Sans** for all interface text, with tabular figures for scores and tables.
- **IBM Plex Mono** only for repository names, usernames and codes.

---

## 5. Structure and navigation

### 5.1 Screens

| ID | Screen | Access |
|---|---|---|
| P1 | Landing | Public |
| P2 | Log in | Public |
| P3 | Sign up | Public |
| P4 | Forgot password | Public |
| P5 | Reset password | Public |
| P6 | Confirm email | Public |
| P7 | Terms | Public |
| P8 | Privacy | Public |
| P9 | Page not found | Both |
| P10 | Something broke | Both |
| O0–O4 | Onboarding | Signed in |
| H1 | Home | Signed in |
| PR1 | My profile | Signed in |
| PR2 | Resume | Signed in |
| PR3 | GitHub | Signed in |
| PR4 | LeetCode | Signed in |
| PR5 | Projects | Signed in |
| J1 | Jobs | Signed in |
| J2 | Add a job | Signed in |
| J3 | Compare jobs | Signed in |
| J4–J7 | One job: Overview, My match, Tailored resume, Interview kit | Signed in |
| I1 | Practice coach | Signed in |
| G1 | Goals and plan | Signed in |
| E1 | Engineering identity | Signed in |
| A1 | Account settings | Signed in |

### 5.2 Main navigation

- Home
- **Profile:** My profile, Resume, Projects, GitHub, LeetCode
- **Apply:** Jobs, Practice coach
- **Grow:** Goals and plan, Engineering identity
- **Account menu:** Settings, Terms, Privacy, Log out

### 5.3 App frame (all signed-in screens except onboarding)

**Sidebar**
- Product mark and name (goes Home).
- Collapse and expand button; collapsed shows icons with tooltips.
- Navigation groups; current screen marked.
- A "needs attention" dot on a source that is missing or out of date.
- Account block: initials and name; opens the account menu (name, email, Settings, Terms, Privacy, Log out).

**Page header**
- Breadcrumb with links, e.g. "Jobs / Backend Engineer / My match".
- Page title and one-line description.
- One primary action, optional secondary actions.
- Background work indicator: running count; popover lists each task with name, state (Running, Done, Failed), "View", "Try again".
- Appearance switch (light, dark, system).

**Below the header:** banner area (section 11.1).

**Phone:** menu button opening the navigation as a drawer with close button and backdrop; secondary actions in an overflow menu.

**Also:** "Skip to content" link; each screen has its own browser tab title.

---

## 6. Components

| Component | Contains and states |
|---|---|
| Button | Primary, secondary, quiet, destructive; icon optional; default, hover, focus, pressed, working, disabled with reason tooltip |
| Icon button | Icon, accessible name, tooltip |
| Text input, textarea, password, date, checkbox, switch | Label, "Optional" mark, hint, character counter, error; password has show/hide |
| Select, searchable select | Options, selected, empty |
| Job picker | Search; rows with role, company, primary mark, date, match; "Add a new job" |
| File drop area | Drop or browse, accepted types, size limit, drag-over, chosen file, "Remove", uploading, errors |
| Card and section | Title, subtitle, count, actions, body |
| Collapsible section | Chevron, title, subtitle, count, actions |
| Tabs and segmented filter | Counts per option; arrow-key movement |
| Chip | Skill, keyword; optional click or remove |
| Source badge, review badge | Values in section 2 |
| Evidence list | Source, title, "Open" link, quoted detail; "This was changed or removed" notice |
| Score | Number, scale, label, "How is this worked out?" popover |
| Progress bar, bar chart, stars, stepper | Label, value, text alternative |
| Before and after | Original, suggestion, warnings, decision controls |
| AI content line | "Written by AI", date, "Regenerate" |
| Copy button | Copy, copied |
| Review controls | "Confirm", "Edit", "Hide", "Restore" |
| Hidden items expander | "{n} hidden", rows with "Restore" |
| Table, list row, row menu | Sorting where listed; selected state |
| Toast, banner, dialog, drawer, popover, tooltip | Sections 10 and 11 |
| Avatar | Initials |

---

## 7. States and long-running work

| State | Design |
|---|---|
| Opening the app | Full-screen mark, "Loading Polaris…" |
| Sign-in can't be checked | "Couldn't check your sign-in. The server may be unavailable for a moment." "Try again" |
| First load | Placeholders shaped like the content |
| Refreshing | Content stays, small spinner |
| Empty | Icon, one sentence why, one primary action |
| Filtered empty | "Nothing matches these filters." "Clear filters" |
| Section error | "Couldn't load {thing}." Reason, "Try again" |
| Needs setup | Names the missing source, button to connect it |
| Out of date | "Your profile changed since this was made." with an update action |
| Simplified result | "The AI couldn't finish this, so a simpler version is shown." "Try again" |
| Saving | "Saving…", then "Saved" |
| Disabled AI action | Tooltip giving the reason: email unconfirmed, or daily limit used |

**Long tasks** (upload, sync, job reading, reviews, resume, kit, plan, identity) take up to a minute:
- One shared progress component: title, "This can take a minute.", elapsed time, indeterminate bar.
- The starting button shows a working label and is disabled.
- The user may leave the screen; the header indicator tracks the task and a toast announces the result.
- No invented steps or percentages.

**Forms:** errors under the field, focus moves to the first; unsaved changes prompt dialog D9.

---

## 8. Public screen shells

- **Landing and legal pages:** top bar and footer.
- **P2–P6:** a split layout with a side panel (product name, tagline "Navigate your career, one goal at a time.", "Back to website") and the form; appearance switch. On phones the panel becomes a compact product name.

---

## 9. Screens

### P1 Landing

- Top bar: mark and name, "Log in", "Create account" (signed in: "Open Polaris").
- Hero: small label "Career evidence platform"; headline; paragraph naming the evidence profile, job match, tailored resume and interview kit; buttons "Create account", "Log in"; product visual.
- Feature cards (4): Evidence profile, Job match, Tailored resume, Interview practice. Each: icon, title, one sentence.
- How it works: 4 numbered steps (Connect sources, Review your profile, Add a job, Get your resume and interview kit).
- "One profile from every source": diagram with Profile at the centre and Resume, GitHub, LeetCode, LinkedIn, Job descriptions around it; a list version for phones.
- Trust section: nothing invented, every line traceable, you stay in control.
- Closing call to action: headline, "Create account".
- Footer: Terms, Privacy, contact, copyright.

### P2 Log in

- Heading "Welcome back"; "Don't have an account? Sign up".
- Notice area: "Your account and its data have been deleted." / "You've been signed out. Log in to continue."
- Form error area.
- Email; password with show/hide; "Forgot your password?"
- "Log in" / "Logging in…".
- "Or continue with" divider, Google button.

### P3 Sign up

- "Create an account"; "Already have an account? Log in".
- Error area.
- First name, last name (optional), email, password with hint "At least 8 characters".
- Checkbox "I agree to the Terms and Privacy Policy" with links.
- "Create account" / "Creating account…".
- Divider, Google button, "By continuing with Google you agree to the Terms and Privacy Policy."

### P4 Forgot password

- "Forgot your password?"; "Enter your email address and we'll send you a link to set a new one."
- Error and success areas, email, "Send the link" / "Sending…", "Send again" after a wait, "Back to log in".

### P5 Reset password

- Form: "Choose a new password"; "Link not working? Ask for a new one"; "New password"; "Repeat it"; "Set password" / "Saving…"; error area.
- Done: "Password changed", "You've been signed out everywhere.", "Log in with your new password".
- Broken link: "This link is incomplete", "Open the whole link from the email, or ask for a new one".

### P6 Confirm email

- Start: "Confirm your email", "Only do this if you signed up for Polaris yourself.", "Confirm my email address" / "Confirming…".
- Done: "Email confirmed", "AI features are now available.", "Continue to Polaris".
- Failed: error, "Sign in to have a new link sent."
- Broken link: "This link is incomplete. Open the whole link from the email."

### P7 Terms and P8 Privacy

Title, "Last updated {date}", contents list, numbered sections, contact, "Back". Privacy sections include: what is collected, that data is sent to an AI provider, storage, deletion (backups and logs keep data until they expire), your rights.

### P9 Page not found

"We can't find that page." "Go home", "Go back". Signed-in users keep the app frame.

### P10 Something broke

"Something went wrong on this screen." "Reload", "Go home", expandable "Reference code" with copy button.

---

### Onboarding

**Frame:** product name; stepper (Connect sources, Review profile, Add a job, Resume and interview kit) showing done, current, upcoming; "Save and exit"; appearance switch; "Back" from step 2; footer with skip (where allowed) and primary button. Returning resumes at the same step.

**O0 Welcome:** "Let's build your profile", explanation, preview of the four steps, "Takes about 15 minutes. You can leave and come back.", "Get started".

**O1 Connect sources:** four cards, each with name, benefit, Required or Optional, status and actions.
- **Resume (required):** drop area "Drop your resume here, or browse", "PDF or DOCX, up to 10 MB", "Browse files"; uploading state with file name; done state with counts of experiences, projects, education, skills, and "Re-upload". Note "A successful upload is required before you can continue."
- **GitHub:** username, personal access token (hidden text), "Read access only. Stored encrypted.", "How to create a token" link, "Connect and sync"; done: username, repositories, languages, top project, language chips, "Use a different account".
- **LeetCode:** username, "Uses your public profile. No password required.", "Connect and sync", "Enter counts manually"; done: problems solved, top topics.
- **LinkedIn:** "Paste your Headline, About, Experience, Education and Skills. Polaris never scrapes LinkedIn.", text box, "Import"; done: counts imported.

**O2 Review profile:** "{n} items to check"; contact details (name, email, phone, LinkedIn link) with edit; possible repository matches ("{project} may be the repo {repo}", "Link them", "Not the same"); experiences, projects, education and skills with review controls and source badges; "Confirm all"; "Looks right, continue".

**O3 Add a job:** same form as J2; progress; result card (role, company, match, top three gaps); "This is your primary target"; "Continue"; "Skip for now".

**O4 Resume and interview kit:** card "Tailored resume" and card "Interview kit", each with description, "Generate", progress, "Open", error with "Try again"; "Finish". If the job was skipped: "Add a job to create these." with a button.

---

### H1 Home

- Header: "Welcome back, Asha"; primary "Add a job"; secondary "Practise a question".
- **Finish setting up** (until complete): percentage, checklist (Resume, GitHub, LeetCode, Job, Tailored resume, Interview kit) with status, "Continue".
- **Next step:** one card with the most useful action and a button. Examples: check profile items, review resume suggestions, practise unanswered questions.
- **Primary target:** role, company, match score, top three gaps, "My match", "Tailored resume", "Interview kit". Empty: "No target job yet.", "Add a job".
- **Summary figures** (each links to its screen): Skills with High/Medium/Low split; Projects with repository count; Experience with education count; Latest job match.
- **Skills:** grouped by confidence; selecting a skill opens D6.
- **Active goal and today's focus:** goal, progress, today's tasks with checkboxes, "Open plan". Empty: "Set a goal".
- **Recent jobs:** up to three with match; "See all jobs".
- **Resume health:** ATS score, grade, top fix, "Open resume".
- **Interview practice:** questions practised, weakest area, "Continue practising".
- **Projects:** top two with "Prepare to explain this" (opens the project drawer, Interview tab).

---

### PR1 My profile

- Header: "My profile", "Everything Polaris knows about you", "Last updated {date}", primary "Re-upload resume".
- Completeness: percentage, bar, sources (Resume, GitHub, LeetCode, LinkedIn, Certificates) each "Ready" or "Add now".
- Tabs: **Evidence**, **Sources**.

**Evidence tab**
- Search; filter by source; "Needs review" switch; "{n} items to check".
- **Basic info:** name, location, target roles, target companies, phone, LinkedIn link; "Edit" form with "Save", "Cancel".
- **Experiences:** count; each: role, company, dates, source badges, review badge, highlights, technologies ("+{n} more"), review controls. Edit form: Role, Company, Start, End, Technologies, Highlights (one per line). "Add experience". Hidden expander.
- **Projects:** possible repository matches; each: name, repository, description, technologies, badges, review controls, "Open details". Edit form: Name, Description, Technologies. "Add project". Hidden expander.
- **Education:** institution, degree, field, year, badges, review controls, "Add education", hidden expander.
- **Skills:** count; "Needs more evidence" note; groups High, Medium, Low; row: skill, confidence, "{n} sources" expander with sources and warnings, "Hide"; "How confidence works"; hidden expander.
- **Certificates:** name, issuer, date, related skills, badges, "Edit", "Delete"; "Add certificate" (D17). Empty state.

**Sources tab** (one card each: status, last synced, actions)
- **Resume:** file name, upload date, "Re-upload", "Open resume analysis"; empty: drop area.
- **GitHub:** username, repositories, languages, "Sync now", "Open GitHub", "Change account or token", "Disconnect"; empty: "Connect GitHub".
- **LeetCode:** username, solved, topics, "Sync now", "Enter counts manually", "Open LeetCode", "Disconnect"; empty: "Connect LeetCode".
- **LinkedIn:** "Last imported {date}" summary, paste box, "Import" / "Importing…", result.

---

### PR2 Resume

- Empty: "No resume uploaded yet", "Upload your resume to unlock checks, reviews and job matching.", "Upload resume".
- Header: file name, version button (D7), upload date; ATS score with grade and label; "Re-upload", "Preview" / "Hide preview", "Run analysis", "AI review" (primary is whichever comes next).
- **Preview panel:** PDF, "Download", close; loading; unavailable message; note for Word uploads.
- Tabs: **Overview, ATS checks, AI review, Skills, Story.**

**Overview:** summary paragraph; "Biggest opportunity"; strengths; weaknesses; priority fixes (priority, title, detail, impact, "View all {n}"); job matches (each opens the job); "Tailor your resume to a job"; "Changes since your last upload" (skills gained, lost, strengthened, weakened, dates).

**ATS checks:** "Check against" job picker (optional); "Last run {date}"; six category bars with weights; keywords matched and missing with details; warnings by severity; "No ATS issues found"; "These are automated rules that approximate screening software."

**AI review:** "Last run {date}", "Run again"; counts (bullets, flagged, no numbers, weak verbs, passive voice); summary; strengths; priority fixes; rewrites: source, Before, After, "Check before using" warnings, "Why", "Copy". Empty: "No review yet", "Run AI review".

**Skills:** share of profile skills on the resume with bar and "{a} of {b}"; missing skills; strength counts; skill cards (skill, strength, source count, sources); "Evidenced elsewhere, missing from your resume" list with reason and origin; timeline notes.

**Story:** target role (optional), "Analyze" / "Run again"; role your resume argues for and alignment; positioning statement; skill distribution; strengths; what weakens it; off-story bullets; advice on trimming; recommendation.

---

### PR3 GitHub

- Not connected: explanation, username, token, "Connect and sync".
- Header: username, "Connected", repositories, last synced, average score, commits in 30 days; "Sync now", "Run AI review", menu "Change account or token", "Disconnect".
- **Health:** overall score; four cards (Activity, Documentation, Testing and delivery, Commit messages): value, sentence, bar, "How is this calculated?"
- Tabs: **AI review, Skills and architecture, Repositories, Activity.**

**AI review:** empty with button; summary; strengths; weaknesses; flagship projects with reasons; role fit (stars, expand for reason); next steps ranked; recruiter view; growth story; resume suggestions.

**Skills and architecture:** architecture maturity (score, label, repositories assessed, distribution); domains and project types; language shares; technology rows (name, level, score; expand for explanation and four parts).

**Repositories:** search, type filter, sort; row: name, public or private, archived, fork (with or without contribution), score, updated, description, headline, type, solo or collaborative, architecture; expanded: score breakdown, architecture observations, commit message figures, burst note, pull requests and reviews, languages and topics, "Open on GitHub". No-results state.

**Activity:** commits per repository over 30 days; timeline of created and updated repositories.

---

### PR4 LeetCode

- Header: username, "Connected", last synced, total solved, contest rating; "Sync now", "Enter counts manually", "Run AI coach", "Disconnect". Username field if none is saved.
- Empty: explanation, "Sync now", "Enter counts manually".
- Summary strip: solved, active days (30), Easy, Medium, Hard, contest rating or "Unrated".
- Note "What this data can't tell you".
- Tabs: **Coach, Topics, Readiness, Progress.**

**Coach:** empty with button; summary; learning strategy ("Show more"); focus topics; action plan; recommendations (priority, action, reason).

**Topics:** rows: topic, bar, solved, mastery; expand: weighted score, what it supports. Weak areas with "Practise on LeetCode". Variety: message and new topics.

**Readiness:** estimates note; interview types (Backend / SDE-1, Product company / SDE-2, AI / ML) with percentage and weakest topics; contest readiness; companies with percentage and weakest topics, "View all {n}"; resume claims check (verdict, claims found, mismatches, opportunities).

**Progress:** quadrant chart with both scores and description; history over syncs with legend; changes since last sync; advice followed or not; streak, longest streak, active days, preferred difficulty, problems per active day, difficulty split, contests and trend; combined strengths from GitHub and LeetCode.

---

### PR5 Projects

- Header: "Projects", "What proves your hands-on engineering ability?"; "Add project", "Sync GitHub".
- Figures: projects, interview ready, connected repositories, technologies, GitHub coverage.
- **Portfolio summary** (collapsible): narrative, testing, collaboration, specialisation, biggest weakness, AI content line. Not-enough-data state.
- Filters: All, Featured, Ongoing, Completed; search.
- **Project card:** featured mark, name, "Recommended lead", tagline, technologies, capabilities, rating, type, health label, updated, collaboration, repository or "Unverified: no repository"; "Details", "GitHub". Whole card opens details.
- Recommendations: text, points, opens the project.
- Recent milestones: label, date.

**Project drawer:** name, rating, type, collaboration, repository mark, "Edit", close. Tabs:
- **Overview:** summary, technologies, capabilities, verified scores (quality, activity, architecture, tests, CI/CD), verified technologies and capabilities; no-repository note.
- **Claims check:** risk level (Low, Medium, High), headline, scores, architecture mismatch, Verified, Unsupported and Undersold lists, talking points, AI content line, connected repository with "Change", "Disconnect". Without a repository: repository select and "Connect".
- **Interview:** style chips (Explain simply, Technical deep dive, Architecture review, Behavioural story, System design, Recruiter view, Custom), custom prompt box, "Compare against" (optional), "Generate"; result: explanation, strongest decision, weakest point, comparison; "Generate questions"; questions with difficulty (Easy, Medium, Hard) and what each is based on.
- **Improve:** recommendations with points, claim fixes, empty state.

---

### J1 Jobs

- Header: "Jobs", "Your primary target is what plans and practice work toward.", primary "Add a job".
- Search; sort by date or match.
- Row: compare checkbox, role, company, seniority, date added, match, primary toggle, menu (Open, Tailored resume, Interview kit, Plan, Delete).
- "Tick two to four jobs to compare them."; selection bar: count, "Compare", "Clear".
- Empty: "No jobs saved yet.", "Add a job".

### J2 Add a job

- Tabs "Paste text", "Upload PDF".
- Job description box (50,000 characters, counter) or PDF drop area (10 MB).
- Company (optional), Role (optional), "Filled in if left blank".
- Checkbox "Make this my primary target".
- "Extract" / "Extracting…"; progress; errors keep the input.

### J3 Compare jobs

- "Back to jobs".
- A column per job: primary mark, role, company, match, required and nice-to-have counts.
- Table: skill, your status, requirement level in each job; "Only differences", "Only gaps"; column headers open the job.

### One job: shared header (J4–J7)

Role, company, seniority, primary toggle, extraction confidence with reasons; job switcher; "Plan for this job"; menu "Delete job"; tabs **Overview, My match, Tailored resume, Interview kit**. "Job not found" state.

### J4 Overview

- Section jump links.
- At a glance: role, location, function, department, designation, grade, reports to, employment type.
- Role purpose; numbered responsibilities.
- Requirements in Required, Implied, Nice to have; chip: skill, proficiency (Exposure, Familiarity, Hands-on, Good knowledge), category, "inferred"; tap shows the source sentence.
- Qualifications: education, eligibility, experience with original phrasing.
- Architecture topics.
- Company: industry, domains, products, how they operate, values, work environment, learning, inclusion, recognition ("+{n} more"). Empty: "Nothing about the company is stated in this description."
- Resume keywords with exact phrasing.
- Interview signals: application stack, foundations, design and scale (marked inferred), stated in the description.
- "Original description" expander.

### J5 My match

- "Re-analyze"; loading "Comparing your profile with this role…".
- Overall score and label; required and implied matched; nice-to-have matched; top three gaps with severity and weeks.
- Summary and role emphasis; Strengths; Risks.
- Skills: search; filters All, Have, Partial, Missing (counts); Any type, Required, Implied, Nice to have.
- Row: status symbol and word, skill, type, severity, priority number, confidence, weeks; expanded: explanation, reason, evidence ("Supported by" or "Weak evidence so far") with source and links, warnings.
- Category breakdown: category, matched count, bar, percentage; expand to skills.
- Next steps: "Plan how to close the gaps", "Tailor your resume", "Practise interview questions".

### J6 Tailored resume

- Empty: "No resume for this job yet. Generate one to choose your most relevant work and get suggested wording.", "Generate resume".
- Toolbar: version select, "Generate new version", "Download PDF", "Download Word" ("Preparing…"), save indicator.
- Progress: "Choosing your evidence and writing suggestions. This can take a minute."
- Notices: out of date; removed or hidden evidence "Check these parts before sending."; simplified result.
- **Score panel:** keywords covered and ATS checks, before → after with change; "Compared with your uploaded resume."; keyword groups Gained, Lost, In both, Missing; "Show checks": table, warnings, contact hint.
- **Suggestions bar:** "{n} suggestions are waiting for your decision.", "Next suggestion", "Show only waiting"; "Waiting suggestions are not included in downloads."
- **Resume document** (looks like the page that will be downloaded):
  - Name, contact details, links, "Edit contact details".
  - Sections Summary, Experience, Projects, Education, Skills: heading, move up, move down, show or hide.
  - Entry: title, subtitle, dates, "Source", "Edit", "Remove".
  - Line: text, origin (Your wording, Suggested wording, Your edit), "Edit" (2,000 characters; "Save", "Cancel"), "Remove my edit", "Remove line", "Evidence".
  - Suggestion: Original, Suggested; if flagged "Needs your confirmation" with reasons and "Accept…"; otherwise "Accept"; "Reject"; "Accepted" or "Rejected" with "Undo".
  - Skills: chips that show evidence; add from your record, remove.
  - Removed items list with "Restore".
- Empty record: "There is nothing to put on this resume yet.", "Open my profile".
- Phone: document and score as separate views; suggestion actions stay reachable.

### J7 Interview kit

- Empty: "No kit for this job yet. Generate one to get questions matched to your projects and experience.", "Generate kit".
- Version select, "Generate new version"; out of date: "Match again".
- Progress: "{a} of {b} questions practised", weakest area, bar, each category's count and average.
- Tabs: Technical depth, System design, Behavioural, Role specific, Study plan.
- **Question card:** topic, question, matched work ("Project: {name}", "Experience: {name}", "Thin evidence", "Evidence changed", "Not matched yet"), last score, "Practise", "Show answer outline".
  - Outline: warnings; story with period, technologies, GitHub link; headings with prompts and your facts; "Also from this work".
  - Practice: answer box (20–5,000 characters, counter, draft kept), "Get feedback" / "Reviewing…", attempt select, "The answer reviewed".
  - Feedback: score, "This measures what you covered, not whether it is true or well put.", overall comment, each heading Covered, Not covered or Not reviewed, with quote and note.
- **Study plan:** notes, weakest area; gaps with severity, why, action, LeetCode topic links with solved counts, related questions (select to jump); "Questions you have no example for yet"; "Worth practising again"; complete state "Your record shows every skill this job names."

---

### I1 Practice coach

- Header: "Practice coach", "Practise an answer, then get coaching grounded in your own work.", "New session"; link "For scored practice, open the interview kit".
- **Target bar:** role and company or "General practice"; best role fit; company readiness; "Change" (D12); "Clear".
- **Conversation:** coach opening message; suggested question buttons; user messages; correction messages; "Coaching your answer…"; multi-line input "Ask an interview question…", "Send".
- **Answer message:** coach name, "Model answer and coaching", "Revised"; which job was used; answer with "Show short version"; "Copy"; stories used and competencies; warnings (possible invented names, claims to check, project with unresolved claims, each linking to its source); claims needing evidence; "Worth knowing"; coaching notes; follow-up question buttons; "That's not quite right" with box, "Cancel", "Submit correction".
- Message states: not enough information (empty profile; couldn't ground the answer; not enough context) with a profile link; error with reference code and "Try again".
- **Past sessions:** title, company, date, current marked; menu "Rename", "Delete"; "See all sessions"; empty "Your first practice session will show up here."
- **Company notes:** "Add" (disabled with reason if no company), text box, "Save note"; notes with date, text, "Edit", "Delete"; empty states.
- Phone: conversation first; sessions and notes behind tabs.

---

### G1 Goals and plan

- Header: "Goals and plan", "Turn your skill gaps into a day-by-day plan.", "New goal".
- **Goal list:** title, "Active", due date, priority, progress, "View plan", "Edit", "Delete"; edit form (title, date, priority). Empty "No goals yet."
- **New goal:** "From a job" (job picker, "The plan will focus on this job's missing skills.") or "Manual" (role, company optional); title filled automatically; date and priority (High, Medium, Low) optional; "Generate plan".
- **Plan:** title, priority, days available, progress, focus tags, description, "Regenerate plan", "Practise for this".
  - Today's focus: theme, tasks with checkboxes, LeetCode links, estimated time, deliverable.
  - All days: number, theme, type, completion; expand for tasks, time, deliverable, links, reason.
  - Check-ins and final review.
  - Where you stand: Strong, Partial, Weak or missing, Unclear; topic reasons.

---

### E1 Engineering identity

- Empty: "No engineering identity yet", "It brings your resume, GitHub and LeetCode evidence into one view.", "Generate identity".
- Summary: headline, updated time, confidence score, summary, sources checklist, "Refresh", "This is wrong" (D14); flagged state.
- Figures: resume score and grade, repositories, commits, problems solved, technologies.
- Role fit: cards with stars, expand for reason.
- Evidence driving this identity; weaknesses; each with its supporting fact.
- Recommended focus.
- Insights (expandable): contradictions; skills missing from the resume; claim findings; source freshness; why Polaris thinks this.
- Weekly brief: headline, "Refresh", what changed, biggest next move, score changes, new technologies, skills up and down, goal progress.
- Active goals and recent job matches.
- How the headline has changed over time.
- Links to GitHub, LeetCode and Projects for detail.

---

### A1 Account settings

- "Your account", "Signed in as {email}".
- **Details:** name, email (confirmed or not, "Send link again"), sign-in method, "Change password" ("We'll email you a link.").
- **Connected sources:** GitHub, LeetCode: username, last synced, "Manage", "Disconnect".
- **AI use:** "{used} of {limit} AI requests used today. Resets at midnight UTC."
- **Appearance:** light, dark, system.
- **Download your data:** "A .zip file with your records and uploaded resumes. Passwords and access tokens are left out.", "Download my data" / "Preparing…".
- **Delete account:** "This removes your account and everything in it. It can't be undone.", "Delete my account…" (D15).
- Terms, Privacy, "Log out".

---

## 10. Dialogs, drawers and popovers

All dialogs: title, body, cancel, close button, Escape, focus held inside and returned afterwards. Full-screen sheets on phones. Destructive buttons name the action.

| ID | Name | Contents | Buttons |
|---|---|---|---|
| D1 | Delete job | "Delete {role} at {company}? Its match results and tailored resumes are removed. Goals are kept, without the link." | Cancel, Delete job |
| D2 | Delete goal | "Delete this goal? This can't be undone." | Cancel, Delete goal |
| D3 | Disconnect repository | "Verified facts and the claims check for this project will be removed." | Cancel, Disconnect |
| D4 | Connect GitHub | Username, token, help link, error | Cancel, Connect and sync |
| D5 | LeetCode counts | "One per line, as tag-slug: count", box with example, line error | Cancel, Save counts |
| D6 | Skill evidence | Skill, confidence, sources, warnings | Close, Open in profile |
| D7 | Version history (popover) | Version, "Current", file name, date | — |
| D8 | Project drawer | See PR5; side drawer, full screen on phones | Close |
| D9 | Discard changes | "You have unsaved changes." | Keep editing, Discard |
| D10 | Confirm rewording (inline) | "Accept only if the suggestion is true of your work." | Cancel, It is accurate, use it |
| D11 | How scores work (popover) | Plain explanation of that score | Close |
| D12 | Change interview target (popover) | Saved jobs; manual role and company | Save |
| D13 | Regenerate | What will be replaced; "This uses AI requests." | Cancel, Regenerate |
| D14 | Report identity as wrong | Reason box | Cancel, Report |
| D15 | Delete account | Everything removed (resumes, profile, synced data, token, jobs, tailored resumes, kits, practice, plans); password, or type your email for Google accounts; error | Cancel, Permanently delete / Deleting… |
| D16 | Disconnect source | "{source} data and any stored token will be removed from your profile." | Cancel, Disconnect |
| D17 | Add or edit certificate | Name, issuer, date (optional), related skills (optional) | Cancel, Save |
| D18 | Add experience, project or education | The fields of that item | Cancel, Save |
| D19 | Rename or delete session | Name field, or "Delete this session? This can't be undone." | Cancel, Save or Delete |
| D20 | Delete note or certificate | "This can't be undone." | Cancel, Delete |

Other popups: account menu, row menus, overflow menu, job picker, background work popover, tooltips.

---

## 11. Messages

### 11.1 Banners (persist while the condition lasts)

| Banner | Text and actions |
|---|---|
| Confirm email | "Confirm your email to use AI features. We sent a link to {email}." "Send it again", "I've confirmed it", "Hide"; reply line |
| Daily limit | "You've reached today's limit of {n} AI requests. It resets at midnight UTC." |
| Offline | "You're offline. Changes can't be saved." |
| Server unreachable | "Can't reach Polaris. Retrying…" "Try now" |
| Update | "Polaris has been updated." "Reload" |

### 11.2 Where messages go

| Situation | Place |
|---|---|
| One field is wrong | Under the field |
| A form failed | Above its button |
| A section didn't load | In the section, with "Try again" |
| A quick action succeeded or failed | Toast |
| A long task finished | Toast |
| A lasting condition | Banner |
| The result is already visible | No toast |

### 11.3 Toast design

Icon, title, optional detail, optional action, close. Types: success, information, warning, error. Success and information close after 5 seconds and pause on hover or focus; warnings and errors stay. At most three. Bottom of screen on phones, a corner on desktop, never covering the main button. Include a countdown variant for "try again in {n} seconds".

### 11.4 Success and information toasts

| Text | Action |
|---|---|
| "Resume uploaded. {n} skills found." | Review |
| "GitHub synced. {n} repositories." | View |
| "LeetCode synced." | View |
| "Counts saved." | |
| "LinkedIn profile imported." | Review |
| "Change saved." | |
| "{item} hidden." | Undo |
| "Added to your profile." | View |
| "{source} disconnected." | |
| "Job added." | |
| "{role} is now your primary target." | Undo |
| "Job deleted." | |
| "Resume analysis finished." | View |
| "AI review finished." | View |
| "Tailored resume ready." | Open |
| "Download started." | |
| "Interview kit ready." | Open |
| "Feedback ready." | View |
| "Plan ready." | Open |
| "Goal saved." / "Goal deleted." | |
| "Note saved." / "Note deleted." | |
| "Session deleted." | |
| "Copied." | |
| "Repository connected." / "Repository disconnected." | |
| "Identity updated." / "Weekly brief updated." | View |
| "Report saved." | |
| "Confirmation email sent. Check your inbox and spam folder." | |
| "Email confirmed. AI features are on." | |
| "Your profile is set up." | |

### 11.5 Error toasts and section errors

| Text | Action |
|---|---|
| "Couldn't process this resume. Use a text-based PDF or a .docx file." | Try again |
| "Preview not available. Re-upload your resume." | Re-upload |
| "Couldn't finish the review." | Try again |
| "Couldn't analyze your resume's story." | Try again |
| "GitHub sync failed. Check the username and token." | Edit connection |
| "Couldn't create the portfolio review." | Try again |
| "LeetCode is unavailable. Enter your counts instead." | Enter counts |
| "Couldn't save your counts." | Try again |
| "Couldn't import your LinkedIn profile." | Try again |
| "That change couldn't be saved." | Try again |
| "Couldn't read this job description." | Try again |
| "Couldn't change the primary target." | Try again |
| "Couldn't compare these jobs." | Try again |
| "Couldn't delete this job." | Try again |
| "Couldn't compare your profile with this job." | Try again |
| "Couldn't generate the resume." | Try again |
| "Couldn't download the file." | Try again |
| "Couldn't create the kit." | Try again |
| "Couldn't review your answer. It is still here." | Try again |
| "Your answer is saved, but progress didn't refresh." | Refresh |
| "Something went wrong generating coaching." | Try again |
| "Couldn't load that session." | Try again |
| "Couldn't save your note." | Try again |
| "Couldn't save the goal." / "Couldn't build the plan." | Try again |
| "Couldn't update this project." | Try again |
| "Couldn't generate this." | Try again |
| "Couldn't update your identity." | Try again |
| "Couldn't disconnect {source}." | Try again |
| "Couldn't prepare your data." | Try again |
| "Couldn't copy. Select the text instead." | |

### 11.6 Request and service errors

- "Can't reach Polaris. Check your connection and try again."
- "You've been signed out. Log in to continue."
- "Confirm your email address to use AI features. We can send you the link again."
- "That item no longer exists."
- "Confirm that this rewording is accurate before accepting it."
- "File exceeds the maximum allowed size of 10MB."
- "The job description is longer than 50,000 characters."
- "Too many requests. Try again in {n} seconds."
- "Too many sign-in attempts. Try again in {n} seconds."
- "You've started a lot of AI work in a short time. Try again in {n} seconds."
- "We've sent several of these already. Check your spam folder, or try again in an hour."
- "The email couldn't be sent. Try again later."
- "The AI service has reached its usage limit. Try again in a few minutes."
- "The AI service took too long to answer. Try again."
- "The AI service is unavailable right now. Try again shortly."
- "This text is too long for the AI service."
- "The AI service couldn't process this request."
- "The AI service returned an incomplete or unreadable answer. Try again."
- "The AI request failed. Try again."
- "AI features aren't available right now."
- "The server stopped before this finished. Try again."
- "This took too long and was stopped. Try again."
- "Something went wrong while processing this. Try again."

### 11.7 Form messages

- "Invalid email or password."
- "An account with this email already exists."
- "Google hasn't verified this email address."
- "Google sign-in isn't available."
- "Please agree to the Terms and Privacy Policy to continue."
- "Password must be at least 8 characters long."
- "The two passwords don't match."
- "This link has expired or has already been used. Ask for a new one."
- "It isn't confirmed yet. Open the link in the email."
- "That password isn't right."
- "Type your account's email address exactly to confirm."
- "Enter your GitHub username." / "Enter your LeetCode username."
- "Couldn't read \"{line}\". Use tag-slug: count."
- "Add at least one line, such as dynamic-programming: 42."
- "Paste your LinkedIn profile text first."
- "Paste a job description first." / "Choose a PDF to upload." / "Please choose a PDF file."
- "The file is empty." / "This doesn't look like a valid PDF." / "No text could be read from this file."
- "Upload a PDF or a Word (.docx) file." / "Couldn't read this Word file."
- "Compare at most 4 jobs at a time." / "Choose at least two jobs to compare."
- "Enter a phone number of 9 to 15 digits, with its country code if it is shorter."
- "Enter your LinkedIn profile link, like linkedin.com/in/your-name."
- "Enter a target role." / "Select a job, or switch to manual entry." / "Give this goal a title."

---

## 12. Completion checklist

- [ ] Design system with every component and state
- [ ] App frame: expanded, collapsed, phone drawer, account menu, background work popover
- [ ] P1–P10
- [ ] O0–O4
- [ ] H1, new and established account
- [ ] PR1–PR5 with every tab and the project drawer
- [ ] J1–J7 with every tab
- [ ] I1, G1, E1, A1
- [ ] D1–D20
- [ ] All banners, toast types and error placements
- [ ] Loading, empty, filtered-empty, error, out-of-date, simplified and disabled states
- [ ] Light and dark, desktop and phone
- [ ] Clickable core journey
