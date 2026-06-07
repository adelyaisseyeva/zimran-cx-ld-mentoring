# Master Mentor Playbook Training Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add a second, separate mentor training tile ("Master Mentor Playbook") to the Training section that renders a built-in, in-app 5-module course from the "Be a Master Mentor" outline.

**Architecture:** The course content lives in its own component file (`src/views/trainings/MasterMentorPlaybook.tsx`) built from small reusable presentational helpers. `TrainingPage.tsx` gains an optional `component` field on the `Training` type, a registry mapping that key to the component, and renders it in `ActivePanel`. A new `amber` accent and icon are added. No backend changes.

**Tech Stack:** React 19, React Router 7, TypeScript, Tailwind CSS, Vitest + Testing Library (jsdom).

---

## File Structure

- **Create** `frontend/src/views/trainings/MasterMentorPlaybook.tsx` — the course content component plus three local presentational helpers (`ModuleSection`, `Callout`, `Steps`). Single responsibility: render the Master Mentor Playbook lesson.
- **Modify** `frontend/src/pages/TrainingPage.tsx` — add `amber` accent, a new icon, `component?: string` on the `Training` type, a component registry, render branch in `ActivePanel`, and the new tile in `MENTOR_TRAININGS`.
- **Create** `frontend/src/views/trainings/MasterMentorPlaybook.test.tsx` — unit test for the content component (module headings + key warnings).
- **Create** `frontend/src/pages/TrainingPage.test.tsx` — integration test (tile appears in list; module route renders content).

Notes for the implementer (codebase facts):
- `useAuth()` (in `src/auth/AuthContext.tsx`) throws if not wrapped in `<AuthProvider>`. `ActivePanel` calls `useAuth()`, so the integration test must wrap in `<AuthProvider>`. `AuthProvider` fires `fetch("/api/auth/me")` on mount; stub `global.fetch` in that test so it rejects cleanly (sets `user` to `null`).
- Routes already exist in `src/App.tsx`: `/training` and `/training/:moduleKey` both render `<TrainingPage />`.
- No test files exist yet; `src/test-setup.ts` imports `@testing-library/jest-dom`; `vite.config.ts` sets `globals: true`, `environment: "jsdom"`, so `describe/it/expect/vi` are global and `jest-dom` matchers are available.
- Run all frontend commands from `frontend/`.

---

## Task 1: Course content component

**Files:**
- Create: `frontend/src/views/trainings/MasterMentorPlaybook.tsx`
- Test: `frontend/src/views/trainings/MasterMentorPlaybook.test.tsx`

- [ ] **Step 1: Write the failing test**

Create `frontend/src/views/trainings/MasterMentorPlaybook.test.tsx`:

```tsx
import { render, screen } from "@testing-library/react";
import { MasterMentorPlaybook } from "./MasterMentorPlaybook";

describe("MasterMentorPlaybook", () => {
  it("renders all five module headings", () => {
    render(<MasterMentorPlaybook />);
    expect(
      screen.getByRole("heading", { name: /Roles & Responsibilities/i })
    ).toBeInTheDocument();
    expect(
      screen.getByRole("heading", { name: /The Morning Training/i })
    ).toBeInTheDocument();
    expect(
      screen.getByRole("heading", { name: /Newbie Management/i })
    ).toBeInTheDocument();
    expect(
      screen.getByRole("heading", { name: /Criteria & Grading/i })
    ).toBeInTheDocument();
    expect(
      screen.getByRole("heading", { name: /High-Quality Feedback/i })
    ).toBeInTheDocument();
  });

  it("renders the critical status-discipline warning", () => {
    render(<MasterMentorPlaybook />);
    expect(screen.getByText(/СТАТУС не меняем/i)).toBeInTheDocument();
  });

  it("renders the 3-revision rule", () => {
    render(<MasterMentorPlaybook />);
    expect(screen.getByText(/3-Revision Rule/i)).toBeInTheDocument();
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `cd frontend && npx vitest run src/views/trainings/MasterMentorPlaybook.test.tsx`
Expected: FAIL — `Failed to resolve import "./MasterMentorPlaybook"` (file does not exist yet).

- [ ] **Step 3: Write the component**

Create `frontend/src/views/trainings/MasterMentorPlaybook.tsx` with the full content below. Helpers are defined first, then the exported component.

```tsx
import type { ReactNode } from "react";

