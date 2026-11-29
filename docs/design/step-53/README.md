# Step 53: design direction, for approval

Navigation plus three screens (Home, My profile: Evidence, GitHub: Repositories), light and dark, desktop and phone. These are static mockups. No app code has changed.

## How to look

Open the HTML files in a browser and narrow the window below 900 px for the phone navigation. Add `?theme=dark` or `?menu=open` to the address, or use the buttons. Fonts load from Google Fonts.

| Screen | Mockup | Screenshots in `screens/` |
|---|---|---|
| Home | `home.html` | `home-*.png` |
| My profile: Evidence | `profile-evidence.html` | `profile-evidence-*.png` |
| GitHub: Repositories | `github-repositories.html` | `github-repositories-*.png` |

Screenshot names are `{screen}-{desktop 1440 | phone 390}-{light | dark}`; `-menu` is the open phone navigation.

The content is exactly as drawn in `../Polaris page layouts.html`, including the items questioned below. The design file is unchanged.

## What was added to the design

- **Dark:** the colour table in the design brief (section 4.1). Row dividers use the divider colour.
- **Narrow screens (900 px and below):** a top bar with menu button and appearance switch; the sidebar opens as a drawer (close button, backdrop, Escape).
- **Phone (600 px and below):** the main button stays and the others move into a "more" menu; summary figures sit two to a row; list rows stack; filters and tabs scroll sideways; controls are at least 44 px high.
- **Appearance switch** in the desktop page header. It only toggles light and dark here; the brief also asks for "system".

## Decide: items that need backend work

Recommended for all of them: leave out and show what exists instead.

| # | Screen | In the design | Why it can't work now | Show instead |
|---|---|---|---|---|
| 1 | Home | "Today's plan" with checkboxes | Ticking a task off isn't saved | The goal and today's tasks, read-only |
| 2 | Home | "Practice streak", "Verified claims 41 of 47", "5 claims verified" | No streak or verified-claim count is calculated (LeetCode has its own streak) | Skills, Projects, Experience, Latest job match; each project's claim warning |
| 3 | Home, Profile | "Add evidence", and the next step "Add Kubernetes evidence" | Nothing can add evidence by hand | Next step from real conditions (upload, check items, add a job, review suggestions, practise); "Re-upload resume" on Profile |
| 4 | Profile | Basic info: location, phone, LinkedIn, "Edit" | No location editing; phone and LinkedIn can only be saved from a tailored resume, and the profile doesn't return them | Name and email |
| 5 | Profile | Certificates card | Nothing ever saves a certificate | No card |
| 6 | GitHub | "Disconnect" | Nothing deletes the synced data or token | "Change account or token" |
| 7 | GitHub | "Choose repositories" | A sync always takes every repository | No button |
| 8 | GitHub | Code quality, Consistency, Collaboration scores | Not calculated across repositories | Activity, Documentation, Portfolio (three cards also fix the 3 + 1 wrap on desktop) |
| 9 | GitHub | Total commits, language percentages, "CI passing", "No deploy config", "Token exposed", "AI summary" | Not collected | Commits in 30 days, language names, "Has CI", description and architecture observations |

## Will change unless you object (no backend work)

- "Verified" becomes "Confirmed" (badge and filter); the gap label "Weak evidence" becomes "Partial".
- Added in the same style, because the app has them and the design doesn't:
  - Profile: possible GitHub matches ("Link them", "Not the same"), "Restore" for hidden items, each skill's sources and "Hide".
  - Profile: the single "Review" button becomes "Confirm", "Edit" and "Hide".
  - GitHub: "Run AI review", each repository's score, private and fork marks, sort order.
- Fixes for step 54:
  - The navigation icons are empty squares: pick a real icon set (the collapsed sidebar depends on it).
  - A selected filter differs only by colour and weight (the two backgrounds are 1.06:1 in light, 1.17:1 in dark): add a tick or border.
  - Source badges get an icon, as the brief asks.

## Not designed yet

- Frame: collapsed sidebar, account menu, background work list.
- Pages: GitHub Activity, LeetCode, all Jobs pages, Practice coach, Goals and plan, Engineering identity, Account settings.

## To approve

1. The look in both themes, and the phone layout.
2. The navigation. This includes moving Skill Gap, Tailored Resume and Interview Kit inside each job (UI blueprint, open decision 1), although the Jobs pages aren't drawn yet.
3. Items 1 to 9: "recommended", or say which to keep and build.

## What was checked

In headless Chrome, over all 14 views: no sideways page scrolling or clipped content, text contrast at least 4.5:1, phone controls outside the drawer at least 44 px high (checkboxes counted by their row), and IBM Plex loaded. On phone width the menu (open, close, backdrop, Escape), appearance switch and "more" menu worked. Not checked: other browsers, a real phone, tablet widths, keyboard focus order and screen readers.
