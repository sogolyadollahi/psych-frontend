"use client";
import { useState, type FormEvent } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { AuthGuard } from "@/components/auth-guard";
import { useAuth } from "@/components/auth-provider";
import { AppSidebar } from "@/components/app-sidebar";
import { api } from "@/lib/api";
import type { ProgressRecord } from "@/lib/contracts";

type Analytics = { start_date: string; end_date: string; weight_change_kg: number | null; body_fat_change_percentage: number | null; chest_change_cm: number | null; waist_change_cm: number | null; arm_change_cm: number | null; thigh_change_cm: number | null };
type Draft = { progress_date: string; weight_kg: string; body_fat_percentage: string; chest_cm: string; waist_cm: string; arm_cm: string; thigh_cm: string };
const fields = [
  ["weight_kg", "Weight (kg)", 0.1, 500], ["body_fat_percentage", "Body fat (%)", 0, 100],
  ["chest_cm", "Chest (cm)", 0.1, 300], ["waist_cm", "Waist (cm)", 0.1, 300],
  ["arm_cm", "Arm (cm)", 0.1, 200], ["thigh_cm", "Thigh (cm)", 0.1, 200],
] as const;
function localDate() { const now = new Date(); return [now.getFullYear(), String(now.getMonth() + 1).padStart(2, "0"), String(now.getDate()).padStart(2, "0")].join("-"); }
const metric = (value: number | null, unit: string) => value === null ? "—" : (value > 0 ? "+" : "") + Number(value.toFixed(1)) + " " + unit;

