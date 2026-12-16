import { useState, type FormEvent } from "react";
import { Link, Navigate, useLocation, useNavigate } from "react-router";
import FormField from "../components/FormField";
import { ErrorBox } from "../components/Status";
import { useAuth } from "../context/auth-context";
import { ApiError } from "../lib/api-client";
import { validateEmail } from "../lib/validation";

export default function Login() {
  const { user, login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  // RequireAuth sends us here with the page the user wanted, so we can return there after login.
  const from = (location.state as { from?: string } | null)?.from ?? "/";
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [errors, setErrors] = useState<{ email?: string; password?: string }>({});
  const [serverError, setServerError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  // Already logged in? Nothing to do here.
  if (user) return <Navigate to={from} replace />;

  async function handleSubmit(e: FormEvent) {
    e.preventDefault(); // stop the browser from reloading the page
    const next = {
      email: validateEmail(email),
      password: password ? "" : "Enter your password",
    };
    setErrors(next);
    setServerError("");
    if (next.email || next.password) return;

    setSubmitting(true);
    try {
      await login(email, password);
      navigate(from, { replace: true });
    } catch (err) {
      if (err instanceof ApiError && err.status === 400) {
        const f = err.fieldErrors;
        setErrors({ email: f.email?.[0], password: f.password?.[0] });
      } else {
        setServerError(err instanceof Error ? err.message : "Login failed");
      }
      setSubmitting(false);
    }
  }

  return (
    <section className="mx-auto max-w-md">
      <h1 className="text-3xl font-bold text-slate-900">Login</h1>
      <p className="mt-1 text-sm text-slate-500">Welcome back. Sign in to see your orders.</p>

      <form onSubmit={handleSubmit} noValidate className="mt-6 space-y-4">
        <FormField
          id="email"
          label="Email"
          type="email"
          autoComplete="email"
          value={email}
          onChange={setEmail}
          error={errors.email}
        />
        <FormField
          id="password"
          label="Password"
          type="password"
          autoComplete="current-password"
          value={password}
          onChange={setPassword}
          error={errors.password}
        />
        {serverError && <ErrorBox message={serverError} />}
        <button
          type="submit"
          disabled={submitting}
          className="w-full rounded-lg bg-indigo-600 px-4 py-2.5 font-semibold text-white hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {submitting ? "Logging in..." : "Login"}
        </button>
      </form>

      <p className="mt-6 text-sm text-slate-600">
        New here?{" "}
        <Link to="/register" className="font-medium text-indigo-600 hover:underline">
          Create an account
        </Link>
      </p>
    </section>
  );
}
