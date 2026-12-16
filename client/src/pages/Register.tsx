import { useState, type FormEvent } from "react";
import { Link } from "react-router";
import FormField from "../components/FormField";
import { ErrorBox } from "../components/Status";
import { ApiError, registerUser } from "../lib/api-client";
import { validateEmail, validateName, validatePassword } from "../lib/validation";

type Errors = { name?: string; email?: string; password?: string; confirm?: string };

export default function Register() {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [errors, setErrors] = useState<Errors>({});
  const [submitting, setSubmitting] = useState(false);
  const [serverError, setServerError] = useState("");
  const [createdEmail, setCreatedEmail] = useState("");

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (submitting) return; // ignore a second click while we wait for the server

    // Step 1: quick checks in the browser. They help the user, but the server checks again.
    const next: Errors = {
      name: validateName(name),
      email: validateEmail(email),
      password: validatePassword(password),
      confirm: confirm === password ? "" : "The passwords do not match",
    };
    setErrors(next);
    setServerError("");
    setCreatedEmail("");
    if (next.name || next.email || next.password || next.confirm) return;

    // Step 2: send the data to the server.
    setSubmitting(true);
    try {
      const { user } = await registerUser({ name: name.trim(), email: email.trim(), password });
      setCreatedEmail(user.email);
      setName("");
      setEmail("");
      setPassword("");
      setConfirm("");
    } catch (err) {
      if (err instanceof ApiError && err.status === 409) {
        setErrors({ email: err.message }); // "An account with this email already exists"
      } else if (err instanceof ApiError && err.status === 400) {
        // The server named the wrong fields. Show its message under each one.
        setErrors({
          name: err.fieldErrors.name?.[0],
          email: err.fieldErrors.email?.[0],
          password: err.fieldErrors.password?.[0],
        });
      } else {
        setServerError(err instanceof Error ? err.message : "Something went wrong. Please try again.");
      }
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <section className="mx-auto max-w-md">
      <h1 className="text-3xl font-bold text-slate-900">Create account</h1>
      <p className="mt-1 text-sm text-slate-500">It takes less than a minute.</p>

      <form onSubmit={handleSubmit} noValidate className="mt-6 space-y-4">
        <FormField id="name" label="Full name" autoComplete="name" value={name} onChange={setName} error={errors.name} />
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
          autoComplete="new-password"
          placeholder="8+ characters, a letter and a number"
          value={password}
          onChange={setPassword}
          error={errors.password}
        />
        <FormField
          id="confirm"
          label="Repeat password"
          type="password"
          autoComplete="new-password"
          value={confirm}
          onChange={setConfirm}
          error={errors.confirm}
        />
        <button
          type="submit"
          disabled={submitting}
          className="w-full rounded-lg bg-indigo-600 px-4 py-2.5 font-semibold text-white hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {submitting ? "Creating account..." : "Create account"}
        </button>
      </form>

      {serverError && (
        <div className="mt-4">
          <ErrorBox message={serverError} />
        </div>
      )}

      {createdEmail && (
        <p className="mt-4 rounded-lg bg-emerald-50 p-3 text-sm text-emerald-800" role="status">
          Account created for {createdEmail}.{" "}
          <Link to="/login" className="font-semibold underline">
            Log in now
          </Link>
        </p>
      )}

      <p className="mt-6 text-sm text-slate-600">
        Already have an account?{" "}
        <Link to="/login" className="font-medium text-indigo-600 hover:underline">
          Login
        </Link>
      </p>
    </section>
  );
}
