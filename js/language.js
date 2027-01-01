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
    status_active: "Active", status_deleted: "Deleted",
    role_director: "Director", role_school_admin: "School admin", role_teacher: "Teacher",
    role_student: "Student", role_parent: "Parent", role_platform_admin: "Platform administrator",
    suspend: "Suspend", reactivate: "Reactivate",
    att_attended: "lessons attended", att_no_record: "No attendance recorded",
    att_present: "Present", att_left: "Left", att_absent: "Absent", att_arrived: "arrived",
    att_present_count: "students present", att_empty: "No students are enrolled in this class.",
    teacher_label: "Teacher", hidden_label: "Hidden", hide_message: "Hide", show_message: "Show",
    err_chat_fast: "Wait a few seconds before sending another message.", err_chat_closed: "Questions are closed for this session.",
    err_select_class: "Select a class first.", confirm_reject_request: "Refuse this enrollment request?",
    ok_request_sent: "Request sent to your school.", err_already_requested: "You already have a pending request for this year.",
    request_pending: "Pending", request_approved: "Approved", request_rejected: "Rejected",
    request_suspended: "Suspended", request_withdrawn: "Withdrawn",
    join_class: "Join class",
    confirm_withdraw: "Withdraw your consent? Your child will no longer be able to join live classes.",
    approve: "Approve", reject: "Reject",
    confirm_approve_link: "Have you checked that this adult is the child's parent or guardian?",
    confirm_reject_link: "Refuse or remove this link? The parent will lose access to this child.",
    rel_mother: "Mother", rel_father: "Father", rel_guardian: "Guardian", rel_other: "Other",
    ok_link_request: "If this address matches a student at your school, the school will review your request.",
    child_hidden: "Child awaiting verification", no_class: "No class yet",
    link_pending: "Link awaiting school verification", link_verified: "Link verified", link_rejected: "Link rejected",
    consent_none: "Consent not given", consent_pending: "Consent pending", consent_granted: "Consent given",
    consent_denied: "Consent refused", consent_revoked: "Consent withdrawn",
    conn_offline: "Not connected", conn_connecting: "Connecting...", conn_connected: "Connected", conn_reconnecting: "Reconnecting...",
    mic_on: "Turn microphone on", mic_off: "Mute microphone", camera_on: "Turn camera on", camera_off: "Turn camera off",
    screen_start: "Share screen", screen_stop: "Stop sharing", participants: "participant(s)",
    err_session_missing: "Open the classroom from your schedule.", err_too_early: "The classroom opens 30 minutes before the lesson.",
    err_closed: "This session is closed.", err_forbidden: "You do not have access to this classroom.",
    err_devices: "Allow access to your camera and microphone, then try again.",
    open_classroom: "Open classroom", cancel_session: "Cancel", confirm_cancel: "Cancel this session?",
    ok_scheduled: "Session scheduled.", ok_cancelled: "Session cancelled.",
    err_past: "Choose a date and time in the future.", err_duration: "Duration must be between 15 and 240 minutes.",
    err_overlap: "The teacher or the class already has a session at this time.",
    err_unverified: "Your school must be verified before scheduling sessions.",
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
    status_active: "Actif", status_deleted: "Supprimé",
    role_director: "Directeur", role_school_admin: "Administrateur d'école", role_teacher: "Professeur",
    role_student: "Élève", role_parent: "Parent", role_platform_admin: "Administrateur de la plateforme",
    suspend: "Suspendre", reactivate: "Réactiver",
    att_attended: "cours suivis", att_no_record: "Aucune présence enregistrée",
    att_present: "Présent", att_left: "Parti", att_absent: "Absent", att_arrived: "arrivé à",
    att_present_count: "élèves présents", att_empty: "Aucun élève n'est inscrit dans cette classe.",
    teacher_label: "Professeur", hidden_label: "Masqué", hide_message: "Masquer", show_message: "Afficher",
    err_chat_fast: "Attends quelques secondes avant un autre message.", err_chat_closed: "Les questions sont fermées pour ce cours.",
    err_select_class: "Choisis d'abord une classe.", confirm_reject_request: "Refuser cette demande d'inscription ?",
    ok_request_sent: "Demande envoyée à ton école.", err_already_requested: "Tu as déjà une demande en attente pour cette année.",
    request_pending: "En attente", request_approved: "Approuvée", request_rejected: "Refusée",
    request_suspended: "Suspendue", request_withdrawn: "Retirée",
    join_class: "Rejoindre le cours",
    confirm_withdraw: "Retirer ton accord ? Ton enfant ne pourra plus rejoindre les cours en direct.",
    approve: "Approuver", reject: "Refuser",
    confirm_approve_link: "As-tu vérifié que cet adulte est bien le parent ou le tuteur de l'enfant ?",
    confirm_reject_link: "Refuser ou retirer ce lien ? Le parent n'aura plus accès à cet enfant.",
    rel_mother: "Mère", rel_father: "Père", rel_guardian: "Tuteur", rel_other: "Autre",
    ok_link_request: "Si cette adresse correspond à un élève de votre école, l'école examinera votre demande.",
    child_hidden: "Enfant en attente de vérification", no_class: "Pas encore de classe",
    link_pending: "Lien en attente de vérification par l'école", link_verified: "Lien vérifié", link_rejected: "Lien refusé",
    consent_none: "Accord non donné", consent_pending: "Accord en attente", consent_granted: "Accord donné",
    consent_denied: "Accord refusé", consent_revoked: "Accord retiré",
    conn_offline: "Non connecté", conn_connecting: "Connexion...", conn_connected: "Connecté", conn_reconnecting: "Reconnexion...",
    mic_on: "Activer le micro", mic_off: "Couper le micro", camera_on: "Activer la caméra", camera_off: "Couper la caméra",
    screen_start: "Partager l'écran", screen_stop: "Arrêter le partage", participants: "participant(s)",
    err_session_missing: "Ouvre la salle depuis ton planning.", err_too_early: "La salle ouvre 30 minutes avant le cours.",
    err_closed: "Ce cours est terminé.", err_forbidden: "Tu n'as pas accès à cette salle.",
    err_devices: "Autorise la caméra et le micro, puis réessaie.",
    open_classroom: "Ouvrir la salle", cancel_session: "Annuler", confirm_cancel: "Annuler ce cours ?",
    ok_scheduled: "Cours programmé.", ok_cancelled: "Cours annulé.",
    err_past: "Choisis une date et une heure à venir.", err_duration: "La durée doit être entre 15 et 240 minutes.",
    err_overlap: "Le professeur ou la classe a déjà un cours à cette heure.",
    err_unverified: "Ton école doit être approuvée avant de programmer des cours.",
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
