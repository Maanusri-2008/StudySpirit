import { useState } from "react";
import { Navigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext.jsx";
import api from "../lib/api.js";

const restDayOptions = [
  { label: "Mon", value: 1 },
  { label: "Tue", value: 2 },
  { label: "Wed", value: 3 },
  { label: "Thu", value: 4 },
  { label: "Fri", value: 5 },
  { label: "Sat", value: 6 },
  { label: "Sun", value: 0 },
];

const initialForm = {
  name: "",
  email: "",
  password: "",
  course: "",
  dailyHours: "4",
  restDays: [],
};

function isValidEmail(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

function Field({ id, label, error, children, hint }) {
  return (
    <div>
      <label className="mb-1.5 block text-sm font-semibold text-slate-700" htmlFor={id}>
        {label}
      </label>
      {children}
      {error && (
        <p className="mt-1.5 text-sm text-rose-600" id={`${id}-error`} role="alert">
          {error}
        </p>
      )}
      {!error && hint && <p className="mt-1.5 text-xs text-slate-500">{hint}</p>}
    </div>
  );
}

function StudyIllustration() {
  return (
    <div className="relative mx-auto mt-12 w-full max-w-[390px] sm:mt-16 lg:mt-12">
      <div className="absolute -left-7 top-10 h-24 w-24 rounded-full bg-white/10 blur-sm" />
      <div className="absolute -right-5 bottom-8 h-20 w-20 rounded-full border border-white/20" />
      <div className="relative rounded-2xl border border-white/20 bg-white p-5 text-navy shadow-2xl shadow-[#163f4a]/20 sm:p-6">
        <div className="flex items-start justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-teal">
              Today&apos;s focus
            </p>
            <p className="mt-1 text-lg font-bold">A little progress adds up.</p>
          </div>
          <div className="grid h-10 w-10 place-items-center rounded-xl bg-[#e8f4f3] text-teal">
            <svg aria-hidden="true" className="h-5 w-5" fill="none" viewBox="0 0 24 24">
              <path
                d="M7 3v3m10-3v3M4.5 9h15M6 5h12a1.5 1.5 0 0 1 1.5 1.5v12A1.5 1.5 0 0 1 18 20H6a1.5 1.5 0 0 1-1.5-1.5v-12A1.5 1.5 0 0 1 6 5Z"
                stroke="currentColor"
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth="1.7"
              />
              <path d="m8 14 2 2 5-5" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.7" />
            </svg>
          </div>
        </div>
        <div className="mt-5 flex items-center justify-between text-sm">
          <span className="font-medium text-slate-600">Study plan</span>
          <span className="font-semibold text-teal">2 of 3 topics</span>
        </div>
        <div className="mt-2 h-2 overflow-hidden rounded-full bg-[#e7eff0]">
          <div className="h-full w-2/3 rounded-full bg-teal" />
        </div>
        <div className="mt-5 space-y-3">
          <div className="flex items-center gap-3 rounded-xl bg-[#f5f8fa] px-3 py-3">
            <span className="grid h-6 w-6 place-items-center rounded-full bg-teal text-white">
              <svg aria-hidden="true" className="h-3.5 w-3.5" fill="none" viewBox="0 0 16 16">
                <path d="m3.5 8 3 3 6-6" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8" />
              </svg>
            </span>
            <span className="text-sm font-medium text-slate-700">Review class notes</span>
            <span className="ml-auto text-xs text-slate-400">25 min</span>
          </div>
          <div className="flex items-center gap-3 rounded-xl border border-[#d9e8e8] px-3 py-3">
            <span className="h-6 w-6 rounded-full border-2 border-[#b8d5d7]" />
            <span className="text-sm font-medium text-slate-700">Practice a few problems</span>
            <span className="ml-auto text-xs text-slate-400">40 min</span>
          </div>
        </div>
      </div>
      <div className="absolute -bottom-5 right-5 flex items-center gap-2 rounded-xl bg-[#1f6170] px-4 py-2.5 text-sm font-medium text-white shadow-lg">
        <span className="h-2 w-2 rounded-full bg-[#9fe0c6]" />
        Your pace, your plan
      </div>
    </div>
  );
}

export default function LoginPage() {
  const [activeTab, setActiveTab] = useState("login");
  const [form, setForm] = useState(initialForm);
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [hasSessionAtMount] = useState(() => Boolean(localStorage.getItem("studysprint_token")));
  const { login, token, isLoading, loginRedirect } = useAuth();
  const isRegister = activeTab === "register";

  if (isLoading) {
    return (
      <main className="grid min-h-screen place-items-center bg-background px-6 text-navy">
        <p role="status">Checking your StudySprint session...</p>
      </main>
    );
  }
  if (token && (hasSessionAtMount || loginRedirect)) {
    return <Navigate to={loginRedirect || "/"} replace />;
  }

  function updateField(field, value) {
    setForm((current) => ({ ...current, [field]: value }));
    setErrors((current) => {
      if (!current[field]) return current;
      const next = { ...current };
      delete next[field];
      return next;
    });
    setFormError("");
  }

  function validateForm() {
    const nextErrors = {};
    const email = form.email.trim();

    if (!email) nextErrors.email = "Enter your email address.";
    else if (!isValidEmail(email)) nextErrors.email = "Enter a valid email address.";

    if (!form.password) nextErrors.password = "Enter your password.";
    else if (isRegister && form.password.length < 8) {
      nextErrors.password = "Use at least 8 characters.";
    }

    if (isRegister) {
      if (!form.name.trim()) nextErrors.name = "Enter your name.";
      if (!form.course.trim()) nextErrors.course = "Enter your course.";
      const hours = Number(form.dailyHours);
      if (!form.dailyHours || !Number.isFinite(hours) || hours <= 0 || hours > 24) {
        nextErrors.dailyHours = "Choose study hours greater than 0 and no more than 24.";
      }
    }

    return nextErrors;
  }

  async function handleSubmit(event) {
    event.preventDefault();
    const validationErrors = validateForm();
    setErrors(validationErrors);
    setFormError("");
    if (Object.keys(validationErrors).length > 0) return;

    setIsSubmitting(true);
    try {
      const payload = isRegister
        ? {
            name: form.name.trim(),
            email: form.email.trim(),
            password: form.password,
            course: form.course.trim(),
            dailyHours: Number(form.dailyHours),
            restDays: form.restDays,
          }
        : { email: form.email.trim(), password: form.password };
      const { data } = await api.post(`/auth/${isRegister ? "register" : "login"}`, payload);
      login(data.token, data.user, isRegister ? "/subjects" : "/");
    } catch (error) {
      const response = error.response?.data;
      if (response?.errors) setErrors(response.errors);
      setFormError(response?.message || "We couldn’t complete that request. Please try again.");
    } finally {
      setIsSubmitting(false);
    }
  }

  function toggleRestDay(day) {
    const selected = form.restDays.includes(day);
    const nextDays = selected
      ? form.restDays.filter((restDay) => restDay !== day)
      : [...form.restDays, day];
    updateField("restDays", nextDays);
  }

  const inputClass =
    "w-full rounded-lg border border-slate-200 bg-white px-3.5 py-3 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-teal focus:ring-4 focus:ring-teal/10";

  return (
    <main className="min-h-screen bg-background text-navy lg:grid lg:min-h-screen lg:grid-cols-2">
      <section className="relative isolate overflow-hidden bg-teal px-6 py-7 text-white sm:px-10 lg:flex lg:min-h-screen lg:flex-col lg:px-14 lg:py-10 xl:px-20">
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10 overflow-hidden">
          <div className="absolute -left-36 -top-40 h-[26rem] w-[26rem] rounded-full border border-white/10" />
          <div className="absolute -left-20 -top-24 h-[19rem] w-[19rem] rounded-full border border-white/10" />
          <div className="absolute -bottom-48 -right-32 h-[32rem] w-[32rem] rounded-full bg-[#1f7180]/70" />
          <div className="absolute right-16 top-20 h-3 w-3 rounded-full bg-white/40" />
          <div className="absolute bottom-28 left-16 h-2 w-2 rounded-full bg-white/40" />
        </div>

        <div className="relative flex items-center gap-3">
          <div className="grid h-10 w-10 place-items-center rounded-xl bg-white text-teal shadow-sm">
            <svg aria-hidden="true" className="h-6 w-6" fill="none" viewBox="0 0 24 24">
              <path
                d="M7 3v3m10-3v3M4.5 9h15M6 5h12a1.5 1.5 0 0 1 1.5 1.5v12A1.5 1.5 0 0 1 18 20H6a1.5 1.5 0 0 1-1.5-1.5v-12A1.5 1.5 0 0 1 6 5Z"
                stroke="currentColor"
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth="1.7"
              />
              <path d="m8 14 2 2 5-5" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.7" />
            </svg>
          </div>
          <span className="text-lg font-bold tracking-tight">StudySprint</span>
        </div>

        <div className="relative mx-auto mt-12 max-w-xl lg:my-auto lg:mt-0 lg:py-14">
          <p className="mb-4 text-xs font-bold uppercase tracking-[0.2em] text-[#c2e9e6]">
            Make room for what matters
          </p>
          <h1 className="max-w-lg text-4xl font-bold leading-[1.12] tracking-tight sm:text-5xl xl:text-[3.5rem]">
            Your next big thing starts with today.
          </h1>
          <p className="mt-5 max-w-md text-base leading-7 text-white/80 sm:text-lg">
            A calmer way to plan your study days, stay on track, and see how far you&apos;ve come.
          </p>
          <StudyIllustration />
        </div>

        <p className="relative mt-12 hidden text-sm text-white/70 lg:block">
          Free to use. Made for your everyday progress.
        </p>
      </section>

      <section className="flex items-center justify-center px-5 py-10 sm:px-8 lg:px-10 lg:py-12">
        <div className="w-full max-w-[480px] rounded-2xl border border-slate-100 bg-white px-6 py-7 shadow-[0_20px_60px_-28px_rgba(31,58,95,0.22)] sm:px-10 sm:py-9">
          <div className="mb-7">
            <p className="text-sm font-semibold text-teal">
              {isRegister ? "Start your study journey" : "Welcome back"}
            </p>
            <h2 className="mt-1 text-2xl font-bold tracking-tight text-navy sm:text-[1.75rem]">
              {isRegister ? "Create your account" : "Sign in to StudySprint"}
            </h2>
            <p className="mt-2 text-sm leading-6 text-slate-500">
              {isRegister
                ? "Set up your free planner in just a few steps."
                : "Pick up right where you left off."}
            </p>
          </div>

          <div aria-label="Account access" className="mb-7 grid grid-cols-2 border-b border-slate-200" role="tablist">
            {[
              { id: "login", label: "Login" },
              { id: "register", label: "Register" },
            ].map(({ id, label }) => (
              <button
                key={id}
                aria-selected={activeTab === id}
                className={`-mb-px border-b-2 py-3 text-sm font-semibold transition ${
                  activeTab === id
                    ? "border-teal text-teal"
                    : "border-transparent text-slate-500 hover:text-navy"
                }`}
                onClick={() => {
                  setActiveTab(id);
                  setErrors({});
                  setFormError("");
                }}
                role="tab"
                type="button"
              >
                {label}
              </button>
            ))}
          </div>

          <form className="space-y-4" noValidate onSubmit={handleSubmit}>
            {formError && (
              <div
                className="rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-3 text-sm text-rose-700"
                role="alert"
              >
                {formError}
              </div>
            )}

            {isRegister && (
              <Field error={errors.name} id="name" label="Full name">
                <input
                  autoComplete="name"
                  className={inputClass}
                  id="name"
                  maxLength={80}
                  onChange={(event) => updateField("name", event.target.value)}
                  placeholder="Your name"
                  aria-describedby={errors.name ? "name-error" : undefined}
                  aria-invalid={Boolean(errors.name)}
                  value={form.name}
                />
              </Field>
            )}

            <Field error={errors.email} id="email" label="Email address">
              <input
                autoComplete="email"
                className={inputClass}
                id="email"
                onChange={(event) => updateField("email", event.target.value)}
                placeholder="you@example.com"
                type="email"
                aria-describedby={errors.email ? "email-error" : undefined}
                aria-invalid={Boolean(errors.email)}
                value={form.email}
              />
            </Field>

            {isRegister && (
              <Field error={errors.course} id="course" label="Course or programme">
                <input
                  autoComplete="organization-title"
                  className={inputClass}
                  id="course"
                  maxLength={100}
                  onChange={(event) => updateField("course", event.target.value)}
                  placeholder="e.g. Computer Science"
                  aria-describedby={errors.course ? "course-error" : undefined}
                  aria-invalid={Boolean(errors.course)}
                  value={form.course}
                />
              </Field>
            )}

            <Field
              error={errors.password}
              hint={isRegister ? "Use at least 8 characters." : undefined}
              id="password"
              label="Password"
            >
              <div className="relative">
                <input
                  autoComplete={isRegister ? "new-password" : "current-password"}
                  className={`${inputClass} pr-12`}
                  id="password"
                  onChange={(event) => updateField("password", event.target.value)}
                  placeholder={isRegister ? "Create a password" : "Enter your password"}
                  type={showPassword ? "text" : "password"}
                  aria-describedby={errors.password ? "password-error" : undefined}
                  aria-invalid={Boolean(errors.password)}
                  value={form.password}
                />
                <button
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  className="absolute inset-y-0 right-0 grid w-11 place-items-center text-slate-400 transition hover:text-teal focus:outline-none focus-visible:ring-2 focus-visible:ring-teal"
                  onClick={() => setShowPassword((visible) => !visible)}
                  type="button"
                >
                  {showPassword ? (
                    <svg aria-hidden="true" className="h-5 w-5" fill="none" viewBox="0 0 24 24">
                      <path d="M3 3l18 18M10.6 10.6a2 2 0 0 0 2.8 2.8M9.9 5.2A10.7 10.7 0 0 1 12 5c5.2 0 8.5 5.1 9 6-.2.5-1.2 2-3 3.4M6.2 6.2C3.9 7.7 2.4 10 2 11c.5 1 3.8 6 10 6 1 0 1.9-.2 2.7-.5" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.7" />
                    </svg>
                  ) : (
                    <svg aria-hidden="true" className="h-5 w-5" fill="none" viewBox="0 0 24 24">
                      <path d="M2 12s3.3-7 10-7 10 7 10 7-3.3 7-10 7S2 12 2 12Z" stroke="currentColor" strokeLinejoin="round" strokeWidth="1.7" />
                      <circle cx="12" cy="12" r="3" stroke="currentColor" strokeWidth="1.7" />
                    </svg>
                  )}
                </button>
              </div>
            </Field>

            {isRegister && (
              <>
                <Field
                  error={errors.dailyHours}
                  hint="You can change this any time in your profile."
                  id="dailyHours"
                  label="Study hours per day"
                >
                  <div className="relative">
                    <input
                      className={`${inputClass} pr-20`}
                      id="dailyHours"
                      max="24"
                      min="0.5"
                      onChange={(event) => updateField("dailyHours", event.target.value)}
                      step="0.5"
                      type="number"
                      aria-describedby={errors.dailyHours ? "dailyHours-error" : undefined}
                      aria-invalid={Boolean(errors.dailyHours)}
                      value={form.dailyHours}
                    />
                    <span className="pointer-events-none absolute inset-y-0 right-4 flex items-center text-sm text-slate-400">
                      hours
                    </span>
                  </div>
                </Field>

                <Field error={errors.restDays} id="restDays" label="Rest days">
                  <div aria-describedby={errors.restDays ? "restDays-error" : undefined} className="flex flex-wrap gap-2">
                    {restDayOptions.map(({ label, value }) => {
                      const selected = form.restDays.includes(value);
                      return (
                        <button
                          key={value}
                          aria-pressed={selected}
                          className={`min-w-10 rounded-full border px-3 py-2 text-xs font-semibold transition focus:outline-none focus-visible:ring-2 focus-visible:ring-teal focus-visible:ring-offset-2 ${
                            selected
                              ? "border-teal bg-teal text-white"
                              : "border-slate-200 bg-white text-slate-600 hover:border-teal/50 hover:text-teal"
                          }`}
                          onClick={() => toggleRestDay(value)}
                          type="button"
                        >
                          {label}
                        </button>
                      );
                    })}
                  </div>
                  <p className="mt-2 text-xs text-slate-500">Choose any days you want to keep free.</p>
                </Field>
              </>
            )}

            <button
              className="mt-2 flex w-full items-center justify-center gap-2 rounded-lg bg-teal px-4 py-3.5 text-sm font-bold text-white shadow-sm transition hover:bg-[#236f7b] focus:outline-none focus-visible:ring-4 focus-visible:ring-teal/25 disabled:cursor-not-allowed disabled:opacity-70"
              disabled={isSubmitting}
              type="submit"
            >
              {isSubmitting && (
                <span
                  aria-hidden="true"
                  className="h-4 w-4 animate-spin rounded-full border-2 border-white/40 border-t-white"
                />
              )}
              {isSubmitting
                ? isRegister
                  ? "Creating your account..."
                  : "Signing in..."
                : isRegister
                  ? "Create free account"
                  : "Login"}
            </button>
          </form>

          <p className="mt-6 text-center text-xs leading-5 text-slate-400">
            {isRegister ? (
              <>
                Already have an account?{" "}
                <button
                  className="font-semibold text-teal hover:underline"
                  onClick={() => {
                    setActiveTab("login");
                    setErrors({});
                    setFormError("");
                  }}
                  type="button"
                >
                  Login
                </button>
              </>
            ) : (
              "Free to use, with no subscriptions or payments."
            )}
          </p>
        </div>
      </section>
    </main>
  );
}
