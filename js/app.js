// Fonctions communes, importées par les scripts de js/pages/.
import * as auth from "./auth.js";
import { getLanguage, setLanguage } from "./language.js";
import { translatePage } from "./translate.js";

export const byId = (id) => document.getElementById(id);
export const go = (page) => window.location.assign(page);

export async function logout() {
  await auth.signOut();
  go("login.html");
}

// À appeler en haut d'une page protégée : await requireRole(["teacher"])
// (La vraie protection des données reste les règles RLS.)
export async function requireRole(roles) {
  const context = await auth.getContext();
  if (!context) return go("login.html");
  if (context.profile.account_status !== "active") return logout();
  if (roles && !roles.some((role) => context.roles.includes(role))) return go(auth.homeFor(context.roles));
  return context;
}

// Sélecteur de langue ajouté automatiquement aux pages qui n'en ont pas.
function addLanguageSwitcher() {
  if (byId("language-select")) return;
  const select = document.createElement("select");
  select.id = "language-select";
  select.className = "language-switcher";
  select.setAttribute("aria-label", "Language / Langue");
  select.add(new Option("English", "en"));
  select.add(new Option("Français", "fr"));
  select.value = getLanguage();
  select.addEventListener("change", async () => {
    select.disabled = true;
    await setLanguage(select.value); // mémorisée dans le navigateur et dans le profil
    window.location.reload();
  });
  (document.querySelector('[class$="sidebar-bottom"]') ?? document.body).prepend(select);
}
translatePage();
addLanguageSwitcher();
