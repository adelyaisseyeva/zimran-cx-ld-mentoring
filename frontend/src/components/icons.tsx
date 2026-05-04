type IconProps = { className?: string };

const baseSvg = "h-5 w-5 shrink-0";

export function DashboardIcon({ className }: IconProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={`${baseSvg} ${className ?? ""}`}
    >
      <rect x="3" y="3" width="8" height="9" rx="1.5" />
      <rect x="13" y="3" width="8" height="5" rx="1.5" />
      <rect x="3" y="14" width="8" height="7" rx="1.5" />
      <rect x="13" y="10" width="8" height="11" rx="1.5" />
    </svg>
  );
}

export function MenteesIcon({ className }: IconProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={`${baseSvg} ${className ?? ""}`}
    >
      <circle cx="9" cy="8" r="3.5" />
      <path d="M3 20v-1.5a4 4 0 0 1 4-4h4a4 4 0 0 1 4 4V20" />
      <circle cx="17" cy="11" r="2.5" />
      <path d="M21 19v-.7a3 3 0 0 0-2.5-3" />
    </svg>
  );
}

export function ShiftsIcon({ className }: IconProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={`${baseSvg} ${className ?? ""}`}
    >
      <rect x="3" y="5" width="18" height="16" rx="2" />
      <path d="M3 9h18" />
      <path d="M8 3v4M16 3v4" />
      <circle cx="8.5" cy="14" r="0.7" fill="currentColor" />
      <circle cx="12" cy="14" r="0.7" fill="currentColor" />
      <circle cx="15.5" cy="14" r="0.7" fill="currentColor" />
    </svg>
  );
}

export function UsersIcon({ className }: IconProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={`${baseSvg} ${className ?? ""}`}
    >
      <circle cx="12" cy="8" r="3.5" />
      <path d="M5 20v-1.5a4 4 0 0 1 4-4h6a4 4 0 0 1 4 4V20" />
    </svg>
  );
}

export function ManageIcon({ className }: IconProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={`${baseSvg} ${className ?? ""}`}
    >
      <path d="M4 4h11" />
      <path d="M4 9h11" />
      <path d="M4 14h7" />
      <path d="M4 19h7" />
      <circle cx="17" cy="17" r="3" />
      <path d="M19.2 19.2 21 21" />
    </svg>
  );
}

export function TrainingIcon({ className }: IconProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={`${baseSvg} ${className ?? ""}`}
    >
      <path d="M2 9l10-5 10 5-10 5z" />
      <path d="M6 11.5V17a6 6 0 0 0 12 0v-5.5" />
      <path d="M22 9v5" />
    </svg>
  );
}

export function ChevronLeftIcon({ className }: IconProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={`${baseSvg} ${className ?? ""}`}
    >
      <path d="M15 6 9 12l6 6" />
    </svg>
  );
}

export function ChevronRightIcon({ className }: IconProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={`${baseSvg} ${className ?? ""}`}
    >
      <path d="m9 6 6 6-6 6" />
    </svg>
  );
}
