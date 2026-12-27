import { supabase } from "../supabase.js";
import { validators } from "../validators.js";
import { t, applyLanguage } from "../language.js";
import { byId, go, requireRole } from "../app.js";

const form = byId("school-form");
const button = byId("school-button");

function showError(key) {
  const box = byId("error");
  box.textContent = t(key);
  box.hidden = false;
}

applyLanguage();
button.disabled = true;

try {
  // Un nouveau directeur n'a pas encore de rôle : on exige seulement la connexion.
  const context = await requireRole();
  if (context) {
    // Déjà membre d'une école : pas de deuxième création.
    if (context.roles.length) go(context.roles.includes("director") ? "director-dashboard.html" : "login.html");
    else button.disabled = false;
  }
} catch (error) {
  console.error(error);
  showError("err_generic");
}

form.addEventListener("submit", async (event) => {
  event.preventDefault();
  if (button.disabled) return;
  byId("error").hidden = true;

  const name = byId("school-name").value.trim();
  const email = byId("school-email").value.trim();
  if (!name) return showError("err_required");
  const problem = validators.forgot({ email });
  if (problem) return showError(problem);

  // Adresse courte unique, par exemple "lycee-saint-jean-4f2a9c1b".
  const base = name.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase()
    .replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 60);
  const slug = `${base || "school"}-${crypto.randomUUID().slice(0, 8)}`;

  button.disabled = true;
  byId("loading").hidden = false;
  const { error } = await supabase.rpc("create_school", { p_name: name, p_slug: slug, p_email: email });
  byId("loading").hidden = true;

  if (error) {
    console.error(error);
    button.disabled = false;
    return showError("err_generic");
  }
  go("director-dashboard.html");
});
