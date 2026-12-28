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
    confirm_remove_student: "Remove this student from your school?", confirm_unenroll: "Remove this student from the class?",
    err_class_full: "This class is full.", err_already_enrolled: "This student is already in a class for this year.",
    remove: "Remove", courses: "course(s)", ok_link_created: "Invitation link created. Send it to the invited person.",
    ok_copied: "Link copied.", err_invite_send: "The invitation could not be created.",
    confirm_remove_teacher: "Remove this teacher from your school?",
    confirm_delete_class: "Delete this class, its subjects and teacher assignments?",
    confirm_delete_subject: "Delete this subject and remove it from all classes?",
    delete: "Delete", ok_added: "Added.", ok_deleted: "Deleted.",
    confirm_delete: "Delete this item?", confirm_delete_year: "Delete this year and all its terms?",
    err_dates: "The end date must be after the start date.",
    err_term_range: "The term must be within the academic year.",
    err_duplicate: "This name already exists.", err_in_use: "This item is in use and cannot be deleted.",
    period_upcoming: "Upcoming", period_active: "Active", period_completed: "Completed", period_archived: "Archived",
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
    confirm_remove_student: "Retirer cet élève de ton école ?", confirm_unenroll: "Retirer cet élève de la classe ?",
    err_class_full: "Cette classe est complète.", err_already_enrolled: "Cet élève a déjà une classe pour cette année.",
    remove: "Retirer", courses: "cours", ok_link_created: "Lien d'invitation créé. Envoie-le à la personne invitée.",
    ok_copied: "Lien copié.", err_invite_send: "L'invitation n'a pas pu être créée.",
    confirm_remove_teacher: "Retirer ce professeur de ton école ?",
    confirm_delete_class: "Supprimer cette classe, ses matières et les affectations des professeurs ?",
    confirm_delete_subject: "Supprimer cette matière et la retirer de toutes les classes ?",
    delete: "Supprimer", ok_added: "Ajouté.", ok_deleted: "Supprimé.",
    confirm_delete: "Supprimer cet élément ?", confirm_delete_year: "Supprimer cette année et tous ses trimestres ?",
    err_dates: "La date de fin doit suivre la date de début.",
    err_term_range: "La période doit être comprise dans l'année scolaire.",
    err_duplicate: "Ce nom existe déjà.", err_in_use: "Cet élément est utilisé et ne peut pas être supprimé.",
    period_upcoming: "À venir", period_active: "En cours", period_completed: "Terminée", period_archived: "Archivée",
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
