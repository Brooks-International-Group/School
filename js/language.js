import { supabase } from "./supabase.js";

const messages = {
  en: {
    login: "Log in", register: "Create account", logout: "Log out",
    email: "Email", password: "Password", first_name: "First name", last_name: "Last name",
    forgot_password: "Forgot password?",
    err_required: "Please fill in all fields.",
    err_email: "Please enter a valid email.",
    err_password: "Password must be at least 8 characters.",
    err_login: "Wrong email or password, or email not confirmed.",
    err_suspended: "This account is suspended.",
    err_generic: "Something went wrong. Please try again.",
    ok_register: "Check your email to confirm your account.",
    ok_forgot: "If this account exists, an email has been sent.",
    ok_reset: "Password updated.",
    ok_saved: "Changes saved.", err_school_unavailable: "This school page is not available.",
    type_primary: "Primary school", type_middle: "Middle school", type_high: "High school",
    type_combined: "Combined school", type_other: "Other",
    status_pending: "Awaiting verification", status_verified: "Verified", status_rejected: "Rejected",
    status_suspended: "Suspended", status_closed: "Closed",
    ok_invite: "Invitation accepted.",
    err_invite_invalid: "This invitation is invalid, expired or already used.",
    err_invite_email: "Sign in with the confirmed email address that was invited.",
    err_invite_member: "This account already belongs to this school.",
    err_match: "The two passwords do not match.",
    err_link: "This link is invalid or expired. Request a new one.",
  },
  fr: {
    login: "Se connecter", register: "Créer un compte", logout: "Se déconnecter",
    email: "Courriel", password: "Mot de passe", first_name: "Prénom", last_name: "Nom",
    forgot_password: "Mot de passe oublié ?",
    err_required: "Remplis tous les champs.",
    err_email: "Saisis une adresse courriel valide.",
    err_password: "Le mot de passe doit contenir au moins 8 caractères.",
    err_login: "Courriel ou mot de passe incorrect, ou courriel non confirmé.",
    err_suspended: "Ce compte est suspendu.",
    err_generic: "Un problème est survenu. Réessaie.",
    ok_register: "Consulte tes courriels pour confirmer ton compte.",
    ok_forgot: "Si ce compte existe, un courriel a été envoyé.",
    ok_reset: "Mot de passe modifié.",
    ok_saved: "Modifications enregistrées.", err_school_unavailable: "La page de cette école n'est pas disponible.",
    type_primary: "École primaire", type_middle: "Collège", type_high: "Lycée",
    type_combined: "Établissement combiné", type_other: "Autre",
    status_pending: "En attente de vérification", status_verified: "Vérifiée", status_rejected: "Refusée",
    status_suspended: "Suspendue", status_closed: "Fermée",
    ok_invite: "Invitation acceptée.",
    err_invite_invalid: "Cette invitation est invalide, expirée ou déjà utilisée.",
    err_invite_email: "Connecte-toi avec l'adresse confirmée qui a été invitée.",
    err_invite_member: "Ce compte fait déjà partie de cette école.",
    err_match: "Les deux mots de passe ne correspondent pas.",
    err_link: "Ce lien est invalide ou expiré. Demandes-en un nouveau.",
  },
};

export const getLanguage = () => {
  try { return localStorage.getItem("lang") === "fr" ? "fr" : "en"; }
  catch { return "en"; }
};

export const t = (key) => messages[getLanguage()][key] ?? messages.en[key] ?? key;

export function applyLanguage() {
  document.documentElement.lang = getLanguage();
  document.querySelectorAll("[data-i18n]").forEach((el) => {
    const text = messages[getLanguage()][el.dataset.i18n];
    if (text) el.textContent = text; // clé inconnue : on garde le texte HTML
  });
  document.querySelectorAll("[data-i18n-placeholder]").forEach((el) => {
    const text = messages[getLanguage()][el.dataset.i18nPlaceholder];
    if (text) el.placeholder = text;
  });
}

export async function setLanguage(lang) {
  if (!messages[lang]) return;
  try { localStorage.setItem("lang", lang); } catch {}
  applyLanguage();
  const { data } = await supabase.auth.getSession();
  if (data.session) {
    await supabase.from("profiles").update({ preferred_language: lang }).eq("id", data.session.user.id);
  }
}
