import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ChevronDown, UserRound } from "lucide-react";
import Button from "@/components/Button";
import useAuth from "@/hooks/useAuth";

const initialValues = { username: "", password: "" };

export function LoginForm({ className = "", ...props }) {
  const navigate = useNavigate();
  const { accounts, login, switchAccount, token } = useAuth();
  const [accountsOpen, setAccountsOpen] = useState(false);
  const [values, setValues] = useState(initialValues);
  const [errors, setErrors] = useState(initialValues);
  const [submitError, setSubmitError] = useState("");
  const [loading, setLoading] = useState(false);

  const validate = (name, value) => {
    if (name === "username") {
      if (!value.trim()) return "Username is required";
      if (value.trim().length < 3) return "Username must be at least 3 characters";
      if (!/^[a-zA-Z0-9_]+$/.test(value.trim())) return "Use letters, numbers, and underscores only";
    }
    if (name === "password") {
      if (!value) return "Password is required";
      if (value.length < 8) return "Password must be at least 8 characters";
    }
    return "";
  };

  const handleChange = (event) => {
    const { name, value } = event.target;
    setValues((current) => ({ ...current, [name]: value }));
    setErrors((current) => ({ ...current, [name]: validate(name, value) }));
    setSubmitError("");
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    const nextErrors = {
      username: validate("username", values.username),
      password: validate("password", values.password),
    };
    setErrors(nextErrors);
    setSubmitError("");
    if (nextErrors.username || nextErrors.password) return;

    setLoading(true);
    try {
      const response = await fetch("/api/auth/v1/login", {
        method: "POST",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify({
          username: values.username.trim(),
          password: values.password,
        }),
      });
      const result = await response.json();
      if (!response.ok || result.status !== "success" || typeof result.data !== "string") {
        setSubmitError(
          result.errors?.map?.((item) => item.message).filter(Boolean).join(", ") ||
          result.message ||
          "Invalid username or password."
        );
        return;
      }

      login(result.data, values.username.trim());
      const today = new Date();
      localStorage.setItem(
        "datelogin",
        `${String(today.getDate()).padStart(2, "0")}-${String(today.getMonth() + 1).padStart(2, "0")}-${today.getFullYear()}`
      );
      navigate("/", { replace: true });
    } catch (error) {
      console.error("Login failed:", error);
      setSubmitError("Unable to connect to the server. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const fieldClass = (name) =>
    `mt-1.5 w-full rounded-md border bg-white px-3 py-2.5 text-sm text-zinc-950 outline-none transition focus:ring-2 ${
      errors[name]
        ? "border-red-300 focus:border-red-400 focus:ring-red-100"
        : "border-zinc-200 focus:border-zinc-400 focus:ring-zinc-200"
    }`;

  return (
    <form className={`space-y-5 ${className}`} onSubmit={handleSubmit} noValidate {...props}>
      <header className="space-y-1 text-center">
        <h1 className="text-2xl font-semibold tracking-tight text-zinc-950">Welcome back</h1>
        <p className="text-sm text-zinc-500">Log in to continue to your account.</p>
      </header>

      <label className="block text-sm font-medium text-zinc-700" htmlFor="login-username">
        Username
        <input
          id="login-username"
          name="username"
          type="text"
          autoComplete="username"
          required
          value={values.username}
          onChange={handleChange}
          className={fieldClass("username")}
        />
        {errors.username && <span className="mt-1 block text-xs text-red-600">{errors.username}</span>}
      </label>

      <label className="block text-sm font-medium text-zinc-700" htmlFor="login-password">
        Password
        <input
          id="login-password"
          name="password"
          type="password"
          autoComplete="current-password"
          required
          value={values.password}
          onChange={handleChange}
          className={fieldClass("password")}
        />
        {errors.password && <span className="mt-1 block text-xs text-red-600">{errors.password}</span>}
      </label>

      {submitError && (
        <p role="alert" className="rounded-md border border-red-200 bg-red-50 p-3 text-sm text-red-700">
          {submitError}
        </p>
      )}

      <Button
        text={loading ? "Logging in…" : "Log in"}
        type="submit"
        disabled={loading}
        styleClass="w-full justify-center rounded-md"
      />

      {accounts.length > 0 && (
        <section aria-label="Saved accounts" className="border-t border-zinc-100 pt-4">
          <button
            type="button"
            aria-expanded={accountsOpen}
            aria-controls="saved-account-options"
            onClick={() => setAccountsOpen((open) => !open)}
            className="flex w-full items-center justify-between rounded-md border border-zinc-200 bg-white px-3 py-2.5 text-sm font-medium text-zinc-700 transition hover:bg-zinc-50"
          >
            <span className="flex items-center gap-2">
              <UserRound size={16} />
              Switch account ({accounts.length})
            </span>
            <ChevronDown size={16} className={`transition-transform ${accountsOpen ? "rotate-180" : ""}`} />
          </button>
          {accountsOpen && (
            <label id="saved-account-options" className="mt-2 block text-sm text-zinc-600">
              Choose an account
              <select
                value={accounts.find((account) => account.token === token)?.id || ""}
                onChange={(event) => {
                  const account = accounts.find((item) => item.id === event.target.value);
                  if (account) {
                    switchAccount(account.id);
                    navigate("/", { replace: true });
                  }
                }}
                className="mt-1.5 w-full rounded-md border border-zinc-200 bg-white px-3 py-2.5 text-sm text-zinc-800 outline-none focus:border-zinc-400 focus:ring-2 focus:ring-zinc-200"
              >
                {accounts.map((account) => (
                  <option key={account.id} value={account.id}>
                    {account.label}{account.token === token ? " (current)" : ""}
                  </option>
                ))}
              </select>
            </label>
          )}
        </section>
      )}

      <p className="text-center text-sm text-zinc-600">
        Don&apos;t have an account?{" "}
        <Link to="/SignUp" className="font-medium text-zinc-950 underline underline-offset-4">
          Create one
        </Link>
      </p>
    </form>
  );
}

export default LoginForm;