function ModuleSection({
  n,
  title,
  subtitle,
  children,
}: {
  n: number;
  title: string;
  subtitle?: string;
  children: ReactNode;
}) {
  return (
    <section className="space-y-3 border-t border-slate-200 pt-5 first:border-t-0 first:pt-0 dark:border-slate-700">
      <header className="space-y-1">
        <div className="text-xs font-semibold uppercase tracking-wide text-amber-700 dark:text-amber-300">
          Module {n}
        </div>
        <h3 className="text-lg font-bold text-slate-900 dark:text-slate-100">
          {title}
        </h3>
        {subtitle && (
          <p className="text-sm italic text-slate-600 dark:text-slate-400">
            {subtitle}
          </p>
        )}
      </header>
      <div className="space-y-3 text-sm leading-relaxed text-slate-700 dark:text-slate-300">
        {children}
      </div>
    </section>
  );
}

function Callout({
  tone = "warn",
  title,
  children,
}: {
  tone?: "warn" | "info";
  title: string;
  children: ReactNode;
}) {
  const styles =
    tone === "warn"
      ? "border-l-rose-500 bg-rose-50 dark:bg-rose-950/40"
      : "border-l-sky-500 bg-sky-50 dark:bg-sky-950/40";
  return (
    <div className={`rounded-md border-l-4 ${styles} p-3`}>
      <div className="mb-1 flex items-center gap-1.5 text-sm font-semibold text-slate-900 dark:text-slate-100">
        <span aria-hidden>{tone === "warn" ? "⚠️" : "💡"}</span>
        {title}
      </div>
      <div className="space-y-2 text-sm text-slate-700 dark:text-slate-300">
        {children}
      </div>
    </div>
  );
}

function Steps({ items }: { items: ReactNode[] }) {
  return (
    <ol className="ml-5 list-decimal space-y-1">
      {items.map((item, i) => (
        <li key={i}>{item}</li>
      ))}
    </ol>
  );
}

