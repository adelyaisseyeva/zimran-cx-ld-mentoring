import { useState } from "react";

type Training = {
  key: string;
  title: string;
  description: string;
};

type TrainingGroup = {
  heading: string;
  subheading: string;
  modules: Training[];
};

const GROUPS: TrainingGroup[] = [
  {
    heading: "Training for Mentors",
    subheading: "Develop your mentoring craft.",
    modules: [
      {
        key: "be_a_master_mentor",
        title: "Be a master mentor",
        description:
          "Core principles, feedback techniques, and how to run a great 3-day mentoring file.",
      },
    ],
  },
  {
    heading: "Training for Mentees",
    subheading: "Self-paced modules for newbie agents.",
    modules: [
      {
        key: "duplicates",
        title: "Duplicates",
        description: "How to identify and handle duplicate tickets.",
      },
      {
        key: "background_check",
        title: "Background check",
        description:
          "Verifying user, product, and ticket history before action.",
      },
      {
        key: "wrong_emails",
        title: "Wrong Emails",
        description:
          "Handling tickets with incorrect or undelivered email addresses.",
      },
    ],
  },
];

export function TrainingPage() {
  const [openKey, setOpenKey] = useState<string | null>(null);

  return (
    <div className="space-y-6">
      <div className="rounded-lg bg-white p-6 shadow">
        <h1 className="text-2xl font-bold">Training</h1>
        <p className="mt-1 text-sm text-slate-600">
          Self-paced training modules. Click any module to expand.
        </p>
      </div>

      {GROUPS.map((group) => (
        <section key={group.heading} className="space-y-3">
          <div>
            <h2 className="text-sm font-semibold uppercase tracking-wide text-slate-500">
              {group.heading}
            </h2>
            <p className="text-xs text-slate-500">{group.subheading}</p>
          </div>
          <div className="space-y-3">
            {group.modules.map((t) => {
              const isOpen = openKey === t.key;
              return (
                <article key={t.key} className="rounded-lg bg-white shadow">
                  <button
                    type="button"
                    onClick={() => setOpenKey(isOpen ? null : t.key)}
                    className="flex w-full items-center justify-between rounded-lg p-5 text-left hover:bg-slate-50"
                  >
                    <div>
                      <h3 className="text-lg font-semibold">{t.title}</h3>
                      <p className="mt-0.5 text-sm text-slate-600">
                        {t.description}
                      </p>
                    </div>
                    <span className="text-slate-400">{isOpen ? "▾" : "▸"}</span>
                  </button>
                  {isOpen && (
                    <div className="border-t px-5 py-6">
                      <div className="rounded border-2 border-dashed border-slate-300 bg-slate-50 p-8 text-center text-sm text-slate-500 dark:border-slate-700 dark:bg-slate-800">
                        Content coming soon — this module hasn't been written
                        yet.
                      </div>
                    </div>
                  )}
                </article>
              );
            })}
          </div>
        </section>
      ))}
    </div>
  );
}
