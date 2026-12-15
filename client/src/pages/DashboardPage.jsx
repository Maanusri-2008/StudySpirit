import { useCallback, useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import api from "../lib/api.js";
import Spinner from "../components/Spinner.jsx";

function Icon({ name, className = "" }) {
  const paths = {
    arrow: <path d="M5 12h14m-7-7 7 7-7 7" />,
    book: (
      <>
        <path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v16H6.5A2.5 2.5 0 0 0 4 21.5v-16Z" />
        <path d="M4 17.5A2.5 2.5 0 0 1 6.5 15H20M8 7h8" />
      </>
    ),
    calendar: (
      <>
        <path d="M7 3v3m10-3v3M4.5 9h15M6 5h12a1.5 1.5 0 0 1 1.5 1.5v12A1.5 1.5 0 0 1 18 20H6a1.5 1.5 0 0 1-1.5-1.5v-12A1.5 1.5 0 0 1 6 5Z" />
        <path d="m9 14 2 2 4-4" />
      </>
    ),
    check: <path d="m5 12 4 4L19 6" />,
    clock: (
      <>
        <circle cx="12" cy="12" r="9" />
        <path d="M12 7v5l3 2" />
      </>
    ),
    flame: (
      <>
        <path d="M12 22c4.2 0 7-2.9 7-6.7 0-2.4-1.1-4.4-3.6-6.8-.1 2.1-1.2 3.2-2.4 3.7.2-4.3-1.6-7.3-5-9.2.4 4.1-1.1 5.8-2.7 7.8C4 12.5 3 14.2 3 16c0 3.4 2.6 6 6.2 6" />
        <path d="M10 18c0-1.4.8-2.4 2.2-3.4.2 1.1.8 1.6 1.5 2.1.7.5 1.1 1.1 1.1 1.8a2.4 2.4 0 0 1-4.8-.5Z" />
      </>
    ),
    refresh: (
      <>
        <path d="M20 7v5h-5M4 17v-5h5" />
        <path d="M5.5 9A7 7 0 0 1 17 6l3 6M4 12l3 6a7 7 0 0 0 11.5-3" />
      </>
    ),
    sparkle: (
      <>
        <path d="m12 3 1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8L12 3Z" />
        <path d="m19 15 .9 2.1L22 18l-2.1.9L19 21l-.9-2.1L16 18l2.1-.9L19 15Z" />
      </>
    ),
    target: (
      <>
        <circle cx="12" cy="12" r="9" />
        <circle cx="12" cy="12" r="5" />
        <circle cx="12" cy="12" r="1" />
      </>
    ),
    warning: (
      <>
        <path d="m10.3 4.3-7 12.1A2 2 0 0 0 5 19.5h14a2 2 0 0 0 1.7-3.1l-7-12.1a2 2 0 0 0-3.4 0Z" />
        <path d="M12 9v4m0 3h.01" />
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

function getGreeting() {
  const hour = new Date().getHours();
  if (hour < 12) return "Good morning";
  if (hour < 18) return "Good afternoon";
  return "Good evening";
}

function getErrorMessage(error, fallback) {
  return error.response?.data?.message || fallback;
}

function formatToday() {
  return new Intl.DateTimeFormat("en", {
    weekday: "long",
    month: "long",
    day: "numeric",
  }).format(new Date());
}

const GOAL_KEY = "studysprint-daily-goal";
const FOCUS_KEY = "studysprint-daily-focus";

function getLocalDateKey() {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
}

function loadDailyGoal() {
  try {
    const saved = JSON.parse(localStorage.getItem(GOAL_KEY));
    if (saved && Number.isInteger(saved.target) && saved.target >= 1 && saved.target <= 12) {
      return saved.target;
    }
  } catch {
    // The goal can use the default if browser storage is unavailable.
  }
  return 3;
}

function loadDailyFocus() {
  try {
    const saved = JSON.parse(localStorage.getItem(FOCUS_KEY));
    if (saved?.date === getLocalDateKey() && typeof saved.text === "string") {
      return saved.text;
    }
  } catch {
    // Daily focus is optional, so storage failures should be harmless.
  }
  return "";
}

function ProgressRing({ value }) {
  const radius = 43;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (value / 100) * circumference;
  return (
    <div className="progress-ring" aria-label={`${value}% overall progress`}>
      <svg viewBox="0 0 104 104" role="img">
        <circle className="progress-ring-track" cx="52" cy="52" r={radius} />
        <circle
          className="progress-ring-value"
          cx="52"
          cy="52"
          r={radius}
          strokeDasharray={circumference}
          strokeDashoffset={offset}
        />
      </svg>
      <span>{value}%</span>
    </div>
  );
}

function TopicRow({ topic, onToggle, disabled }) {
  return (
    <article className={`topic-row ${topic.done ? "topic-row-done" : ""}`}>
      <button
        aria-label={`${topic.done ? "Mark incomplete" : "Mark complete"}: ${topic.name}`}
        aria-pressed={topic.done}
        className="topic-checkbox"
        disabled={disabled}
        onClick={() => onToggle(topic)}
        type="button"
      >
        {topic.done && <Icon name="check" />}
      </button>
      <div className="topic-main">
        <p className="topic-name">{topic.name}</p>
        <div className="topic-meta">
          <span
            className="subject-tag"
            style={{
              "--subject-color": topic.subject?.color || "#2A7F8E",
            }}
          >
            {topic.subject?.name || "Subject"}
          </span>
          <span className="topic-time">
            <Icon name="clock" />
            {topic.estimatedMinutes} min
          </span>
        </div>
      </div>
      <span className={`difficulty-badge difficulty-${topic.difficulty.toLowerCase()}`}>
        {topic.difficulty}
      </span>
    </article>
  );
}

export default function DashboardPage() {
  const [dashboard, setDashboard] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [pendingTopics, setPendingTopics] = useState(() => new Set());
  const [dailyGoal, setDailyGoal] = useState(loadDailyGoal);
  const [dailyFocus, setDailyFocus] = useState(loadDailyFocus);
  const requestId = useRef(0);

  const loadDashboard = useCallback(async (showRefresh = false) => {
    const request = ++requestId.current;
    if (showRefresh) setRefreshing(true);
    try {
      const { data } = await api.get("/dashboard");
      if (request === requestId.current) {
        setDashboard(data);
        setErrorMessage("");
      }
    } catch (error) {
      if (request === requestId.current) {
        setErrorMessage(getErrorMessage(error, "We couldn't load your dashboard."));
      }
    } finally {
      if (request === requestId.current) {
        setLoading(false);
        setRefreshing(false);
      }
    }
  }, []);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  async function toggleTopic(topic) {
    if (pendingTopics.has(topic.id)) return;
    const nextDone = !topic.done;
    setPendingTopics((current) => new Set(current).add(topic.id));
    setDashboard((current) => {
      if (!current) return current;
      const updateTopics = (topics) =>
        topics.map((item) => (item.id === topic.id ? { ...item, done: nextDone } : item));
      return {
        ...current,
        todayTopics: updateTopics(current.todayTopics),
        overallProgress: current.overallProgress,
      };
    });

    try {
      await api.patch(`/topics/${topic.id}/toggle`, { done: nextDone });
      await loadDashboard(true);
    } catch (error) {
      setDashboard((current) => {
        if (!current) return current;
        return {
          ...current,
          todayTopics: current.todayTopics.map((item) =>
            item.id === topic.id ? { ...item, done: topic.done } : item
          ),
        };
      });
      setErrorMessage(getErrorMessage(error, "Couldn't update that topic. Please try again."));
    } finally {
      setPendingTopics((current) => {
        const next = new Set(current);
        next.delete(topic.id);
        return next;
      });
    }
  }

  async function recalculatePlan() {
    setRefreshing(true);
    setErrorMessage("");
    try {
      await api.post("/plan/recalculate");
      await loadDashboard(true);
    } catch (error) {
      setRefreshing(false);
      setErrorMessage(getErrorMessage(error, "Couldn't recalculate your plan. Please try again."));
    }
  }

  function updateDailyGoal(target) {
    const nextTarget = Math.max(1, Math.min(12, target));
    setDailyGoal(nextTarget);
    try {
      localStorage.setItem(GOAL_KEY, JSON.stringify({ target: nextTarget }));
    } catch {
      setErrorMessage("Your browser couldn’t save the daily goal.");
    }
  }

  function updateDailyFocus(text) {
    setDailyFocus(text);
    try {
      localStorage.setItem(FOCUS_KEY, JSON.stringify({ date: getLocalDateKey(), text }));
    } catch {
      setErrorMessage("Your browser couldn’t save today’s focus.");
    }
  }

  if (loading) {
    return (
      <main className="dashboard-shell">
        <div className="dashboard-loading" aria-label="Loading dashboard">
          <span />
          <span />
          <span />
        </div>
      </main>
    );
  }

  if (!dashboard) {
    return (
      <main className="dashboard-shell">
        <div className="dashboard-error" role="alert">
          <p>{errorMessage || "We couldn't load your dashboard."}</p>
          <button className="button-primary" onClick={() => loadDashboard()} type="button">
            Try again
          </button>
        </div>
      </main>
    );
  }

  const hasSubjects = dashboard.subjectProgress.length > 0;
  const todayDone = dashboard.todayTopics.filter((topic) => topic.done).length;
  const totalToday = dashboard.todayTopics.length;

  return (
    <main className="dashboard-shell">
      <section className="dashboard-heading">
        <div>
          <p className="dashboard-date">{formatToday()}</p>
          <h1>
            {getGreeting()}, {dashboard.greeting}
            <span className="heading-period">.</span>
          </h1>
          <p className="dashboard-subtitle">A little progress each day adds up. Let’s get into it.</p>
        </div>
        <Link className="dashboard-link" to="/subjects">
          Your subjects <Icon name="arrow" />
        </Link>
      </section>

      {errorMessage && (
        <div className="dashboard-notice" role="alert">
          {errorMessage}
          <button onClick={() => setErrorMessage("")} type="button" aria-label="Dismiss message">
            ×
          </button>
        </div>
      )}

      {!hasSubjects && (
        <section className="empty-dashboard">
          <div className="empty-illustration">
            <Icon name="book" />
            <span><Icon name="sparkle" /></span>
          </div>
          <p className="eyebrow">YOUR STUDY JOURNEY STARTS HERE</p>
          <h2>Make room for your next big win.</h2>
          <p>Add your subjects and exam dates. We’ll help shape a plan that fits your day.</p>
          <Link className="button-primary" to="/subjects">
            Add your first subject <Icon name="arrow" />
          </Link>
        </section>
      )}

      <section className="quick-stats" aria-label="Study highlights">
        <article className="highlight-card exam-card">
          <div className="highlight-icon"><Icon name="calendar" /></div>
          <div>
            <p className="highlight-label">NEXT EXAM</p>
            <strong>
              {dashboard.daysToNearestExam === null
                ? "No exam scheduled"
                : dashboard.daysToNearestExam === 0
                  ? "Your exam is today"
                  : `Exam in ${dashboard.daysToNearestExam} ${dashboard.daysToNearestExam === 1 ? "day" : "days"}`}
            </strong>
            <span>{dashboard.daysToNearestExam === null ? "Add an exam date to your subject" : "You’ve got this. Keep your pace."}</span>
          </div>
        </article>
        <article className="highlight-card streak-card">
          <div className="highlight-icon streak-icon"><Icon name="flame" /></div>
          <div>
            <p className="highlight-label">YOUR STREAK</p>
            <strong>{dashboard.streak} {dashboard.streak === 1 ? "day" : "days"}</strong>
            <span>{dashboard.streak ? "You’re building a brilliant habit!" : "Complete a topic to start your streak."}</span>
          </div>
          <div className="streak-decoration" aria-hidden="true">✦</div>
        </article>
      </section>

      <div className="dashboard-grid">
        <section className="dashboard-panel plan-panel">
          <div className="panel-heading">
            <div>
              <p className="eyebrow">YOUR FOCUS FOR TODAY</p>
              <h2>Today’s plan</h2>
            </div>
            {totalToday > 0 && (
              <span className="plan-count">{todayDone} <i>/</i> {totalToday} done</span>
            )}
          </div>
          {totalToday ? (
            <div className="topic-list">
              {dashboard.todayTopics.map((topic) => (
                <TopicRow
                  key={topic.id}
                  topic={topic}
                  onToggle={toggleTopic}
                  disabled={pendingTopics.has(topic.id)}
                />
              ))}
            </div>
          ) : (
            <div className="panel-empty">
              <div className="panel-empty-icon"><Icon name="check" /></div>
              <strong>You’re all clear for today</strong>
              <span>Enjoy the breathing room. Your next study session is on its way.</span>
            </div>
          )}
        </section>

        <aside className="dashboard-side">
          <section className="dashboard-panel daily-goal-panel">
            <div className="panel-heading">
              <div>
                <p className="eyebrow">DAILY INTENTION</p>
                <h2>What matters today?</h2>
              </div>
              <span className="panel-icon"><Icon name="target" /></span>
            </div>
            <label className="daily-focus-label" htmlFor="daily-focus">
              Today’s focus
            </label>
            <input
              className="daily-focus-input"
              id="daily-focus"
              maxLength="120"
              onChange={(event) => updateDailyFocus(event.target.value)}
              placeholder="e.g. Finish the biology chapter"
              value={dailyFocus}
            />
            <div className="daily-goal-copy">
              <div>
                <strong>{todayDone} of {dailyGoal}</strong>
                <span>topics completed</span>
              </div>
              <div className="daily-goal-controls" aria-label="Adjust daily topic goal">
                <button
                  aria-label="Decrease daily goal"
                  onClick={() => updateDailyGoal(dailyGoal - 1)}
                  type="button"
                >
                  −
                </button>
                <button
                  aria-label="Increase daily goal"
                  onClick={() => updateDailyGoal(dailyGoal + 1)}
                  type="button"
                >
                  +
                </button>
              </div>
            </div>
            <div
              className="daily-goal-track"
              role="progressbar"
              aria-label="Daily study goal"
              aria-valuemin="0"
              aria-valuemax={dailyGoal}
              aria-valuenow={Math.min(todayDone, dailyGoal)}
            >
              <span style={{ width: `${Math.min(100, (todayDone / dailyGoal) * 100)}%` }} />
            </div>
          </section>

          <section className="dashboard-panel overall-panel">
            <div className="panel-heading">
              <div>
                <p className="eyebrow">THE BIG PICTURE</p>
                <h2>Overall progress</h2>
              </div>
              <span className="panel-icon"><Icon name="sparkle" /></span>
            </div>
            <div className="progress-summary">
              <ProgressRing value={dashboard.overallProgress} />
              <p>
                {dashboard.overallProgress === 100
                  ? "Every topic complete. That's incredible!"
                  : "Keep showing up. You’re closer than you think."}
              </p>
            </div>
          </section>

          <section className="dashboard-panel subjects-panel">
            <div className="panel-heading">
              <div>
                <p className="eyebrow">BY SUBJECT</p>
                <h2>Your progress</h2>
              </div>
              <Link to="/subjects" className="small-link" aria-label="View all subjects">
                <Icon name="arrow" />
              </Link>
            </div>
            <div className="subject-progress-list">
              {dashboard.subjectProgress.map((subject) => (
                <div className="subject-progress" key={subject.subjectId}>
                  <div className="subject-progress-copy">
                    <span className="subject-dot" style={{ backgroundColor: subject.color }} />
                    <span>{subject.subjectName}</span>
                    <strong>{subject.progress}%</strong>
                  </div>
                  <div className="progress-track">
                    <span style={{ width: `${subject.progress}%`, backgroundColor: subject.color }} />
                  </div>
                  <small>{subject.doneTopics} of {subject.totalTopics} topics complete</small>
                </div>
              ))}
            </div>
          </section>

          <section className={`dashboard-panel overdue-panel ${dashboard.overdueTopics.length ? "has-overdue" : ""}`}>
            <div className="overdue-title">
              <span className="overdue-icon"><Icon name={dashboard.overdueTopics.length ? "warning" : "check"} /></span>
              <div>
                <p className="eyebrow">{dashboard.overdueTopics.length ? "A GENTLE NUDGE" : "LOOKING GOOD"}</p>
                <h2>{dashboard.overdueTopics.length ? "Past due" : "All caught up"}</h2>
              </div>
            </div>
            {dashboard.overdueTopics.length ? (
              <>
                <p className="overdue-description">
                  {dashboard.overdueTopics.length} {dashboard.overdueTopics.length === 1 ? "topic needs" : "topics need"} a new spot in your plan.
                </p>
                <ul className="overdue-list">
                  {dashboard.overdueTopics.slice(0, 3).map((topic) => (
                    <li key={topic.id}>
                      <span className="subject-dot" style={{ backgroundColor: topic.subject?.color || "#2A7F8E" }} />
                      <span>{topic.name}</span>
                    </li>
                  ))}
                  {dashboard.overdueTopics.length > 3 && (
                    <li className="overdue-more">+{dashboard.overdueTopics.length - 3} more</li>
                  )}
                </ul>
              </>
            ) : (
              <p className="overdue-description">Nothing to catch up on. Keep that momentum going.</p>
            )}
            <button
              className="recalculate-button"
              disabled={refreshing}
              onClick={recalculatePlan}
              type="button"
            >
              {refreshing ? <Spinner /> : <Icon name="refresh" />}
              {refreshing ? "Updating plan…" : "Recalculate plan"}
            </button>
          </section>
        </aside>
      </div>
    </main>
  );
}
