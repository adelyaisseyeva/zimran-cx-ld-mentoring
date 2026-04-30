# Mentor Evaluation Database — Design

**Date:** 2026-04-29
**Status:** Draft for review

## 1. Overview

An internal web app for mentors to evaluate newbie CX agents during a 3-day onboarding period. Each mentee is assessed across 6 criteria on a 1–5 scale, with required comments per criterion plus end-of-shift "Strengths" and "Areas for improvement" fields. Mentors also tick a per-day topics checklist (the curriculum) during each shift.

Two roles: **mentor** (fills scorecards) and **admin** (manages mentees, properties, topics, users, and shift assignments). Mentees do not log in.

## 2. Goals & Non-Goals

### Goals
- Capture per-shift scorecards (one per mentee per day, 3 total over 3 days).
- Force curriculum acknowledgement: every topic for the day must be marked covered or not-covered before submission.
- Provide a per-mentee 3-day report view, doubling as the printable evaluation.
- Allow mentors cross-visibility into each other's scorecards (read-only for the other mentor's records).
- Admin sees and manages everything; admin gets in-app notification when all of a day's scorecards are submitted.

### Non-Goals (v1)
- Mentee-facing UI / mentee login.
- Email notifications of any kind.
- Mentor performance analytics, cohort dashboards, topic coverage gap analysis.
- Polished PDF export (browser print-to-PDF is sufficient).
- Google SSO / magic-link auth.
- Audit log of every edit.
- Mobile-optimized layouts (desktop-first).
- Multi-language UI (English-only; user-entered text can be in any language).
- File uploads / attachments on scorecards.
- Multiple properties per mentee.
- Admin unlock of locked scorecards.

## 3. Architecture

### Stack
- **Backend:** Python + FastAPI + Tortoise ORM
- **Database:** PostgreSQL
- **Frontend:** React (Vite), built and served as static files by the FastAPI server
- **Background scheduler:** APScheduler (in-process, single-instance)

### Auth
- Email + password. Admin creates user accounts; users log in with email + password.
- Password hashing: bcrypt (via `passlib`).
- Session: JWT in HttpOnly cookie, ~24h expiry, refreshed on activity.
- Role checks enforced at the FastAPI dependency layer.

### Deployment
- One Docker image: FastAPI server + built React static assets.
- Postgres runs as a separate managed instance (e.g., RDS) or Docker container in dev.
- Lean target: deployable to Fly.io / Render / a single small EC2 instance.

### Scale assumptions
- ~5 concurrent users (2 mentors + admins). Single instance is fine; no load balancing needed.
- Background scheduler in-process is safe at this scale.

## 4. Data Model

All tables include `created_at` (timestamp with TZ); mutable tables also include `updated_at`.

### `users`
| Column | Type | Notes |
|---|---|---|
| `id` | bigint, PK | |
| `email` | text, unique, not null | |
| `password_hash` | text, not null | bcrypt |
| `full_name` | text, not null | |
| `role` | enum (`mentor`, `admin`), not null | |
| `avatar_url` | text, nullable | |
| `is_active` | bool, default true | Soft-disable; affects new logins only, not active sessions |
| `created_at`, `updated_at` | timestamp | |

### `properties`
| Column | Type | Notes |
|---|---|---|
| `id` | bigint, PK | |
| `name` | text, unique, not null | |
| `is_active` | bool, default true | |
| `created_at`, `updated_at` | timestamp | |

### `mentees`
| Column | Type | Notes |
|---|---|---|
| `id` | bigint, PK | |
| `full_name` | text, not null | |
| `email` | text, not null | |
| `avatar_url` | text, nullable | |
| `mentoring_start_date` | date, not null | |
| `property_id` | FK → `properties.id`, not null | |
| `deleted_at` | timestamp, nullable | Soft-delete |
| `created_at`, `updated_at` | timestamp | |

### `shifts`
One row per (mentee, day-number-1-to-3). Created by admin during onboarding.

| Column | Type | Notes |
|---|---|---|
| `id` | bigint, PK | |
| `mentee_id` | FK → `mentees.id`, not null | |
| `day_number` | int (1, 2, or 3), not null | |
| `shift_date` | date, not null | |
| `mentor_id` | FK → `users.id`, not null | Must be a user with `role = mentor` |
| `created_at`, `updated_at` | timestamp | |

**Unique constraint:** `(mentee_id, day_number)`.

### `scorecards`
1:1 with `shifts`. Created lazily when the mentor first opens the form.

| Column | Type | Notes |
|---|---|---|
| `id` | bigint, PK | |
| `shift_id` | FK → `shifts.id`, unique, not null | |
| `status` | enum (`draft`, `submitted`, `locked`), default `draft` | |
| `submitted_at` | timestamp, nullable | |
| `locked_at` | timestamp, nullable | |
| `strengths` | text, nullable | Required (non-empty) for submission |
| `areas_for_improvement` | text, nullable | Required (non-empty) for submission |
| `created_by_id` | FK → `users.id`, not null | |
| `created_at`, `updated_at` | timestamp | |

