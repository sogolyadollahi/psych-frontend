"use client";
import { useState, type FormEvent } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { AuthGuard } from "@/components/auth-guard";
import { AppSidebar } from "@/components/app-sidebar";
import { useAuth } from "@/components/auth-provider";
import { api } from "@/lib/api";
import type { UserProfile } from "@/lib/contracts";

type ProfileDraft = { first_name: string; last_name: string; age: string; gender: string; height_cm: string; activity_level: string; goal: string };
const emptyDraft: ProfileDraft = { first_name: "", last_name: "", age: "", gender: "", height_cm: "", activity_level: "", goal: "" };

export default function SettingsPage() {
  const { user, logout } = useAuth();
  const router = useRouter();
  const client = useQueryClient();
  const [draft, setDraft] = useState<ProfileDraft>(emptyDraft);
  const [profileError, setProfileError] = useState("");
  const [passwordError, setPasswordError] = useState("");
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [accountError, setAccountError] = useState("");
  const profileQuery = useQuery({
    queryKey: ["users", "me"],
    queryFn: () => api.get<UserProfile>("/users/me"),
    enabled: Boolean(user),
  });

  const updateProfile = useMutation({
    mutationFn: () => api.patch<UserProfile>("/users/me", {
      first_name: draft.first_name.trim() || null,
      last_name: draft.last_name.trim() || null,
      age: draft.age.trim() ? Number(draft.age) : null,
      gender: draft.gender.trim() || null,
      height_cm: draft.height_cm.trim() ? Number(draft.height_cm) : null,
      activity_level: draft.activity_level.trim() || null,
      goal: draft.goal.trim() || null,
    }),
    onSuccess: async () => { setProfileError(""); await client.invalidateQueries({ queryKey: ["users", "me"] }); await client.invalidateQueries({ queryKey: ["dashboard"] }); },
    onError: (e) => setProfileError(e instanceof Error ? e.message : "Could not update profile."),
  });
  const changePassword = useMutation({
    mutationFn: () => api.patch<void>("/users/me/password", { current_password: currentPassword, new_password: newPassword }),
    onSuccess: () => { setCurrentPassword(""); setNewPassword(""); setConfirmPassword(""); setPasswordError(""); },
    onError: (e) => setPasswordError(e instanceof Error ? e.message : "Could not change password."),
  });
  const deleteAccount = useMutation({
    mutationFn: () => api.delete<void>("/users/me"),
    onSuccess: () => { logout(); router.replace("/register"); },
    onError: (e) => setAccountError(e instanceof Error ? e.message : "Could not delete account."),
  });

  function beginEdit() {
    const p = profileQuery.data;
    setDraft({
      first_name: p?.first_name ?? "", last_name: p?.last_name ?? "",
      age: p?.age == null ? "" : String(p.age), gender: p?.gender ?? "",
      height_cm: p?.height_cm == null ? "" : String(p.height_cm),
      activity_level: p?.activity_level ?? "", goal: p?.goal ?? "",
    });
  }
  function submitProfile(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setProfileError("");
    if (draft.age && (!Number.isInteger(Number(draft.age)) || Number(draft.age) < 13 || Number(draft.age) > 120)) return setProfileError("Age must be a whole number between 13 and 120.");
    if (draft.height_cm && (!Number.isFinite(Number(draft.height_cm)) || Number(draft.height_cm) <= 0 || Number(draft.height_cm) > 300)) return setProfileError("Height must be greater than 0 and no more than 300 cm.");
    updateProfile.mutate();
  }
  function submitPassword(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setPasswordError("");
    if (newPassword.length < 8) return setPasswordError("New password must contain at least 8 characters.");
    if (newPassword !== confirmPassword) return setPasswordError("New password and confirmation do not match.");
    if (currentPassword === newPassword) return setPasswordError("New password must be different from the current password.");
    changePassword.mutate();
  }
  function confirmDelete() {
    const accepted = window.confirm("Permanently delete your Psych account and associated records? This action cannot be undone.");
    if (accepted) { setAccountError(""); deleteAccount.mutate(); }
  }

  const profile = profileQuery.data;
  return <AuthGuard><main className="app-shell"><AppSidebar /><section className="main-panel">
    <header className="topbar"><div className="breadcrumbs"><span>Workspace</span><span className="crumb-slash">/</span><strong>Settings</strong></div><div className="today-label">Account management</div></header>
    <div className="dashboard-content">
      <section className="welcome-row"><div><p className="eyebrow"><span className="status-dot" /> PERSONAL ACCOUNT</p><h1>Settings</h1><p className="subheading">Manage your profile, credentials, and account.</p></div></section>
      <section className="settings-layout">
        <article className="panel"><div className="panel-heading"><div><h2>Personal profile</h2><p>Profile details used across your Psych workspace</p></div></div>
          {profileQuery.isLoading && <p className="muted-text" role="status">Loading profile…</p>}
          {profileQuery.isError && <div className="query-error" role="alert"><p className="auth-error">Could not load your profile.</p><button className="text-button" type="button" onClick={() => void profileQuery.refetch()}>Try again</button></div>}
          {profile && <form className="workout-form settings-form" onSubmit={submitProfile}>
            <label htmlFor="profile-email">Email address</label><input id="profile-email" type="email" value={profile.email} readOnly disabled />
            <div className="workout-form-row"><div><label htmlFor="profile-first-name">First name</label><input id="profile-first-name" value={draft.first_name || profile.first_name || ""} onChange={(e) => setDraft({ ...draft, first_name: e.target.value })} maxLength={100} /></div><div><label htmlFor="profile-last-name">Last name</label><input id="profile-last-name" value={draft.last_name || profile.last_name || ""} onChange={(e) => setDraft({ ...draft, last_name: e.target.value })} maxLength={100} /></div></div>
            <div className="workout-form-row"><div><label htmlFor="profile-age">Age</label><input id="profile-age" type="number" min="13" max="120" value={draft.age || (profile.age == null ? "" : String(profile.age))} onChange={(e) => setDraft({ ...draft, age: e.target.value })} /></div><div><label htmlFor="profile-height">Height (cm)</label><input id="profile-height" type="number" min="0.1" max="300" step="0.1" value={draft.height_cm || (profile.height_cm == null ? "" : String(profile.height_cm))} onChange={(e) => setDraft({ ...draft, height_cm: e.target.value })} /></div></div>
            <label htmlFor="profile-gender">Gender (optional)</label><input id="profile-gender" value={draft.gender || profile.gender || ""} onChange={(e) => setDraft({ ...draft, gender: e.target.value })} maxLength={20} />
            <label htmlFor="profile-activity">Activity level</label><input id="profile-activity" value={draft.activity_level || profile.activity_level || ""} onChange={(e) => setDraft({ ...draft, activity_level: e.target.value })} maxLength={30} placeholder="e.g. moderately_active" />
            <label htmlFor="profile-goal">Fitness goal</label><input id="profile-goal" value={draft.goal || profile.goal || ""} onChange={(e) => setDraft({ ...draft, goal: e.target.value })} maxLength={30} placeholder="e.g. build_muscle" />
            <p className="muted-text">Leave a field unchanged to retain its current value. Clear optional text or number fields to remove their value.</p>
            {profileError && <p className="auth-error" role="alert">{profileError}</p>}
            <button className="primary-button workout-submit" type="submit" disabled={updateProfile.isPending}>{updateProfile.isPending ? "Saving…" : "Save profile"}</button>
          </form>}
        </article>
        <article className="panel"><div className="panel-heading"><div><h2>Change password</h2><p>Verify your current password before setting a new one</p></div></div>
          <form className="workout-form settings-form" onSubmit={submitPassword}>
            <label htmlFor="current-password">Current password</label><input id="current-password" type="password" autoComplete="current-password" value={currentPassword} onChange={(e) => setCurrentPassword(e.target.value)} required maxLength={128} />
            <label htmlFor="new-password">New password</label><input id="new-password" type="password" autoComplete="new-password" value={newPassword} onChange={(e) => setNewPassword(e.target.value)} required minLength={8} maxLength={128} />
            <label htmlFor="confirm-password">Confirm new password</label><input id="confirm-password" type="password" autoComplete="new-password" value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} required minLength={8} maxLength={128} />
            {passwordError && <p className="auth-error" role="alert">{passwordError}</p>}
            {changePassword.isSuccess && <p className="success-text" role="status">Password updated successfully.</p>}
            <button className="primary-button workout-submit" type="submit" disabled={changePassword.isPending}>{changePassword.isPending ? "Updating…" : "Update password"}</button>
          </form>
        </article>
        <article className="panel danger-panel"><div className="panel-heading"><div><h2>Delete account</h2><p>Permanently remove your account and associated data</p></div></div>
          <p className="muted-text">This action cannot be undone. You will be signed out after the backend confirms deletion.</p>
          {accountError && <p className="auth-error" role="alert">{accountError}</p>}
          <button className="danger-button" type="button" disabled={deleteAccount.isPending} onClick={confirmDelete}>{deleteAccount.isPending ? "Deleting account…" : "Delete my account"}</button>
        </article>
      </section>
    </div>
  </section></main></AuthGuard>;
}
