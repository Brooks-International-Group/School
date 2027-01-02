import { supabase } from "./supabase.js";

const pageUrl = (page) => new URL(page, window.location.href).href;

export const signUp = ({ firstName, lastName, email, password, language }) =>
  supabase.auth.signUp({
    email, password,
    options: { data: { first_name: firstName, last_name: lastName, preferred_language: language, terms_version: "v1-draft" }, emailRedirectTo: pageUrl("login.html") },
  });

export const signIn = ({ email, password }) => supabase.auth.signInWithPassword({ email, password });
export const signOut = () => supabase.auth.signOut();
export const sendReset = (email) =>
  supabase.auth.resetPasswordForEmail(email, { redirectTo: pageUrl("reset-password.html") });
export const updatePassword = (password) => supabase.auth.updateUser({ password });

// Utilisateur connecté, son profil et ses rôles. null s'il n'est pas connecté.
export async function getContext() {
  const { data: { session } } = await supabase.auth.getSession();
  if (!session) return null;
  const id = session.user.id;
  const [profile, memberships, admin] = await Promise.all([
    supabase.from("profiles").select("*").eq("id", id).single(),
    supabase.from("school_memberships").select("id, school_id, role").eq("user_id", id).eq("status", "active"),
    supabase.from("platform_admins").select("admin_role").eq("user_id", id).eq("status", "active").maybeSingle(),
  ]);
  const error = profile.error || memberships.error || admin.error;
  if (error) throw error;
  const roles = memberships.data.map((m) => m.role);
  if (admin.data) roles.unshift("platform_admin");
  return { user: session.user, profile: profile.data, memberships: memberships.data, roles };
}

export function homeFor(roles) {
  // Une invitation en attente passe avant le tableau de bord.
  try { if (localStorage.getItem("invite")) return "invite.html"; } catch {}
  const pages = {
    platform_admin: "admin-dashboard.html",
    director: "director-dashboard.html",
    school_admin: "director-dashboard.html",
    teacher: "teacher-dashboard.html",
    student: "student-dashboard.html",
    parent: "parent-dashboard.html",
  };
  return pages[roles[0]] ?? "school-setup.html";
}