export function MasterMentorPlaybook() {
  return (
    <div className="space-y-6">
      <p className="text-sm leading-relaxed text-slate-700 dark:text-slate-300">
        <strong>Цель:</strong> научить менторов эффективно управлять группой из
        4-х нюбиков, качественно проверять тикеты и давать объективный фидбэк по
        критериям.
      </p>

      <ModuleSection
        n={1}
        title="Roles & Responsibilities"
        subtitle="Кто такой ментор?"
      >
        <p>
          Переход из режима «я — агент» в режим «я — супервайзер/коуч». Мы — мост
          между теорией и реальной работой. Наша задача — за 3 дня подготовить
          агента к <em>independent shifts</em>.
        </p>
        <p className="font-semibold text-slate-900 dark:text-slate-100">
          Mentor's Daily Routine:
        </p>
        <ul className="ml-5 list-disc space-y-1">
          <li>
            Утренний Sync &amp; morning trainings (set basic rules linked to
            values).
          </li>
          <li>Live Monitoring &amp; Approval Loop &amp; random syncs when needed.</li>
          <li>
            Final Sync в конце дня: calibrating with checklist, discussing missed
            cases.
          </li>
        </ul>
        <p className="font-semibold text-slate-900 dark:text-slate-100">
          The Workflow:
        </p>
        <p>
          Newbie Draft ➔ Mentor Review ➔ Newbie Fix ➔ Confirmation.
        </p>
        <p>
          <strong>Key values to teach:</strong> self-study, curiosity,
          proactivity, discipline, adaptability.
        </p>
        <Callout tone="warn" title="Рассчитывайте время на Final Sync">
          <p>
            Нужно отпустить ньюби ровно в <strong>17:00–17:10</strong>. На
            финальный синк уйдёт ~30–45 минут, значит начать его нужно в{" "}
            <strong>16:15–16:20</strong>. А чтобы начать вовремя — все тикеты из
            папки ньюби должны быть закрыты.
          </p>
          <p>
            Если в 15:30 у ньюби уже лежит 10 тикетов в папке — это сигнал, что
            пора отключать его availability, чтобы успеть разобрать тикеты до
            16:20.
          </p>
        </Callout>
      </ModuleSection>

      <ModuleSection
        n={2}
        title="The Morning Training"
        subtitle="Как обучать на кейсах"
      >
        <p>
          Как проводить утренние сессии по <strong>Duplicates</strong>,{" "}
          <strong>Wrong Emails</strong> и <strong>Background Checks</strong> —
          deep dive в топики и их аутлайны.
        </p>
        <p className="font-semibold text-slate-900 dark:text-slate-100">
          Active Engagement:
        </p>
        <p>Как не превратить встречу в монолог.</p>
        <Callout tone="info" title="Set a trusting environment">
          <ul className="ml-5 list-disc space-y-1">
            <li>Добавляйте ice breakers.</li>
            <li>
              Постарайтесь сблизиться с каждым ньюби, чтобы он не стеснялся
              задавать вопросы.
            </li>
            <li>
              Определите канал связи с каждым ньюби (на случай emergency).
            </li>
          </ul>
        </Callout>
      </ModuleSection>

      <ModuleSection n={3} title="Newbie Management">
        <p>
          Лайфхаки по управлению временем, когда у тебя 3–4 новичка.
        </p>
        <p className="font-semibold text-slate-900 dark:text-slate-100">
          Status Management:
        </p>
        <p>
          Когда нужно «притормозить» нюбика (turn off availability), если он не
          справляется с темпом или качеством. Ориентир: при накоплении{" "}
          <strong>~10 тикетов</strong> в папке availability можно отключать.
        </p>
        <Callout tone="warn" title="The «Silent Newbie» Problem">
          <p>
            Если нюбик молчит 20 минут — это <strong>Red Flag</strong>. Делайте
            проактивный чек-ин через заранее оговорённый канал связи.
          </p>
        </Callout>
        <p className="font-semibold text-slate-900 dark:text-slate-100">
          Break Protocol:
        </p>
        <ul className="ml-5 list-disc space-y-1">
          <li>
            Приучаем нюбиков писать в чат смен (Out for break / Back), чтобы не
            терять их из виду.
          </li>
          <li>
            Менторы отписываются в чате смен от имени нюбиков (не в Agent
            dashboard).
          </li>
          <li>На брейк отпускаем только если в папке нет тикетов.</li>
        </ul>
        <Callout tone="warn" title="Рассчитывайте время до брейка">
          <p>
            Если у ньюби брейк в 13:00, сейчас 12:30, а в папке 10 тикетов — он
            не успеет всё закрыть. ~10 тикетов ньюби закрывает за{" "}
            <strong>1.5–2 часа</strong> (средний темп, индивидуально). Отключите
            его от тикетов заранее, чтобы к брейку всё было закрыто.
          </p>
        </Callout>
        <Callout tone="warn" title="Availability только во время менторинга">
          <p>
            Обязательно объясните ньюби: отключать availability время от времени
            на дальнейших сменах нельзя — это делается только во время
            менторинга. На обычных сменах: подключаемся в 9, отключаемся в 5 (и
            только на брейк).
          </p>
        </Callout>
        <Callout tone="warn" title="Ассайн тикетов на правильного ментора">
          <p>
            Покажите ньюби, как ассайнить тикеты на своего ментора, и обязательно
            сверять имя. Был кейс: ньюби заассайнил на левого агента, которого
            даже не было на смене — тикет нашли только через сутки.
          </p>
        </Callout>
        <Callout tone="warn" title="Дисциплина смены статусов">
          <p>
            Запомнить: если ответ юзеру ещё не отправлен —{" "}
            <strong>СТАТУС не меняем!</strong> Закрываем/резолвим тикет ТОЛЬКО
            после отправки реплая. Был кейс: ньюби меняли статус и закрывали
            пустые тикеты без ответа юзеру — это грубая ошибка.
          </p>
        </Callout>
      </ModuleSection>

      <ModuleSection
        n={4}
        title="The Criteria & Grading"
        subtitle="Объективная оценка"
      >
        <p>
          Как ставить баллы от 1 до 5 так, чтобы это было <em>fair</em> и
          прозрачно.
        </p>
        <p>
          <strong>Organization &amp; Tracking:</strong> заполнение Mentoring
          File — договоритесь с менторами о правилах одновременного заполнения.
        </p>
        <p>
          <strong>Calibration (Калибровка):</strong> разбираем каждый из
          критериев.
        </p>
        <p>
          <strong>Writing Feedback:</strong> как писать развёрнутый фидбэк
          (Strengths vs. Areas to work on). Избегаем общих фраз, пишем только
          actionable steps и прикрепляем тикеты как пруф.
        </p>
        <Callout tone="info" title="Interactive">
          <p>
            По описанию агента ментор должен оценить его по критериям, а затем
            разобрать good и bad примеры фидбэка.
          </p>
        </Callout>
      </ModuleSection>

      <ModuleSection
        n={5}
        title="High-Quality Feedback"
        subtitle="Human Firewall"
      >
        <p>Как давать фидбэк по тикетам, не демотивируя новичка.</p>
        <p>
          <strong>The «Why» not just «How»:</strong> не просто «исправь тут», а
          «исправь, потому что это влияет на [Value/Security]».
        </p>
        <Callout tone="warn" title="The 3-Revision Rule">
          <p>
            Если после 3-й правки тикет всё ещё плохой — идём в созвон/huddle. Не
            переписываем за них!
          </p>
        </Callout>
        <p>
          <strong>Cultural Values:</strong> как транслировать ценности компании
          через проверку почты (Brand Voice &amp; Empathy).
        </p>
      </ModuleSection>
    </div>
  );
}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `cd frontend && npx vitest run src/views/trainings/MasterMentorPlaybook.test.tsx`
Expected: PASS (3 tests).

