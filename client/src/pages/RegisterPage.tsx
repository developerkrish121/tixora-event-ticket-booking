import { useState, type FormEvent, type ReactNode } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ApiError } from "../api/client";
import { useAuth } from "../auth/AuthContext";
import { Logo } from "../components/Logo";
import { PasswordField } from "../components/PasswordField";

export function RegisterPage() {
  const { register } = useAuth();
  const navigate = useNavigate();
  const [values, setValues] = useState({ name: "", email: "", password: "" });
  const [errors, setErrors] = useState<string[]>([]);
  const [submitting, setSubmitting] = useState(false);

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (submitting) return;
    const validation = [
      !values.name.trim() && "Name is required",
      !/^\S+@\S+\.\S+$/.test(values.email) && "Enter a valid email",
      values.password.length < 8 && "Password must be at least 8 characters",
    ].filter((value): value is string => Boolean(value));
    if (validation.length) {
      setErrors(validation);
      return;
    }

    setSubmitting(true);
    setErrors([]);
    try {
      await register(values);
      navigate("/dashboard", { replace: true });
    } catch (error) {
      setErrors([
        error instanceof ApiError
          ? (error.body.errors?.[0]?.message ?? error.body.message)
          : "Registration failed",
      ]);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <AuthForm title="Create account" onSubmit={submit} errors={errors}>
      <Field
        label="Name"
        value={values.name}
        onChange={(name) => setValues({ ...values, name })}
      />
      <Field
        label="Email"
        type="email"
        value={values.email}
        onChange={(email) => setValues({ ...values, email })}
      />
      <PasswordField
        value={values.password}
        onChange={(password) => setValues({ ...values, password })}
      />
      <button disabled={submitting} className="btn-primary w-full">
        {submitting ? "Registering…" : "Register"}
      </button>
      <p className="text-center text-sm text-[var(--muted)]">
        Already registered?{" "}
        <Link className="font-bold text-[var(--brand-contrast)]" to="/login">
          Sign in
        </Link>
      </p>
    </AuthForm>
  );
}

function AuthForm({
  title,
  onSubmit,
  errors,
  children,
}: {
  title: string;
  onSubmit(event: FormEvent): void;
  errors: string[];
  children: ReactNode;
}) {
  return (
    <main className="auth-page grid min-h-[calc(100vh-8rem)] place-items-center px-5 py-12">
      <section className="auth-panel panel w-full max-w-md p-6 sm:p-9">
        <Logo iconOnly />
        <p className="eyebrow mt-6">Join Tixora</p>
        <h1 className="mb-2 mt-2 text-3xl font-black">{title}</h1>
        <p className="mb-8 text-[var(--muted)]">
          Create your account and start booking live experiences.
        </p>
        <form className="space-y-5" onSubmit={onSubmit}>
          {children}
          {errors.map((error) => (
            <p
              role="alert"
              className="validation-enter text-sm text-[var(--error)]"
              key={error}
            >
              {error}
            </p>
          ))}
        </form>
      </section>
    </main>
  );
}

function Field({
  label,
  value,
  type = "text",
  onChange,
}: {
  label: string;
  value: string;
  type?: string;
  onChange(value: string): void;
}) {
  const id = label.toLowerCase();
  return (
    <div>
      <label
        className="mb-2 block text-sm font-semibold text-[var(--text)]"
        htmlFor={id}
      >
        {label}
      </label>
      <input
        className="field"
        id={id}
        type={type}
        value={value}
        onChange={(event) => onChange(event.target.value)}
      />
    </div>
  );
}
