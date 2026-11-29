# Polaris: UI blueprint

Every page, section, element, dialog and message in the redesigned app. It covers structure and behaviour only, not colours, type or visual style.

Written from the frontend and backend code as of 2026-11-29. It is a plan: nothing here has been built yet.

## Contents

1. [How to read this](#1-how-to-read-this)
2. [App map and navigation](#2-app-map-and-navigation)
3. [Global elements](#3-global-elements)
4. [Shared components](#4-shared-components)
5. [Public and account-access pages](#5-public-and-account-access-pages)
6. [Onboarding](#6-onboarding)
7. [Home](#7-home)
8. [Profile pages](#8-profile-pages)
9. [Jobs](#9-jobs)
10. [Interview practice](#10-interview-practice)
11. [Goals and plan](#11-goals-and-plan)
12. [Engineering identity](#12-engineering-identity)
13. [Account](#13-account)
14. [Dialogs and popups](#14-dialogs-and-popups)
15. [Toasts, banners and messages](#15-toasts-banners-and-messages)
16. [Removal list](#16-removal-list)
17. [Needs backend work](#17-needs-backend-work)
18. [Open decisions](#18-open-decisions)

---

## 1. How to read this

| Tag | Meaning |
|---|---|
| **[KEEP]** | Exists and stays. Layout and style may change. |
| **[CHANGE]** | Exists but must behave, read or sit differently. The change is described. |
| **[ADD]** | Doesn't exist. Must be built, using what the backend already offers. |
| **[REMOVE]** | Exists and must not be in the app. The reason is given. |
| **[BACKEND]** | Wanted, but impossible without backend work. Not part of the redesign unless approved. |

- A tag on a section applies to everything inside it unless a line inside has its own tag.
- Text in "quotes" is the wording to show. Text in `{braces}` is filled in from data.
- "Existing message" means the app or server already sends it.

### Rules every screen follows

- Show only real data. No placeholder numbers, invented charts or fake progress.
- No control without an action. Unbuilt features are not listed, greyed out or marked "soon".
- Every request has a loading, empty, error and success state.
- An error in one section never replaces the whole page.
- Anything the AI wrote is labelled as such, and says when a fallback was used.
- No developer text: no environment variable names, raw JSON, internal IDs or "heuristic" labels without a plain explanation.
- Data comes from the server, so every device shows the same thing. Browser storage holds only display preferences.
- Everything works with a keyboard and on a phone-width screen.

---

## 2. App map and navigation

### 2.1 Pages

| ID | Page | New route | Today | Tag |
|---|---|---|---|---|
| P1 | Landing | `/` | `/` | CHANGE |
| P2 | Log in | `/login` | same | CHANGE |
| P3 | Sign up | `/signup` | same | CHANGE |
| P4 | Forgot password | `/forgot-password` | same | KEEP |
| P5 | Reset password | `/reset-password` | same | KEEP |
| P6 | Confirm email | `/confirm-email` | same | KEEP |
| P7 | Terms | `/terms` | linked, but no page | ADD |
| P8 | Privacy | `/privacy` | none | ADD |
| P9 | Page not found | any unknown route | blank | ADD |
| P10 | Something broke | any crash | blank | ADD |
| O0–O4 | Onboarding | `/start` | `/build-profile` | CHANGE |
| H1 | Home | `/home` | same | CHANGE |
| PR1 | My profile | `/profile` | same | CHANGE |
| PR2 | Resume | `/resume` | same | CHANGE |
| PR3 | GitHub | `/github` | same | CHANGE |
| PR4 | LeetCode | `/leetcode` | same | CHANGE |
| PR5 | Projects | `/projects` | same | CHANGE |
| J1 | Jobs list | `/jobs` | `/job-intelligence` | CHANGE |
| J2 | Add a job | `/jobs/new` | inside `/job-intelligence` | CHANGE |
| J3 | Compare jobs | `/jobs/compare` | inside `/job-intelligence` | CHANGE |
| J4 | Job: Overview | `/jobs/{id}` | inside `/job-intelligence` | CHANGE |
| J5 | Job: My match | `/jobs/{id}/match` | `/jobs` (Skill Gap) | CHANGE |
| J6 | Job: Tailored resume | `/jobs/{id}/resume` | `/tailored-resume` | CHANGE |
| J7 | Job: Interview kit | `/jobs/{id}/interview` | `/interview-kit` | CHANGE |
| I1 | Practice coach | `/interview` | same | CHANGE |
| G1 | Goals and plan | `/plan` | `/career-planner` | CHANGE |
| E1 | Engineering identity | `/identity` | same | CHANGE |
| A1 | Account settings | `/account` | same | CHANGE |

- **[ADD]** Old routes redirect to new ones, keeping any `jobId` in the link.

### 2.2 Main navigation

| Group | Item | Opens |
|---|---|---|
| (top) | Home | H1 |
| Profile | My profile | PR1 |
| Profile | Resume | PR2 |
| Profile | Projects | PR5 |
| Profile | GitHub | PR3 |
| Profile | LeetCode | PR4 |
| Apply | Jobs | J1 (J2–J7 sit under it) |
| Apply | Practice coach | I1 |
| Grow | Goals and plan | G1 |
| Grow | Engineering identity | E1 |
| (account menu) | Settings | A1 |

- **[CHANGE]** "Skill Gap Analyzer", "Job & Company Intel", "Tailored Resume" and "Interview Kit" become tabs of one job (J4–J7).
- **[REMOVE]** Items with no page: Notes, Jobs (unlinked), Companies, Resume Reviewer, Project Intelligence, Company Intelligence, Progress Tracker, Mock Interviewer, Interview Readiness Analyzer, Session History, Nudges, Decision Engine, Resume Evolution, Help & Docs.
- **[REMOVE]** "Career Planner" marked Locked (the same page is already linked as "Goals").
- **[REMOVE]** "Certificates" item (opens onboarding).
- **[REMOVE]** "Locked" and "Soon" labels.

---

## 3. Global elements

### 3.1 App frame (signed-in pages)

**Sidebar**
- [KEEP] Product mark and name, linking to Home.
- [KEEP] Collapse and expand button. Collapsed shows icons with tooltips.
- [REMOVE] Drag-to-resize edge (extra complexity, no benefit).
- [CHANGE] Navigation groups as in 2.2; the current page is marked.
- [CHANGE] Group headings are static, not collapsible (the list is now short).
- [REMOVE] "Synced" badges read from browser storage.
- [ADD] "Needs attention" dot on a source that is missing or out of date, from server data.
- [CHANGE] Account block at the bottom (initials, name) opens the account menu. Today one click logs out immediately.
- [REMOVE] "Career workspace" subtitle.

**Account menu** (popup)
- [ADD] Name and email.
- [ADD] "Settings".
- [CHANGE] "Log out" as its own menu item.
- [ADD] "Terms" and "Privacy" links.

**Page header** (one component everywhere)
- [CHANGE] Merge the two current headers (`TopBar`, `BreadcrumbBar`) into one.
- [CHANGE] Breadcrumb with consistent names matching the navigation, e.g. "Jobs / Backend Engineer / My match". Parts are links.
- [CHANGE] Page title and one-line description (today repeated in a separate "hero" on many pages).
- [ADD] Slot for the page's primary action and secondary actions.
- [KEEP] Appearance switch button.
- [ADD] Background work indicator (3.4).
- [REMOVE] "Search your workspace" box (does nothing).
- [REMOVE] Notification bell and its hard-coded counts.
- [REMOVE] Separate initials circle (the account menu covers it).

**Phone width**
- [ADD] Menu button in the header opening the navigation as a drawer, with a close button and backdrop.
- [ADD] Page actions beyond the primary one move into an overflow menu.
- [ADD] Two-column layouts stack; wide tables scroll inside their own box.

**Accessibility**
- [ADD] "Skip to content" link.
- [ADD] Focus moves to the page title on navigation.
- [ADD] Browser tab title names the page.

### 3.2 Banners (below the header, above content)

| Banner | Tag | Contents |
|---|---|---|
| Confirm your email | KEEP | "Confirm your email to use AI features. We sent a link to {email}." Buttons: "Send it again", "I've confirmed it", "Hide". Status line for the reply. Re-checks when the window regains focus. |
| AI daily limit reached | ADD | Existing message "You've reached today's limit of {n} AI requests. It resets at midnight UTC." AI buttons are disabled with the same reason. |
| Offline | ADD | "You're offline. Changes can't be saved." Disappears on reconnect. |
| Server unreachable | ADD | "Can't reach Polaris. Retrying…" with "Try now". |
| New version available | ADD | "Polaris has been updated." Button "Reload". |

- [CHANGE] While email is unconfirmed, AI buttons are disabled with a tooltip "Confirm your email to use this", rather than failing after a click.

### 3.3 Page and section states

| State | Tag | Elements |
|---|---|---|
| Checking sign-in | ADD | Full-screen loading mark and "Loading Polaris…" (today a blank page). |
| Sign-in can't be checked | KEEP | "Couldn't check your sign-in. The server may be unavailable for a moment." Button "Try again". |
| First load | CHANGE | Placeholder blocks shaped like the content, one pattern everywhere. |
| Refreshing | ADD | Old content stays visible with a small spinner; nothing jumps. |
| Empty | CHANGE | Icon, one sentence saying why, one primary action that works. |
| Filtered empty | ADD | "Nothing matches these filters." Button "Clear filters". |
| Section load error | ADD | "Couldn't load {thing}." Reason, "Try again". Other sections stay usable. |
| Needs setup | ADD | Says which source is missing, with a button to connect it. |
| Out of date | CHANGE | Inline notice "Your profile changed since this was made." with the refresh action. Used by resume review, match, tailored resume, kit, plan, identity. |
| Simplified result | CHANGE | One shared notice: "The AI couldn't finish this, so a simpler version is shown." with "Try again". Replaces six differently worded notices. |

### 3.4 Long-running work

- [ADD] One progress component: title, "Working… this can take a minute", elapsed time, indeterminate bar.
- [ADD] Background work indicator in the header: count of running jobs; opens a popover listing each job's name, state (running, done, failed), a "View" link and "Try again".
- [ADD] The user can leave the page; a toast announces completion.
- Jobs are tracked while the tab stays open. Listing them again after a reload is [BACKEND] (a job can only be looked up by its ID).
- [ADD] The button that started the work shows a working label and is disabled, so work can't be started twice.
- [REMOVE] Fake step-by-step progress lists with "(complete)" marks and percentages driven by timers (resume, GitHub, LeetCode, job analysis).

### 3.5 Forms

- [ADD] Visible label on every field (several use only placeholders).
- [ADD] "Optional" marked on optional fields.
- [ADD] Error text under the field it concerns, plus focus on the first error.
- [KEEP] Submit button shows a working label while sending.
- [ADD] Character counter where there is a limit.
- [ADD] "Discard changes?" dialog when leaving a half-edited form (D9).

### 3.6 Session behaviour

- [KEEP] Signing out in one tab signs out the others.
- [KEEP] If another person signs in from another tab, the page reloads.
- [ADD] When a session ends by itself, go to Log in with "You've been signed out. Log in to continue.", then return to the same page.

---

## 4. Shared components

| Component | Tag | Elements |
|---|---|---|
| Button (primary, secondary, quiet, destructive) | CHANGE | Label, optional icon, working state, disabled reason tooltip. |
| Icon button | ADD | Icon, accessible name, tooltip. |
| Card and section | CHANGE | Title, subtitle, count, action slot, body. |
| Collapsible section | KEEP | Chevron, title, subtitle, count, action slot. |
| Tabs | CHANGE | One component; arrow-key movement; count per tab. |
| Segmented filter | CHANGE | Options with counts. |
| Select and searchable select | CHANGE | One job picker used by every job choice. Shows role, company, primary mark, date, match. |
| Text input, textarea, password with show/hide, checkbox, date input | KEEP | |
| File drop area | CHANGE | Drop or browse, accepted types, size limit, chosen file name, "Remove", type and size errors. Same on every upload. |
| Chip | CHANGE | Skill, keyword, source. Optional remove or click action. |
| Source badge | KEEP | Resume, GitHub, LinkedIn, LeetCode, Certificate. |
| Review badge | KEEP | "Confirmed", "Edited by you", "Hidden". |
| Evidence list | KEEP | Source, title, "Open" link, quoted detail, "removed or changed" notice. |
| Score | CHANGE | Number, scale, plain label, "How is this worked out?" popover. One component for all scores. |
| Progress bar | CHANGE | Label, value, text alternative. |
| Before and after | KEEP | Original, suggestion, warnings, decision. |
| "Generated by AI" line | ADD | Date made, "Regenerate". |
| Copy button | ADD | On answers, rewrites and explanations; toast T20. |
| Toast, dialog, drawer, popover, tooltip | ADD | See 14 and 15. All close with Escape; dialogs hold focus. |
| Avatar initials | KEEP | |

---

## 5. Public and account-access pages

### P1 Landing — `/`

**Top bar**
- [KEEP] Product mark and name.
- [KEEP] "Log in" link.
- [CHANGE] Button "Create account" (today "Enter").
- [ADD] If signed in, show "Open Polaris" instead of both.

**Hero**
- [KEEP] Small label, headline, supporting paragraph.
- [CHANGE] Paragraph states what the app does today: evidence profile, job match, tailored resume, interview kit.
- [CHANGE] Buttons "Create account" and "Log in".
- [REMOVE] "Single-user local preview" (false).

**Features**
- [CHANGE] Four cards: Evidence profile, Job match, Tailored resume, Interview practice.

**How it works**
- [CHANGE] Numbered steps matching onboarding: Connect sources, Review your profile, Add a job, Get your resume and interview kit.

**Profile diagram**
- [CHANGE] Sources around "Profile": Resume, GitHub, LeetCode, LinkedIn, Job descriptions, Goals, Interview practice. Add a text list for screen readers and phones.

**Closing call to action**
- [KEEP] Headline and "Create account" button.

**Footer**
- [REMOVE] "Single User Mode", "Powered by Local LLMs", "No authentication yet" (all false).
- [REMOVE] Backend connection status.
- [ADD] Terms, Privacy, contact link, copyright line.

### Shared access layout (P2–P6)

- [KEEP] Side panel with product name, tagline and "Back to website".
- [REMOVE] Three decorative dots (look like a carousel that doesn't exist).
- [KEEP] Appearance switch.
- [CHANGE] On phone width the panel collapses to the product name.

### P2 Log in

- [KEEP] Heading "Welcome back"; "Don't have an account? Sign up".
- [KEEP] Success notice "Your account and its data have been deleted."
- [ADD] Notice "You've been signed out. Log in to continue."
- [KEEP] Form error area.
- [KEEP] Email field.
- [KEEP] Password field with show/hide.
- [KEEP] "Forgot your password?" link.
- [KEEP] Button "Log in" / "Logging in…".
- [KEEP] "Or continue with" divider and Google button.
- [CHANGE] If Google sign-in isn't configured, show nothing (today names an environment variable).
- [CHANGE] After login go to Home, or to onboarding if unfinished (today always onboarding).

### P3 Sign up

- [KEEP] Heading "Create an account"; "Already have an account? Log in".
- [KEEP] Form error area.
- [KEEP] First name (required), last name (optional), email, password.
- [ADD] Hint "At least 8 characters".
- [CHANGE] Checkbox "I agree to the Terms and Privacy Policy", both linking to real pages.
- [KEEP] Button "Create account" / "Creating account…".
- [KEEP] Google button.
- [ADD] Google sign-up shows "By continuing you agree to the Terms and Privacy Policy."
- [CHANGE] After signing up go to onboarding.

### P4 Forgot password

- [KEEP] Heading, explanation, error area, success area, email field, "Send the link" / "Sending…", "Back to log in".
- [ADD] After success: disable the button and show "Send again" after a short wait.

### P5 Reset password

- Form state [KEEP]: heading "Choose a new password"; "Link not working? Ask for a new one"; error area; "New password"; "Repeat it"; "Set password" / "Saving…".
- Done state [KEEP]: "Password changed", "You've been signed out everywhere.", "Log in with your new password".
- Incomplete link state [KEEP]: "This link is incomplete", "ask for a new one".

### P6 Confirm email

- Start state [KEEP]: heading, "Only do this if you signed up for Polaris yourself.", button "Confirm my email address" / "Confirming…".
- Done state [KEEP]: "Email confirmed", "Continue to Polaris".
- Failed state [KEEP]: error, "Sign in to have a new link sent."
- Incomplete link state [KEEP].

### P7 Terms and P8 Privacy [ADD]

- Title, "Last updated" date, contents list, sections, contact, "Back" link.
- Privacy must say user data is sent to the AI provider, and that deleted data stays in backups and logs until they expire.

### P9 Page not found [ADD]

- "We can't find that page." Buttons "Go home" and "Go back". Signed-in users keep the app frame.

### P10 Something broke [ADD]

- "Something went wrong on this screen." "Reload", "Go home", expandable reference code with "Copy".
- Also used when a page's code fails to load.

---

## 6. Onboarding

Four steps, replacing today's welcome screen plus six steps.

### Frame (all steps)

- [CHANGE] Header: product name, stepper with four named steps (done, current, upcoming), "Save and exit", appearance switch.
- [KEEP] "Back" button from step 2.
- [KEEP] Footer: skip button (where allowed) and primary button.
- [CHANGE] Progress is read from the server, so leaving and returning resumes at the right step on any device.
- [ADD] "Save and exit" goes to Home, which shows "Finish setting up".

### O0 Welcome

- [KEEP] Heading "Let's build your profile" and explanation.
- [CHANGE] Preview of the four steps.
- [CHANGE] "Takes about 15 minutes. You can leave and come back."
- [KEEP] "Get started".

### O1 Connect sources

Four cards, each with name, why it helps, "Required" or "Optional", status and action.

**Resume (required)**
- [KEEP] Drop area: "Drop your resume here, or browse", "PDF or DOCX, up to 10 MB", "Browse files".
- [CHANGE] Working state: file name and the shared progress component.
- [CHANGE] Done state: file name, counts of experiences, projects, education and skills as visible text (today hidden in tooltips), "Re-upload".
- [KEEP] "A successful upload is required before you can continue."

**GitHub (optional)**
- [KEEP] Username, personal access token (password field), "How to generate a GitHub token" link.
- [CHANGE] Token help says which permissions are needed and that it is stored encrypted.
- [KEEP] "Connect and sync".
- [CHANGE] Done state: username, repositories, languages, top project, language chips, "Use a different account".

**LeetCode (optional)**
- [KEEP] Username, "Uses your public profile. No password required.", "Connect and sync".
- [CHANGE] "Enter counts manually" link, always available (today appears only after a failure). Opens D5.
- [KEEP] Done state: problems solved, top topics.

**LinkedIn (optional)** [ADD] (exists only on My profile today)
- Instructions, paste box, "Import", result summary.

- [REMOVE] Certificates step: entries stay in this browser only and never reach the profile. See 17.
- [REMOVE] Disabled "Upload file instead" button.

### O2 Review profile

- [CHANGE] Shows the extracted evidence, not only "Uploaded" and "Synced" rows.
- [ADD] Contact details check: name, email, phone, LinkedIn link. Editable where the backend allows (on the tailored resume).
- [ADD] Experiences, projects, education and skills, using the same review controls as PR1 (Confirm, Edit, Hide, Restore).
- [ADD] Possible GitHub matches: "Link them" / "Not the same".
- [ADD] Count line "{n} items to check".
- Buttons: "Back", "Looks right, continue".

### O3 Add a job

- [CHANGE] Replaces the "Your goal" step.
- [ADD] Same form as J2 (paste text or upload PDF, optional company and role).
- [ADD] Progress, then a short result: role, company, match percentage, top three gaps.
- [ADD] Becomes the primary target.
- [ADD] "Skip for now".

### O4 Resume and interview kit [ADD]

- Card "Tailored resume": "Generate", progress, "Open".
- Card "Interview kit": "Generate", progress, "Open".
- Each card shows its own error and "Try again".
- "Finish" goes to Home with toast T30.

---

## 7. Home

### H1 Home — `/home`

**Header**
- [KEEP] "Welcome back, {first name}" and title.
- [CHANGE] Primary action "Add a job"; secondary "Practise a question".
- [REMOVE] "Set a goal" as the primary action.

**Finish setting up** (only while incomplete)
- [CHANGE] Percentage, checklist (Resume, GitHub, LeetCode, Job, Tailored resume, Interview kit) with status, "Continue" button. Read from the server.

**Next step**
- [ADD] One card with the most useful next action, from real conditions only: upload resume, check profile items, add a job, review waiting suggestions, practise unanswered questions.

**Primary target job**
- [ADD] Role, company, match percentage, top gaps, links: "Match", "Resume", "Interview kit".
- [ADD] Empty: "No target job yet." with "Add a job".

**Summary figures**
- [CHANGE] Skills (with high, medium, low), Projects, Experience, Latest job match. All from the server.
- [CHANGE] Rename "Readiness score" to "Latest job match" (that is what it is).
- [ADD] Each figure links to its page.

**Skill confidence**
- [CHANGE] Real skills grouped by confidence, from the profile. Selecting a skill opens its evidence (D6).
- [REMOVE] Today's bars: fixed invented numbers, and a "By category / By skill" switch that changes nothing.

**Active goal and today's focus**
- [CHANGE] Show the real goal and today's tasks (today always says there are none).
- [ADD] Empty state "Set a goal".

**Recent jobs**
- [CHANGE] Up to three; each opens that job (today all open the Skill Gap page).
- [KEEP] Loading, error and empty states.
- [ADD] "See all jobs".

**Resume health**
- [CHANGE] Score, grade, top fix, "Open resume" (today always empty with a dead button).

**Interview practice**
- [CHANGE] Questions practised for the primary target, weakest area, "Continue practising" (today always "You haven't practiced").

**Projects**
- [CHANGE] Top two projects with "Prepare to explain this", opening the project drawer's Interview tab. (Today the button does nothing and "Open projects" is a broken link.)

**Removed**
- [REMOVE] Decision Engine card (no backend).
- [REMOVE] Nudges card (one fixed message).
- [REMOVE] Progress tracker card (placeholder).
- [REMOVE] Quick actions bar (repeats navigation; three buttons open onboarding).

---

## 8. Profile pages

### PR1 My profile — `/profile`

**Header**
- [KEEP] Title and "Everything Polaris knows about you".
- [CHANGE] "Last updated {date}" from the server (today always "just now" or "never").
- [KEEP] "Re-upload resume" (PDF or DOCX).
- [CHANGE] A failed re-upload shows toast E01 (today fails silently).
- [REMOVE] "Edit profile" button (does nothing).

**Layout**
- [CHANGE] Two tabs: "Evidence" and "Sources".

**Completeness**
- [CHANGE] Percentage, bar, source list with "Ready" or "Add now"; each opens its card. From the server.
- [REMOVE] Certificates and Goals from this bar.

**Evidence tab**
- [CHANGE] Filter by source and by "Needs review"; search box.
- [ADD] "{n} items to check".

*Basic info*
- [KEEP] Name.
- [REMOVE] Location, target roles, target companies: cannot be edited and usually read "Not set". See 17.

*Experiences*
- [KEEP] Title with count; loading, empty and error states.
- [KEEP] Item: role, company, dates, source badges, review badge, technology chips, description.
- [CHANGE] Show all technologies behind "+{n} more" (today cut at six) and show highlight bullets.
- [KEEP] Actions: Confirm, Edit, Hide.
- [KEEP] Edit form: Role, Company, Technologies (comma separated), Highlights (one per line), "Save", "Cancel", error.
- [KEEP] "{n} hidden experiences" expander with "Restore".

*Projects*
- [KEEP] Possible GitHub matches: "{project} may be the repo {repo}", "Link them", "Not the same".
- [KEEP] Item: name, source badges, review badge, repository name, description, technology chips.
- [KEEP] Actions and edit form: Name, Description, Technologies.
- [KEEP] Hidden projects expander.
- [ADD] "Open details" to the project drawer.

*Education*
- [KEEP] Institution, degree, field, year, badges, actions, edit form, hidden expander.
- [ADD] Graduation year in the edit form only if the backend accepts it, otherwise [BACKEND].

*Skills and evidence*
- [KEEP] Count; "Needs more evidence" note.
- [KEEP] Groups High, Medium, Low confidence.
- [KEEP] Row: skill, confidence, "{n} sources" expander with sources and warnings, "Hide".
- [KEEP] Hidden skills expander.
- [ADD] "How confidence works" popover (D11).

**Sources tab**

*Resume*
- [KEEP] File name, upload date, "Re-upload", drop area when empty (must accept drops).
- [CHANGE] "Open resume analysis" link to PR2.
- [REMOVE] "History", "View extracted profile data", "Run a review", "No review run yet" (dead controls).

*GitHub*
- [KEEP] Username, repository count, languages, "Sync now".
- [CHANGE] Real "Last synced" time (today always "3 days ago").
- [CHANGE] "Open GitHub page" replaces the dead "Repo analysis".
- [REMOVE] "Disconnect": only clears this browser. See 17.
- [CHANGE] Empty state connects here (D4), not through onboarding.

*LeetCode*
- [KEEP] Username, problems solved, topics, "Sync now".
- [CHANGE] "Enter counts manually" opens D5 (today does nothing).
- [REMOVE] "Disconnect".

*LinkedIn*
- [KEEP] Instructions and "Polaris never scrapes LinkedIn" note.
- [KEEP] "Last imported {date}" summary.
- [KEEP] Paste box, "Import LinkedIn profile" / "Importing…", error, result summary.

**Removed**
- [REMOVE] Certificates card: stored only in this browser, lost on another device. See 17.
- [REMOVE] Notes and learning log card: not saved, lost on reload. See 17.

### PR2 Resume — `/resume`

**Page states**
- [KEEP] Loading.
- [KEEP] Empty: "No resume uploaded yet", explanation, "Upload resume".
- [CHANGE] A failed action shows an error beside that action; the page stays (today it replaces everything with "Something went wrong").
- [CHANGE] Upload progress inside the page, not a screen-covering overlay.

**Resume header**
- [KEEP] File name, upload date, number of versions.
- [KEEP] Version history popover: version, "Current", file name, date (D7).
- [CHANGE] Score once, with grade, label and "How is this worked out?".
- [KEEP] Buttons: "Re-upload", "Preview" / "Hide preview", "Run analysis", "AI review".
- [CHANGE] "Run analysis" is primary when none exists; "AI review" after.

**Tabs** [CHANGE]: Overview, ATS checks, AI review, Skills, Story.

**Preview** (side panel)
- [KEEP] Embedded PDF, "Download", loading, "Preview not available. Re-upload your resume."
- [ADD] Close button; note when the upload was DOCX.

**Overview tab**
- [KEEP] Summary paragraph; "Biggest opportunity"; Strengths; Weaknesses; hint to run AI review.
- [KEEP] Priority fixes: priority label, title, detail, impact, "View all {n}" / "Show fewer".
- [CHANGE] Job matches: role, company, percentage; each row opens that job.
- [KEEP] "Tailor your resume to a job" card, opening the primary job's resume tab.
- [ADD] "Changes since your last upload" (today "Resume Evolution"): counts, summary, dates, skills gained, lost, strengthened, weakened. Hidden when there is one version.

**ATS checks tab**
- [KEEP] Six category bars with weights.
- [KEEP] Keyword coverage: matched and missing counts, "View details" with chips.
- [ADD] "Check against a job" picker (the backend already supports it).
- [KEEP] Warnings list with severity; "No ATS issues found".
- [ADD] "Last run {date}".
- [KEEP] Empty: explanation and "Run analysis".

**AI review tab**
- [KEEP] "Last run {date}", "Run again".
- [KEEP] Counts: bullets, flagged, no metrics, weak verbs, passive voice.
- [KEEP] Summary, strengths, priority fixes.
- [KEEP] Rewrites: source, Before, After, "Check before using" notes, "Why" expander.
- [ADD] "Copy" on each rewrite.
- [CHANGE] The server must not send internal IDs; remove the on-screen clean-up once it doesn't [BACKEND].
- [KEEP] Empty: "No review yet", "Run AI review".

**Skills tab**
- [KEEP] Percentage of profile skills on the resume, bar, "{a} of {b}".
- [KEEP] Missing skills (show all behind "+{n} more").
- [KEEP] Evidence strength counts: Strong, Medium, Weak.
- [KEEP] Skill evidence cards: skill, level, source count, sources.
- [CHANGE] Coverage gaps and timeline notes: item, reason, origin label.
- [REMOVE] "+ Add" and "+ Showcase" buttons (show a "coming soon" browser alert).

**Story tab** (today "Narrative Coherence")
- [KEEP] Target role field (optional), "Analyze" / "Run again".
- [KEEP] Argued role, alignment, positioning statement, skill distribution bars, strengths, what weakens it, off-story bullets, dilution advice, recommendation.

### PR3 GitHub — `/github`

**Not connected**
- [KEEP] Explanation, username, token ("Leave blank to reuse a saved token"), "Connect and sync".

**Header**
- [KEEP] Username, "Connected", repository count, last synced, average score, commits in 30 days.
- [CHANGE] One "Sync now" button. [REMOVE] "Analyze repositories" (does the same thing).
- [KEEP] "Run AI review".
- [ADD] "Change account or token" (D4).

**Health**
- [KEEP] Overall score with label and bar.
- [CHANGE] Four cards (Activity, Documentation, Portfolio, Hygiene): value, sentence, bar, "How is this calculated?" in plain words.
- [REMOVE] "Heuristic ⓘ" formula strings.
- [CHANGE] "Hygiene" and "Portfolio" show the same score today; merge into one or give Hygiene its own measure.

**Tabs** [CHANGE]: AI review, Skills and architecture, Repositories, Activity.

**AI review**
- [KEEP] Empty state and button; "Run again"; simplified-result notice.
- [KEEP] Summary, strengths, weaknesses, flagship projects, role fit (expand for reason), next steps, recruiter view, growth story, resume suggestions.

**Skills and architecture**
- [KEEP] Architecture maturity: score, label, repositories assessed, distribution bars, empty text.
- [KEEP] Portfolio profile: domains, project types.
- [KEEP] Language bars.
- [KEEP] Technology rows: name, level, score; expand for explanation and four part scores.

**Repositories**
- [KEEP] Search box; "No repositories match".
- [ADD] Filter by type and sort order.
- [KEEP] Row: name, public or private, archived, fork status, score, last update, description, headline, type, collaboration, architecture, expand button.
- [REMOVE] "no tests" link into the career planner (creates a goal with the role "Testing").
- [KEEP] Expanded: score breakdown, architecture observations, commit message figures, burst warning, pull requests, languages and topics.
- [ADD] "Open on GitHub".

**Activity**
- [KEEP] Commits per repository (30 days) and recent timeline.

### PR4 LeetCode — `/leetcode`

**Header**
- [KEEP] Username, "Connected", last synced, total solved, contest rating.
- [KEEP] "Sync now", "Manual entry" (D5), "Run AI coach".
- [REMOVE] "Disconnect": data returns on the next visit. See 17.
- [ADD] Username field when none is saved (today sends the user to onboarding).

**Empty**
- [KEEP] Explanation, "Sync now", "Enter counts manually".
- [ADD] Loading state while data is fetched; show load errors (today ignored).

**Summary strip**
- [KEEP] Solved, active days, Easy, Medium, Hard, contest rating or "Unrated".
- [KEEP] "What this data can't tell you" note.

**Tabs** [CHANGE]: Coach, Topics, Readiness, Progress.

**Coach**
- [KEEP] Empty state and button; "Run again"; simplified-result notice.
- [KEEP] Summary, learning strategy ("Show more"), focus topics, action plan.
- [REMOVE] "Recruiter take": a fixed sentence presented inside the AI panel.
- [KEEP] Practice recommendations: priority, action, reason.

**Topics**
- [KEEP] Rows: topic, bar, count, level; expand for mastery, weighted score, what it supports.
- [REMOVE] "+ Add to resume" (shows a "coming soon" alert).
- [KEEP] Weak areas with "Practise" links (opens LeetCode in a new tab).
- [KEEP] Practice diversity message and new topics.

**Readiness**
- [KEEP] Interview style bars with weakest topics; contest readiness.
- [KEEP] Company readiness bars; "View all {n} companies".
- [ADD] Note that these are estimates from topic counts.
- [KEEP] Resume claims check: verdict, claims found, mismatches, opportunities.

**Progress**
- [KEEP] LeetCode and GitHub quadrant with scores, description, history bars, legend.
- [KEEP] Changes since last sync; advice followed or not.
- [KEEP] Streak, longest streak, active days, preferred difficulty, difficulty split, contests and trend.
- [REMOVE] Activity heatmap: its squares are generated by a formula, not real days.
- [KEEP] "Combined signal", with GitHub data from the server.

### PR5 Projects — `/projects`

**Header**
- [KEEP] Title and question line.
- [CHANGE] Figures: total, interview ready, connected repositories, technologies, GitHub coverage (shown once; today in two places).
- [CHANGE] "Sync GitHub" replaces "Import from GitHub" (which opens onboarding).
- [REMOVE] "New project" (nothing can add one). See 17.
- [REMOVE] "Analyze all" (only reloads the page).

**Portfolio summary**
- [KEEP] Narrative, testing, collaboration, specialisation, biggest weakness, date, "Regenerate", not-enough-data text.
- [CHANGE] Collapsed after the first visit.

**Project list**
- [KEEP] Filters: All, Featured, Ongoing, Completed. Remove any that can never match.
- [ADD] Search.
- [KEEP] Card: featured mark, name, "Recommended lead", tagline, technologies, capabilities, rating, type, one health label, last updated, collaboration, repository.
- [CHANGE] Buttons "Details" and "GitHub"; the card itself also opens details.
- [KEEP] Empty states.

**Recommendations**
- [KEEP] Text and points.
- [ADD] Each opens its project.

**Recent milestones**
- [KEEP] Label and date.

- [REMOVE] "Evidence coverage" card (repeats the header figures).

**Project drawer** (D8)
- [KEEP] Name, rating, type, collaboration, GitHub mark, close button, Escape, backdrop.
- Tab **Overview** [KEEP]: summary, technologies, capabilities, verified scores (quality, activity, architecture, tests, CI/CD), verified technologies and capabilities, "no repository" note.
- Tab **Claims check** (today "Analysis") [KEEP]: risk level, headline, "Regenerate", scores, architecture mismatch, verified, unsupported, undersold, talking points, connected repository with "Change" and "Disconnect" (confirm D3).
- Repository picker [KEEP]: select, "Connect", "Cancel", error.
- [CHANGE] Show errors from loading the repository list and from disconnecting (today hidden).
- Tab **Interview** [KEEP]: style chips (Explain simply, Technical deep dive, Architecture review, Behavioural story, System design, Recruiter view, Custom), custom box, "Compare against" field, "Generate", explanation, strongest decision, weakest point, comparison, "Regenerate"; questions with difficulty and source.
- [CHANGE] Generate questions on request, not just by opening the tab.
- Tab **Improve** [KEEP]: recommendations, claim fixes, empty text.

---

## 9. Jobs

### J1 Jobs list — `/jobs`

- [KEEP] Title and explanation of the primary target.
- [CHANGE] Primary button "Add a job" (opens J2).
- [ADD] Search and sort (date, match).
- [CHANGE] Row: compare checkbox, role, company, seniority, date added, match percentage, "Primary target" toggle, menu: Open, Tailor resume, Interview kit, Plan, Delete.
- [KEEP] "Tick two to four jobs to compare them."
- [CHANGE] Compare bar appears when something is ticked: count, "Compare", "Clear".
- [KEEP] Delete asks for confirmation (D1, replacing the browser popup).
- [KEEP] Loading and empty states.

### J2 Add a job — `/jobs/new`

- [KEEP] Tabs "Paste text" and "Upload PDF".
- [KEEP] Job description box (limit 50,000 characters, with counter).
- [KEEP] PDF drop area (10 MB), chosen file, "Click to choose a different file".
- [KEEP] Optional Company and Role, "Filled in if left blank".
- [KEEP] Field errors; button "Extract" / "Extracting…".
- [CHANGE] Shared progress component.
- [ADD] "Make this my primary target" checkbox.
- [ADD] Success opens J4 with toast T08. The pasted text is kept if it fails.

### Job frame (J4–J7)

- [ADD] Header: role, company, seniority, primary toggle, extraction confidence (with reasons), menu with "Delete job".
- [ADD] Job switcher.
- [ADD] Tabs: Overview, My match, Tailored resume, Interview kit.
- [ADD] "Plan for this job" action, opening G1 with the job chosen.
- [ADD] "Job not found" state with "Back to jobs".

### J3 Compare jobs

- [KEEP] A column per job: primary mark, role, company, match, label, required and nice-to-have counts.
- [KEEP] Table: skill, your status (have, partly, gap), requirement level in each job.
- [ADD] "Only differences" and "Only gaps" switches; column headers open the job; "Back to jobs".

### J4 Overview

- [KEEP] Section jump links.
- [KEEP] At a glance: role, location, function, department, designation, grade, reports to, employment type; note on grade versus seniority.
- [KEEP] Role purpose.
- [KEEP] Responsibilities, numbered.
- [KEEP] Requirements: Required, Implied, Nice to have; each chip shows skill, proficiency, category, "inferred", and its source sentence on tap as well as hover.
- [KEEP] Qualifications: education, eligibility, experience, "Show source phrasing".
- [KEEP] Architecture topics.
- [KEEP] Company: industry, domains, products, how they operate, values, work environment, learning, inclusion, recognition ("+{n} more"), empty text.
- [KEEP] Resume keywords with exact wording expander.
- [KEEP] Interview signals, grouped, and those the posting states.
- [ADD] "Original description" expander, if the server returns it, otherwise [BACKEND].
- [REMOVE] "Show raw JSON response".

### J5 My match

- [KEEP] Loading "Comparing your profile with this role…".
- [KEEP] Simplified-result notice; "Re-analyze".
- [KEEP] Overall match, label, required and implied matched, nice-to-have matched, top three gaps with severity and weeks.
- [KEEP] Summary and role emphasis; Strengths; Risks.
- [KEEP] Skill list: search; status filter with counts; requirement filter.
- [KEEP] Row: status symbol and word, skill, level, severity, priority number, confidence, weeks, expander.
- [KEEP] Expanded: explanation, reason, supporting evidence with source and links, warning (show all warnings, not only the first).
- [KEEP] Category breakdown with expandable skills.
- [KEEP] Next steps: plan, tailor resume, practise.

### J6 Tailored resume

**Controls**
- [KEEP] Version picker; "Generate resume" / "Generate new version" / "Generating…".
- [CHANGE] Job picker replaced by the job frame.
- [KEEP] Progress "Choosing your evidence and writing suggestions. This can take a minute."
- [KEEP] Empty: "No resume for this job yet…".
- [KEEP] Out-of-date notice; server notice.

**Score**
- [KEEP] Job keywords covered and ATS checks, before and after, with change.
- [KEEP] Comparison note, keyword groups (gained, lost, in both, missing).
- [KEEP] "Show checks": table, warnings, contact hint, "automated rules" note.

**Download**
- [KEEP] "Download PDF", "Download Word", "Preparing…", note about waiting suggestions, removed-evidence warning, error.

**Suggestions bar**
- [KEEP] "{n} suggestions are waiting for your decision. Changes are saved as you make them."
- [ADD] "Next suggestion" and "Show only waiting".
- [ADD] "Saving…" / "Saved" indicator.

**Document**
- [KEEP] Name, contact details, links, "Edit contact details": phone, LinkedIn, "Save contact details", "Cancel", error.
- [KEEP] Sections Summary, Experience, Projects, Education, Skills, each with "Move up" and "Move down".
- [KEEP] Entry: title, subtitle, dates, "Source" / "Hide source".
- [KEEP] Line: text, origin label (your wording, suggested wording, your edit), "Edit" with 2,000-character box, "Save", "Cancel", "Remove my edit", "Evidence".
- [KEEP] Suggestion: original, suggested, "Needs your confirmation" list, "Accept" / "Accept…", "Reject", "Undo", confirmation (D10).
- [KEEP] Skills: chips that show evidence.
- [KEEP] "Nothing to put on this resume yet", with a link to the profile.
- [BACKEND] Editing skills and headings, removing a bullet.

### J7 Interview kit

- [KEEP] Version picker; "Generate kit" / "Generate new version"; progress; empty state.
- [KEEP] Out-of-date notice with "Match again"; server notices.

**Progress**
- [KEEP] "{a} of {b} questions practised", weakest area, bar, per-category counts and averages.

**Tabs**
- [KEEP] Technical depth, System design, Behavioural, Role specific (with counts), Study plan.

**Question card**
- [KEEP] Topic, question, evidence chips ("Project: {name}", "Thin evidence", "Evidence changed", "Not matched yet"), last score.
- [KEEP] "Practise" / "Close practice"; "Show answer outline" / "Hide outline".
- [KEEP] Outline: warnings, story with period, GitHub link and technologies; headings with prompts and your facts; "Also from this work".
- [KEEP] Practice: answer box (20–5,000 characters, counter), "Get feedback" / "Reviewing…", error, attempt picker, "The answer reviewed" expander.
- [KEEP] Feedback: score, "measures coverage, not truth" note, notices, overall comment, per-heading verdict, quote and note.
- [ADD] Keep an unsent answer if the user leaves, and warn (D9).

**Study plan**
- [KEEP] Notes, kit version, weakest area.
- [KEEP] Gap: skill, severity, why and action, LeetCode links with solved counts, related questions.
- [ADD] Selecting a question jumps to it.
- [KEEP] "No example yet", "Worth practising again", "Your record shows every skill this job names."

---

## 10. Interview practice

### I1 Practice coach — `/interview`

**Header**
- [KEEP] Title, description, "New session".
- [ADD] "How this differs": link to the job's interview kit for scored practice.

**Target bar**
- [KEEP] "Target interview" with role and company, or "General practice".
- [KEEP] Badges: best role fit, company readiness.
- [KEEP] "Change" popover (D12): saved jobs, then manual role and company with "Save".
- [ADD] "Clear target".

**Conversation**
- [KEEP] Title, target line.
- [REMOVE] "Coaching on" indicator (it can't be turned off).
- [KEEP] Opening coach prompt.
- [ADD] Suggested starter questions as buttons.
- [KEEP] Your question bubble; correction bubble; "Coaching your answer…".
- [CHANGE] Input is a multi-line box with "Send".
- [KEEP] Error message with "ref" code. [ADD] "Try again" on it.

**Answer message**
- [KEEP] Coach name, "Model answer and coaching", "Revised".
- [KEEP] Which job was used automatically.
- [KEEP] Not-enough-information notice (empty profile, not grounded, declined) with [ADD] a link to the profile.
- [KEEP] Answer; "Show short version" / "Show full answer"; [ADD] "Copy".
- [KEEP] Stories used and competencies.
- [KEEP] Warnings: possible invented names, claims to check, flagged project; [ADD] link to that project.
- [KEEP] Claims needing evidence.
- [KEEP] "Worth knowing", coaching notes, follow-up question buttons.
- [KEEP] "That's not quite right": box, "Cancel", "Submit correction" / "Regenerating…".

**Past sessions**
- [KEEP] Cards: title, company, date, current one marked; loading and empty.
- [CHANGE] "See all sessions" opens the full list (today plain text; only three can be opened).
- [ADD] Show loading and list errors (today ignored).
- [BACKEND] Rename and delete.

**Company notes**
- [KEEP] Add button (disabled until a company is set, with reason), note box, "Cancel", "Save note".
- [KEEP] List: company, date, text; empty states.
- [ADD] Save and load errors (today ignored).
- [BACKEND] Edit and delete.

---

## 11. Goals and plan

### G1 Goals and plan — `/plan`

**Header**
- [KEEP] Title, description, "New goal".

**Layout** [CHANGE]: goal list on one side; selected goal's plan or the new-goal form on the other.

**Goal list**
- [KEEP] Title, "Active", due date, priority, "View plan", edit, delete.
- [REMOVE] "{n}% complete": it is set to 0 and never changes. See 17.
- [KEEP] Edit form: title, date, priority, "Cancel", "Save".
- [CHANGE] Delete confirmation is D2; failures show a toast.
- [KEEP] "No goals yet."

**New goal**
- [KEEP] Source: "From a job" (job picker; hint) or "Manual" (role, optional company).
- [KEEP] Goal title (filled in automatically), optional date and priority, errors, "Generate plan".
- [REMOVE] "New goal / Existing goal" tabs (the list covers existing goals).
- [CHANGE] "Analyze one first" opens J2 (today opens Skill Gap).

**Plan**
- [KEEP] Simplified-result notice; title, priority, days available, focus tags, description.
- [KEEP] "Regenerate plan" with confirmation (D13).
- [CHANGE] "Add another job" link and a working "Practise for this" link (today "Soon").
- [KEEP] Today's focus: theme, tasks, LeetCode links, time, deliverable.
- [KEEP] Full plan: day rows with type; expand for tasks, time, deliverable, links, reason, auto-filled note.
- [KEEP] Check-ins.
- [KEEP] Where you stand: Strong, Partial, Weak or missing, Unclear; reasons on tap and hover.
- [KEEP] Building state.
- [BACKEND] Ticking off tasks and tracking progress.

---

## 12. Engineering identity

### E1 Engineering identity — `/identity`

- [KEEP] Loading; empty with explanation and "Generate identity" / "Synthesising…".

**Summary**
- [KEEP] Headline, updated time, confidence with explanation, "Refresh", summary, source checklist, simplified-result and flagged-as-wrong notices.
- [ADD] "This is wrong" action: reason dialog (D14); the backend already supports it.

**Content**
- [KEEP] Source figures strip.
- [KEEP] Role fit cards; architecture line.
- [KEEP] Evidence driving this identity; weaknesses.
- [KEEP] Recommended focus.
- [KEEP] Insights: contradictions, coverage issues, claim findings, source freshness, why Polaris thinks this.
- [KEEP] Weekly brief: headline, "Refresh", changes, biggest move, change figures, new technologies, skills up and down.
- [REMOVE] Goal progress percentages (always zero).
- [KEEP] Goals and recent job matches (without percentages for goals).
- [KEEP] How the headline has changed.

**Duplicates**
- [REMOVE] Portfolio pattern (shown on Projects).
- [REMOVE] GitHub progress and architecture, technology depth (shown on GitHub).
- [REMOVE] LeetCode quadrant and company readiness (shown on LeetCode). Replace all three with links.
- [REMOVE] Raw history log with source events and "degraded" tags.

---

## 13. Account

### A1 Account settings — `/account`

- [KEEP] Title, "Signed in as {email}".
- [ADD] Account details: name, email, sign-in method, confirmation status with "Send link again".
- [ADD] "Change password": sends the reset link.
- [ADD] Connected accounts: GitHub and LeetCode usernames, with links to their pages.
- [ADD] AI use: the daily limit and, if the server provides it, calls left [BACKEND].
- [ADD] Appearance setting.
- [ADD] "Log out".
- [ADD] Terms and Privacy links.
- [KEEP] Download your data: explanation, "Download my data" / "Preparing…", error.
- [KEEP] Delete account: warning, "Delete my account…".
- [CHANGE] Confirmation opens in a dialog (D15).

---

## 14. Dialogs and popups

Every dialog has a title, body, cancel button, close button, Escape, focus held inside, and focus returned on close. Destructive confirm buttons name the action.

| ID | Dialog | Opens from | Contents | Buttons | Tag |
|---|---|---|---|---|---|
| D1 | Delete job | J1, job frame | "Delete {role} at {company}?" Match results and tailored resumes are removed. Goals are kept, without the link. | Cancel, Delete job | CHANGE (browser popup today) |
| D2 | Delete goal | G1 | "Delete this goal? This can't be undone." | Cancel, Delete goal | CHANGE (browser popup today) |
| D3 | Disconnect repository | Project drawer | Verified facts and claim check will be removed for this project. | Cancel, Disconnect | ADD |
| D4 | Connect GitHub | PR1, PR3 | Username, token, help link, error. | Cancel, Connect and sync | ADD |
| D5 | LeetCode manual entry | PR1, PR4, O1 | Format help "tag-slug: count", box, line-level error. Closing with text asks D9. | Cancel, Save counts | KEEP, extended |
| D6 | Skill evidence | H1 | Skill, confidence, sources, warnings. | Close, Open in profile | ADD |
| D7 | Version history (popover) | PR2 | Versions. Closes on outside click. | none | KEEP |
| D8 | Project drawer | PR5, PR1, H1 | See PR5. | Close | KEEP |
| D9 | Discard changes | Any unsaved form | "You have unsaved changes." | Keep editing, Discard | ADD |
| D10 | Confirm rewording (inline) | J6 | "Accept only if the suggestion is true of your work." | Cancel, It is accurate, use it | KEEP |
| D11 | How scores work (popover) | Any score | Plain explanation. | Close | ADD |
| D12 | Change interview target (popover) | I1 | Jobs, manual fields. | Save | KEEP |
| D13 | Regenerate | G1, J6, J7 where work is replaced | What is replaced, that it uses AI requests. | Cancel, Regenerate | ADD |
| D14 | Report identity as wrong | E1 | Reason box. | Cancel, Report | ADD |
| D15 | Delete account | A1 | Full warning, password or typed email, error. | Cancel, Permanently delete / Deleting… | CHANGE |

Other popups
- [KEEP] Job picker dropdown, with "Add a new job".
- [ADD] Account menu, row menus, background work popover, tooltips.
- [REMOVE] All browser `alert` and `confirm` popups.

---

## 15. Toasts, banners and messages

### 15.1 Where a message goes [ADD]

| Situation | Place |
|---|---|
| A field is wrong | Under the field |
| A form failed | Above the form's button |
| A section failed to load | In the section, with "Try again" |
| A one-click action succeeded or failed | Toast |
| Background work finished | Toast |
| A condition that lasts | Banner |
| Result already visible on screen | No toast |

### 15.2 Toast behaviour [ADD]

- Elements: icon, title, optional detail, optional action button, close button.
- Types: success, information, warning, error.
- Success and information close after about 5 seconds; the timer pauses on hover or focus. Warnings and errors stay until closed.
- At most three at once; identical toasts combine.
- Announced to screen readers; errors announced immediately.
- Bottom of the screen on phones, a corner elsewhere, never covering the primary button.
- Never contain technical text.

### 15.3 Success and information toasts [ADD]

| ID | Message | Action |
|---|---|---|
| T01 | "Resume uploaded. {n} skills found." | Review |
| T02 | "GitHub synced. {n} repositories." | View |
| T03 | "LeetCode synced." | View |
| T04 | "Counts saved." | |
| T05 | "LinkedIn profile imported." | Review |
| T06 | "Change saved." | |
| T07 | "{item} hidden." | Undo |
| T08 | "Job added." | |
| T09 | "{role} is now your primary target." | Undo |
| T10 | "Job deleted." | |
| T11 | "Resume analysis finished." | View |
| T12 | "AI review finished." | View |
| T13 | "Tailored resume ready." | Open |
| T14 | "Download started." | |
| T15 | "Interview kit ready." | Open |
| T16 | "Feedback ready." | View |
| T17 | "Plan ready." | Open |
| T18 | "Goal saved." / "Goal deleted." | |
| T19 | "Note saved." | |
| T20 | "Copied." | |
| T21 | "Repository connected." / "Repository disconnected." | |
| T22 | "Identity updated." / "Weekly brief updated." | View |
| T23 | "Confirmation email sent. Check your inbox and spam folder." (existing wording) | |
| T24 | "Email confirmed. AI features are on." | |
| T25 | "Report saved." | |
| T30 | "Your profile is set up." | |

### 15.4 Error toasts and inline errors

Show the server's message when it sends one; otherwise the fallback.

| ID | Failed action | Fallback text | Action |
|---|---|---|---|
| E01 | Resume upload | "Couldn't process this resume. Use a text-based PDF or a .docx file." | Try again |
| E02 | Resume preview | "Preview not available. Re-upload your resume." | Re-upload |
| E03 | Resume analysis or review | "Couldn't finish the review." | Try again |
| E04 | Story analysis | "Couldn't analyse your resume's story." | Try again |
| E05 | GitHub sync | "GitHub sync failed. Check the username and token." | Edit connection |
| E06 | GitHub review | "Couldn't create the portfolio review." | Try again |
| E07 | LeetCode sync | "LeetCode is unavailable. Enter your counts instead." | Enter counts |
| E08 | Manual counts | "Couldn't save your counts." | Try again |
| E09 | LinkedIn import | "Couldn't import your LinkedIn profile." | Try again |
| E10 | Confirm, edit, hide, restore, link | "That change couldn't be saved." | Try again |
| E11 | Add job | "Couldn't read this job description." | Try again |
| E12 | Set primary, compare, delete job | "Couldn't change the primary target." / "Couldn't compare these jobs." / "Couldn't delete this job." | Try again |
| E13 | Job match | "Couldn't compare your profile with this job." | Try again |
| E14 | Tailored resume load, generate, save | "Couldn't save your change." / "Couldn't generate the resume." | Try again |
| E15 | Download | "Couldn't download the file." | Try again |
| E16 | Kit generate or match | "Couldn't create the kit." | Try again |
| E17 | Practice answer | "Couldn't review your answer. It is still here." | Try again |
| E18 | Progress refresh | "Your answer is saved, but progress didn't refresh." (existing) | Refresh |
| E19 | Coach answer or correction | "Something went wrong generating coaching." (existing) | Try again |
| E20 | Open past session | "Couldn't load that session." (existing) | Try again |
| E21 | Company note | "Couldn't save your note." | Try again |
| E22 | Goal create, edit, delete, plan | "Couldn't save the goal." / "Couldn't build the plan." | Try again |
| E23 | Project load, link, unlink | "Couldn't update this project." | Try again |
| E24 | Project explanation or questions | "Couldn't generate this." | Try again |
| E25 | Identity or weekly brief | "Couldn't update your identity." | Try again |
| E26 | Data download | "Couldn't prepare your data." | Try again |
| E27 | Copy | "Couldn't copy. Select the text instead." | |

### 15.5 Errors from any request

| Condition | Message | Shown as | Tag |
|---|---|---|---|
| No connection | "Can't reach Polaris. Check your connection and try again." | Banner, toast | ADD |
| Session ended (401) | "You've been signed out. Log in to continue." | Log in page | ADD |
| Email unconfirmed (403) | "Confirm your email address to use AI features. We can send you the link again." | Banner, inline | existing |
| Request from elsewhere (403) | "This request didn't come from the app." | Inline | existing |
| Not found (404) | "That item no longer exists." | Section | ADD |
| Rewording needs confirmation (409) | "Confirm that this rewording is accurate before accepting it." | Inline | existing |
| Too large (413) | "File exceeds the maximum allowed size of 10MB." / "Request body exceeds the maximum allowed size." | Field | existing |
| Pasted text too long (413) | "The job description is longer than 50,000 characters." | Field | CHANGE (server says "raw_text") [BACKEND] |
| Too many requests (429) | "Too many requests. Try again in {n} seconds." | Toast with countdown | existing |
| Too many sign-ins (429) | "Too many sign-in attempts. Try again in {n} seconds." | Form, button disabled | existing |
| Too much AI work (429) | "You've started a lot of AI work in a short time. Try again in {n} seconds." | Toast with countdown | existing |
| Daily AI limit (429) | "You've reached today's limit of {n} AI requests. It resets at midnight UTC." | Banner, inline | existing |
| Too many emails (429) | "We've sent several of these already. Check your spam folder, or try again in an hour." | Banner status | existing |
| Email not sent (503) | "The email couldn't be sent. Try again later." | Banner status | existing |
| AI busy | "The AI service has reached its usage limit. Try again in a few minutes." | Inline | existing |
| AI slow | "The AI service took too long to answer. Try again." | Inline | existing |
| AI down | "The AI service is unavailable right now. Try again shortly." | Inline | existing |
| AI text too long | "This text is too long for the AI service." | Inline | existing |
| AI refused | "The AI service couldn't process this request." | Inline | existing |
| AI unreadable | "The AI service returned an incomplete or unreadable answer. Try again." | Inline | existing |
| AI other | "The AI request failed. Try again." | Inline | existing |
| AI not set up | "AI features aren't available right now." | Inline | CHANGE (server names `GROQ_API_KEY`) [BACKEND] |
| Job interrupted | "The server stopped before this finished. Try again." | Toast | existing |
| Job too slow | "This took too long and was stopped. Try again." | Toast | existing |
| Job or server failure | "Something went wrong while processing this. Try again." | Toast | existing |

### 15.6 Specific form messages [KEEP]

- "Invalid email or password."
- "An account with this email already exists."
- "Google hasn't verified this email address."
- "Google sign-in is not configured on this server." [CHANGE] to "Google sign-in isn't available."
- "Please agree to the Terms & Conditions to continue."
- "Password must be at least 8 characters long."
- "The two passwords don't match."
- "This link has expired or has already been used. Ask for a new one."
- "It isn't confirmed yet. Open the link in the email."
- "That password isn't right."
- "Type your account's email address exactly to confirm."
- "Enter your GitHub username." / "Enter your LeetCode username."
- "Couldn't parse "{line}" — use "tag-slug: count"." / "Add at least one line, e.g. "dynamic-programming: 42"."
- "Paste your LinkedIn profile text first."
- "Paste a job description first." / "Choose a PDF to upload." / "Please choose a PDF file."
- "Uploaded file is empty." / "Uploaded file does not appear to be a valid PDF." / "No extractable text found in this PDF."
- "Uploaded file must be a valid PDF or a .docx Word document." / "Could not read this .docx file." (drop the technical detail the server appends [BACKEND])
- "Compare at most 4 jobs at a time." / "Choose at least two different jobs to compare."
- "Enter a phone number of 9 to 15 digits, with its country code if it is shorter."
- "Enter your LinkedIn profile link, like linkedin.com/in/your-name."
- "Enter a target role." / "Select a job, or switch to manual entry." / "Give this goal a title."

---

## 16. Removal list

### Fake or misleading
- Landing: "Single-user local preview", "Powered by Local LLMs", "No authentication yet", "Single User Mode".
- Home: skill confidence numbers, "Active goal", "Today's focus", "Resume health" and "Interview prep" that are always empty, nudge, Decision Engine, progress tracker.
- Header: notification counts.
- My profile: "just now" snapshot time, "3 days ago" sync time.
- LeetCode: activity heatmap, "Recruiter take" inside the AI panel.
- Timer-driven progress lists.
- Goal completion percentages.

### Controls that do nothing
- Workspace search, notification bell, "Edit profile", resume "History", "View extracted profile data", "Run a review", "Repo analysis", "Enter counts manually" (profile card, until D5 is wired), "Explain like I'm interviewing", "View full resume review", "Upload file instead", "+ Add", "+ Showcase", "+ Add to resume", "See all session history" (until built), unlinked sidebar items.

### Not saved on the server
- Certificates, notes, "Disconnect" for GitHub and LeetCode.

### Duplicates
- "Analyze repositories", "Analyze all", Evidence coverage card, quick actions bar, Identity copies of GitHub, LeetCode and portfolio panels, "Existing goal" tab, second header component.

### Developer leftovers
- Raw JSON view, environment variable names, "heuristic" formulas, identity snapshot log.

### Component files nothing imports (deleted in step 52)
- `components/github/`: AIRecommendations, CodingInsights, GitHubResumeCoverage, GitHubStatsStrip, LanguageAnalytics, PortfolioDepthMaturity, PortfolioSignals, SyncHistory.
- `components/leetcode/`: ContestPerformance, DifficultyDistribution, EngineeringQuadrant, EvidenceGenerated, PracticeHeatmap, QuadrantHistory, RecruiterPerspective, StatsGrid.
- `components/resume/`: ResumeConsistency, ResumeSnapshot, ResumeVersions.

Each was checked again before deleting.

---

## 17. Needs backend work

Not part of the redesign unless you approve it. Until then the control is absent, not disabled.

| Feature | Why it needs the backend | Suggestion |
|---|---|---|
| Certificates | Stored only in the browser | Build before showing again |
| Notes and learning log | Not stored at all | Leave out of launch |
| Disconnect GitHub or LeetCode | Nothing deletes the synced data or token | Build before launch |
| Edit name, location, target roles | No endpoint | After launch |
| Add a project by hand | No endpoint | After launch |
| Goal progress, ticking off tasks | Progress is never updated | After launch |
| Edit or delete company notes | Create and list only | After launch |
| Rename or delete coach sessions | No endpoint | After launch |
| Edit skills, headings, remove bullets on a tailored resume | Editor doesn't allow it | After launch |
| AI calls left today | Not reported | Small; worth doing |
| Original job text on the job page | Check whether it is returned | Small |
| Cleaner server messages (`raw_text`, `GROQ_API_KEY`, `.docx` detail, internal IDs) | Server wording | Small; do before launch |

---

## 18. Open decisions

1. **Jobs as tabs.** This blueprint puts match, tailored resume and interview kit inside each job. Approve this first; most of section 9 depends on it.
2. **Frozen pages.** Home nudges, weekly brief, planner and identity were frozen ("only unbreak or delete"). This blueprint removes broken and duplicate parts and moves little else. Home gets real data, which is more than unbreaking. Approve or cut back.
3. **Engineering identity.** After removing duplicates, decide whether it stays a page or becomes a section of Home.
4. **Two kinds of interview practice.** The coach (chat) and the kit (scored questions) overlap. This blueprint keeps both.
5. **Backend items.** Choose any from section 17 to include.
