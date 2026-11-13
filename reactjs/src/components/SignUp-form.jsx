import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import Button from "@/components/Button";
import useAuth from "@/hooks/useAuth";

const initialValues = { username: "", password: "" };

export function SignUpForm({ className = "", ...props }) {
  const navigate = useNavigate();
  const { login } = useAuth();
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
      if (!/[A-Z]/.test(value)) return "Password must contain an uppercase letter";
      if (!/[0-9]/.test(value)) return "Password must contain a number";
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
      const registerResponse = await fetch("/api/auth/v1/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          username: values.username.trim(),
          password: values.password,
        }),
      });
      const registerResult = await registerResponse.json();
      if (!registerResponse.ok || registerResult.status !== "success") {
        setSubmitError(
          registerResult.errors?.map?.((item) => item.message).filter(Boolean).join(", ") ||
          registerResult.message ||
          "Could not create your account."
        );
        return;
      }

      const loginResponse = await fetch("/api/auth/v1/login", {
        method: "POST",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify({
          username: values.username.trim(),
          password: values.password,
        }),
      });
      const loginResult = await loginResponse.json();
      if (!loginResponse.ok || loginResult.status !== "success" || typeof loginResult.data !== "string") {
        setSubmitError("Your account was created. Please sign in to continue.");
        navigate("/Login", { replace: true });
        return;
      }

      login(loginResult.data, values.username.trim());
      navigate("/", { replace: true });
    } catch (error) {
      console.error("Sign-up failed:", error);
      setSubmitError("Unable to connect to the server. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const fieldClass = (name) =>
    `mt-1.5 w-full rounded-md border bg-white px-3 py-2.5 text-sm text-zinc-950 outline-none transition placeholder:text-zinc-400 focus:ring-2 ${
      errors[name]
        ? "border-red-300 focus:border-red-400 focus:ring-red-100"
        : "border-zinc-200 focus:border-zinc-400 focus:ring-zinc-200"
    }`;

  return (
    <form className={`space-y-5 ${className}`} onSubmit={handleSubmit} noValidate {...props}>
      <header className="space-y-1 text-center">
        <h1 className="text-2xl font-semibold tracking-tight text-zinc-950">Create your account</h1>
        <p className="text-sm text-zinc-500">Start with a username and password. Add your profile details after.</p>
      </header>

      <label className="block text-sm font-medium text-zinc-700" htmlFor="signup-username">
        Username
        <input
          id="signup-username"
          name="username"
          type="text"
          autoComplete="username"
          placeholder="johndoe"
          required
          minLength={3}
          value={values.username}
          onChange={handleChange}
          className={fieldClass("username")}
        />
        {errors.username && <span className="mt-1 block text-xs text-red-600">{errors.username}</span>}
      </label>

      <label className="block text-sm font-medium text-zinc-700" htmlFor="signup-password">
        Password
        <input
          id="signup-password"
          name="password"
          type="password"
          autoComplete="new-password"
          required
          minLength={8}
          value={values.password}
          onChange={handleChange}
          className={fieldClass("password")}
        />
        <span className="mt-1 block text-xs font-normal text-zinc-500">
          At least 8 characters, including one uppercase letter and one number.
        </span>
        {errors.password && <span className="mt-1 block text-xs text-red-600">{errors.password}</span>}
      </label>

      {submitError && (
        <p role="alert" className="rounded-md border border-red-200 bg-red-50 p-3 text-sm text-red-700">
          {submitError}
        </p>
      )}

      <Button
        text={loading ? "Creating account…" : "Create account"}
        type="submit"
        disabled={loading}
        styleClass="w-full justify-center rounded-md"
      />

      <p className="text-center text-sm text-zinc-600">
        Already have an account?{" "}
        <Link to="/Login" className="font-medium text-zinc-950 underline underline-offset-4">
          Log in
        </Link>
      </p>
    </form>
  );
}

export default SignUpForm;
