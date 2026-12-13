import { useState, type FormEvent } from "react";
import { Link, Navigate, useLocation, useNavigate } from "react-router-dom";
import { ApiError } from "../api/client";
import { useAuth } from "../auth/AuthContext";
import { Logo } from "../components/Logo";
import { PasswordField } from "../components/PasswordField";

export function LoginPage() {
  const { login, user } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const destination =
    typeof location.state === "object" &&
    location.state !== null &&
    "from" in location.state &&
    typeof location.state.from === "string" &&
    location.state.from.startsWith("/")
      ? location.state.from
      : "/dashboard";
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  if (user) return <Navigate to={destination} replace />;

  async function submit(event: FormEvent) {
    event.preventDefault();
    setSubmitting(true);
    setError("");
    try {
      await login(email, password);
      navigate(destination, { replace: true });
    } catch (caught) {
      setError(
        caught instanceof ApiError ? caught.body.message : "Login failed",
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <main className="auth-page grid min-h-[calc(100vh-8rem)] place-items-center px-5 py-12">
      <section className="auth-panel panel w-full max-w-md p-6 sm:p-9">
        <div className="mb-8">
          <Logo iconOnly />
          <p className="eyebrow mt-6">Welcome back</p>
          <h1 className="mt-2 text-3xl font-black">Sign in</h1>
          <p className="mt-2 text-[var(--muted)]">
            Access your bookings and discover what’s next.
          </p>
        </div>
        <form className="space-y-5" onSubmit={submit}>
          <label className="label">
            Email
            <input
              className="field mt-2"
              type="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
            />
          </label>
          <PasswordField value={password} onChange={setPassword} />
          <button disabled={submitting} className="btn-primary w-full">
            {submitting ? "Signing in…" : "Sign in"}
          </button>
          {error && (
            <p
              role="alert"
              className="validation-enter text-sm text-[var(--error)]"
            >
              {error}
            </p>
          )}
          <p className="text-center text-sm text-[var(--muted)]">
            Need an account?{" "}
            <Link
              className="font-bold text-[var(--brand-contrast)]"
              to="/register"
            >
              Register
            </Link>
          </p>
        </form>
      </section>
    </main>
  );
}
