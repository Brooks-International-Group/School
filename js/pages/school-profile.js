import { supabase } from "../supabase.js";
import { t, applyLanguage } from "../language.js";
import { byId, requireRole, logout } from "../app.js";

// colonne de la table schools -> identifiant dans la page
const fields = {
  name: "school-name", description: "school-description", school_type: "school-type",
  email: "school-email", phone: "school-phone", website: "school-website",
  country_code: "country-code", country_name: "country-name", city: "city",
  address: "address", default_language: "default-language",
};
const button = byId("profile-button");
let schoolId = null;

function show(id, key) {
  byId("error").hidden = true;
  byId("notice").hidden = true;
  byId(id).textContent = t(key);
  byId(id).hidden = false;
}

applyLanguage();
byId("logout-btn").addEventListener("click", logout);
button.disabled = true;

async function load() {
  const context = await requireRole(["director", "school_admin"]);
  const membership = context?.memberships.find((m) => ["director", "school_admin"].includes(m.role));
  if (!membership) return;
  schoolId = membership.school_id;

  byId("loading").hidden = false;
  const { data, error } = await supabase.from("schools")
    .select(["slug", ...Object.keys(fields)].join(",")).eq("id", schoolId).single();
  if (error) throw error;

  for (const [column, id] of Object.entries(fields)) byId(id).value = data[column] ?? "";
  byId("public-page-link").href = `school.html?slug=${encodeURIComponent(data.slug)}`;

  // Seul le directeur peut modifier ; l'administrateur d'école peut seulement lire.
  button.disabled = membership.role !== "director";
}

byId("profile-form").addEventListener("submit", async (event) => {
  event.preventDefault();
  if (button.disabled) return;

  const values = {};
  for (const [column, id] of Object.entries(fields)) values[column] = byId(id).value.trim() || null;
  if (!values.name || !values.email) return show("error", "err_required");
  values.country_code = values.country_code?.toUpperCase() ?? null;

  button.disabled = true;
  byId("error").hidden = true;
  byId("notice").hidden = true;
  const { data, error } = await supabase.from("schools").update(values).eq("id", schoolId).select("id");
  button.disabled = false;

  if (error || !data.length) {
    console.error(error);
    return show("error", "err_generic");
  }
  byId("country-code").value = values.country_code ?? "";
  show("notice", "ok_saved");
});

try {
  await load();
} catch (error) {
  console.error(error);
  show("error", "err_generic");
} finally {
  byId("loading").hidden = true;
}
