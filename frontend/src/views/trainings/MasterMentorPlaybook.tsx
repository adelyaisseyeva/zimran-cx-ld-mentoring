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
