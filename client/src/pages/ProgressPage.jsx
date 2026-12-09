import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import api from "../lib/api.js";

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
    flame: (
      <>
        <path d="M12 22c4.2 0 7-2.9 7-6.7 0-2.4-1.1-4.4-3.6-6.8-.1 2.1-1.2 3.2-2.4 3.7.2-4.3-1.6-7.3-5-9.2.4 4.1-1.1 5.8-2.7 7.8C4 12.5 3 14.2 3 16c0 3.4 2.6 6 6.2 6" />
        <path d="M10 18c0-1.4.8-2.4 2.2-3.4.2 1.1.8 1.6 1.5 2.1.7.5 1.1 1.1 1.1 1.8a2.4 2.4 0 0 1-4.8-.5Z" />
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

function getErrorMessage(error, fallback) {
  return error.response?.data?.message || fallback;
}

function getCalendar(today) {
  const year = today.getUTCFullYear();
  const month = today.getUTCMonth();
  const firstDay = new Date(Date.UTC(year, month, 1));
  const firstWeekday = (firstDay.getUTCDay() + 6) % 7;
  const daysInMonth = new Date(Date.UTC(year, month + 1, 0)).getUTCDate();
  const cellCount = Math.ceil((firstWeekday + daysInMonth) / 7) * 7;
  const cells = Array.from({ length: cellCount }, (_, index) => {
    const day = index - firstWeekday + 1;
    if (day < 1 || day > daysInMonth) return null;
    return `${year}-${String(month + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
  });
  return {
    label: new Intl.DateTimeFormat("en", {
      timeZone: "UTC",
      month: "long",
      year: "numeric",
    }).format(firstDay),
    todayKey: `${year}-${String(month + 1).padStart(2, "0")}-${String(today.getUTCDate()).padStart(2, "0")}`,
    cells,
  };
}

function StatCard({ icon, label, value, detail, tone }) {
  return (
    <article className={`progress-stat progress-stat-${tone}`}>
      <div className="progress-stat-icon"><Icon name={icon} /></div>
      <div className="progress-stat-copy">
        <p>{label}</p>
        <strong>{value}</strong>
        <span>{detail}</span>
      </div>
    </article>
  );
}

function WeeklyTooltip({ active, payload, label }) {
  if (!active || !payload?.length) return null;
  return (
    <div className="weekly-tooltip">
      <strong>{label}</strong>
      <span>{payload[0].value} {payload[0].value === 1 ? "topic" : "topics"} completed</span>
    </div>
  );
}

export default function ProgressPage() {
  const [progress, setProgress] = useState(null);
  const [loading, setLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState("");

  async function loadProgress() {
    setLoading(true);
    setErrorMessage("");
    try {
      const { data } = await api.get("/progress");
      setProgress(data);
    } catch (error) {
      setErrorMessage(getErrorMessage(error, "Couldn't load your progress."));
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadProgress();
  }, []);

  const calendar = useMemo(() => getCalendar(new Date()), []);
  const studiedDaySet = useMemo(() => new Set(progress?.studiedDays || []), [progress]);
  const hasWeeklyCounts = progress?.weeklyCounts.some((week) => week.count > 0);

  if (loading) {
    return (
      <main className="progress-shell">
        <div className="progress-loading" aria-label="Loading progress">
          <span /><span /><span /><span />
        </div>
      </main>
    );
  }

  if (!progress) {
    return (
      <main className="progress-shell">
        <div className="progress-error" role="alert">
          <p>{errorMessage || "Couldn't load your progress."}</p>
          <button className="progress-retry" onClick={loadProgress} type="button">Try again</button>
        </div>
      </main>
    );
  }

  return (
    <main className="progress-shell">
      <header className="progress-heading">
        <div>
          <p className="progress-kicker">YOUR JOURNEY, AT A GLANCE</p>
          <h1>Look how far you’ve come<span>.</span></h1>
          <p className="progress-subtitle">Every focused moment is adding up. Here’s your progress so far.</p>
        </div>
        <div className="progress-heading-icon" aria-hidden="true"><Icon name="target" /></div>
      </header>

      {errorMessage && (
        <div className="progress-notice" role="alert">
          <span>{errorMessage}</span>
          <button onClick={() => setErrorMessage("")} type="button" aria-label="Dismiss message">×</button>
        </div>
      )}

      {progress.subjectCompletion.length === 0 && progress.totalDone === 0 && (
        <section className="progress-empty-banner">
          <span><Icon name="book" /></span>
          <div>
            <strong>Your progress story starts with a subject.</strong>
            <p>Add subjects and topics, then check them off as you study.</p>
          </div>
          <Link to="/subjects">Add subjects <Icon name="arrow" /></Link>
        </section>
      )}

      <section className="progress-stats" aria-label="Progress summary">
        <StatCard
          icon="check"
          label="TOPICS COMPLETED"
          value={progress.totalDone}
          detail="little wins, adding up"
          tone="mint"
        />
        <StatCard
          icon="flame"
          label="CURRENT STREAK"
          value={`${progress.streak} ${progress.streak === 1 ? "day" : "days"}`}
          detail={progress.streak ? "keep the momentum going" : "complete a topic to begin"}
          tone="peach"
        />
        <StatCard
          icon="target"
          label="SYLLABUS DONE"
          value={`${progress.overallPercent}%`}
          detail="across all your subjects"
          tone="lavender"
        />
        <StatCard
          icon="warning"
          label="WEAK TOPICS"
          value={progress.weakTopics.length}
          detail="hard topics still to master"
          tone="gold"
        />
      </section>

      <div className="progress-main-grid">
        <section className="progress-panel subject-progress-panel">
          <div className="progress-panel-heading">
            <div>
              <p className="progress-kicker">THE BIG PICTURE</p>
              <h2>Subject completion</h2>
            </div>
            <span className="progress-panel-icon"><Icon name="book" /></span>
          </div>
          {progress.subjectCompletion.length ? (
            <div className="progress-subject-list">
              {progress.subjectCompletion.map((subject) => (
                <div className="progress-subject-row" key={subject.id}>
                  <div className="progress-subject-copy">
                    <span className="progress-subject-dot" style={{ backgroundColor: subject.color }} />
                    <strong>{subject.name}</strong>
                    <span>{subject.percent}%</span>
                  </div>
                  <div className="progress-subject-track">
                    <span style={{ width: `${subject.percent}%`, backgroundColor: subject.color }} />
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="progress-panel-empty">
              <span><Icon name="book" /></span>
              <strong>No subjects to track yet</strong>
              <Link to="/subjects">Add your first subject <Icon name="arrow" /></Link>
            </div>
          )}
        </section>

        <section className="progress-panel weekly-panel">
          <div className="progress-panel-heading">
            <div>
              <p className="progress-kicker">CONSISTENCY CHECK</p>
              <h2>Weekly study rhythm</h2>
            </div>
            <span className="progress-panel-icon weekly-icon"><Icon name="calendar" /></span>
          </div>
          {hasWeeklyCounts ? (
            <>
              <div className="weekly-chart">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={progress.weeklyCounts} margin={{ top: 10, right: 2, left: -20, bottom: 0 }}>
                    <CartesianGrid vertical={false} stroke="#edf1ef" strokeDasharray="3 4" />
                    <XAxis
                      axisLine={false}
                      tickLine={false}
                      dataKey="label"
                      tick={{ fill: "#82918d", fontSize: 10 }}
                      dy={7}
                    />
                    <YAxis
                      allowDecimals={false}
                      axisLine={false}
                      tickLine={false}
                      tick={{ fill: "#9aa7a3", fontSize: 10 }}
                    />
                    <Tooltip content={<WeeklyTooltip />} cursor={{ fill: "#eef6f2" }} />
                    <Bar dataKey="count" fill="#4a9c83" radius={[5, 5, 0, 0]} maxBarSize={32} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
              <p className="weekly-chart-note">Topics completed per week · last 6 weeks</p>
            </>
          ) : (
            <div className="progress-chart-empty">
              <div className="weekly-empty-bars"><i /><i /><i /><i /><i /><i /></div>
              <strong>Your weekly rhythm will show up here.</strong>
              <span>Complete a topic to start building your history.</span>
            </div>
          )}
        </section>

        <section className="progress-panel weak-topics-panel">
          <div className="progress-panel-heading">
            <div>
              <p className="progress-kicker">A LITTLE EXTRA PRACTICE</p>
              <h2>Topics to strengthen</h2>
            </div>
            <span className="progress-panel-icon weak-icon"><Icon name="warning" /></span>
          </div>
          {progress.weakTopics.length ? (
            <div className="weak-topics-list">
              {progress.weakTopics.map((topic) => (
                <article className="weak-topic-row" key={topic.id}>
                  <span className="weak-topic-symbol"><Icon name="book" /></span>
                  <div className="weak-topic-copy">
                    <strong>{topic.name}</strong>
                    <div className="weak-topic-meta">
                      <span
                        className="weak-subject-tag"
                        style={{
                          "--subject-color": topic.subject?.color || "#2A7F8E",
                        }}
                      >
                        {topic.subject?.name || "Subject"}
                      </span>
                      <span className="weak-hard-badge">Hard</span>
                    </div>
                  </div>
                  {topic.subject?.id ? (
                    <Link
                      className="study-now-link"
                      to={`/revision?subject=${encodeURIComponent(topic.subject.id)}`}
                    >
                      Study now <Icon name="arrow" />
                    </Link>
                  ) : (
                    <Link className="study-now-link" to="/revision">Study now <Icon name="arrow" /></Link>
                  )}
                </article>
              ))}
            </div>
          ) : (
            <div className="progress-panel-empty weak-empty">
              <span><Icon name="check" /></span>
              <strong>{progress.subjectCompletion.length ? "No hard topics waiting" : "Nothing to strengthen yet"}</strong>
              <p>{progress.subjectCompletion.length ? "You’ve handled the tough ones. Keep it up!" : "Add a few topics and we’ll help you keep track."}</p>
            </div>
          )}
        </section>

        <section className="progress-panel calendar-panel">
          <div className="progress-panel-heading">
            <div>
              <p className="progress-kicker">SHOWING UP MATTERS</p>
              <h2>{calendar.label}</h2>
            </div>
            <span className="progress-panel-icon calendar-icon"><Icon name="calendar" /></span>
          </div>
          <div className="streak-calendar" role="grid" aria-label={`Study activity for ${calendar.label}`}>
            {["M", "T", "W", "T", "F", "S", "S"].map((day, index) => (
              <span className="calendar-weekday" key={`${day}-${index}`} role="columnheader">{day}</span>
            ))}
            {calendar.cells.map((date, index) => (
              date ? (
                <span
                  aria-label={`${date}${studiedDaySet.has(date) ? ", studied" : ""}`}
                  className={`calendar-day ${studiedDaySet.has(date) ? "calendar-day-studied" : ""} ${date === calendar.todayKey ? "calendar-day-today" : ""}`}
                  key={date}
                  role="gridcell"
                  title={studiedDaySet.has(date) ? "Studied" : undefined}
                >
                  {Number(date.slice(-2))}
                </span>
              ) : (
                <span aria-hidden="true" className="calendar-day calendar-day-empty" key={`empty-${index}`} />
              )
            ))}
          </div>
          <div className="calendar-legend">
            <span><i /> Studied</span>
            <span><i /> No study logged</span>
          </div>
          {progress.studiedDays.length === 0 && (
            <p className="calendar-empty-hint">Your completed study days will be highlighted here.</p>
          )}
        </section>
      </div>
    </main>
  );
}
