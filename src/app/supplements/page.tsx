"use client";

import { useState, type FormEvent } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { AuthGuard } from "@/components/auth-guard";
import { useAuth } from "@/components/auth-provider";
import { AppSidebar } from "@/components/app-sidebar";
import { api } from "@/lib/api";
import type { Supplement } from "@/lib/contracts";

export default function SupplementsPage() {
  const { user } = useAuth();
  const client = useQueryClient();
  const [name, setName] = useState("");
  const [dosage, setDosage] = useState("");
  const [reminderTime, setReminderTime] = useState("09:00");
  const [notes, setNotes] = useState("");
  const [error, setError] = useState("");

  const query = useQuery({
    queryKey: ["supplements"],
    queryFn: () => api.get<Supplement[]>("/supplements"),
    enabled: Boolean(user),
  });

  const refresh = async () => {
    await client.invalidateQueries({ queryKey: ["supplements"] });
    await client.invalidateQueries({ queryKey: ["dashboard"] });
  };

  const create = useMutation({
    mutationFn: () => api.post<Supplement>("/supplements", {
      name: name.trim(),
      dosage: dosage.trim(),
      reminder_time: reminderTime,
      notes: notes.trim() || null,
    }),
    onSuccess: async () => {
      setName(""); setDosage(""); setReminderTime("09:00"); setNotes(""); setError("");
      await refresh();
    },
    onError: (e) => setError(e instanceof Error ? e.message : "Could not save supplement."),
  });

  const toggle = useMutation({
    mutationFn: ({ id, is_active }: { id: number; is_active: boolean }) =>
      api.patch<Supplement>(`/supplements/${id}`, { is_active }),
    onSuccess: refresh,
    onError: (e) => setError(e instanceof Error ? e.message : "Could not update supplement."),
  });

  const remove = useMutation({
    mutationFn: (id: number) => api.delete<void>(`/supplements/${id}`),
    onSuccess: refresh,
    onError: (e) => setError(e instanceof Error ? e.message : "Could not delete supplement."),
  });

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    if (!name.trim() || !dosage.trim()) return setError("Name and dosage are required.");
    create.mutate();
  }

  const supplements = query.data ?? [];
  const activeCount = supplements.filter((item) => item.is_active).length;

  return (
    <AuthGuard>
      <main className="app-shell">
        <AppSidebar />
        <section className="main-panel">
          <header className="topbar">
            <div className="breadcrumbs"><span>Workspace</span><span className="crumb-slash">/</span><strong>Supplements</strong></div>
            <div className="today-label">{new Date().toLocaleDateString(undefined, { weekday: "short", month: "short", day: "numeric" })}</div>
          </header>
          <div className="dashboard-content">
            <section className="welcome-row">
              <div><p className="eyebrow"><span className="status-dot" /> ROUTINE MANAGEMENT</p><h1>Supplements</h1><p className="subheading">Manage your supplement list and reminder times.</p></div>
              <div className="page-summary"><strong>{activeCount}</strong><span>active of {supplements.length}</span></div>
            </section>
            {error && <p className="auth-error" role="alert">{error}</p>}
            <section className="supplement-layout">
              <article className="panel">
                <div className="panel-heading"><div><h2>Add a supplement</h2><p>Create a reminder for your routine</p></div></div>
                <p className="muted-text reminder-disclaimer">Reminder times are scheduled by the backend, but the current notification provider only writes to server logs. Push and email delivery are not configured.</p>
                <form className="workout-form" onSubmit={submit}>
                  <label htmlFor="supplement-name">Supplement name</label>
                  <input id="supplement-name" value={name} onChange={(e) => setName(e.target.value)} maxLength={100} placeholder="e.g. Vitamin D3" required />
                  <label htmlFor="supplement-dosage">Dosage</label>
                  <input id="supplement-dosage" value={dosage} onChange={(e) => setDosage(e.target.value)} maxLength={100} placeholder="e.g. 1000 IU" required />
                  <label htmlFor="supplement-time">Reminder time</label>
                  <input id="supplement-time" type="time" value={reminderTime} onChange={(e) => setReminderTime(e.target.value)} required />
                  <label htmlFor="supplement-notes">Notes (optional)</label>
                  <textarea id="supplement-notes" value={notes} onChange={(e) => setNotes(e.target.value)} maxLength={500} rows={3} placeholder="Additional notes" />
                  <button className="primary-button workout-submit" type="submit" disabled={create.isPending}>{create.isPending ? "Saving…" : "Add supplement"}</button>
                </form>
              </article>
              <article className="panel">
                <div className="panel-heading"><div><h2>Your supplements</h2><p>Toggle reminders or remove records</p></div><button className="text-button" type="button" onClick={() => void query.refetch()}>Refresh ↻</button></div>
                {query.isLoading && <p className="muted-text" role="status">Loading supplements…</p>}
                {query.isError && <div className="query-error" role="alert"><p className="auth-error">Could not load supplements. Check the API connection and try again.</p><button className="text-button" type="button" onClick={() => void query.refetch()}>Try again</button></div>}
                {query.isSuccess && supplements.length === 0 && <p className="muted-text">No supplements added yet. Create your first reminder using the form.</p>}
                <div className="supplement-list">
                  {supplements.map((item) => (
                    <article className="supplement-record" key={item.id}>
                      <div className="supplement-record-main">
                        <div className="supplement-record-heading"><strong>{item.name}</strong><span className={`record-status ${item.is_active ? "is-active" : ""}`}>{item.is_active ? "Active" : "Paused"}</span></div>
                        <span>{item.dosage} · Reminder at {item.reminder_time.slice(0, 5)}</span>
                        {item.notes && <small>{item.notes}</small>}
                      </div>
                      <div className="record-actions">
                        <button className="text-button" type="button" disabled={toggle.isPending} onClick={() => toggle.mutate({ id: item.id, is_active: !item.is_active })}>{item.is_active ? "Pause" : "Activate"}</button>
                        <button className="workout-delete" type="button" aria-label={`Delete ${item.name}`} disabled={remove.isPending} onClick={() => { if (window.confirm(`Delete ${item.name}?`)) remove.mutate(item.id); }}>Delete</button>
                      </div>
                    </article>
                  ))}
                </div>
              </article>
            </section>
          </div>
        </section>
      </main>
    </AuthGuard>
  );
}
