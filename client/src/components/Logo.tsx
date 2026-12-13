import { Link } from "react-router-dom";

export function Logo({
  iconOnly = false,
  label = "Tixora home",
}: {
  iconOnly?: boolean;
  label?: string;
}) {
  return (
    <Link
      to="/"
      aria-label={label}
      className="inline-flex items-center gap-2 text-[var(--brand-contrast)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[var(--focus-ring)]"
    >
      <svg
        aria-hidden="true"
        viewBox="0 0 44 36"
        className="h-9 w-11"
        fill="none"
      >
        <path
          d="M4 7.5A3.5 3.5 0 0 1 7.5 4h29A3.5 3.5 0 0 1 40 7.5v5a5.5 5.5 0 0 0 0 11v5a3.5 3.5 0 0 1-3.5 3.5h-29A3.5 3.5 0 0 1 4 28.5v-5a5.5 5.5 0 0 0 0-11v-5Z"
          fill="var(--brand)"
        />
        <path d="m18 12 10 6-10 6V12Z" fill="var(--action)" />
        <path
          d="M12 7v4m0 4v6m0 4v4"
          stroke="white"
          strokeWidth="2"
          strokeLinecap="round"
          opacity=".55"
        />
      </svg>
      {!iconOnly && (
        <span className="text-xl font-black tracking-tight">Tixora</span>
      )}
    </Link>
  );
}