- [ ] **Step 5: Commit**

```bash
git add frontend/src/views/trainings/MasterMentorPlaybook.tsx frontend/src/views/trainings/MasterMentorPlaybook.test.tsx
git commit -m "feat: add Master Mentor Playbook course content component"
```

---

## Task 2: Wire the tile into the Training page

**Files:**
- Modify: `frontend/src/pages/TrainingPage.tsx`
- Test: `frontend/src/pages/TrainingPage.test.tsx`

- [ ] **Step 1: Write the failing test**

Create `frontend/src/pages/TrainingPage.test.tsx`:

```tsx
import { render, screen } from "@testing-library/react";
import { MemoryRouter, Routes, Route } from "react-router-dom";
import { AuthProvider } from "../auth/AuthContext";
import { TrainingPage } from "./TrainingPage";

function renderAt(path: string) {
  return render(
    <AuthProvider>
      <MemoryRouter initialEntries={[path]}>
        <Routes>
          <Route path="/training" element={<TrainingPage />} />
          <Route path="/training/:moduleKey" element={<TrainingPage />} />
        </Routes>
      </MemoryRouter>
    </AuthProvider>
  );
}

describe("TrainingPage — Master Mentor Playbook", () => {
  beforeEach(() => {
    // AuthProvider calls fetch("/api/auth/me") on mount; make it fail cleanly.
    global.fetch = vi.fn(() =>
      Promise.reject(new Error("no network in test"))
    ) as unknown as typeof fetch;
  });

  it("shows the new tile in the mentor section", () => {
    renderAt("/training");
    expect(
      screen.getByRole("heading", { name: /Master Mentor Playbook/i })
    ).toBeInTheDocument();
  });

  it("keeps the existing external-course mentor tile", () => {
    renderAt("/training");
    expect(
      screen.getByRole("heading", { name: /Be a master mentor/i })
    ).toBeInTheDocument();
  });

  it("renders the built-in course on its module page", () => {
    renderAt("/training/master_mentor_playbook");
    expect(
      screen.getByRole("heading", { name: /Roles & Responsibilities/i })
    ).toBeInTheDocument();
    expect(
      screen.getByRole("heading", { name: /High-Quality Feedback/i })
    ).toBeInTheDocument();
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `cd frontend && npx vitest run src/pages/TrainingPage.test.tsx`
Expected: FAIL — no "Master Mentor Playbook" heading found (tile not wired yet).

- [ ] **Step 3a: Import the content component**

In `frontend/src/pages/TrainingPage.tsx`, add this import after the existing imports at the top (after line 3, `import { useAuth } ...`):

```tsx
import { MasterMentorPlaybook } from "../views/trainings/MasterMentorPlaybook";
```

- [ ] **Step 3b: Add the `component` field to the `Training` type**

In the `type Training = { ... }` block, add a new optional field alongside `iframe`:

```tsx
  iframe?: { url: string };
  component?: string; // key into COMPONENT_REGISTRY for built-in, in-app courses
