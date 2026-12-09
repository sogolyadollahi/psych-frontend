"use client";
import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { AuthGuard } from "@/components/auth-guard";
import { AppSidebar } from "@/components/app-sidebar";
import { useAuth } from "@/components/auth-provider";
import { api } from "@/lib/api";
import type { Statistics } from "@/lib/contracts";

function localDate(date: Date) { return [date.getFullYear(), String(date.getMonth() + 1).padStart(2, "0"), String(date.getDate()).padStart(2, "0")].join("-"); }
function initialRange() { const end = new Date(); const start = new Date(end); start.setDate(start.getDate() - 6); return { start: localDate(start), end: localDate(end) }; }

export default function StatisticsPage() {
  const { user } = useAuth();
  const initial = initialRange();
  const [startDate, setStartDate] = useState(initial.start);
  const [endDate, setEndDate] = useState(initial.end);
  const [applied, setApplied] = useState(initial);
  const [rangeError, setRangeError] = useState("");
  const query = useQuery({
    queryKey: ["statistics", applied.start, applied.end],
    queryFn: () => api.get<Statistics>("/statistics?start_date=" + applied.start + "&end_date=" + applied.end),
    enabled: Boolean(user),
  });
  function applyRange() {
    setRangeError("");
    if (startDate > endDate) return setRangeError("Start date must be on or before end date.");
    setApplied({ start: startDate, end: endDate });
  }
  const data = query.data;
  const totalWorkoutMinutes = (data?.workouts ?? []).reduce((sum, item) => sum + item.duration_minutes, 0);
  const totalCalories = (data?.nutrition ?? []).reduce((sum, item) => sum + item.calories, 0);
  const totalProtein = (data?.nutrition ?? []).reduce((sum, item) => sum + item.protein, 0);
  const formatDate = (value: string) => new Date(value + "T12:00:00").toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" });

  return <AuthGuard><main className="app-shell"><AppSidebar /><section className="main-panel">
    <header className="topbar"><div className="breadcrumbs"><span>Workspace</span><span className="crumb-slash">/</span><strong>Statistics</strong></div><div className="today-label">Date-range analytics</div></header>
    <div className="dashboard-content">
      <section className="welcome-row"><div><p className="eyebrow"><span className="status-dot" /> PERFORMANCE DATA</p><h1>Statistics</h1><p className="subheading">Explore your recorded workouts, nutrition, and body measurements.</p></div></section>
      <section className="panel stats-filter-panel">
        <div className="panel-heading"><div><h2>Reporting period</h2><p>Choose the date range used by the Statistics API</p></div></div>
        <div className="stats-filter-row"><div><label htmlFor="stats-start">From</label><input id="stats-start" type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)} /></div><div><label htmlFor="stats-end">To</label><input id="stats-end" type="date" value={endDate} onChange={(e) => setEndDate(e.target.value)} /></div><button className="primary-button" type="button" onClick={applyRange}>Apply range</button></div>
        {rangeError && <p className="auth-error" role="alert">{rangeError}</p>}
        <p className="muted-text">Showing {formatDate(applied.start)} – {formatDate(applied.end)}.</p>
      </section>
      {query.isLoading && <p className="muted-text" role="status">Loading statistics…</p>}
      {query.isError && <div className="query-error" role="alert"><p className="auth-error">Could not load statistics for this date range.</p><button className="text-button" type="button" onClick={() => void query.refetch()}>Try again</button></div>}
      {data && <>
        <section className="stats-grid">
          <article className="stat-card"><p className="stat-label">Workout time</p><div className="stat-value-row"><strong>{totalWorkoutMinutes.toLocaleString()}</strong><span>minutes</span></div></article>
          <article className="stat-card"><p className="stat-label">Calories recorded</p><div className="stat-value-row"><strong>{Math.round(totalCalories).toLocaleString()}</strong><span>kcal</span></div></article>
          <article className="stat-card"><p className="stat-label">Protein recorded</p><div className="stat-value-row"><strong>{Math.round(totalProtein).toLocaleString()}</strong><span>g</span></div></article>
          <article className="stat-card"><p className="stat-label">Workout sessions</p><div className="stat-value-row"><strong>{data.workouts.length}</strong><span>entries</span></div></article>
        </section>
        <section className="statistics-grid">
          <article className="panel"><div className="panel-heading"><div><h2>Workout activity</h2><p>Daily duration and calories burned</p></div></div>
            {data.workouts.length === 0 ? <p className="muted-text">No workout records in this period.</p> : <div className="data-table-wrap"><table className="data-table"><thead><tr><th>Date</th><th>Duration</th><th>Calories burned</th></tr></thead><tbody>{data.workouts.map((item, index) => <tr key={item.date + "-" + index}><td>{formatDate(item.date)}</td><td>{item.duration_minutes} min</td><td>{item.calories_burned} kcal</td></tr>)}</tbody></table></div>}
          </article>
          <article className="panel"><div className="panel-heading"><div><h2>Nutrition</h2><p>Daily intake from saved meals</p></div></div>
            {data.nutrition.length === 0 ? <p className="muted-text">No nutrition records in this period.</p> : <div className="data-table-wrap"><table className="data-table"><thead><tr><th>Date</th><th>Calories</th><th>Protein</th></tr></thead><tbody>{data.nutrition.map((item, index) => <tr key={item.date + "-" + index}><td>{formatDate(item.date)}</td><td>{Math.round(item.calories)} kcal</td><td>{Number(item.protein.toFixed(1))} g</td></tr>)}</tbody></table></div>}
          </article>
          <article className="panel statistics-wide"><div className="panel-heading"><div><h2>Body measurements</h2><p>Recorded values during this period</p></div></div>
            {data.progress.length === 0 ? <p className="muted-text">No body measurements in this period.</p> : <div className="data-table-wrap"><table className="data-table"><thead><tr><th>Date</th><th>Weight</th><th>Body fat</th><th>Chest</th><th>Waist</th><th>Arm</th><th>Thigh</th></tr></thead><tbody>{data.progress.map((item, index) => <tr key={item.date + "-" + index}><td>{formatDate(item.date)}</td><td>{item.weight == null ? "—" : item.weight + " kg"}</td><td>{item.body_fat == null ? "—" : item.body_fat + "%"}</td><td>{item.chest == null ? "—" : item.chest + " cm"}</td><td>{item.waist == null ? "—" : item.waist + " cm"}</td><td>{item.arm == null ? "—" : item.arm + " cm"}</td><td>{item.thigh == null ? "—" : item.thigh + " cm"}</td></tr>)}</tbody></table></div>}
          </article>
        </section>
      </>}
    </div>
  </section></main></AuthGuard>;
}
