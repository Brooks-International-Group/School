// Fonctions communes, importées par les scripts de js/pages/.
import * as auth from "./auth.js";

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