```

- [ ] **Step 3c: Add a new icon**

Inside the `Icons` object (after the `Mail` icon entry, before the closing `};`), add a `Shield` icon:

```tsx
  Shield: (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={ICON_CLASS}
    >
      <path d="M12 3l7 3v6c0 4-3 6.5-7 9-4-2.5-7-5-7-9V6z" />
      <path d="M9.5 12l1.8 1.8L15 10" />
    </svg>
  ),
```

- [ ] **Step 3d: Add the `amber` accent**

Inside the `ACCENTS` object, add an `amber` entry (e.g. after the `rose` entry):

```tsx
  amber: {
    border: "border-l-amber-500",
    bg: "bg-amber-50 dark:bg-amber-950/60 dark:ring-1 dark:ring-amber-500/40",
    text: "text-amber-700 dark:text-amber-200",
    ring: "hover:ring-amber-300",
  },
```

- [ ] **Step 3e: Add a component registry**

Immediately after the `MENTOR_TRAININGS` array definition (after its closing `];`), add:

```tsx
const COMPONENT_REGISTRY: Record<string, React.ReactNode> = {
  master_mentor_playbook: <MasterMentorPlaybook />,
};
```

- [ ] **Step 3f: Add the new tile**

In the `MENTOR_TRAININGS` array, add a second object after the existing `be_a_master_mentor` entry (inside the array, before its closing `];`):

```tsx
  {
    key: "master_mentor_playbook",
    title: "Master Mentor Playbook",
    description:
      "Run your 3-day file end-to-end: routines, morning trainings, newbie management, calibration, and feedback.",
    accent: "amber",
    icon: Icons.Shield,
    component: "master_mentor_playbook",
  },
```

- [ ] **Step 3g: Render the component in `ActivePanel`**

In `ActivePanel`, add a render branch for `training.component`. Place it immediately after the opening `<section ...>`/optional header block and BEFORE the `training.examples` block (i.e. right after the `{showHeader && (...)}` closing `)}`):

```tsx
      {training.component && COMPONENT_REGISTRY[training.component] && (
        <div className="mb-4">{COMPONENT_REGISTRY[training.component]}</div>
      )}
```

Then update the final fallback so it does not show "coming soon" when a component is present. Change the fallback condition from:

```tsx
        !training.iframe && (
```

to:

```tsx
        !training.iframe &&
        !training.component && (
```

- [ ] **Step 4: Run test to verify it passes**

Run: `cd frontend && npx vitest run src/pages/TrainingPage.test.tsx`
Expected: PASS (3 tests).

- [ ] **Step 5: Run the full test suite + typecheck/build**

Run: `cd frontend && npx vitest run && npx tsc -b`
Expected: All tests PASS; `tsc` exits 0 with no errors.

- [ ] **Step 6: Commit**

```bash
git add frontend/src/pages/TrainingPage.tsx frontend/src/pages/TrainingPage.test.tsx
git commit -m "feat: add built-in Master Mentor Playbook training tile"
```

---

## Task 3: Manual verification

- [ ] **Step 1: Run the dev server (if not already running)**

Run: `cd frontend && npm run dev`
Open: `http://localhost:5173/training`

- [ ] **Step 2: Verify**

- The "Training for Mentors" section shows **two** tiles: "Be a master mentor" (existing) and "Master Mentor Playbook" (new, amber accent).
- Clicking "Master Mentor Playbook" navigates to `/training/master_mentor_playbook` and renders the 5 modules with callouts.
- The existing "Be a master mentor" tile still opens the external Vercel iframe.
- No "coming soon" placeholder appears on the new module page.

---

## Self-Review Notes

- **Spec coverage:** Tile relationship (separate tile, distinct key/title) → Task 2 Step 3f. Built-in in-app page → Task 1 + Task 2 Step 3g. Action-notes excluded → content in Task 1 Step 3 contains no "action:" items. Bilingual as-written → content in Task 1 Step 3. New `amber` accent + icon → Task 2 Steps 3c/3d. Testing (tile appears + module headings) → Task 1 + Task 2 tests. Existing external tile untouched → asserted in Task 2 test "keeps the existing external-course mentor tile".
- **Type consistency:** `component?: string` (Training type) ↔ `COMPONENT_REGISTRY` keys ↔ tile `component: "master_mentor_playbook"` ↔ registry key all match. `MasterMentorPlaybook` exported name matches imports in both test and TrainingPage.
- **No placeholders:** all steps include exact code and exact commands.
```
