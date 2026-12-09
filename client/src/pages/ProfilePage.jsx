import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext.jsx";
import api from "../lib/api.js";
import Spinner from "../components/Spinner.jsx";

const DAYS = [
  { label: "Sun", name: "Sunday", value: 0 },
  { label: "Mon", name: "Monday", value: 1 },
  { label: "Tue", name: "Tuesday", value: 2 },
  { label: "Wed", name: "Wednesday", value: 3 },
  { label: "Thu", name: "Thursday", value: 4 },
  { label: "Fri", name: "Friday", value: 5 },
  { label: "Sat", name: "Saturday", value: 6 },
];

function Icon({ name, className = "" }) {
  const paths = {
    arrow: <path d="M5 12h14m-7-7 7 7-7 7" />,
    check: <path d="m5 12 4 4L19 6" />,
    close: <path d="m6 6 12 12M18 6 6 18" />,
    clock: (
      <>
        <circle cx="12" cy="12" r="9" />
        <path d="M12 7v5l3 2" />
      </>
    ),
    lock: (
      <>
        <rect x="4" y="10" width="16" height="11" rx="2" />
        <path d="M8 10V7a4 4 0 0 1 8 0v3m-4 5v2" />
      </>
    ),
    logout: (
      <>
        <path d="M10 17l5-5-5-5m5 5H3" />
        <path d="M12 3h6a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-6" />
      </>
    ),
    trash: (
      <>
        <path d="M4 7h16M10 11v6m4-6v6M6 7l1 13h10l1-13M9 7V4h6v3" />
      </>
    ),
    user: (
      <>
        <circle cx="12" cy="8" r="4" />
        <path d="M4 21a8 8 0 0 1 16 0" />
      </>
    ),
  };
  return (
    <svg
      aria-hidden="true"
      className={className}
      fill="none"
      stroke="currentColor"
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeWidth="1.8"
      viewBox="0 0 24 24"
    >
      {paths[name]}
    </svg>
  );
}

