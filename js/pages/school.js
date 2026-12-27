// Page publique : aucune connexion demandée.
import { supabase } from "../supabase.js";
import { t, applyLanguage } from "../language.js";
import { byId } from "../app.js";

applyLanguage();

// Remplit un lien, ou cache sa ligne si l'information manque.
function setLink(id, text, href) {
  const link = byId(id);
  link.closest(".public-school-detail-row").hidden = !href;
  if (!href) return;
  link.href = href;
  if (text) link.textContent = text;
}

async function load() {
  const slug = new URLSearchParams(window.location.search).get("slug");
  let school = null;
  if (slug) {
    byId("loading").hidden = false;
    const { data, error } = await supabase.rpc("public_school", { p_slug: slug });
    if (error) throw error;
    school = data[0];
  }
  if (!school) {
    byId("error").textContent = t("err_school_unavailable");
    byId("error").hidden = false;
    return;
  }

  // textContent : le texte saisi par une école n'est jamais interprété comme du HTML.
  byId("public-name").textContent = school.name;
  byId("public-type").textContent = t(`type_${school.school_type}`);
  byId("public-description").textContent = school.description ?? "";
  byId("public-description").closest("section").hidden = !school.description;
  byId("public-city").textContent = [school.city, school.country_name].filter(Boolean).join(", ") || "—";

  setLink("public-email", school.email, school.email && `mailto:${school.email}`);
  setLink("public-phone", school.phone, school.phone && `tel:${school.phone.replace(/[^+\d]/g, "")}`);
  // Seules les adresses web sont acceptées (jamais "javascript:").
  setLink("public-website", null, /^https?:\/\//i.test(school.website ?? "") && school.website);

  document.title = `${school.name} | BROOKS-Campus`;
  byId("school-card").hidden = false;
}

try {
  await load();
} catch (error) {
  console.error(error);
  byId("error").textContent = t("err_generic");
  byId("error").hidden = false;
} finally {
  byId("loading").hidden = true;
}