export default function ProgressPage() {
  const { user } = useAuth();
  const client = useQueryClient();
  const [date, setDate] = useState(localDate);
  const [weight, setWeight] = useState(""); const [bodyFat, setBodyFat] = useState("");
  const [chest, setChest] = useState(""); const [waist, setWaist] = useState("");
  const [arm, setArm] = useState(""); const [thigh, setThigh] = useState("");
  const [error, setError] = useState("");
  const [editingId, setEditingId] = useState<number | null>(null);
  const [draft, setDraft] = useState<Draft | null>(null);
  const [editError, setEditError] = useState("");

  const recordsQuery = useQuery({ queryKey: ["progress"], queryFn: () => api.get<ProgressRecord[]>("/progress"), enabled: Boolean(user) });
  const analyticsQuery = useQuery({ queryKey: ["progress", "analytics"], queryFn: () => api.get<Analytics>("/progress/analytics"), enabled: Boolean(user) });
  const refresh = async () => { await client.invalidateQueries({ queryKey: ["progress"] }); await client.invalidateQueries({ queryKey: ["statistics"] }); await client.invalidateQueries({ queryKey: ["dashboard"] }); };
  const create = useMutation({
    mutationFn: () => api.post<ProgressRecord>("/progress", { progress_date: date, weight_kg: weight === "" ? null : Number(weight), body_fat_percentage: bodyFat === "" ? null : Number(bodyFat), chest_cm: chest === "" ? null : Number(chest), waist_cm: waist === "" ? null : Number(waist), arm_cm: arm === "" ? null : Number(arm), thigh_cm: thigh === "" ? null : Number(thigh) }),
    onSuccess: async () => { setWeight(""); setBodyFat(""); setChest(""); setWaist(""); setArm(""); setThigh(""); setError(""); await refresh(); },
    onError: (e) => setError(e instanceof Error ? e.message : "Could not save progress."),
  });
  const update = useMutation({
    mutationFn: ({ id, values }: { id: number; values: Draft }) => {
      const payload: Record<string, string | number> = { progress_date: values.progress_date };
      for (const [key] of fields) if (values[key].trim() !== "") payload[key] = Number(values[key]);
      return api.patch<ProgressRecord>("/progress/" + id, payload);
    },
    onSuccess: async () => { setEditingId(null); setDraft(null); setEditError(""); await refresh(); },
    onError: (e) => setEditError(e instanceof Error ? e.message : "Could not update progress record."),
  });
  const remove = useMutation({ mutationFn: (id: number) => api.delete<void>("/progress/" + id), onSuccess: refresh, onError: (e) => setError(e instanceof Error ? e.message : "Could not delete record.") });

  function validate(values: string[]) {
    if (values.every((value) => value.trim() === "")) return "Enter at least one measurement.";
    for (let i = 0; i < values.length; i++) {
      if (values[i].trim() === "") continue;
      const number = Number(values[i]); const min = i === 1 ? 0 : 0.0001; const max = [500, 100, 300, 300, 200, 200][i];
      if (!Number.isFinite(number) || number < min || number > max) return "Check the measurement values and allowed ranges.";
    }
    return "";
  }
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setError("");
    const message = validate([weight, bodyFat, chest, waist, arm, thigh]);
    if (message) return setError(message);
    create.mutate();
  }
  function beginEdit(record: ProgressRecord) {
    setEditingId(record.id);
    setDraft({ progress_date: record.progress_date, weight_kg: record.weight_kg == null ? "" : String(record.weight_kg), body_fat_percentage: record.body_fat_percentage == null ? "" : String(record.body_fat_percentage), chest_cm: record.chest_cm == null ? "" : String(record.chest_cm), waist_cm: record.waist_cm == null ? "" : String(record.waist_cm), arm_cm: record.arm_cm == null ? "" : String(record.arm_cm), thigh_cm: record.thigh_cm == null ? "" : String(record.thigh_cm) });
    setEditError("");
  }
  function submitEdit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); if (!draft || editingId === null) return;
    const message = validate(fields.map(([key]) => draft[key]));
    if (message) return setEditError(message);
    update.mutate({ id: editingId, values: draft });
  }
  const records = [...(recordsQuery.data ?? [])].sort((a, b) => b.progress_date.localeCompare(a.progress_date));
  const latest = records[0];

  return <AuthGuard><main className="app-shell"><AppSidebar /><section className="main-panel">
    <header className="topbar"><div className="breadcrumbs"><span>Workspace</span><span className="crumb-slash">/</span><strong>Progress</strong></div><div className="today-label">{new Date().toLocaleDateString(undefined, { weekday: "short", month: "short", day: "numeric" })}</div></header>
    <div className="dashboard-content">
      <section className="welcome-row"><div><p className="eyebrow"><span className="status-dot" /> MEASUREMENTS & TRENDS</p><h1>Progress</h1><p className="subheading">Record, edit, and compare body measurements.</p></div><div className="page-summary"><strong>{records.length}</strong><span>saved records</span></div></section>
      {error && <p className="auth-error" role="alert">{error}</p>}
      <section className="progress-metrics">
        <article className="stat-card"><p className="stat-label">Weight change</p><div className="stat-value-row"><strong>{metric(analyticsQuery.data?.weight_change_kg ?? null, "kg")}</strong></div></article>
        <article className="stat-card"><p className="stat-label">Body fat change</p><div className="stat-value-row"><strong>{metric(analyticsQuery.data?.body_fat_change_percentage ?? null, "pp")}</strong></div></article>
        <article className="stat-card"><p className="stat-label">Waist change</p><div className="stat-value-row"><strong>{metric(analyticsQuery.data?.waist_change_cm ?? null, "cm")}</strong></div></article>
        <article className="stat-card"><p className="stat-label">Latest recorded weight</p><div className="stat-value-row"><strong>{latest?.weight_kg == null ? "—" : latest.weight_kg}</strong><span>{latest?.weight_kg == null ? "" : "kg"}</span></div></article>
      </section>
      {analyticsQuery.isLoading && <p className="muted-text" role="status">Loading progress analytics…</p>}
      {analyticsQuery.isError && <p className="muted-text" role="status">Progress analytics are currently unavailable. Your records can still be managed below.</p>}
      <section className="progress-layout">
        <article className="panel"><div className="panel-heading"><div><h2>Record measurements</h2><p>At least one measurement is required</p></div></div>
          <form className="workout-form" onSubmit={submit}>
            <label htmlFor="progress-date">Record date</label><input id="progress-date" type="date" value={date} onChange={(e) => setDate(e.target.value)} required />
            <div className="measurement-grid">
              <div><label htmlFor="progress-weight">Weight (kg)</label><input id="progress-weight" type="number" min="0.1" max="500" step="0.1" value={weight} onChange={(e) => setWeight(e.target.value)} /></div>
              <div><label htmlFor="progress-fat">Body fat (%)</label><input id="progress-fat" type="number" min="0" max="100" step="0.1" value={bodyFat} onChange={(e) => setBodyFat(e.target.value)} /></div>
              <div><label htmlFor="progress-chest">Chest (cm)</label><input id="progress-chest" type="number" min="0.1" max="300" step="0.1" value={chest} onChange={(e) => setChest(e.target.value)} /></div>
              <div><label htmlFor="progress-waist">Waist (cm)</label><input id="progress-waist" type="number" min="0.1" max="300" step="0.1" value={waist} onChange={(e) => setWaist(e.target.value)} /></div>
              <div><label htmlFor="progress-arm">Arm (cm)</label><input id="progress-arm" type="number" min="0.1" max="200" step="0.1" value={arm} onChange={(e) => setArm(e.target.value)} /></div>
              <div><label htmlFor="progress-thigh">Thigh (cm)</label><input id="progress-thigh" type="number" min="0.1" max="200" step="0.1" value={thigh} onChange={(e) => setThigh(e.target.value)} /></div>
            </div>
            <button className="primary-button workout-submit" type="submit" disabled={create.isPending}>{create.isPending ? "Saving…" : "Save measurements"}</button>
          </form>
        </article>
        <article className="panel"><div className="panel-heading"><div><h2>Measurement history</h2><p>Newest records first</p></div><button className="text-button" type="button" onClick={() => void recordsQuery.refetch()}>Refresh ↻</button></div>
          {recordsQuery.isLoading && <p className="muted-text" role="status">Loading progress history…</p>}
          {recordsQuery.isError && <div className="query-error" role="alert"><p className="auth-error">Could not load progress records.</p><button className="text-button" type="button" onClick={() => void recordsQuery.refetch()}>Try again</button></div>}
          {recordsQuery.isSuccess && records.length === 0 && <p className="muted-text">No measurements recorded yet.</p>}
          <div className="progress-history">{records.map((record) => <article className="progress-record" key={record.id}>
            <div className="progress-record-heading"><strong>{new Date(record.progress_date + "T12:00:00").toLocaleDateString(undefined, { year: "numeric", month: "short", day: "numeric" })}</strong><div className="record-actions">
              <button className="text-button" type="button" onClick={() => editingId === record.id ? (setEditingId(null), setDraft(null)) : beginEdit(record)}>{editingId === record.id ? "Cancel" : "Edit"}</button>
              <button className="workout-delete" type="button" aria-label={"Delete progress record from " + record.progress_date} disabled={remove.isPending} onClick={() => { if (window.confirm("Delete this progress record?")) remove.mutate(record.id); }}>Delete</button>
            </div></div>
            <div className="progress-record-values">
              {record.weight_kg != null && <span>Weight <strong>{record.weight_kg} kg</strong></span>}
              {record.body_fat_percentage != null && <span>Body fat <strong>{record.body_fat_percentage}%</strong></span>}
              {record.chest_cm != null && <span>Chest <strong>{record.chest_cm} cm</strong></span>}
              {record.waist_cm != null && <span>Waist <strong>{record.waist_cm} cm</strong></span>}
              {record.arm_cm != null && <span>Arm <strong>{record.arm_cm} cm</strong></span>}
              {record.thigh_cm != null && <span>Thigh <strong>{record.thigh_cm} cm</strong></span>}
            </div>
            {editingId === record.id && draft && <form className="workout-form inline-edit-form" onSubmit={submitEdit}>
              <label htmlFor={"edit-progress-date-" + record.id}>Record date</label><input id={"edit-progress-date-" + record.id} type="date" value={draft.progress_date} onChange={(e) => setDraft({ ...draft, progress_date: e.target.value })} required />
              <div className="measurement-grid">{fields.map(([key, label, min, max]) => <div key={key}><label htmlFor={"edit-" + key + "-" + record.id}>{label}</label><input id={"edit-" + key + "-" + record.id} type="number" min={min} max={max} step="0.1" value={draft[key]} onChange={(e) => setDraft({ ...draft, [key]: e.target.value })} /></div>)}</div>
              <p className="muted-text">Blank fields keep their current values; the API does not support clearing an existing measurement.</p>
              {editError && <p className="auth-error" role="alert">{editError}</p>}<button className="primary-button workout-submit" type="submit" disabled={update.isPending}>{update.isPending ? "Updating…" : "Save changes"}</button>
            </form>}
          </article>)}</div>
        </article>
      </section>
    </div>
  </section></main></AuthGuard>;
}
