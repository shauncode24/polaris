# Polaris: page layouts

Design the overall layout of every page of **Polaris**, a web app for software engineers applying to jobs. It builds one verified profile from their resume, GitHub, LeetCode and LinkedIn, then for any job description shows the match and gaps, writes a tailored resume and prepares interview questions. It never invents claims, and every claim can be traced to its source.

## Rules

- Show layout only: sections, their order, hierarchy and main actions. No dialogs, toasts or error states yet.
- One screen per page, plus one per tab. Desktop, light appearance.
- Include only what is listed. Use realistic placeholder content.

## Style

- **Colours:** page `#F5EFE6`, cards `#FFFDF9`, sidebar and subtle panels `#E8DFCA`, selected `#CBDCEB`, text `#1F2A37`, muted text `#4A5361`, buttons and links `#2F5A8F`, input borders `#7A705C`. `#6D94C5` is decoration only, never text.
- **Status:** success `#17613A`, warning `#7D4700`, danger `#A8231C`, AI-written `#5F35A0`. Always with an icon or word.
- **Type:** IBM Plex Sans; IBM Plex Mono for repository names and usernames.

## App frame (signed-in pages)

- **Sidebar, collapsible:** logo; Home; *Profile:* My profile, Resume, Projects, GitHub, LeetCode; *Apply:* Jobs, Practice coach; *Grow:* Goals and plan, Engineering identity; account menu at the bottom.
- **Page header:** breadcrumb, title, one-line description, primary and secondary actions, background-task indicator.
- Banner area below the header, then content.

## Public pages

- **Landing:** top bar (Log in, Create account); hero with product visual; four feature cards; four-step "How it works"; diagram of sources feeding one profile; trust section; call to action; footer.
- **Log in, Sign up, Forgot password, Reset password, Confirm email:** split screen with a brand panel and a form. Log in and Sign up include Google sign-in.
- **Terms, Privacy:** contents list and numbered sections.
- **Page not found, Something broke:** centred message with two actions.

## Onboarding

Full screen, no sidebar: four-step progress, "Save and exit", footer actions.

- **Welcome:** introduction and preview of the steps.
- **1 Connect sources:** cards for Resume (required, file drop), GitHub, LeetCode, LinkedIn.
- **2 Review profile:** items to check (contact details, experience, projects, education, skills) with confirm, edit and hide.
- **3 Add a job:** job description form, then a result card with match score and top gaps.
- **4 Finish:** cards to generate the tailored resume and interview kit.

## Home

Setup checklist (until complete); next-step card; primary target job with match and top gaps; four summary figures; skills by confidence; today's plan tasks; recent jobs; resume health; interview practice; top projects.

## Profile

- **My profile:** completeness bar and sources. Tabs: *Evidence* (search and filter; basic info, experiences, projects, education, skills, certificates, each reviewable with source badges) and *Sources* (a card per source: status, sync, disconnect).
- **Resume:** file name, version, ATS score, actions, optional PDF preview panel. Tabs: *Overview* (summary, strengths, weaknesses, priority fixes), *ATS checks* (category bars, keywords, warnings), *AI review* (before-and-after rewrites), *Skills* (coverage, missing skills), *Story* (role positioning).
- **Projects:** summary figures; collapsible portfolio summary; filters and search; project card grid; recommendations; milestones. A card opens a side drawer with tabs *Overview, Claims check, Interview, Improve*.
- **GitHub:** connection header; health score and four score cards. Tabs: *AI review*, *Skills and architecture*, *Repositories* (search, filters, expandable rows), *Activity* (commit chart, timeline).
- **LeetCode:** header with solved count and rating; summary strip. Tabs: *Coach*, *Topics* (mastery bars), *Readiness* (by interview type and company), *Progress* (history, streaks).

## Jobs

- **Jobs list:** search and sort; rows with compare checkbox, role, company, date, match score, primary toggle, menu.
- **Add a job:** tabs for paste text or upload PDF; company, role, primary checkbox.
- **Compare jobs:** one column per job, then a skills comparison table.
- **One job:** header with role, company, job switcher and primary toggle. Tabs:
  - *Overview:* facts, responsibilities, requirements as chips, qualifications, company, interview signals.
  - *My match:* score; top gaps; strengths and risks; filterable skill list with evidence; category bars; next steps.
  - *Tailored resume:* toolbar (version, generate, download); score before and after; document preview with accept or reject suggestions.
  - *Interview kit:* practice progress; question categories; question cards with answer box and feedback; study plan.

## Practice coach

Chat layout: target-job bar; conversation with coached answers and input; side column with past sessions and company notes.

## Goals and plan

Goal list and new-goal form; selected plan with progress, today's tasks, all days, check-ins and strong and weak topics.

## Engineering identity

Headline summary with confidence score; key figures; role-fit cards; supporting evidence and weaknesses; recommended focus; insights; weekly brief; goals and recent matches; headline history.

## Account settings

Stacked sections: details and password; connected sources; AI use today; appearance; download data; delete account.