function getInitials(name = "") {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "S";
  return parts.length === 1
    ? parts[0].slice(0, 1).toUpperCase()
    : `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

function getErrorMessage(error, fallback) {
  return error.response?.data?.message || fallback;
}

function getProfileForm(user) {
  return {
    name: user?.name || "",
    course: user?.course || "",
    dailyHours: String(user?.dailyHours ?? ""),
    restDays: user?.restDays || [],
  };
}

export default function ProfilePage() {
  const { user, logout, updateUser } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState(() => getProfileForm(user));
  const [fieldErrors, setFieldErrors] = useState({});
  const [savingProfile, setSavingProfile] = useState(false);
  const [passwordForm, setPasswordForm] = useState({
    currentPassword: "",
    newPassword: "",
    confirmPassword: "",
  });
  const [savingPassword, setSavingPassword] = useState(false);
  const [passwordErrors, setPasswordErrors] = useState({});
  const [toast, setToast] = useState(null);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deletePassword, setDeletePassword] = useState("");
  const [deleteError, setDeleteError] = useState("");
  const [deleting, setDeleting] = useState(false);
  const toastTimer = useRef(null);

  useEffect(() => {
    setForm(getProfileForm(user));
  }, [user]);

  useEffect(
    () => () => {
      if (toastTimer.current) clearTimeout(toastTimer.current);
    },
    []
  );

  function showToast(type, message) {
    if (toastTimer.current) clearTimeout(toastTimer.current);
    setToast({ type, message });
    toastTimer.current = setTimeout(() => setToast(null), 3600);
  }

  function handleLogout() {
    logout();
    navigate("/login", { replace: true });
  }

  function updateForm(field, value) {
    setForm((current) => ({ ...current, [field]: value }));
    setFieldErrors((current) => ({ ...current, [field]: "" }));
  }

  function toggleRestDay(day) {
    const restDays = form.restDays.includes(day)
      ? form.restDays.filter((value) => value !== day)
      : [...form.restDays, day];
    updateForm("restDays", restDays);
  }

  async function saveProfile(event) {
    event.preventDefault();
    const errors = {};
    const name = form.name.trim();
    const course = form.course.trim();
    const dailyHours = Number(form.dailyHours);
    if (!name || name.length > 80) errors.name = "Enter a name of 80 characters or fewer.";
    if (!course || course.length > 100) errors.course = "Enter a course of 100 characters or fewer.";
    if (!form.dailyHours || !Number.isFinite(dailyHours) || dailyHours <= 0 || dailyHours > 24) {
      errors.dailyHours = "Choose study hours greater than 0 and no more than 24.";
    }
    setFieldErrors(errors);
    if (Object.keys(errors).length) {
      showToast("error", "Please check the highlighted profile details.");
      return;
    }

    setSavingProfile(true);
    try {
      const { data } = await api.put("/profile", {
        name,
        course,
        dailyHours,
        restDays: form.restDays,
      });
      updateUser(data.user);
      showToast("success", "Your profile and study plan have been updated.");
    } catch (error) {
      setFieldErrors(error.response?.data?.errors || {});
      showToast("error", getErrorMessage(error, "Couldn't save your profile."));
    } finally {
      setSavingProfile(false);
    }
  }

  function updatePasswordField(field, value) {
    setPasswordForm((current) => ({ ...current, [field]: value }));
    setPasswordErrors((current) => ({ ...current, [field]: "" }));
  }

  async function changePassword(event) {
    event.preventDefault();
    const errors = {};
    if (!passwordForm.currentPassword) errors.currentPassword = "Enter your current password.";
    if (passwordForm.newPassword.length < 6) errors.newPassword = "Use at least 6 characters.";
    if (passwordForm.newPassword !== passwordForm.confirmPassword) {
      errors.confirmPassword = "Passwords do not match.";
    }
    setPasswordErrors(errors);
    if (Object.keys(errors).length) {
      showToast("error", "Please check the password fields.");
      return;
    }

    setSavingPassword(true);
    try {
      await api.put("/profile/password", {
        currentPassword: passwordForm.currentPassword,
        newPassword: passwordForm.newPassword,
      });
      setPasswordForm({ currentPassword: "", newPassword: "", confirmPassword: "" });
      showToast("success", "Your password has been changed.");
    } catch (error) {
      setPasswordErrors(error.response?.data?.errors || {});
      showToast("error", getErrorMessage(error, "Couldn't change your password."));
    } finally {
      setSavingPassword(false);
    }
  }

  async function deleteAccount(event) {
    event.preventDefault();
    setDeleteError("");
    setDeleting(true);
    try {
      await api.delete("/profile", { data: { password: deletePassword } });
      logout();
      navigate("/login", { replace: true });
    } catch (error) {
      setDeleteError(getErrorMessage(error, "Couldn't delete your account."));
    } finally {
      setDeleting(false);
    }
  }

  return (
    <main className="profile-shell">
      {toast && (
        <div className={`profile-toast profile-toast-${toast.type}`} role={toast.type === "error" ? "alert" : "status"}>
          <span className="profile-toast-icon">
            <Icon name={toast.type === "success" ? "check" : "close"} />
          </span>
          <span>{toast.message}</span>
          <button onClick={() => setToast(null)} type="button" aria-label="Dismiss notification">
            <Icon name="close" />
          </button>
        </div>
      )}

      <header className="profile-page-heading">
        <div>
          <p className="profile-kicker">YOUR ACCOUNT</p>
          <h1>Profile & settings<span>.</span></h1>
          <p>Make StudySprint feel a little more like yours.</p>
        </div>
        <button className="profile-logout-button" onClick={handleLogout} type="button">
          <Icon name="logout" /> Log out
        </button>
      </header>

      <section className="profile-identity-card">
        <div className="profile-avatar" aria-hidden="true">{getInitials(user?.name)}</div>
        <div className="profile-identity-copy">
          <h2>{user?.name || "Your name"}</h2>
          <p>{user?.email}</p>
          <span>{user?.course || "Course not set"}</span>
        </div>
        <div className="profile-identity-mark"><Icon name="user" /></div>
      </section>

      <div className="profile-forms-grid">
        <section className="profile-panel details-panel">
          <div className="profile-panel-heading">
            <span className="profile-panel-icon details-icon"><Icon name="user" /></span>
            <div>
              <p className="profile-kicker">THE BASICS</p>
              <h2>Edit your details</h2>
            </div>
          </div>
          <form className="profile-form" noValidate onSubmit={saveProfile}>
            <div className="profile-field">
              <label htmlFor="profile-name">Your name</label>
              <input
                autoComplete="name"
                id="profile-name"
                maxLength={80}
                onChange={(event) => updateForm("name", event.target.value)}
                value={form.name}
              />
              {fieldErrors.name && <span className="profile-field-error">{fieldErrors.name}</span>}
            </div>
            <div className="profile-field">
              <label htmlFor="profile-email">Email address</label>
              <input id="profile-email" readOnly value={user?.email || ""} />
              <span className="profile-field-hint">Email address can’t be changed here.</span>
            </div>
            <div className="profile-field">
              <label htmlFor="profile-course">Course or program</label>
              <input
                id="profile-course"
                maxLength={100}
                onChange={(event) => updateForm("course", event.target.value)}
                placeholder="e.g. Biology"
                value={form.course}
              />
              {fieldErrors.course && <span className="profile-field-error">{fieldErrors.course}</span>}
            </div>
            <div className="profile-field">
              <label htmlFor="profile-hours">Daily study goal</label>
              <div className="profile-hours-input">
                <Icon name="clock" />
                <input
                  id="profile-hours"
                  max="24"
                  min="0.1"
                  onChange={(event) => updateForm("dailyHours", event.target.value)}
                  step="0.5"
                  type="number"
                  value={form.dailyHours}
                />
                <span>hours per day</span>
              </div>
              {fieldErrors.dailyHours && <span className="profile-field-error">{fieldErrors.dailyHours}</span>}
            </div>
            <fieldset className="profile-field profile-rest-days">
              <legend>Rest days <span>We won’t schedule study topics on these days.</span></legend>
              <div className="rest-day-chips">
                {DAYS.map((day) => {
                  const selected = form.restDays.includes(day.value);
                  return (
                    <button
                      aria-label={day.name}
                      aria-pressed={selected}
                      className={`rest-day-chip ${selected ? "rest-day-chip-selected" : ""}`}
                      key={day.value}
                      onClick={() => toggleRestDay(day.value)}
                      type="button"
                    >
                      {day.label}
                      {selected && <Icon name="check" />}
                    </button>
                  );
                })}
              </div>
              {fieldErrors.restDays && <span className="profile-field-error">{fieldErrors.restDays}</span>}
            </fieldset>
            <button className="profile-save-button" disabled={savingProfile} type="submit">
              {savingProfile ? <Spinner /> : <Icon name="check" />}
              {savingProfile ? "Saving changes…" : "Save changes"}
            </button>
          </form>
        </section>

        <section className="profile-panel password-panel">
          <div className="profile-panel-heading">
            <span className="profile-panel-icon password-icon"><Icon name="lock" /></span>
            <div>
              <p className="profile-kicker">KEEP IT SECURE</p>
              <h2>Change password</h2>
            </div>
          </div>
          <form className="profile-form" noValidate onSubmit={changePassword}>
            <div className="profile-field">
              <label htmlFor="current-password">Current password</label>
              <input
                autoComplete="current-password"
                id="current-password"
                onChange={(event) => updatePasswordField("currentPassword", event.target.value)}
                type="password"
                value={passwordForm.currentPassword}
              />
              {passwordErrors.currentPassword && <span className="profile-field-error">{passwordErrors.currentPassword}</span>}
            </div>
            <div className="profile-field">
              <label htmlFor="new-password">New password</label>
              <input
                autoComplete="new-password"
                id="new-password"
                minLength={6}
                onChange={(event) => updatePasswordField("newPassword", event.target.value)}
                type="password"
                value={passwordForm.newPassword}
              />
              <span className="profile-field-hint">Use at least 6 characters.</span>
              {passwordErrors.newPassword && <span className="profile-field-error">{passwordErrors.newPassword}</span>}
            </div>
            <div className="profile-field">
              <label htmlFor="confirm-password">Confirm new password</label>
              <input
                autoComplete="new-password"
                id="confirm-password"
                onChange={(event) => updatePasswordField("confirmPassword", event.target.value)}
                type="password"
                value={passwordForm.confirmPassword}
              />
              {passwordErrors.confirmPassword && <span className="profile-field-error">{passwordErrors.confirmPassword}</span>}
            </div>
            <button className="profile-password-button" disabled={savingPassword} type="submit">
              {savingPassword ? <Spinner /> : <Icon name="lock" />}
              {savingPassword ? "Updating password…" : "Update password"}
            </button>
          </form>
          <div className="password-safety-note">
            <Icon name="lock" />
            <p>Your password is encrypted and never shown to anyone.</p>
          </div>
        </section>
      </div>

      <section className="profile-danger-zone">
        <div className="danger-copy">
          <span className="danger-icon"><Icon name="trash" /></span>
          <div>
            <h2>Delete your account</h2>
            <p>This permanently removes your profile, subjects, topics, and study history.</p>
          </div>
        </div>
        <button className="delete-account-button" onClick={() => {
          setDeleteOpen(true);
          setDeletePassword("");
          setDeleteError("");
        }} type="button">
          <Icon name="trash" /> Delete account
        </button>
      </section>

      {deleteOpen && (
        <div className="profile-modal-backdrop">
          <section
            aria-labelledby="delete-account-title"
            aria-modal="true"
            className="profile-delete-modal"
            role="dialog"
          >
            <button
              aria-label="Close dialog"
              className="profile-modal-close"
              onClick={() => setDeleteOpen(false)}
              type="button"
            >
              <Icon name="close" />
            </button>
            <span className="delete-modal-icon"><Icon name="trash" /></span>
            <p className="profile-kicker">THIS CAN’T BE UNDONE</p>
            <h2 id="delete-account-title">Delete your account?</h2>
            <p className="delete-modal-description">
              Your subjects, topics, and study history will be permanently deleted. Enter your password to confirm.
            </p>
            <form onSubmit={deleteAccount}>
              <label htmlFor="delete-password">Password</label>
              <input
                autoComplete="current-password"
                autoFocus
                id="delete-password"
                onChange={(event) => {
                  setDeletePassword(event.target.value);
                  setDeleteError("");
                }}
                type="password"
                value={deletePassword}
              />
              {deleteError && <p className="delete-modal-error" role="alert">{deleteError}</p>}
              <div className="delete-modal-actions">
                <button
                  className="delete-cancel-button"
                  disabled={deleting}
                  onClick={() => setDeleteOpen(false)}
                  type="button"
                >
                  Keep my account
                </button>
                <button className="delete-confirm-button" disabled={deleting || !deletePassword} type="submit">
                  {deleting && <Spinner />}
                  {deleting ? "Deleting…" : "Delete permanently"}
                </button>
              </div>
            </form>
          </section>
        </div>
      )}
    </main>
  );
}
