import { useEffect, useMemo, useState } from "react";
import api from "../lib/api.js";
import Spinner from "../components/Spinner.jsx";

const difficultyOptions = ["Easy", "Medium", "Hard"];
const importanceOptions = ["Low", "Medium", "High"];

function getDateKey(date = new Date()) {
  return date.toISOString().slice(0, 10);
}

function shiftDate(dateKey, amount) {
  const date = new Date(`${dateKey}T00:00:00.000Z`);
  date.setUTCDate(date.getUTCDate() + amount);
  return getDateKey(date);
}

function mondayOf(dateKey) {
  const date = new Date(`${dateKey}T00:00:00.000Z`);
  return shiftDate(dateKey, -((date.getUTCDay() + 6) % 7));
}

function formatDate(dateKey, options) {
  return new Intl.DateTimeFormat("en", { timeZone: "UTC", ...options }).format(
    new Date(`${dateKey}T00:00:00.000Z`)
  );
}

function getErrorMessage(error, fallback) {
  return error.response?.data?.message || fallback;
}

function Icon({ name, className = "h-4 w-4" }) {
  const paths = {
    plus: <path d="M12 5v14m-7-7h14" />,
    edit: (
      <>
        <path d="m15 5 4 4M4 20l4.3-.9L19 8.4a2.1 2.1 0 0 0-3-3L5.3 16.1 4 20Z" />
      </>
    ),
    trash: (
      <>
        <path d="M4 7h16M10 11v6m4-6v6M6 7l1 13h10l1-13M9 7V4h6v3" />
      </>
    ),
    close: <path d="m6 6 12 12M18 6 6 18" />,
    left: <path d="m15 18-6-6 6-6" />,
    right: <path d="m9 18 6-6-6-6" />,
    check: <path d="m5 12 4 4L19 6" />,
    chevron: <path d="m6 9 6 6 6-6" />,
    calendar: (
      <>
        <path d="M7 3v3m10-3v3M4.5 9h15M6 5h12a1.5 1.5 0 0 1 1.5 1.5v12A1.5 1.5 0 0 1 18 20H6a1.5 1.5 0 0 1-1.5-1.5v-12A1.5 1.5 0 0 1 6 5Z" />
      </>
    ),
    clock: (
      <>
        <circle cx="12" cy="12" r="9" />
        <path d="M12 7v5l3 2" />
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

function IconButton({ label, onClick, children, disabled = false, danger = false }) {
  return (
    <button
      aria-label={label}
      className={`grid h-9 w-9 place-items-center rounded-lg border transition focus:outline-none focus-visible:ring-2 focus-visible:ring-teal focus-visible:ring-offset-1 disabled:opacity-50 ${
        danger
          ? "border-transparent text-slate-400 hover:border-rose-100 hover:bg-rose-50 hover:text-rose-600"
          : "border-transparent text-slate-400 hover:border-teal/15 hover:bg-teal/5 hover:text-teal"
      }`}
      disabled={disabled}
      onClick={onClick}
      type="button"
    >
      {children}
    </button>
  );
}

function Modal({ title, onClose, children }) {
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-navy/40 p-4 backdrop-blur-[2px]"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <section
        aria-label={title}
        aria-modal="true"
        className="my-auto w-full max-w-lg rounded-2xl bg-white p-6 shadow-2xl sm:p-8"
        role="dialog"
      >
        <div className="mb-6 flex items-start justify-between gap-4">
          <div>
            <h2 className="text-xl font-bold text-navy">{title}</h2>
          </div>
          <IconButton label="Close dialog" onClick={onClose}>
            <Icon name="close" />
          </IconButton>
        </div>
        {children}
      </section>
    </div>
  );
}

function FormError({ children }) {
  if (!children) return null;
  return (
    <div className="rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-3 text-sm text-rose-700" role="alert">
      {children}
    </div>
  );
}

function SubjectForm({ subject, onSave, onClose, saving }) {
  const [form, setForm] = useState({
    name: subject?.name || "",
    examDate: subject?.examDate ? getDateKey(new Date(subject.examDate)) : "",
    finishBy: subject?.finishBy ? getDateKey(new Date(subject.finishBy)) : "",
    color: subject?.color || "#2A7F8E",
  });
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState("");

  async function submit(event) {
    event.preventDefault();
    const nextErrors = {};
    if (!form.name.trim()) nextErrors.name = "Enter a subject name.";
    if (!form.finishBy) nextErrors.finishBy = "Choose a finish-by date.";
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length) return;

    try {
      await onSave({ ...form, name: form.name.trim(), examDate: form.examDate || null });
    } catch (error) {
      setErrors(error.response?.data?.errors || {});
      setFormError(getErrorMessage(error, "Could not save this subject."));
    }
  }

  const inputClass =
    "mt-1.5 w-full rounded-lg border border-slate-200 px-3.5 py-3 text-sm text-slate-800 outline-none transition focus:border-teal focus:ring-4 focus:ring-teal/10";

  return (
    <Modal title={subject ? "Edit subject" : "Add a subject"} onClose={onClose}>
      <form className="space-y-4" noValidate onSubmit={submit}>
        <FormError>{formError}</FormError>
        <div>
          <label className="text-sm font-semibold text-slate-700" htmlFor="subject-name">
            Subject name
          </label>
          <input
            autoFocus
            className={inputClass}
            id="subject-name"
            maxLength={100}
            onChange={(event) => {
              setForm((current) => ({ ...current, name: event.target.value }));
              setErrors((current) => ({ ...current, name: "" }));
            }}
            placeholder="e.g. Biology"
            value={form.name}
          />
          {errors.name && <p className="mt-1 text-sm text-rose-600">{errors.name}</p>}
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="text-sm font-semibold text-slate-700" htmlFor="subject-exam-date">
              Exam date
            </label>
            <input
              className={inputClass}
              id="subject-exam-date"
              onChange={(event) => setForm((current) => ({ ...current, examDate: event.target.value }))}
              type="date"
              value={form.examDate}
            />
            {errors.examDate && <p className="mt-1 text-sm text-rose-600">{errors.examDate}</p>}
          </div>
          <div>
            <label className="text-sm font-semibold text-slate-700" htmlFor="subject-finish-date">
              Finish by
            </label>
            <input
              className={inputClass}
              id="subject-finish-date"
              onChange={(event) => {
                setForm((current) => ({ ...current, finishBy: event.target.value }));
                setErrors((current) => ({ ...current, finishBy: "" }));
              }}
              type="date"
              value={form.finishBy}
            />
            {errors.finishBy && <p className="mt-1 text-sm text-rose-600">{errors.finishBy}</p>}
          </div>
        </div>
        <div className="flex items-center justify-between rounded-xl border border-slate-100 p-3.5">
          <div>
            <label className="block text-sm font-semibold text-slate-700" htmlFor="subject-color">
              Subject color
            </label>
            <p className="mt-1 text-xs text-slate-500">Used to identify topics in your timetable.</p>
          </div>
          <input
            aria-label="Subject color"
            className="h-10 w-14 cursor-pointer rounded-lg border-0 bg-transparent p-0.5"
            id="subject-color"
            onChange={(event) => setForm((current) => ({ ...current, color: event.target.value }))}
            type="color"
            value={form.color}
          />
        </div>
        <div className="flex justify-end gap-3 pt-2">
          <button className="rounded-lg px-4 py-2.5 text-sm font-semibold text-slate-600 hover:bg-slate-50" onClick={onClose} type="button">
            Cancel
          </button>
          <button
            className="rounded-lg bg-teal px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#236f7b] disabled:opacity-60"
            disabled={saving}
            type="submit"
          >
            {saving && <Spinner />}
            {saving ? "Saving..." : subject ? "Save subject" : "Add subject"}
          </button>
        </div>
      </form>
    </Modal>
  );
}

function TopicForm({ subject, onSave, onClose, saving, bulk = false }) {
  const [name, setName] = useState("");
  const [difficulty, setDifficulty] = useState("Medium");
  const [importance, setImportance] = useState("Medium");
  const [error, setError] = useState("");
  const [formError, setFormError] = useState("");

  async function submit(event) {
    event.preventDefault();
    if (bulk) {
      const names = name.split(/\r?\n/).map((topicName) => topicName.trim()).filter(Boolean);
      if (names.length === 0) {
        setError("Enter one or more topics, one per line.");
        return;
      }
      if (names.length > 500) {
        setError("Paste no more than 500 topics at a time.");
        return;
      }
      try {
        await onSave({ subject: subject._id, names });
      } catch (saveError) {
        setFormError(getErrorMessage(saveError, "Could not add these topics."));
      }
      return;
    }

    if (!name.trim()) {
      setError("Enter a topic name.");
      return;
    }
    try {
      await onSave({
        subject: subject._id,
        name: name.trim(),
        difficulty,
        importance,
      });
    } catch (saveError) {
      setFormError(getErrorMessage(saveError, "Could not add this topic."));
    }
  }

  const inputClass =
    "mt-1.5 w-full rounded-lg border border-slate-200 px-3.5 py-3 text-sm text-slate-800 outline-none transition focus:border-teal focus:ring-4 focus:ring-teal/10";

  return (
    <Modal title={bulk ? "Paste a list of topics" : "Add a topic"} onClose={onClose}>
      <form className="space-y-4" onSubmit={submit}>
        <p className="text-sm text-slate-500">
          Adding to <span className="font-semibold text-navy">{subject.name}</span>
        </p>
        <FormError>{formError}</FormError>
        <div>
          <label className="text-sm font-semibold text-slate-700" htmlFor="topic-name">
            {bulk ? "Topics (one per line)" : "Topic name"}
          </label>
          {bulk ? (
            <textarea
              autoFocus
              className={`${inputClass} min-h-40 resize-y`}
              id="topic-name"
              onChange={(event) => {
                setName(event.target.value);
                setError("");
              }}
              placeholder={"Cell structure\nPhotosynthesis\nGenetics"}
              value={name}
            />
          ) : (
            <input
              autoFocus
              className={inputClass}
              id="topic-name"
              maxLength={200}
              onChange={(event) => {
                setName(event.target.value);
                setError("");
              }}
              placeholder="e.g. Cell structure"
              value={name}
            />
          )}
          {error && <p className="mt-1 text-sm text-rose-600">{error}</p>}
        </div>
        {!bulk && (
          <div className="grid gap-4 sm:grid-cols-2">
            <label className="text-sm font-semibold text-slate-700">
              Difficulty
              <select className={inputClass} onChange={(event) => setDifficulty(event.target.value)} value={difficulty}>
                {difficultyOptions.map((option) => <option key={option}>{option}</option>)}
              </select>
            </label>
            <label className="text-sm font-semibold text-slate-700">
              Importance
              <select className={inputClass} onChange={(event) => setImportance(event.target.value)} value={importance}>
                {importanceOptions.map((option) => <option key={option}>{option}</option>)}
              </select>
            </label>
          </div>
        )}
        {bulk && <p className="text-xs text-slate-500">Each topic will start at Medium difficulty and Medium importance.</p>}
        <div className="flex justify-end gap-3 pt-2">
          <button className="rounded-lg px-4 py-2.5 text-sm font-semibold text-slate-600 hover:bg-slate-50" onClick={onClose} type="button">
            Cancel
          </button>
          <button
            className="rounded-lg bg-teal px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#236f7b] disabled:opacity-60"
            disabled={saving}
            type="submit"
          >
            {saving && <Spinner />}
            {saving ? "Adding..." : bulk ? "Add topics" : "Add topic"}
          </button>
        </div>
      </form>
    </Modal>
  );
}

function TopicRow({ topic, saving, onUpdate, onDelete }) {
  const [editing, setEditing] = useState(false);
  const [name, setName] = useState(topic.name);

  async function saveName() {
    if (await onUpdate(topic._id || topic.id, { name })) setEditing(false);
  }

  return (
    <tr className={`${topic.done ? "bg-slate-50/60" : "bg-white"} border-t border-slate-100`}>
      <td className="px-4 py-3.5">
        <div className="flex min-w-48 items-center gap-3">
          <input
            aria-label={`Mark ${topic.name} complete`}
            checked={topic.done}
            className="h-4 w-4 rounded border-slate-300 text-teal focus:ring-teal"
            disabled={saving}
            onChange={(event) => onUpdate(topic._id || topic.id, { done: event.target.checked })}
            type="checkbox"
          />
          {editing ? (
            <div className="flex min-w-0 flex-1 items-center gap-1">
              <input
                aria-label={`Edit ${topic.name}`}
                className="min-w-0 flex-1 rounded-md border border-teal/30 px-2 py-1 text-sm outline-none focus:ring-2 focus:ring-teal/15"
                maxLength={200}
                onChange={(event) => setName(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key === "Enter") void saveName();
                  if (event.key === "Escape") setEditing(false);
                }}
                value={name}
              />
              <IconButton disabled={saving} label="Save topic name" onClick={() => void saveName()}>
                <Icon name="check" />
              </IconButton>
              <IconButton label="Cancel topic name edit" onClick={() => setEditing(false)}>
                <Icon name="close" />
              </IconButton>
            </div>
          ) : (
            <span className={`text-sm font-medium ${topic.done ? "text-slate-400 line-through" : "text-slate-800"}`}>
              {topic.name}
            </span>
          )}
        </div>
      </td>
      <td className="px-3 py-3">
        <select
          aria-label={`Difficulty for ${topic.name}`}
          className="rounded-md border border-slate-200 bg-white px-2.5 py-2 text-xs font-medium text-slate-700 outline-none focus:border-teal"
          disabled={saving}
          onChange={(event) => onUpdate(topic._id || topic.id, { difficulty: event.target.value })}
          value={topic.difficulty}
        >
          {difficultyOptions.map((option) => <option key={option}>{option}</option>)}
        </select>
      </td>
      <td className="px-3 py-3">
        <select
          aria-label={`Importance for ${topic.name}`}
          className="rounded-md border border-slate-200 bg-white px-2.5 py-2 text-xs font-medium text-slate-700 outline-none focus:border-teal"
          disabled={saving}
          onChange={(event) => onUpdate(topic._id || topic.id, { importance: event.target.value })}
          value={topic.importance}
        >
          {importanceOptions.map((option) => <option key={option}>{option}</option>)}
        </select>
      </td>
      <td className="px-3 py-3">
        <span className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ${topic.done ? "bg-emerald-50 text-emerald-700" : "bg-amber-50 text-amber-700"}`}>
          {topic.done ? "Done" : "To do"}
        </span>
      </td>
      <td className="px-3 py-3 text-right">
        <div className="flex justify-end">
          {!editing && (
            <IconButton label={`Edit ${topic.name}`} onClick={() => {
              setName(topic.name);
              setEditing(true);
            }}>
              <Icon name="edit" />
            </IconButton>
          )}
          <IconButton danger label={`Delete ${topic.name}`} onClick={() => onDelete(topic)}>
            <Icon name="trash" />
          </IconButton>
        </div>
      </td>
    </tr>
  );
}

function ScheduleDay({ day, selected, onSelect, compact = false }) {
  if (!day) {
    return <p className="py-8 text-center text-sm text-slate-400">No schedule data for this day.</p>;
  }

  const isToday = day.date === getDateKey();
  return (
    <button
      aria-label={`Select ${formatDate(day.date, { weekday: "long", month: "long", day: "numeric" })}`}
      className={`flex w-full flex-col rounded-xl border p-3 text-left transition ${
        day.isRestDay
          ? "border-slate-200 bg-slate-100/80"
          : selected
            ? "border-teal/40 bg-teal/[0.035] ring-2 ring-teal/10"
            : "border-slate-100 bg-white hover:border-teal/25 hover:bg-slate-50/70"
      } ${compact ? "min-h-[180px]" : "min-h-[220px]"}`}
      onClick={onSelect}
      type="button"
    >
      <span className="flex w-full items-center justify-between gap-2">
        <span>
          <span className="block text-[11px] font-semibold uppercase tracking-wide text-slate-400">
            {formatDate(day.date, { weekday: "short" })}
          </span>
          <span className={`mt-0.5 block text-sm font-bold ${isToday ? "text-teal" : "text-navy"}`}>
            {formatDate(day.date, { month: "short", day: "numeric" })}
            {isToday && <span className="ml-1.5 text-[10px] font-bold uppercase">Today</span>}
          </span>
        </span>
        {day.isRestDay && <span className="rounded-full bg-slate-200 px-2 py-1 text-[10px] font-semibold text-slate-500">Rest</span>}
      </span>

      {day.isRevisionDay && (
        <div className="mt-3 rounded-md bg-[#e6f4f3] px-2 py-1.5 text-[10px] font-semibold text-teal">
          Revision day{day.revisionSubjects.length > 1 ? "s" : ""}
          {day.revisionSubjects.length > 0 && (
            <span className="block truncate font-medium text-teal/80">
              {day.revisionSubjects.map((subject) => subject.subjectName).join(", ")}
            </span>
          )}
        </div>
      )}

      <div className="mt-2 flex w-full flex-1 flex-col gap-1.5">
        {day.topics.map((topic) => {
          const color = topic.subject?.color || "#2A7F8E";
          return (
            <div
              className={`w-full rounded-md border-l-[3px] px-2 py-1.5 ${topic.done ? "opacity-55" : ""}`}
              key={topic.id}
              style={{ backgroundColor: `${color}14`, borderColor: color }}
            >
              <span className="block truncate text-[11px] font-semibold text-slate-700">{topic.name}</span>
              <span className="block truncate text-[10px] text-slate-500">{topic.subject?.name || "Subject"}</span>
            </div>
          );
        })}
        {!day.isRestDay && !day.isRevisionDay && day.topics.length === 0 && (
          <span className="mt-auto py-3 text-center text-[11px] text-slate-400">Nothing planned</span>
        )}
        {day.isRestDay && day.topics.length === 0 && (
          <span className="mt-auto py-3 text-center text-[11px] text-slate-400">Take a breather</span>
        )}
        {day.isRevisionDay && day.topics.length === 0 && (
          <span className="mt-auto py-2 text-center text-[11px] text-slate-400">Keep this day open</span>
        )}
      </div>
    </button>
  );
}

export default function SubjectsPage() {
  const today = getDateKey();
  const [subjects, setSubjects] = useState([]);
  const [topics, setTopics] = useState([]);
  const [selectedSubjectId, setSelectedSubjectId] = useState("");
  const [expandedSubjectId, setExpandedSubjectId] = useState("");
  const [plan, setPlan] = useState(null);
  const [weekStart, setWeekStart] = useState(() => mondayOf(today));
  const [selectedDate, setSelectedDate] = useState(today);
  const [view, setView] = useState("weekly");
  const [refreshKey, setRefreshKey] = useState(0);
  const [subjectsLoading, setSubjectsLoading] = useState(true);
  const [topicsLoading, setTopicsLoading] = useState(false);
  const [planLoading, setPlanLoading] = useState(true);
  const [recalculating, setRecalculating] = useState(false);
  const [savingSubject, setSavingSubject] = useState(false);
  const [savingTopic, setSavingTopic] = useState(false);
  const [savingTopicId, setSavingTopicId] = useState("");
  const [pageError, setPageError] = useState("");
  const [subjectDialog, setSubjectDialog] = useState(null);
  const [topicDialog, setTopicDialog] = useState(null);
  const [deleteDialog, setDeleteDialog] = useState(null);

  const weekDates = useMemo(
    () => Array.from({ length: 7 }, (_, index) => shiftDate(weekStart, index)),
    [weekStart]
  );
  const selectedSubject = subjects.find((subject) => subject._id === selectedSubjectId);
  const targetBySubject = new Map((plan?.targets || []).map((target) => [target.subjectId, target]));
  const weekTitle = `${formatDate(weekDates[0], { month: "short", day: "numeric" })} – ${formatDate(
    weekDates[6],
    { month: "short", day: "numeric", year: "numeric" }
  )}`;

  useEffect(() => {
    let active = true;
    setSubjectsLoading(true);
    api
      .get("/subjects")
      .then(({ data }) => {
        if (!active) return;
        const nextSubjects = data.subjects || [];
        setSubjects(nextSubjects);
        setSelectedSubjectId((current) =>
          nextSubjects.some((subject) => subject._id === current)
            ? current
            : nextSubjects[0]?._id || ""
        );
        setExpandedSubjectId((current) =>
          current && nextSubjects.some((subject) => subject._id === current)
            ? current
            : nextSubjects[0]?._id || ""
        );
      })
      .catch((error) => {
        if (active) setPageError(getErrorMessage(error, "Could not load subjects."));
      })
      .finally(() => {
        if (active) setSubjectsLoading(false);
      });

    return () => {
      active = false;
    };
  }, [refreshKey]);

  useEffect(() => {
    let active = true;
    if (!selectedSubjectId) {
      setTopics([]);
      setTopicsLoading(false);
      return undefined;
    }

    setTopicsLoading(true);
    api
      .get("/topics", { params: { subject: selectedSubjectId } })
      .then(({ data }) => {
        if (active) setTopics(data.topics || []);
      })
      .catch((error) => {
        if (active) setPageError(getErrorMessage(error, "Could not load topics."));
      })
      .finally(() => {
        if (active) setTopicsLoading(false);
      });

    return () => {
      active = false;
    };
  }, [selectedSubjectId, refreshKey]);

  useEffect(() => {
    let active = true;
    setPlanLoading(true);
    api
      .get("/plan", { params: { from: weekStart, to: weekDates[6] } })
      .then(({ data }) => {
        if (active) setPlan(data);
      })
      .catch((error) => {
        if (active) setPageError(getErrorMessage(error, "Could not load your timetable."));
      })
      .finally(() => {
        if (active) setPlanLoading(false);
      });

    return () => {
      active = false;
    };
  }, [weekStart, weekDates, refreshKey]);

  function refreshData() {
    setPageError("");
    setRefreshKey((current) => current + 1);
  }

  async function saveSubject(values) {
    setSavingSubject(true);
    try {
      if (subjectDialog.subject) {
        await api.put(`/subjects/${subjectDialog.subject._id}`, values);
      } else {
        const { data } = await api.post("/subjects", values);
        setSelectedSubjectId(data.subject._id);
        setExpandedSubjectId(data.subject._id);
      }
      setSubjectDialog(null);
      refreshData();
    } catch (error) {
      throw error;
    } finally {
      setSavingSubject(false);
    }
  }

  async function saveTopic(values) {
    setSavingTopic(true);
    try {
      if (topicDialog.bulk) {
        await api.post("/topics/bulk", values);
      } else {
        await api.post("/topics", values);
      }
      setTopicDialog(null);
      refreshData();
    } catch (error) {
      throw error;
    } finally {
      setSavingTopic(false);
    }
  }

  async function updateTopic(topicId, changes) {
    setSavingTopicId(topicId);
    setPageError("");
    try {
      await api.put(`/topics/${topicId}`, changes);
      refreshData();
      return true;
    } catch (error) {
      setPageError(getErrorMessage(error, "Could not update this topic."));
      return false;
    } finally {
      setSavingTopicId("");
    }
  }

  async function confirmDelete() {
    if (!deleteDialog) return;
    try {
      if (deleteDialog.kind === "subject") {
        await api.delete(`/subjects/${deleteDialog.item._id}`);
      } else {
        await api.delete(`/topics/${deleteDialog.item._id || deleteDialog.item.id}`);
      }
      setDeleteDialog(null);
      refreshData();
    } catch (error) {
      setPageError(getErrorMessage(error, "Could not delete this item."));
      setDeleteDialog(null);
    }
  }

  async function recalculatePlan() {
    setRecalculating(true);
    setPageError("");
    try {
      await api.post("/plan/recalculate");
      refreshData();
    } catch (error) {
      setPageError(getErrorMessage(error, "Could not recalculate your plan."));
    } finally {
      setRecalculating(false);
    }
  }

  function moveCalendar(direction) {
    if (view === "daily") {
      const nextDate = shiftDate(selectedDate, direction);
      setSelectedDate(nextDate);
      setWeekStart(mondayOf(nextDate));
      return;
    }
    const nextStart = shiftDate(weekStart, direction * 7);
    setWeekStart(nextStart);
    setSelectedDate(nextStart);
  }

  const daysByDate = new Map((plan?.days || []).map((day) => [day.date, day]));
  const selectedDay = daysByDate.get(selectedDate);

  return (
    <main className="min-h-[calc(100vh-72px)] bg-background px-4 py-8 text-navy sm:px-6 lg:px-8">
      <div className="mx-auto max-w-7xl">
        <div className="mb-7 flex flex-col justify-between gap-5 sm:flex-row sm:items-end">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.16em] text-teal">Your study space</p>
            <h1 className="mt-2 text-3xl font-bold tracking-tight text-navy sm:text-4xl">Subjects &amp; timetable</h1>
            <p className="mt-2 max-w-xl text-sm leading-6 text-slate-500">
              Organize your topics and give every study session a place in your week.
            </p>
          </div>
          <button
            className="inline-flex items-center justify-center gap-2 self-start rounded-lg bg-teal px-4 py-3 text-sm font-bold text-white shadow-sm transition hover:bg-[#236f7b] focus:outline-none focus-visible:ring-4 focus-visible:ring-teal/20 sm:self-auto"
            onClick={() => setSubjectDialog({ subject: null })}
            type="button"
          >
            <Icon name="plus" className="h-[18px] w-[18px]" />
            Add Subject
          </button>
        </div>

        {pageError && (
          <div className="mb-5 flex items-start justify-between gap-3 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700" role="alert">
            <span>{pageError}</span>
            <button aria-label="Dismiss error" className="font-bold" onClick={() => setPageError("")} type="button">×</button>
          </div>
        )}

        {plan?.warnings && (
          <div className="mb-5 flex items-start gap-3 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900" role="alert">
            <span className="mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-full bg-amber-200 text-xs font-bold">!</span>
            <div>
              <p className="font-semibold">Your plan needs a little more room</p>
              <p className="mt-0.5 text-amber-800">{plan.warnings.message} Try adjusting study hours or finish-by dates.</p>
            </div>
          </div>
        )}

        <div className="grid items-start gap-6 xl:grid-cols-[minmax(280px,0.82fr)_minmax(0,1.55fr)]">
          <section aria-labelledby="subjects-heading" className="rounded-2xl border border-slate-100 bg-white p-5 shadow-sm sm:p-6">
            <div className="mb-4 flex items-center justify-between gap-3">
              <div>
                <h2 className="text-lg font-bold text-navy" id="subjects-heading">Your subjects</h2>
                <p className="mt-1 text-xs text-slate-500">{subjects.length} {subjects.length === 1 ? "subject" : "subjects"}</p>
              </div>
              <button
                aria-label="Add subject"
                className="grid h-9 w-9 place-items-center rounded-lg border border-teal/15 bg-teal/5 text-teal hover:bg-teal/10"
                onClick={() => setSubjectDialog({ subject: null })}
                type="button"
              >
                <Icon name="plus" />
              </button>
            </div>

            {subjectsLoading ? (
              <div className="space-y-3" role="status">
                <div className="h-24 animate-pulse rounded-xl bg-slate-100" />
                <div className="h-24 animate-pulse rounded-xl bg-slate-100" />
                <span className="sr-only">Loading subjects...</span>
              </div>
            ) : subjects.length === 0 ? (
              <div className="rounded-xl border border-dashed border-slate-200 px-5 py-9 text-center">
                <div className="mx-auto grid h-11 w-11 place-items-center rounded-full bg-teal/10 text-teal">
                  <Icon name="calendar" className="h-5 w-5" />
                </div>
                <p className="mt-3 text-sm font-semibold text-navy">Start with a subject</p>
                <p className="mt-1 text-xs leading-5 text-slate-500">Add your first subject to build a study plan.</p>
                <button className="mt-4 text-sm font-bold text-teal hover:underline" onClick={() => setSubjectDialog({ subject: null })} type="button">
                  + Add Subject
                </button>
              </div>
            ) : (
              <div className="space-y-3">
                {subjects.map((subject) => {
                  const id = subject._id;
                  const expanded = expandedSubjectId === id;
                  const selected = selectedSubjectId === id;
                  const target = targetBySubject.get(id);
                  return (
                    <article
                      className={`overflow-hidden rounded-xl border transition ${
                        selected ? "border-teal/30 bg-[#fbfefe] shadow-[0_3px_14px_-10px_rgba(42,127,142,0.5)]" : "border-slate-100 bg-white"
                      }`}
                      key={id}
                    >
                      <div className="flex items-start gap-3 p-3.5">
                        <span className="mt-1 h-3 w-3 shrink-0 rounded-full" style={{ backgroundColor: subject.color }} />
                        <button
                          aria-expanded={expanded}
                          className="min-w-0 flex-1 text-left"
                          onClick={() => {
                            setSelectedSubjectId(id);
                            setExpandedSubjectId(expanded ? "" : id);
                          }}
                          type="button"
                        >
                          <span className="block truncate text-sm font-bold text-navy">{subject.name}</span>
                          <span className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-slate-500">
                            <span>{subject.topicCount || 0} {(subject.topicCount || 0) === 1 ? "topic" : "topics"}</span>
                            <span className="inline-flex items-center gap-1">
                              <Icon name="calendar" className="h-3 w-3" />
                              {subject.examDate ? `Exam ${formatDate(getDateKey(new Date(subject.examDate)), { month: "short", day: "numeric" })}` : "No exam date"}
                            </span>
                          </span>
                        </button>
                        <div className="flex shrink-0 -mr-1 -mt-1">
                          <IconButton label={`Edit ${subject.name}`} onClick={() => setSubjectDialog({ subject })}>
                            <Icon name="edit" className="h-3.5 w-3.5" />
                          </IconButton>
                          <IconButton danger label={`Delete ${subject.name}`} onClick={() => setDeleteDialog({ kind: "subject", item: subject })}>
                            <Icon name="trash" className="h-3.5 w-3.5" />
                          </IconButton>
                          <button
                            aria-label={expanded ? `Collapse ${subject.name}` : `Expand ${subject.name}`}
                            className="grid h-9 w-7 place-items-center text-slate-400"
                            onClick={() => setExpandedSubjectId(expanded ? "" : id)}
                            type="button"
                          >
                            <Icon name="chevron" className={`h-4 w-4 transition ${expanded ? "rotate-180" : ""}`} />
                          </button>
                        </div>
                      </div>
                      {expanded && (
                        <div className="border-t border-slate-100 px-4 py-3">
                          <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-400">Daily target</p>
                          <p className="mt-1 text-xs font-medium leading-5 text-slate-600">
                            {target?.target || `${subject.topicsLeft || 0} topics left — add topics to calculate your target.`}
                          </p>
                          {subject.finishBy && (
                            <p className="mt-1 text-[11px] text-slate-400">
                              Finish by {formatDate(getDateKey(new Date(subject.finishBy)), { month: "long", day: "numeric", year: "numeric" })}
                            </p>
                          )}
                        </div>
                      )}
                    </article>
                  );
                })}
              </div>
            )}
          </section>

          <section aria-labelledby="topics-heading" className="min-w-0 rounded-2xl border border-slate-100 bg-white p-5 shadow-sm sm:p-6">
            <div className="mb-5 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
              <div className="min-w-0">
                <p className="text-xs font-semibold uppercase tracking-wide text-teal">Topic library</p>
                <h2 className="mt-1 truncate text-xl font-bold text-navy" id="topics-heading">
                  {selectedSubject?.name || "Topics"}
                </h2>
                <p className="mt-1 text-xs text-slate-500">
                  {topics.length} {topics.length === 1 ? "topic" : "topics"} · Select a row to update its details.
                </p>
              </div>
              {selectedSubject && (
                <div className="flex flex-wrap gap-2">
                  <button
                    className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-600 transition hover:border-teal/30 hover:bg-teal/5 hover:text-teal"
                    onClick={() => setTopicDialog({ bulk: true })}
                    type="button"
                  >
                    <Icon name="plus" className="h-3.5 w-3.5" />
                    Paste list
                  </button>
                  <button
                    className="inline-flex items-center gap-1.5 rounded-lg bg-teal px-3 py-2 text-xs font-semibold text-white transition hover:bg-[#236f7b]"
                    onClick={() => setTopicDialog({ bulk: false })}
                    type="button"
                  >
                    <Icon name="plus" className="h-3.5 w-3.5" />
                    Add topic
                  </button>
                </div>
              )}
            </div>

            {!selectedSubject ? (
              <div className="rounded-xl border border-dashed border-slate-200 px-5 py-12 text-center text-sm text-slate-500">
                Add or select a subject to manage its topics.
              </div>
            ) : topicsLoading ? (
              <div className="space-y-3 py-2" role="status">
                <div className="h-11 animate-pulse rounded-lg bg-slate-100" />
                <div className="h-11 animate-pulse rounded-lg bg-slate-100" />
                <span className="sr-only">Loading topics...</span>
              </div>
            ) : topics.length === 0 ? (
              <div className="rounded-xl border border-dashed border-slate-200 px-5 py-10 text-center">
                <p className="text-sm font-semibold text-navy">No topics yet</p>
                <p className="mt-1 text-xs text-slate-500">Add a topic or paste your syllabus list to get started.</p>
                <button className="mt-4 text-sm font-bold text-teal hover:underline" onClick={() => setTopicDialog({ bulk: false })} type="button">
                  + Add topic
                </button>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full min-w-[690px] border-collapse text-left">
                  <thead>
                    <tr className="text-[10px] font-bold uppercase tracking-[0.12em] text-slate-400">
                      <th className="px-4 pb-3">Topic</th>
                      <th className="px-3 pb-3">Difficulty</th>
                      <th className="px-3 pb-3">Importance</th>
                      <th className="px-3 pb-3">Status</th>
                      <th className="px-3 pb-3 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {topics.map((topic) => (
                      <TopicRow
                        key={topic._id || topic.id}
                        onDelete={(item) => setDeleteDialog({ kind: "topic", item })}
                        onUpdate={updateTopic}
                        saving={savingTopicId === (topic._id || topic.id)}
                        topic={topic}
                      />
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </div>

        <section aria-labelledby="timetable-heading" className="mt-6 rounded-2xl border border-slate-100 bg-white p-5 shadow-sm sm:p-6">
          <div className="mb-5 flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wide text-teal">Your week at a glance</p>
              <h2 className="mt-1 text-xl font-bold text-navy" id="timetable-heading">Timetable</h2>
            </div>
            <div className="flex flex-wrap items-center gap-3">
              <div aria-label="Timetable view" className="flex rounded-lg bg-slate-100 p-1" role="group">
                {["daily", "weekly"].map((item) => (
                  <button
                    aria-pressed={view === item}
                    className={`rounded-md px-3.5 py-2 text-xs font-semibold capitalize transition ${
                      view === item ? "bg-white text-navy shadow-sm" : "text-slate-500 hover:text-navy"
                    }`}
                    key={item}
                    onClick={() => setView(item)}
                    type="button"
                  >
                    {item}
                  </button>
                ))}
              </div>
              <div className="flex items-center gap-1 rounded-lg border border-slate-200 p-1">
                <IconButton label={view === "daily" ? "Previous day" : "Previous week"} onClick={() => moveCalendar(-1)}>
                  <Icon name="left" className="h-4 w-4" />
                </IconButton>
                <span className="min-w-[142px] px-2 text-center text-xs font-semibold text-slate-600">
                  {view === "daily"
                    ? formatDate(selectedDate, { weekday: "short", month: "short", day: "numeric", year: "numeric" })
                    : weekTitle}
                </span>
                <IconButton label={view === "daily" ? "Next day" : "Next week"} onClick={() => moveCalendar(1)}>
                  <Icon name="right" className="h-4 w-4" />
                </IconButton>
              </div>
              <button
                className="inline-flex items-center gap-2 rounded-lg border border-teal/20 bg-teal/[0.04] px-3.5 py-2.5 text-xs font-bold text-teal transition hover:bg-teal/10 disabled:opacity-60"
                disabled={recalculating}
                onClick={recalculatePlan}
                type="button"
              >
                <Icon name="calendar" className="h-4 w-4" />
                {recalculating && <Spinner />}
                {recalculating ? "Recalculating..." : "Recalculate Plan"}
              </button>
            </div>
          </div>

          <div className="mb-3 flex flex-wrap items-center gap-x-4 gap-y-2 text-[11px] text-slate-500">
            <span className="inline-flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-sm bg-teal" /> Study topic</span>
            <span className="inline-flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-sm bg-[#e6f4f3]" /> Revision day</span>
            <span className="inline-flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-sm bg-slate-200" /> Rest day</span>
          </div>

          {planLoading ? (
            <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4 xl:grid-cols-7" role="status">
              {Array.from({ length: view === "daily" ? 1 : 7 }, (_, index) => (
                <div className="h-48 animate-pulse rounded-xl bg-slate-100" key={index} />
              ))}
              <span className="sr-only">Loading timetable...</span>
            </div>
          ) : view === "daily" ? (
            <div className="mx-auto max-w-xl">
              <ScheduleDay
                day={selectedDay}
                onSelect={() => {}}
                selected
              />
            </div>
          ) : (
            <div className="overflow-x-auto pb-2">
              <div className="grid min-w-[950px] grid-cols-7 gap-2">
                {weekDates.map((date) => (
                  <ScheduleDay
                    day={daysByDate.get(date)}
                    key={date}
                    onSelect={() => setSelectedDate(date)}
                    selected={selectedDate === date}
                    compact
                  />
                ))}
              </div>
            </div>
          )}
          {!planLoading && plan?.days?.every((day) => day.topics.length === 0) && subjects.length > 0 && (
            <p className="mt-3 text-center text-xs text-slate-400">No topics are scheduled in this date range yet.</p>
          )}
        </section>
      </div>

      {subjectDialog && (
        <SubjectForm
          key={subjectDialog.subject?._id || "new-subject"}
          onClose={() => setSubjectDialog(null)}
          onSave={saveSubject}
          saving={savingSubject}
          subject={subjectDialog.subject}
        />
      )}
      {topicDialog && selectedSubject && (
        <TopicForm
          bulk={topicDialog.bulk}
          onClose={() => setTopicDialog(null)}
          onSave={saveTopic}
          saving={savingTopic}
          subject={selectedSubject}
        />
      )}
      {deleteDialog && (
        <Modal
          title={deleteDialog.kind === "subject" ? "Delete subject?" : "Delete topic?"}
          onClose={() => setDeleteDialog(null)}
        >
          <p className="text-sm leading-6 text-slate-600">
            {deleteDialog.kind === "subject"
              ? `Delete ${deleteDialog.item.name} and all of its topics? This cannot be undone.`
              : `Delete “${deleteDialog.item.name}”? This cannot be undone.`}
          </p>
          <div className="mt-6 flex justify-end gap-3">
            <button className="rounded-lg px-4 py-2.5 text-sm font-semibold text-slate-600 hover:bg-slate-50" onClick={() => setDeleteDialog(null)} type="button">
              Keep it
            </button>
            <button className="rounded-lg bg-rose-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-rose-700" onClick={confirmDelete} type="button">
              Delete
            </button>
          </div>
        </Modal>
      )}
    </main>
  );
}
