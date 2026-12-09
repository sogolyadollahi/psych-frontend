"use client";

import { useQuery } from "@tanstack/react-query";
import { useAuth } from "@/components/auth-provider";
import { api } from "@/lib/api";
import type { DashboardToday, Meal, Statistics, Supplement, UserProfile, Workout } from "@/lib/contracts";
import { AuthGuard } from "@/components/auth-guard";
import { AppSidebar } from "@/components/app-sidebar";
import Link from "next/link";
import {
  CalendarDays,
  ChevronDown,
  Dumbbell,
  Flame,
  Leaf,
  Target,
  Utensils,
} from "lucide-react";



export default function DashboardPage() {
  const { user } = useAuth();
  const todayQuery = useQuery({
    queryKey: ["dashboard", "today"],
    queryFn: () => api.get<DashboardToday>("/dashboard/today"),
    enabled: Boolean(user),
  });
  const profileQuery = useQuery({
    queryKey: ["users", "me"],
    queryFn: () => api.get<UserProfile>("/users/me"),
    enabled: Boolean(user),
  });
  const statisticsQuery = useQuery({
    queryKey: ["statistics", "weekly"],
    queryFn: () => api.get<Statistics>("/statistics"),
    enabled: Boolean(user),
  });
  const workoutsQuery = useQuery({
    queryKey: ["workouts"],
    queryFn: () => api.get<Workout[]>("/workouts"),
    enabled: Boolean(user),
  });
  const mealsQuery = useQuery({
    queryKey: ["meals"],
    queryFn: () => api.get<Meal[]>("/meals"),
    enabled: Boolean(user),
  });
  const supplementsQuery = useQuery({
    queryKey: ["supplements"],
    queryFn: () => api.get<Supplement[]>("/supplements"),
    enabled: Boolean(user),
  });
  const dashboard = todayQuery.data;
  const profile = profileQuery.data;
  const displayName =
    [profile?.first_name, profile?.last_name].filter(Boolean).join(" ") ||
    user?.email ||
    "there";
  const avatarLabel = displayName.slice(0, 2).toUpperCase();
  const statistics = statisticsQuery.data;
  const weekDays = Array.from({ length: 7 }, (_, index) => {
    const day = new Date();
    day.setHours(12, 0, 0, 0);
    day.setDate(day.getDate() - (6 - index));
    return [day.getFullYear(), String(day.getMonth() + 1).padStart(2, "0"), String(day.getDate()).padStart(2, "0")].join("-");
  });
  const workoutByDate = (statistics?.workouts ?? []).reduce((totals, item) => {
    totals.set(item.date, (totals.get(item.date) ?? 0) + item.duration_minutes);
    return totals;
  }, new Map<string, number>());
  const weeklyWorkoutMinutes = weekDays.map((day) => workoutByDate.get(day) ?? 0);
  const activeWorkoutDays = new Set(weekDays.filter((day) => (workoutByDate.get(day) ?? 0) > 0));
  const activeWorkoutDayCount = activeWorkoutDays.size;
  const weeklyWorkoutTotal = weeklyWorkoutMinutes.reduce((sum, value) => sum + value, 0);
  const chartMax = Math.max(60, ...weeklyWorkoutMinutes);
  const chartPoints = weeklyWorkoutMinutes.map((value, index) => {
    const x = (index / 6) * 600;
    const y = 170 - (value / chartMax) * 145;
    return `${x},${y}`;
  });
  const chartLine = chartPoints.map((point, index) => `${index === 0 ? "M" : "L"} ${point}`).join(" ");
  const chartArea = chartLine + " L 600,190 L 0,190 Z";
  const weeklyCalories = (statistics?.nutrition ?? []).reduce((sum, item) => sum + item.calories, 0);
  const weeklyProtein = (statistics?.nutrition ?? []).reduce((sum, item) => sum + item.protein, 0);
  const stats = [
    { label: "Calories consumed", value: dashboard ? Math.round(dashboard.calories).toLocaleString() : "—", unit: "kcal", meta: "Today", icon: Flame },
    { label: "Protein intake", value: dashboard ? Math.round(dashboard.protein).toString() : "—", unit: "g", meta: "Today", icon: Utensils },
    { label: "Workout time", value: dashboard ? dashboard.workout_duration_minutes.toString() : "—", unit: "min", meta: "Today", icon: Dumbbell },
    { label: "Active supplements", value: dashboard ? dashboard.active_supplements.toString() : "—", unit: dashboard ? "/ " + dashboard.total_supplements : "", meta: "Currently active", icon: Leaf },
  ];
  const todayLabel = dashboard
    ? new Date(dashboard.date + "T12:00:00").toLocaleDateString(undefined, { weekday: "short", month: "short", day: "numeric" })
    : "Today";
  return (
    <AuthGuard>
    <main className="app-shell">
      <AppSidebar />

      <section className="main-panel">
        <header className="topbar">
          <div className="breadcrumbs"><span>Workspace</span><span className="crumb-slash">/</span><strong>Overview</strong></div>
          <div className="topbar-actions">
            <button className="icon-button search-button" aria-label="Search"><Search size={18} /></button>
            <button className="icon-button notification-button" aria-label="Notifications"><Bell size={18} /><i /></button>
            <div className="topbar-divider" />
            <div className="today-label"><CalendarDays size={16} /><span>{todayLabel}</span></div>
          </div>
        </header>

        <div className="dashboard-content">
          <section className="welcome-row">
            <div>
              <p className="eyebrow"><span className="status-dot" /> YOUR PERSONAL HEALTH SPACE</p>
              <h1>Welcome, {displayName} <span className="wave">✳</span></h1>
              <p className="subheading">Here&apos;s your health snapshot for today. Keep your momentum going.</p>
            </div>
            <Link className="primary-button" href="/workouts">Log a workout</Link>
          </section>

          {todayQuery.isLoading && <p role="status">Loading your dashboard data…</p>}
          {todayQuery.isError && (
            <p className="auth-error" role="alert">
              Could not load dashboard data. {todayQuery.error instanceof Error ? todayQuery.error.message : "Please try again."}
            </p>
          )}
          <section className="stats-grid" aria-label="Daily statistics">
            {stats.map(({ label, value, unit, meta, icon: Icon }) => (
              <article className="stat-card" key={label}>
                <div className="stat-top"><span className="stat-icon"><Icon size={18} /></span></div>
                <p className="stat-label">{label}</p>
                <div className="stat-value-row"><strong>{value}</strong><span>{unit}</span></div>
                <div className="stat-change"><span className="change-context">{meta}</span></div>
              </article>
            ))}
          </section>

          <section className="content-grid">
            <article className="panel activity-panel">
              <div className="panel-heading">
                <div><h2>Weekly activity</h2><p>Your movement at a glance</p></div>
                <span className="muted-text">Last 7 days</span>
              </div>
              <div className="chart-summary"><strong>{Math.floor(weeklyWorkoutTotal / 60)}h {weeklyWorkoutTotal % 60}m</strong><span className="muted-text">total workout time · last 7 days</span></div>
              {statisticsQuery.isLoading ? (
                <p className="muted-text" role="status">Loading weekly activity…</p>
              ) : statisticsQuery.isError ? (
                <p className="auth-error" role="alert">Could not load weekly activity.</p>
              ) : (
                <div className="chart-area">
                  <div className="chart-y-labels"><span>{Math.ceil(chartMax / 60)}h</span><span>{Math.ceil(chartMax * .75 / 60)}h</span><span>{Math.ceil(chartMax * .5 / 60)}h</span><span>{Math.ceil(chartMax * .25 / 60)}h</span><span>0</span></div>
                  <div className="chart-plot">
                    {[0,1,2,3,4].map((n) => <div className="chart-gridline" key={n} />)}
                    <svg viewBox="0 0 600 190" preserveAspectRatio="none" role="img" aria-label="Workout duration over the last seven days">
                      <defs><linearGradient id="areaFill" x1="0" x2="0" y1="0" y2="1"><stop offset="0%" stopColor="#b8f34a" stopOpacity=".22" /><stop offset="100%" stopColor="#b8f34a" stopOpacity="0" /></linearGradient></defs>
                      <path d={chartArea} fill="url(#areaFill)" />
                      <path d={chartLine} fill="none" stroke="#b8f34a" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                    <div className="chart-x-labels">{weekDays.map((day) => <span key={day}>{new Date(day + "T12:00:00").toLocaleDateString(undefined, { weekday: "short" })}</span>)}</div>
                  </div>
                </div>
              )}
              <div className="chart-footer"><span><i className="legend-dot" /> Workout minutes</span><span className="chart-footnote">Source: your logged workouts</span></div>
            </article>

            <article className="panel goals-panel">
              <div className="panel-heading"><div><h2>Weekly nutrition</h2><p>Your recorded nutrition over the last seven days</p></div></div>
              {statisticsQuery.isLoading ? (
                <p className="muted-text" role="status">Loading nutrition totals…</p>
              ) : statisticsQuery.isError ? (
                <p className="auth-error" role="alert">Could not load nutrition totals.</p>
              ) : (
                <div className="weekly-nutrition">
                  <div><span>Calories · 7 days</span><strong>{Math.round(weeklyCalories).toLocaleString()} <small>kcal</small></strong></div>
                  <div><span>Protein · 7 days</span><strong>{Math.round(weeklyProtein).toLocaleString()} <small>g</small></strong></div>
                  <p className="muted-text">Totals are calculated from your saved meal entries. Daily targets and carbohydrate/fat totals are not provided by the current statistics API.</p>
                </div>
              )}
              <button className="secondary-button" onClick={() => { void statisticsQuery.refetch(); void todayQuery.refetch(); void workoutsQuery.refetch(); void mealsQuery.refetch(); void supplementsQuery.refetch(); }}>Refresh dashboard <span>↻</span></button>
            </article>
          </section>

          <section className="content-grid lower-grid">
            <article className="panel schedule-panel">
              <div className="panel-heading"><div><h2>Today&apos;s plan</h2><p>Your records and active supplement reminders</p></div></div>
              {todayQuery.isLoading || workoutsQuery.isLoading || mealsQuery.isLoading || supplementsQuery.isLoading ? (
                <p className="muted-text" role="status">Loading today&apos;s records…</p>
              ) : todayQuery.isError || workoutsQuery.isError || mealsQuery.isError || supplementsQuery.isError ? (
                <p className="auth-error" role="alert">Could not load today&apos;s plan. Refresh the dashboard to try again.</p>
              ) : (
                <>
                  {(workoutsQuery.data ?? []).filter((item) => item.workout_date === dashboard?.date).map((item) => (
                    <div className="plan-item" key={`workout-${item.id}`}>
                      <div className="plan-icon workout"><Dumbbell size={18} /></div>
                      <div className="plan-copy"><strong>{item.muscle_group}</strong><span>Workout · {item.duration_minutes} min</span></div>
                      <span className="plan-time">Today</span><span className="plan-status done">Logged</span>
                    </div>
                  ))}
                  {(mealsQuery.data ?? []).filter((item) => item.meal_date === dashboard?.date).map((item) => (
                    <div className="plan-item" key={`meal-${item.id}`}>
                      <div className="plan-icon meal"><Utensils size={18} /></div>
                      <div className="plan-copy"><strong>{item.name}</strong><span>Meal · Saved entry</span></div>
                      <span className="plan-time">Today</span><span className="plan-status done">Logged</span>
                    </div>
                  ))}
                  {(supplementsQuery.data ?? []).filter((item) => item.is_active).map((item) => (
                    <div className="plan-item" key={`supplement-${item.id}`}>
                      <div className="plan-icon supplement"><Leaf size={18} /></div>
                      <div className="plan-copy"><strong>{item.name}</strong><span>Supplement · {item.dosage}</span></div>
                      <span className="plan-time">{item.reminder_time.slice(0, 5)}</span><span className="plan-status upcoming">Reminder</span>
                    </div>
                  ))}
                  {(workoutsQuery.data ?? []).filter((item) => item.workout_date === dashboard?.date).length === 0 &&
                    (mealsQuery.data ?? []).filter((item) => item.meal_date === dashboard?.date).length === 0 &&
                    (supplementsQuery.data ?? []).filter((item) => item.is_active).length === 0 && (
                      <p className="muted-text">No workouts, meals, or active supplements to show yet.</p>
                    )}
                </>
              )}
            </article>
            <article className="panel consistency-panel">
              <div className="panel-heading"><div><h2>Consistency</h2><p>Progress comes from showing up</p></div><span className="streak-icon">✳</span></div>
              {statisticsQuery.isLoading ? (
                <p className="muted-text" role="status">Loading consistency data…</p>
              ) : statisticsQuery.isError ? (
                <p className="auth-error" role="alert">Could not load consistency data.</p>
              ) : (
                <>
                  <div className="streak-number">{activeWorkoutDayCount} <span>active days · last 7 days</span></div>
                                <div className="streak-copy">Days with at least one recorded workout during the last seven days.</div>
                                <div className="week-dots">{weekDays.map((day) => {
                                  const isActive = activeWorkoutDays.has(day);
                                  return <div className="week-day" key={day}><span>{new Date(day + "T12:00:00").toLocaleDateString(undefined, { weekday: "short" })}</span><i className={isActive ? "checked" : ""}>{isActive ? "✓" : ""}</i></div>;
                                })}</div>
                                <div className="consistency-footer"><span className="status-dot" /> Based on your logged workouts</div>
                </>
              )}
            </article>
          </section>
          <footer className="page-footer"><span>PSYCH <span className="brand-dot">/</span> HEALTH & PERFORMANCE</span><span>Designed for consistency, built for progress.</span></footer>
        </div>
      </section>
    </main>
    </AuthGuard>
  );
}
