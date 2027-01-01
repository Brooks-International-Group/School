// Traduit les textes écrits dans le HTML. Clé : le texte anglais exact.
import { getLanguage } from "./language.js";

const fr = Object.fromEntries(`
Dashboard|Tableau de bord
School profile|Profil de l'école
Academic years|Années scolaires
Classes|Classes
Teachers|Professeurs
Students|Élèves
Parents|Parents
Announcements|Annonces
Schools|Écoles
Users|Utilisateurs
Reports|Signalements
Activity|Activité
My classes|Mes classes
Schedule|Planning
Enrollment|Inscription
Link a child|Lier un enfant
Consent|Consentement
Notifications|Notifications
Sign out|Se déconnecter
Log out|Se déconnecter
Sign in|Se connecter
Back to home|Retour à l'accueil
Back to sign in|Retour à la connexion
Back to dashboard|Retour au tableau de bord
Back to schedule|Retour au planning
Sign in to your account|Connecte-toi à ton compte
Welcome back|Bon retour
Email address|Adresse e-mail
Password|Mot de passe
Forgot password?|Mot de passe oublié ?
Remember me|Se souvenir de moi
New to the platform?|Nouveau sur la plateforme ?
Create an account|Créer un compte
Create your account|Crée ton compte
Create account|Créer le compte
First name|Prénom
Last name|Nom
Preferred language|Langue préférée
Create password|Créer un mot de passe
Use at least 8 characters.|Au moins 8 caractères.
Already have an account?|Tu as déjà un compte ?
I accept the|J'accepte les
Forgot your password?|Mot de passe oublié ?
Send recovery link|Envoyer le lien
Create a new password|Crée un nouveau mot de passe
New password|Nouveau mot de passe
Confirm new password|Confirme le mot de passe
Update password|Modifier le mot de passe
Set up your school|Crée ton école
School name|Nom de l'école
School email|E-mail de l'école
Create school|Créer l'école
School description|Description de l'école
School type|Type d'école
Phone number|Téléphone
School website|Site web de l'école
Country code|Code du pays
Country name|Pays
City|Ville
Street address|Adresse
Default language|Langue par défaut
Save changes|Enregistrer
View public page|Voir la page publique
Add academic year|Ajouter l'année
Add academic term|Ajouter la période
Academic year|Année scolaire
Status|Statut
Start date|Date de début
End date|Date de fin
Grade levels|Niveaux
Grade level|Niveau
Subjects|Matières
Subject|Matière
Add grade level|Ajouter le niveau
Create class|Créer la classe
Add subject|Ajouter la matière
Link subject|Lier la matière
Class name|Nom de la classe
Student capacity|Nombre de places
Invite a teacher|Inviter un professeur
Invite a student|Inviter un élève
Invite a parent|Inviter un parent
Send invitation|Créer l'invitation
Create invitation|Créer l'invitation
Copy link|Copier le lien
Assign subject|Attribuer la matière
Enroll student|Inscrire l'élève
Enrollment requests|Demandes d'inscription
Pending requests|Demandes en attente
Verified links|Liens vérifiés
Upcoming classes|Prochains cours
Upcoming sessions|Prochains cours
Schedule a session|Programmer un cours
Schedule session|Programmer
Session title|Titre du cours
Description|Description
Start date and time|Date et heure de début
Duration (minutes)|Durée (minutes)
View schedule|Voir le planning
Join classroom|Rejoindre la salle
Leave classroom|Quitter la salle
Enable sound|Activer le son
Waiting for your teacher...|En attente du professeur...
Share screen|Partager l'écran
Questions|Questions
Send question|Envoyer la question
Send message|Envoyer le message
No questions yet.|Aucune question pour l'instant.
Attendance|Présences
Refresh|Actualiser
Request enrollment|Demander l'inscription
Submit enrollment request|Envoyer la demande
My requests|Mes demandes
Linked children|Enfants liés
Manage consent|Gérer l'accord
Send link request|Envoyer la demande
Select your child|Choisis ton enfant
Online classes consent|Accord pour les cours en ligne
What you are agreeing to|Ce que tu acceptes
Your child will be able to attend live online classes organized by their school through BROOKS-Campus.|Ton enfant pourra suivre les cours en direct organisés par son école sur BROOKS-Campus.
Your child's first and last name may be visible to the teacher and other authorized participants during these classes.|Le prénom et le nom de ton enfant peuvent être visibles du professeur et des autres participants autorisés pendant ces cours.
Live classes are not recorded by BROOKS-Campus.|Les cours en direct ne sont pas enregistrés par BROOKS-Campus.
You may withdraw your consent at any time. Withdrawing consent may affect your child's ability to access online classes.|Tu peux retirer ton accord à tout moment. Ton enfant pourrait alors ne plus accéder aux cours en ligne.
I am the parent or legal guardian and I have read this text.|Je suis le parent ou le tuteur légal et j'ai lu ce texte.
Grant consent|Donner mon accord
Deny consent|Refuser
Withdraw consent|Retirer mon accord
Consent history|Historique des accords
Mark as read|Marquer comme lu
Mark all as read|Tout marquer comme lu
Publish announcement|Publier l'annonce
Audience|Destinataires
Everyone|Tout le monde
Message|Message
Select|Choisir
`.trim().split("\n").map((line) => line.split("|")));

const missing = new Set();
export function translate(text) {
  const key = text.replace(/\s+/g, " ").trim();
  if (getLanguage() !== "fr" || !key) return text;
  if (fr[key]) return text.replace(text.trim(), fr[key]);
  if (/[A-Za-z]{3}/.test(key)) missing.add(key);
  return text;
}

function walk(root) {
  const nodes = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  while (nodes.nextNode()) {
    const node = nodes.currentNode;
    if (!node.parentElement?.closest("script, style")) node.nodeValue = translate(node.nodeValue);
  }
  for (const element of root.querySelectorAll("[placeholder], [aria-label]")) {
    for (const name of ["placeholder", "aria-label"]) {
      if (element.hasAttribute(name)) element.setAttribute(name, translate(element.getAttribute(name)));
    }
  }
}

// Appelée avant l'affichage des données : les noms saisis par les utilisateurs ne sont pas traduits.
export function translatePage() {
  document.documentElement.lang = getLanguage();
  walk(document.body);
  document.querySelectorAll("template").forEach((template) => walk(template.content));
  if (missing.size) console.info("Textes non traduits :", [...missing]);
}
