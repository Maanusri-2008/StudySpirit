import { useEffect, useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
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
    check: <path d="m5 12 4 4L19 6" />,
    clock: (
      <>
        <circle cx="12" cy="12" r="9" />
        <path d="M12 7v5l3 2" />
      </>
    ),
    sparkles: (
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

function formatTime(minutes) {
  if (minutes < 60) return `${minutes} min`;
  const hours = Math.floor(minutes / 60);
  const remainingMinutes = minutes % 60;
  return remainingMinutes ? `${hours}h ${remainingMinutes}m` : `${hours}h`;
}

function formatDate(value) {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  return new Intl.DateTimeFormat("en", {
    timeZone: "UTC",
    month: "short",
    day: "numeric",
  }).format(date);
}

function getErrorMessage(error, fallback) {
  return error.response?.data?.message || fallback;
}

function RevisionTopic({ topic, onToggle, disabled }) {
  return (
    <article className={`revision-topic ${topic.done ? "revision-topic-done" : ""}`}>
      <button
        aria-label={`${topic.done ? "Mark incomplete" : "Mark complete"}: ${topic.name}`}
        aria-pressed={topic.done}
        className="revision-checkbox"
        disabled={disabled}
        onClick={() => onToggle(topic)}
        type="button"
      >
        {topic.done && <Icon name="check" />}
      </button>
      <div className="revision-topic-copy">
        <h3>{topic.name}</h3>
        <div className="revision-topic-meta">
          <span className={`importance-badge importance-${topic.importance.toLowerCase()}`}>
            {topic.importance} priority
          </span>
          <span className="revision-duration"><Icon name="clock" />{topic.estimatedMinutes} min</span>
        </div>
      </div>
      <span className={`revision-difficulty difficulty-${topic.difficulty.toLowerCase()}`}>
        {topic.difficulty}
      </span>
    </article>
  );
}

export default function RevisionPage() {
  const [searchParams] = useSearchParams();
  const preselectedSubject = searchParams.get("subject") || "";
  const [subjects, setSubjects] = useState([]);
  const [selectedSubject, setSelectedSubject] = useState(preselectedSubject);
  const [hours, setHours] = useState("");
  const [result, setResult] = useState(null);
  const [generatedHours, setGeneratedHours] = useState(null);
  const [loadingSubjects, setLoadingSubjects] = useState(true);
  const [generating, setGenerating] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [fieldError, setFieldError] = useState("");
  const [pendingTopics, setPendingTopics] = useState(() => new Set());

  useEffect(() => {
    let active = true;
    api
      .get("/subjects")
      .then(({ data }) => {
        if (active) {
          setSubjects(data.subjects);
          if (
            preselectedSubject &&
            !data.subjects.some((subject) => String(subject._id) === preselectedSubject)
          ) {
            setSelectedSubject("");
          }
        }
      })
      .catch((error) => {
        if (active) setErrorMessage(getErrorMessage(error, "Couldn't load your subjects."));
      })
      .finally(() => {
        if (active) setLoadingSubjects(false);
      });
    return () => {
      active = false;
    };
  }, [preselectedSubject]);

  const completedMinutes = useMemo(
    () => result?.topics.reduce(
      (total, topic) => total + (topic.done ? topic.estimatedMinutes : 0),
      0
    ) || 0,
    [result]
  );
  const timeBudget = generatedHours === null ? 0 : generatedHours * 60;
  const timeRemaining = Math.max(0, timeBudget - completedMinutes);
  const remainingPercent = timeBudget ? Math.min(100, (timeRemaining / timeBudget) * 100) : 0;
  const activeSubject = subjects.find((subject) => String(subject._id) === selectedSubject);

  async function generateList(event) {
    event.preventDefault();
    const parsedHours = Number(hours);
    if (!selectedSubject) {
      setFieldError("Choose a subject to revise.");
      return;
    }
    if (!Number.isFinite(parsedHours) || parsedHours < 0.5 || parsedHours > 24) {
      setFieldError("Enter between 0.5 and 24 hours.");
      return;
    }

    setFieldError("");
    setErrorMessage("");
    setGenerating(true);
    try {
      const { data } = await api.get("/revision", {
        params: { subject: selectedSubject, hours: parsedHours },
      });
      setResult(data);
      setGeneratedHours(parsedHours);
    } catch (error) {
      setErrorMessage(getErrorMessage(error, "Couldn't create your revision list."));
    } finally {
      setGenerating(false);
    }
  }

  function resetResult() {
    setResult(null);
    setGeneratedHours(null);
  }

  async function toggleTopic(topic) {
    if (pendingTopics.has(topic.id)) return;
    const nextDone = !topic.done;
    setPendingTopics((current) => new Set(current).add(topic.id));
    setResult((current) => ({
      ...current,
      topics: current.topics.map((item) =>
        item.id === topic.id ? { ...item, done: nextDone } : item
      ),
    }));

    try {
      await api.patch(`/topics/${topic.id}/toggle`, { done: nextDone });
    } catch (error) {
      setResult((current) => ({
        ...current,
        topics: current.topics.map((item) =>
          item.id === topic.id ? { ...item, done: topic.done } : item
        ),
      }));
      setErrorMessage(getErrorMessage(error, "Couldn't update that topic. Please try again."));
    } finally {
      setPendingTopics((current) => {
        const next = new Set(current);
        next.delete(topic.id);
        return next;
      });
    }
  }

  return (
    <main className="revision-shell">
      <header className="revision-heading">
        <div>
          <p className="revision-kicker">FOCUSED STUDY, YOUR WAY</p>
          <h1>Revision mode<span>.</span></h1>
          <p className="revision-subtitle">
            Pick a subject and your available time. We’ll make every minute count.
          </p>
        </div>
        <div className="revision-heading-art" aria-hidden="true">
          <Icon name="target" />
          <span><Icon name="sparkles" /></span>
        </div>
      </header>

      {errorMessage && (
        <div className="revision-alert" role="alert">
          <span>{errorMessage}</span>
          <button onClick={() => setErrorMessage("")} type="button" aria-label="Dismiss message">×</button>
        </div>
      )}

      <section className="revision-setup">
        <div className="revision-setup-title">
          <div className="revision-step-icon"><Icon name="sparkles" /></div>
          <div>
            <p className="revision-kicker">BUILD YOUR SESSION</p>
            <h2>How much time do you have?</h2>
          </div>
        </div>
        <form className="revision-form" noValidate onSubmit={generateList}>
          <div className="revision-field">
            <label htmlFor="revision-subject">Subject</label>
            <select
              id="revision-subject"
              onChange={(event) => {
                setSelectedSubject(event.target.value);
                setFieldError("");
                resetResult();
              }}
              value={selectedSubject}
            >
              <option value="">{loadingSubjects ? "Loading subjects…" : "Choose a subject"}</option>
              {subjects.map((subject) => (
                <option key={subject._id} value={subject._id}>
                  {subject.name}{subject.examDate ? ` · exam ${formatDate(subject.examDate)}` : ""}
                </option>
              ))}
            </select>
          </div>
          <div className="revision-field revision-hours-field">
            <label htmlFor="revision-hours">Hours left before exam</label>
            <div className="revision-hours-input">
              <input
                id="revision-hours"
                max="24"
                min="0.5"
                onChange={(event) => {
                  setHours(event.target.value);
                  setFieldError("");
                  resetResult();
                }}
                placeholder="e.g. 2"
                step="0.5"
                type="number"
                value={hours}
              />
              <span>hours</span>
            </div>
          </div>
          <button
            className="revision-generate-button"
            disabled={generating || loadingSubjects || subjects.length === 0}
            type="submit"
          >
            {generating ? <Spinner /> : <Icon name="sparkles" />}
            {generating ? "Building your list…" : "Generate revision list"}
          </button>
        </form>
        {fieldError && <p className="revision-field-error" role="alert">{fieldError}</p>}
        {!loadingSubjects && subjects.length === 0 && (
          <p className="revision-no-subjects">
            Add a subject before starting a revision session. <Link to="/subjects">Go to subjects <Icon name="arrow" /></Link>
          </p>
        )}
      </section>

      {!result ? (
        <section className="revision-before-state">
          <div className="revision-before-icon"><Icon name="book" /></div>
          <h2>Your next focused session starts here.</h2>
          <p>Choose a subject and set your time above. We’ll prioritize the important topics and fit in what you can cover.</p>
        </section>
      ) : result.totalUnfinished === 0 ? (
        <section className="revision-complete-state">
          <div className="revision-complete-icon"><Icon name="check" /></div>
          <p className="revision-kicker">SUBJECT COMPLETE</p>
          <h2>You’ve finished everything in {activeSubject?.name || "this subject"}.</h2>
          <p>Take a well-earned breather or choose another subject for your next session.</p>
        </section>
      ) : (
        <section className="revision-results">
          <div className="revision-results-heading">
            <div>
              <p className="revision-kicker">{activeSubject?.name || "YOUR SUBJECT"}</p>
              <h2>Your revision list</h2>
              <p className="revision-summary">
                <strong>{result.fitCount}</strong> of <strong>{result.totalUnfinished}</strong> topics fit in{" "}
                <strong>{formatTime(generatedHours * 60)}</strong>
              </p>
            </div>
            {result.totalMinutes > 0 && (
              <div className="revision-total-pill"><Icon name="clock" /> {formatTime(result.totalMinutes)} of study</div>
            )}
          </div>

          <section className="time-remaining-card" aria-label="Time remaining">
            <div className="time-remaining-copy">
              <div>
                <p className="revision-kicker">TIME REMAINING</p>
                <strong>{formatTime(timeRemaining)}</strong>
              </div>
              <span>{formatTime(timeBudget)} session</span>
            </div>
            <div
              className="time-remaining-track"
              role="progressbar"
              aria-label="Study time remaining"
              aria-valuemin="0"
              aria-valuemax={timeBudget}
              aria-valuenow={timeRemaining}
            >
              <span style={{ width: `${remainingPercent}%` }} />
            </div>
            <p className="time-remaining-hint">
              {timeRemaining === 0
                ? "Session complete. Great work!"
                : "Tick off a topic to keep track of your remaining study time."}
            </p>
          </section>

          {result.topics.length ? (
            <div className="revision-topic-list">
              {result.topics.map((topic, index) => (
                <div className="revision-topic-wrap" key={topic.id}>
                  <span className="revision-topic-index">{String(index + 1).padStart(2, "0")}</span>
                  <RevisionTopic
                    topic={topic}
                    onToggle={toggleTopic}
                    disabled={pendingTopics.has(topic.id)}
                  />
                </div>
              ))}
            </div>
          ) : (
            <div className="revision-no-fit">
              <p>No topics fit in that time. Try adding a little more time to your session.</p>
            </div>
          )}
        </section>
      )}
    </main>
  );
}
