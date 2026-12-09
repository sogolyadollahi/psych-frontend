"use client";
import { useState, type FormEvent } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import Link from "next/link";
import { AuthGuard } from "@/components/auth-guard";
import { AppSidebar } from "@/components/app-sidebar";
import { useAuth } from "@/components/auth-provider";
import { api } from "@/lib/api";
import type { Workout } from "@/lib/contracts";

function todayLocal() {
  const now = new Date();
  return new Date(now.getTime() - now.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
}
type Draft = { muscle_group: string; duration_minutes: string; workout_date: string; calories_burned: string };

export default function WorkoutsPage() {
  const { user } = useAuth();
  const client = useQueryClient();
  const [muscleGroup, setMuscleGroup] = useState("");
  const [duration, setDuration] = useState("45");
  const [date, setDate] = useState(todayLocal);
  const [calories, setCalories] = useState("");
  const [error, setError] = useState("");
  const [editingId, setEditingId] = useState<number | null>(null);
  const [draft, setDraft] = useState<Draft | null>(null);
  const [editError, setEditError] = useState("");

  const query = useQuery({ queryKey: ["workouts"], queryFn: () => api.get<Workout[]>("/workouts"), enabled: Boolean(user) });
  const refresh = async () => {
    await client.invalidateQueries({ queryKey: ["workouts"] });
    await client.invalidateQueries({ queryKey: ["statistics"] });
    await client.invalidateQueries({ queryKey: ["dashboard"] });
  };
  const create = useMutation({
    mutationFn: () => api.post<Workout>("/workouts", { muscle_group: muscleGroup.trim(), duration_minutes: Number(duration), workout_date: date, calories_burned: calories.trim() ? Number(calories) : null }),
    onSuccess: async () => { setMuscleGroup(""); setDuration("45"); setCalories(""); setError(""); await refresh(); },
    onError: (e) => setError(e instanceof Error ? e.message : "Could not save workout."),
  });
  const update = useMutation({
    mutationFn: ({ id, values }: { id: number; values: Draft }) => {
      const payload: Record<string, string | number> = { muscle_group: values.muscle_group.trim(), duration_minutes: Number(values.duration_minutes), workout_date: values.workout_date };
      if (values.calories_burned.trim()) payload.calories_burned = Number(values.calories_burned);
      return api.patch<Workout>("/workouts/" + id, payload);
    },
    onSuccess: async () => { setEditingId(null); setDraft(null); setEditError(""); await refresh(); },
    onError: (e) => setEditError(e instanceof Error ? e.message : "Could not update workout."),
  });
  const remove = useMutation({ mutationFn: (id: number) => api.delete<void>("/workouts/" + id), onSuccess: refresh });
  const workouts = query.data ?? [];
  const totalMinutes = workouts.reduce((sum, item) => sum + item.duration_minutes, 0);

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setError("");
    if (!muscleGroup.trim()) return setError("Enter a workout or muscle group.");
    if (!Number.isInteger(Number(duration)) || Number(duration) < 1 || Number(duration) >= 1440) return setError("Duration must be a whole number between 1 and 1439.");
    if (calories.trim() && (!Number.isInteger(Number(calories)) || Number(calories) < 0)) return setError("Calories must be a non-negative whole number.");
    create.mutate();
  }
  function beginEdit(item: Workout) {
    setEditingId(item.id);
    setDraft({ muscle_group: item.muscle_group, duration_minutes: String(item.duration_minutes), workout_date: item.workout_date, calories_burned: item.calories_burned == null ? "" : String(item.calories_burned) });
    setEditError("");
  }
  function submitEdit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!draft || editingId === null) return;
    if (!draft.muscle_group.trim()) return setEditError("Workout name is required.");
    if (!Number.isInteger(Number(draft.duration_minutes)) || Number(draft.duration_minutes) < 1 || Number(draft.duration_minutes) > 1440) return setEditError("Duration must be a whole number between 1 and 1440.");
    if (draft.calories_burned.trim() && (!Number.isInteger(Number(draft.calories_burned)) || Number(draft.calories_burned) < 0)) return setEditError("Calories must be a non-negative whole number.");
    update.mutate({ id: editingId, values: draft });
  }

  return <AuthGuard><main className="app-shell"><AppSidebar /><section className="main-panel">
    <header className="topbar"><div className="breadcrumbs"><Link href="/">Workspace</Link><span className="crumb-slash">/</span><strong>Workouts</strong></div><div className="today-label">{new Date().toLocaleDateString(undefined, { weekday: "short", month: "short", day: "numeric" })}</div></header>
    <div className="dashboard-content">
      <section className="welcome-row"><div><p className="eyebrow"><span className="status-dot" /> TRAINING LOG</p><h1>Workouts</h1><p className="subheading">Record, edit, and review training sessions.</p></div><Link className="secondary-button workout-back-link" href="/">Back to overview</Link></section>
      <section className="stats-grid workout-stats"><article className="stat-card"><p className="stat-label">Recorded sessions</p><div className="stat-value-row"><strong>{workouts.length}</strong><span>total</span></div></article><article className="stat-card"><p className="stat-label">Total workout time</p><div className="stat-value-row"><strong>{totalMinutes.toLocaleString()}</strong><span>minutes</span></div></article></section>
      <section className="workout-layout">
        <article className="panel"><div className="panel-heading"><div><h2>Log a workout</h2><p>Save a completed training session</p></div></div>
          <form className="workout-form" onSubmit={submit}>
            <label htmlFor="workout-group">Workout / muscle group</label><input id="workout-group" value={muscleGroup} onChange={(e) => setMuscleGroup(e.target.value)} placeholder="e.g. Upper body, Legs, Push day" maxLength={100} required />
            <div className="workout-form-row"><div><label htmlFor="workout-duration">Duration (minutes)</label><input id="workout-duration" type="number" min="1" max="1439" value={duration} onChange={(e) => setDuration(e.target.value)} required /></div><div><label htmlFor="workout-date">Workout date</label><input id="workout-date" type="date" value={date} onChange={(e) => setDate(e.target.value)} required /></div></div>
            <label htmlFor="workout-calories">Calories burned (optional)</label><input id="workout-calories" type="number" min="0" step="1" value={calories} onChange={(e) => setCalories(e.target.value)} placeholder="Leave blank if unknown" />
            {error && <p className="auth-error" role="alert">{error}</p>}<button className="primary-button workout-submit" type="submit" disabled={create.isPending}>{create.isPending ? "Saving…" : "Save workout"}</button>
          </form>
        </article>
        <article className="panel workout-history"><div className="panel-heading"><div><h2>Workout history</h2><p>Your saved sessions</p></div><button className="text-button" type="button" onClick={() => void query.refetch()}>Refresh ↻</button></div>
          {query.isLoading && <p className="muted-text" role="status">Loading workout history…</p>}
          {query.isError && <div className="query-error" role="alert"><p className="auth-error">Could not load workouts.</p><button className="text-button" type="button" onClick={() => void query.refetch()}>Try again</button></div>}
          {query.isSuccess && workouts.length === 0 && <p className="muted-text">No workouts recorded yet. Add your first session using the form.</p>}
          {workouts.map((item) => <div className="workout-record" key={item.id}>
            <div className="workout-record-main"><strong>{item.muscle_group}</strong><span>{new Date(item.workout_date + "T12:00:00").toLocaleDateString(undefined, { year: "numeric", month: "short", day: "numeric" })}</span></div>
            <div className="workout-record-meta"><span>{item.duration_minutes} min</span><span>{item.calories_burned === null ? "Calories not set" : item.calories_burned + " kcal"}</span></div>
            <div className="record-actions"><button className="text-button" type="button" onClick={() => editingId === item.id ? (setEditingId(null), setDraft(null)) : beginEdit(item)}>{editingId === item.id ? "Cancel" : "Edit"}</button><button className="workout-delete" type="button" aria-label={"Delete " + item.muscle_group + " workout"} disabled={remove.isPending} onClick={() => { if (window.confirm("Delete this workout record?")) remove.mutate(item.id); }}>Delete</button></div>
            {editingId === item.id && draft && <form className="workout-form inline-edit-form" onSubmit={submitEdit}>
              <label htmlFor={"edit-workout-group-" + item.id}>Workout / muscle group</label><input id={"edit-workout-group-" + item.id} value={draft.muscle_group} onChange={(e) => setDraft({ ...draft, muscle_group: e.target.value })} maxLength={100} required />
              <div className="workout-form-row"><div><label htmlFor={"edit-workout-duration-" + item.id}>Duration (minutes)</label><input id={"edit-workout-duration-" + item.id} type="number" min="1" max="1440" value={draft.duration_minutes} onChange={(e) => setDraft({ ...draft, duration_minutes: e.target.value })} required /></div><div><label htmlFor={"edit-workout-date-" + item.id}>Date</label><input id={"edit-workout-date-" + item.id} type="date" value={draft.workout_date} onChange={(e) => setDraft({ ...draft, workout_date: e.target.value })} required /></div></div>
              <label htmlFor={"edit-workout-calories-" + item.id}>Calories burned</label><input id={"edit-workout-calories-" + item.id} type="number" min="0" step="1" value={draft.calories_burned} onChange={(e) => setDraft({ ...draft, calories_burned: e.target.value })} placeholder="Blank keeps current value" />
              <p className="muted-text">The current API does not support clearing an existing calorie value.</p>
              {editError && <p className="auth-error" role="alert">{editError}</p>}<button className="primary-button workout-submit" type="submit" disabled={update.isPending}>{update.isPending ? "Updating…" : "Save changes"}</button>
            </form>}
          </div>)}
          {remove.isError && <p className="auth-error" role="alert">Could not delete workout. Please try again.</p>}
        </article>
      </section>
    </div>
  </section></main></AuthGuard>;
}
