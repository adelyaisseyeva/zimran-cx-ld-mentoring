# Master Mentor Playbook — Built-in Mentor Training

**Date:** 2026-06-05
**Status:** Approved design
**Scope:** Frontend only (no backend changes)

## Goal

Add a **second, separate** mentor training tile to the Training section that renders
a brand-new "Be a Master Mentor" course **inside the app** (not via an external
iframe or PDF). The course teaches mentors to manage a group of ~4 newbies,
review tickets, and give objective, criteria-based feedback over a 3-day file.

The existing external-course tile (`be_a_master_mentor`, pointing to
`mentoring-training-april.vercel.app`) **stays as-is**. The new tile is added
alongside it with a distinct key and title to avoid confusion.

## Decisions (from brainstorming)

- **Relationship to existing tile:** Add a separate new tile; do not replace the
  Vercel course. (Distinct title/key required.)
- **Delivery:** Built-in module page rendered in-app on its own
  `/training/:key` route (same navigation pattern as the existing mentor tile).
- **Author "action:" notes:** Excluded entirely. The source outline contains
  build-time TODOs ("prepare PPT", "redesign criteria / vibecode the tool",
  "prepare templates", etc.). These are NOT rendered — learners see only
  polished lesson content.
- **Language:** Bilingual, kept as written in the source — Russian explanations
  with English domain terms (matches how the team works). No translation.

## Architecture

**Option chosen:** Dedicated content component + small registry.

- New file `frontend/src/views/trainings/MasterMentorPlaybook.tsx` holds the
  course content as a React component, built from a few reusable presentational
  helpers defined in the same file (or a small shared file):
  - `ModuleSection` — numbered module wrapper with title + intro.
  - `Callout` — visually distinct box for the important ⚠️ warnings.
  - `Steps` — ordered/numbered step list (for the workflow chain and time-math).
- `frontend/src/pages/TrainingPage.tsx`:
  - Extend the `Training` type with an optional `component?: string` field
    (a registry key).
  - Add a registry mapping `component` key → React component, e.g.
    `{ master_mentor_playbook: <MasterMentorPlaybook /> }`.
  - `ActivePanel` renders the registered component when `training.component`
    is set (in addition to / instead of the iframe/pdf/examples branches).
  - Add a new tile object to `MENTOR_TRAININGS`.
  - Add a new accent (`amber`) to `ACCENTS`.

This keeps the already-large `TrainingPage.tsx` from ballooning, stays faithful
to the freeform content, and leaves room for future built-in courses.

### New tile config

```
{
  key: "master_mentor_playbook",
  title: "Master Mentor Playbook",
  description:
    "Run your 3-day file end-to-end: routines, morning trainings, newbie management, calibration, and feedback.",
  accent: "amber",
  icon: Icons.<an appropriate icon>,
  component: "master_mentor_playbook",
}
```

## Content (5 modules, bilingual, action-notes excluded)

**Module 1 — Roles & Responsibilities (Кто такой ментор?)**
- Mode shift: «я — агент» → «я — супервайзер/коуч». Мост между теорией и реальной
  работой; за 3 дня подготовить агента к independent shifts.
- Mentor's Daily Routine: Morning Sync & morning trainings (basic rules linked to
  values); Live Monitoring & Approval Loop & random syncs; Final Sync at end of day
  (calibrating with checklist, discussing missed cases).
- The Workflow chain: Newbie Draft → Mentor Review → Newbie Fix → Confirmation.
- Key values to teach: self-study, curiosity, proactivity, discipline, adaptability.
- **Time-math callout (Final Sync):** release newbie at 17:00–17:10; final sync
  needs ~30–45 min → start it ~16:15–16:20 → folder must be cleared by then →
  if 10 tickets sit in the folder at 15:30, that's the signal to turn off
  availability so cases can be reviewed before 16:20.

**Module 2 — The Morning Training (Как обучать на кейсах)**
- How to run morning sessions on Duplicates, Wrong Emails, Background Checks
  (deep dive into the topic outlines).
- Active engagement: don't let it become a monologue.
- Set a trusting environment: ice breakers, bond with each newbie so they aren't
  shy to ask questions, define a communication channel with each newbie (for
  emergencies).

**Module 3 — Newbie Management**
- Time-management lifehacks when handling 3–4 newbies.
- Status management: when to slow a newbie down (turn off availability) if they
  can't keep pace/quality.
- **Callout — availability rule:** ~10 tickets accumulated in the folder → may
  turn off availability.
- The "Silent Newbie" problem: 20 min of silence = red flag → proactive check-in
  via the agreed communication channel.
- Break protocol: newbies post in shift chat (Out for break / Back); only let
  them go on break if the folder is empty; mentors also post on behalf of newbies
  in the **shift chat** (not the Agent dashboard).
- **Time-math callout (break):** break at 13:00, it's 12:30, 10 tickets in folder
  → won't finish in time (≈10 tickets per 1.5–2h average, individual). Turn off
  availability early so everything is closed by break time.
- Tell the newbie: turning availability off is ONLY for mentoring days. On later
  shifts: connect at 9, disconnect at 5; only disconnect for breaks.
- **Important — assigning to mentor:** show how to assign tickets to their own
  mentor, and to verify the correct name. (Past incident: assigned to a random
  off-shift agent; ticket discovered a day later.)
- **Important — status discipline:** never change status before the reply is sent
  to the user. Close/resolve a ticket ONLY after the reply was sent. (Past
  incident: newbies changed status and closed empty tickets with no reply — a
  serious error.)

**Module 4 — The Criteria & Grading (Объективная оценка)**
- Scoring 1–5 fairly and transparently.
- Organization & tracking: fill the Mentoring File; set rules for simultaneous
  filling.
- Calibration: walk through each criterion.
- Interactive: from a description of an agent, the mentor scores them on criteria.
- Writing feedback: develop "Strengths vs. Areas to work on"; avoid generic
  phrases, write only actionable steps, attach tickets as proof.
- Interactive: show good and bad examples.

**Module 5 — High-Quality Feedback (Human Firewall)**
- Give ticket feedback without demotivating the newbie.
- The "Why" not just "How": not «исправь тут» but «исправь, потому что это влияет
  на [Value/Security]».
- The 3-Revision Rule: if a ticket is still bad after the 3rd revision → go to a
  call/huddle. Don't rewrite it for them.
- Cultural values: transmit company values through email review (Brand Voice &
  Empathy).

## Testing

- Vitest + Testing Library (already configured: `vite.config.ts`, `src/test-setup.ts`).
- Test 1: the Training page renders the new "Master Mentor Playbook" tile.
- Test 2: the module page at `/training/master_mentor_playbook` renders the
  five module headings.

## Out of scope

- Backend changes.
- Modifying or removing the existing external Vercel course tile.
- Implementing the author "action:" TODOs (PPT prep, criteria tool, feedback
  templates) — these are deliberately excluded from rendered content.
```
