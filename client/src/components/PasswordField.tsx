import { useState } from "react";

export function PasswordField({
  value,
  onChange,
}: {
  value: string;
  onChange(value: string): void;
}) {
  const [visible, setVisible] = useState(false);
  return (
    <div>
      <label
        className="mb-2 block text-sm font-semibold text-[var(--text)]"
        htmlFor="password"
      >
        Password
      </label>
      <div className="relative">
        <input
          id="password"
          className="field pr-16"
          type={visible ? "text" : "password"}
          value={value}
          onChange={(event) => onChange(event.target.value)}
        />
        <button
          type="button"
          aria-label={`${visible ? "Hide" : "Show"} password`}
          onClick={() => setVisible((current) => !current)}
          className="password-toggle absolute inset-y-0 right-0 px-4 text-xs font-bold text-[var(--brand-contrast)]"
        >
          {visible ? "Hide" : "Show"}
        </button>
      </div>
    </div>
  );
}