### `scorecard_criteria`
Six rows per scorecard, one per criterion.

| Column | Type | Notes |
|---|---|---|
| `id` | bigint, PK | |
| `scorecard_id` | FK → `scorecards.id`, not null | |
| `criterion_key` | enum, not null | One of: `tech_proficiency`, `tone_cascades`, `attention`, `learning_curve`, `productivity_pace`, `discipline_engagement` |
| `score` | int (1–5), nullable | Required (non-null) for submission |
| `comment` | text, nullable | Required (non-empty) for submission |
| `created_at`, `updated_at` | timestamp | |

**Unique constraint:** `(scorecard_id, criterion_key)`.

The 6 criterion rows are seeded automatically when a scorecard is created.

### `topics`
Admin-managed master list, scoped to a day.

| Column | Type | Notes |
|---|---|---|
| `id` | bigint, PK | |
| `day_number` | int (1, 2, or 3), not null | |
| `label` | text, not null | |
| `display_order` | int, not null | |
| `is_active` | bool, default true | Soft-delete; inactive topics still appear on historical scorecards |
| `created_at`, `updated_at` | timestamp | |

### `topic_responses`
One row per (shift, topic) — required for all active topics of that day before scorecard submission.

| Column | Type | Notes |
|---|---|---|
| `id` | bigint, PK | |
| `shift_id` | FK → `shifts.id`, not null | |
| `topic_id` | FK → `topics.id`, not null | |
| `status` | enum (`covered`, `not_covered`), not null | |
| `reason` | text, nullable | Optional, only meaningful when `status = not_covered` |
| `responded_by_id` | FK → `users.id`, not null | |
| `responded_at` | timestamp, not null | |

**Unique constraint:** `(shift_id, topic_id)`.

### `notifications`
| Column | Type | Notes |
|---|---|---|
| `id` | bigint, PK | |
| `user_id` | FK → `users.id`, not null | Recipient |
| `type` | enum (`day_all_submitted`), not null | |
| `payload_json` | jsonb, not null | E.g., `{ "shift_date": "2026-04-29", "shift_count": 5 }` |
| `read_at` | timestamp, nullable | |
| `created_at` | timestamp, not null | |

## 5. Roles & Permissions

### `mentor`
- Read: all mentees and all scorecards. Mentors have full cross-visibility into each other's records.
- Write: scorecards for shifts where `mentor_id` = self. Cannot edit other mentors' scorecards.
- Cannot create/edit users, properties, topics, mentees, or shifts.

### `admin`
- Full CRUD on users, properties, topics, mentees, shifts.
- Read all scorecards. Cannot edit scorecards.
- Cannot unlock locked scorecards (explicit non-goal).
- Receives in-app notifications.

Permissions enforced at the FastAPI dependency layer; UI hides controls users cannot use.

## 6. Workflows

### Admin onboards a mentee
1. Create mentee (name, email, photo, mentoring start date, property).
2. Create 3 shifts (Day 1 / 2 / 3) with dates and assigned mentors.
3. Mentee appears in the global mentee list (visible to all mentors and admins); scorecards are lazy-created when the assigned mentor first opens the form.

### Mentor runs a shift
1. Open app → see today's shifts → click into a mentee.
2. Open the form. The form auto-saves drafts (debounced ~1s) on every field change.
3. Throughout the shift: fill scores, comments, tick topic responses (covered / not covered).
4. Click **Submit**. Validation runs (see §7); on success status → `submitted`, `submitted_at = now`.
5. Within 24h: continue editing. On every save the scorecard remains `submitted` (no state regression).
6. After 24h: background job sets `status = locked`, `locked_at = now`. Edits are rejected.

### Reading the report
- Mentee Detail view shows the full 3-day record (see §8). Same view used for the printable report (`window.print()` triggers a print stylesheet).

## 7. Submission Validation

A scorecard transitions to `submitted` only if all of the following hold:

1. All 6 `scorecard_criteria` rows have a non-null `score` and a non-empty `comment`.
2. `strengths` is non-empty.
3. `areas_for_improvement` is non-empty.
4. For every active topic with `day_number` matching the shift, a `topic_responses` row exists.

If any check fails, the API returns 400 with field-level errors and the form highlights missing fields.

After 24h post-submission, edit attempts return 409 (state = locked).

## 8. UI Views

### Top-level navigation (left sidebar)
- **Mentees** (Cards / Detail tabs)
- **My shifts** (mentor only)
- **Properties** (admin only)
- **Topics** (admin only)
- **Users** (admin only)
- Bell icon for notifications (admin only)

