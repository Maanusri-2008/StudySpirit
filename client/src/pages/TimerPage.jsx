import { useEffect, useRef, useState } from "react";

const STORAGE_KEY = "studysprint-pomodoro";
const SETTINGS_KEY = "studysprint-pomodoro-settings";
const TASK_KEY = "studysprint-pomodoro-task";
const DURATIONS = {
  focus: 25 * 60,
  shortBreak: 5 * 60,
  longBreak: 15 * 60,
};
const PHASES = [
  { id: "focus", label: "Focus", detail: "Time to concentrate" },
  { id: "shortBreak", label: "Short break", detail: "Take a breather" },
  { id: "longBreak", label: "Long break", detail: "You’ve earned a longer rest" },
];

function getNextPhase(timer, completed = false, durationSettings = DURATIONS) {
  if (timer.mode !== "focus") {
    return {
      ...timer,
      mode: "focus",
      secondsRemaining: durationSettings.focus,
      endsAt: null,
      notice: "Break over. Ready for another focus session?",
    };
  }

  const completedSessions = timer.completedSessions + (completed ? 1 : 0);
  const mode = completed && completedSessions % 4 === 0 ? "longBreak" : "shortBreak";
  return {
    ...timer,
    mode,
    completedSessions,
    secondsRemaining: durationSettings[mode],
    endsAt: null,
    notice: completed
      ? mode === "longBreak"
        ? "Four focus sessions done. Enjoy a longer break!"
        : "Focus session complete. Take a short break."
      : "Focus session skipped. Take a short break or jump back in.",
  };
}

function loadTimer() {
  const freshTimer = {
    mode: "focus",
    completedSessions: 0,
    secondsRemaining: DURATIONS.focus,
    endsAt: null,
    notice: "",
  };

  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY));
    if (
      !saved ||
      !Object.hasOwn(DURATIONS, saved.mode) ||
      !Number.isInteger(saved.completedSessions) ||
      saved.completedSessions < 0 ||
      !Number.isInteger(saved.secondsRemaining) ||
      saved.secondsRemaining < 1 ||
      saved.secondsRemaining > 60 * 60 ||
      (saved.endsAt !== null && (!Number.isFinite(saved.endsAt) || saved.endsAt < 0))
    ) {
      return freshTimer;
    }

    const timer = {
      mode: saved.mode,
      completedSessions: saved.completedSessions,
      secondsRemaining: saved.endsAt
        ? Math.max(0, Math.ceil((saved.endsAt - Date.now()) / 1000))
        : saved.secondsRemaining,
      endsAt: saved.endsAt,
      notice: "",
    };
    if (timer.endsAt && timer.secondsRemaining === 0) {
      return getNextPhase(timer, true);
    }
    return timer;
  } catch {
    return freshTimer;
  }
}

function formatTime(seconds) {
  const minutes = Math.floor(seconds / 60);
  const remainingSeconds = seconds % 60;
  return `${String(minutes).padStart(2, "0")}:${String(remainingSeconds).padStart(2, "0")}`;
}

function loadSettings() {
  try {
    const saved = JSON.parse(localStorage.getItem(SETTINGS_KEY));
    if (
      saved &&
      [saved.focus, saved.shortBreak, saved.longBreak].every(
        (value) => Number.isInteger(value) && value >= 1 && value <= 90
      )
    ) {
      return {
        focus: saved.focus,
        shortBreak: saved.shortBreak,
        longBreak: saved.longBreak,
      };
    }
  } catch {
    // Timer settings are optional.
  }
  return { focus: 25, shortBreak: 5, longBreak: 15 };
}

function loadTask() {
  try {
    return localStorage.getItem(TASK_KEY) || "";
  } catch {
    return "";
  }
}