### Mentees page — Cards view (default)
Grid of mentee cards. Each card:
- Photo, name, property, mentoring start date.
- Three day pills (Day 1 / 2 / 3), color-coded:
  - gray = no shift / no scorecard yet
  - yellow = `draft`
  - blue = `submitted`
  - green = `locked`
- Avatars of the assigned mentors.
- Click → opens Detail view for that mentee.

### Mentees page — Detail view
Two-pane layout matching the Coda screenshot reference:
- **Left:** searchable list of mentees.
- **Right:** full mentee record:
  - Header: photo, name, property, start date, assigned mentors.
  - Three Day sections (Day 1 / 2 / 3) stacked vertically:
    - Shift date, mentor, status badge.
    - 6 criteria as rows: criterion name, score (1–5), comment.
    - Strengths and Areas for improvement.
    - Topic checklist for that day, showing covered / not covered status (and reason if present).
  - "Print report" button → triggers `window.print()` with a print stylesheet.

### Scorecard form (mentor data entry)
Single-screen form, opened from "My shifts" or from the Mentee Detail view (when the user is the assigned mentor):
- 6 criteria, each: 1–5 score selector + required comment textarea.
- Strengths textarea.
- Areas for improvement textarea.
- Topic checklist for the day: per topic, "covered" / "not covered" toggle + optional reason field.
- Submit button.
- Auto-save indicator. After submission: "Submitted X mins ago — editable until Y" countdown.

### Admin pages (Properties, Topics, Users)
Standard CRUD lists with simple modal-based create/edit forms. Topics page filters by Day 1 / 2 / 3 with reorderable rows.

### Notifications (admin only)
Bell icon in the header with unread count. Dropdown lists recent notifications; clicking marks them read.

## 9. Background Jobs

In-process scheduler (APScheduler) running:

1. **Lock expired submissions** — every 15 minutes. Finds scorecards with `status = submitted` and `submitted_at < now - 24h`; updates `status = locked`, `locked_at = now`.

2. **Detect day-complete and notify admins** — every 30 minutes (or triggered after each `submit` action — see §10). Finds dates where every shift with `shift_date = D` has a scorecard in `submitted` or `locked` and there's no existing `day_all_submitted` notification for date `D`. Inserts one notification row per admin user.

(No daily reminder job; explicit non-goal.)

## 10. Notification Trigger Detail

To avoid relying solely on the periodic job, the notification check also runs synchronously after a successful `submit`:

1. After a scorecard moves to `submitted`, query: `count(shifts where shift_date = D) == count(scorecards where shift.shift_date = D and status in (submitted, locked))`.
2. If yes, and no `day_all_submitted` notification yet exists for `D`, insert one row per admin user.
3. The periodic job is a backstop in case the synchronous path failed (e.g., server crash mid-request, transient DB error after the scorecard update committed but before the notification insert).

## 11. Edge Cases

- **Concurrent edits to the same scorecard:** last-write-wins. The client compares `updated_at` on every save; if it advanced unexpectedly, the form shows a warning banner (no auto-merge).
- **Mentor deactivated mid-shift:** `is_active = false` blocks new logins; existing sessions continue. The mentor can finish their current shift on their existing session.
- **Topic deleted (deactivated) after responses recorded:** historical responses persist; the topic is rendered with a "(deprecated)" suffix on past shifts.
- **Mentee deleted:** soft-delete via `deleted_at`. Shifts and scorecards remain readable for historical reporting.
- **Scorecard never submitted:** stays in `draft` forever. No auto-lock for drafts. Admin sees it as "incomplete" on the report.
- **Shift date in the future:** form is openable as soon as the shift exists; nothing prevents early data entry.

## 12. Testing Approach

### Backend (pytest)
- Integration tests against a real Postgres (Docker container in CI), not mocks.
- Coverage:
  - Auth flows: login, role gating, deactivated user behavior.
  - Mentee / shift / topic CRUD.
  - Scorecard lifecycle: draft creation, validation on submit, edit window, lock transition.
  - Topic-response requirement on submit.
  - Background jobs: lock-after-24h, day-complete notification trigger (both sync and periodic paths).
  - Mentor cross-visibility (read access to other mentor's scorecards).

### Frontend
- Vitest + React Testing Library for component logic (form validation, state badges).
- One Playwright end-to-end test: mentor logs in → opens shift → fills form → submits → sees countdown.

### Tooling
- Ruff + Black for Python.
- ESLint + Prettier for React.

## 13. Out of Scope (recap)
See §2 Non-Goals.

## 14. Open Questions

None outstanding at the time of this draft. Any future scope changes (PDF export, Google SSO, mentor analytics, etc.) should be captured in a follow-up spec.