export default function TimerPage() {
  const [timer, setTimer] = useState(loadTimer);
  const [durations, setDurations] = useState(loadSettings);
  const [task, setTask] = useState(loadTask);
  const [storageError, setStorageError] = useState(false);
  const isRunning = timer.endsAt !== null;
  const duration = durations[timer.mode] * 60;
  const progress = (timer.secondsRemaining / duration) * 100;
  const currentCycleSession = timer.mode === "longBreak" ? 4 : timer.completedSessions % 4;
  const originalTitle = useRef(document.title);

  useEffect(() => {
    try {
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({
          mode: timer.mode,
          completedSessions: timer.completedSessions,
          secondsRemaining: timer.secondsRemaining,
          endsAt: timer.endsAt,
        })
      );
    } catch {
      setStorageError(true);
    }
  }, [timer]);

  useEffect(() => {
    try {
      localStorage.setItem(SETTINGS_KEY, JSON.stringify(durations));
    } catch {
      setStorageError(true);
    }
  }, [durations]);

  useEffect(() => {
    try {
      localStorage.setItem(TASK_KEY, task);
    } catch {
      setStorageError(true);
    }
  }, [task]);

  useEffect(() => {
    if (!timer.endsAt) return undefined;

    const endsAt = timer.endsAt;
    const interval = window.setInterval(() => {
      const secondsRemaining = Math.ceil((endsAt - Date.now()) / 1000);
      setTimer((current) => {
        if (current.endsAt !== endsAt) return current;
        if (secondsRemaining <= 0) {
          return getNextPhase(current, true, {
            focus: durations.focus * 60,
            shortBreak: durations.shortBreak * 60,
            longBreak: durations.longBreak * 60,
          });
        }
        return secondsRemaining === current.secondsRemaining
          ? current
          : { ...current, secondsRemaining };
      });
    }, 200);

    return () => window.clearInterval(interval);
  }, [timer.endsAt, durations]);

  useEffect(() => () => {
    document.title = originalTitle.current;
  }, []);

  useEffect(() => {
    document.title = `${formatTime(timer.secondsRemaining)} · ${PHASES.find((phase) => phase.id === timer.mode).label} | StudySprint`;
  }, [timer.mode, timer.secondsRemaining]);

  function startTimer() {
    setTimer((current) => ({
      ...current,
      endsAt: Date.now() + current.secondsRemaining * 1000,
      notice: "",
    }));
  }

  function pauseTimer() {
    setTimer((current) => ({
      ...current,
      secondsRemaining: Math.max(1, Math.ceil((current.endsAt - Date.now()) / 1000)),
      endsAt: null,
      notice: "Timer paused.",
    }));
  }

  function resetTimer() {
    setTimer((current) => ({
      ...current,
      secondsRemaining: duration,
      endsAt: null,
      notice: "Timer reset.",
    }));
  }

  function selectPhase(mode) {
    setTimer((current) => ({
      ...current,
      mode,
      secondsRemaining: durations[mode] * 60,
      endsAt: null,
      notice: "",
    }));
  }

  function updateDuration(mode, value) {
    const nextValue = Math.max(1, Math.min(90, Number(value) || 1));
    setDurations((current) => ({ ...current, [mode]: nextValue }));
    if (timer.mode === mode && !isRunning) {
      setTimer((current) => ({
        ...current,
        secondsRemaining: nextValue * 60,
        endsAt: null,
        notice: "",
      }));
    }
  }

  return (
    <main className="timer-shell">
      <header className="timer-heading">
        <div>
          <p className="timer-kicker">MAKE TIME FOR WHAT MATTERS</p>
          <h1>Study with <span>focus.</span></h1>
          <p className="timer-subtitle">One task at a time. Take breaks, then come back refreshed.</p>
        </div>
        <div className="timer-heading-mark" aria-hidden="true">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
            <circle cx="12" cy="13" r="8" />
            <path d="M12 9v4l2.5 1.5M9 2h6m-3 0v3m6.5 1.5 1.5-1.5" />
          </svg>
        </div>
      </header>

      {storageError && (
        <p className="timer-storage-warning" role="status">
          Your browser couldn’t save the timer. It will still run while this page is open.
        </p>
      )}

      <section className={`timer-card timer-card-${timer.mode}`} aria-label="Pomodoro study timer">
        <label className="timer-task-label" htmlFor="timer-task">
          What are you working on?
        </label>
        <input
          className="timer-task-input"
          id="timer-task"
          maxLength="120"
          onChange={(event) => setTask(event.target.value)}
          placeholder="e.g. Review chapter 4"
          value={task}
        />
        <div className="timer-phase-tabs" role="group" aria-label="Timer phase">
          {PHASES.map((phase) => (
            <button
              aria-pressed={timer.mode === phase.id}
              className={timer.mode === phase.id ? "timer-phase-active" : ""}
              key={phase.id}
              onClick={() => selectPhase(phase.id)}
              type="button"
            >
              {phase.label}
            </button>
          ))}
        </div>

        <div className="timer-face-wrap">
          <svg className="timer-ring" viewBox="0 0 240 240" aria-hidden="true">
            <circle className="timer-ring-track" cx="120" cy="120" r="108" />
            <circle
              className="timer-ring-progress"
              cx="120"
              cy="120"
              r="108"
              strokeDasharray={2 * Math.PI * 108}
              strokeDashoffset={(2 * Math.PI * 108 * (100 - progress)) / 100}
            />
          </svg>
          <div className="timer-face">
            <span className="timer-phase-label">{PHASES.find((phase) => phase.id === timer.mode).detail}</span>
            <span className="timer-clock" role="timer" aria-label={`${Math.floor(timer.secondsRemaining / 60)} minutes ${timer.secondsRemaining % 60} seconds remaining`}>
              {formatTime(timer.secondsRemaining)}
            </span>
            <span className="timer-phase-duration">{isRunning ? "STAY IN THE FLOW" : "READY WHEN YOU ARE"}</span>
          </div>
        </div>

        <div className="timer-controls">
          <button className="timer-reset-button" onClick={resetTimer} type="button" aria-label="Reset timer">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M3 12a9 9 0 1 0 2.64-6.36L3 8m0-5v5h5" />
            </svg>
          </button>
          <button className="timer-start-button" onClick={isRunning ? pauseTimer : startTimer} type="button">
            {isRunning ? (
              <>
                <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M7 5h4v14H7zm6 0h4v14h-4z" /></svg>
                Pause
              </>
            ) : (
              <>
                <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="m8 5 11 7-11 7z" /></svg>
                Start focus
              </>
            )}
          </button>
          <button
            className="timer-reset-button"
            onClick={() => setTimer((current) => getNextPhase(current, false, {
              focus: durations.focus * 60,
              shortBreak: durations.shortBreak * 60,
              longBreak: durations.longBreak * 60,
            }))}
            type="button"
            aria-label="Skip to next phase"
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="m5 5 10 7-10 7zM19 5v14" />
            </svg>
          </button>
        </div>
        <p className="timer-announcement" aria-live="polite">{timer.notice}</p>
      </section>

      <section className="timer-cycle-card" aria-label="Pomodoro cycle progress">
        <div>
          <p className="timer-cycle-kicker">YOUR POMODORO CYCLE</p>
          <h2>{timer.completedSessions} focus {timer.completedSessions === 1 ? "session" : "sessions"} completed</h2>
          <p>After four focus sessions, take a longer break.</p>
        </div>
        <div className="timer-cycle-dots" aria-label={`${currentCycleSession} of 4 focus sessions completed in this cycle`}>
          {[0, 1, 2, 3].map((session) => (
            <span
              className={session < currentCycleSession ? "timer-cycle-dot-complete" : ""}
              key={session}
            />
          ))}
        </div>
      </section>

      <section className="timer-settings-card" aria-label="Timer duration settings">
        <div>
          <p className="timer-cycle-kicker">MAKE IT YOURS</p>
          <h2>Session lengths</h2>
        </div>
        <div className="timer-duration-settings">
          {[
            ["focus", "Focus"],
            ["shortBreak", "Short break"],
            ["longBreak", "Long break"],
          ].map(([mode, label]) => (
            <label key={mode}>
              <span>{label}</span>
              <div>
                <input
                  aria-label={`${label} duration in minutes`}
                  max="90"
                  min="1"
                  onChange={(event) => updateDuration(mode, event.target.value)}
                  type="number"
                  value={durations[mode]}
                />
                <small>min</small>
              </div>
            </label>
          ))}
        </div>
      </section>
    </main>
  );
}
