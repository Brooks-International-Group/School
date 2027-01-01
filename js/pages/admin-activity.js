import { supabase } from "../supabase.js";
import { t, getLanguage, applyLanguage } from "../language.js";
import { byId, requireRole, logout } from "../app.js";

const more = byId("activity-more");
const list = byId("activity-list");
let offset = 0;
let current = 0; // ignore les réponses d'un ancien filtre

async function load(reset) {
  const request = ++current;
  if (reset) {
    offset = 0;
    list.replaceChildren();
    byId("activity-empty").hidden = true;
  }
  more.disabled = true;
  byId("error").hidden = true;
  byId("loading").hidden = false;

  const { data, error } = await supabase.rpc("admin_activity",
    { p_filter: byId("activity-filter").value, p_offset: offset });
  if (request !== current) return;
  byId("loading").hidden = true;
  more.disabled = false;
  if (error) {
    console.error(error);
    byId("error").textContent = t("err_generic");
    byId("error").hidden = false;
    return;
  }

  // 51 lignes demandées : la 51e indique seulement qu'il en reste.
  const page = data.slice(0, 50);
  offset += page.length;
  more.hidden = data.length <= 50;
  byId("activity-empty").hidden = offset > 0;
  const format = new Intl.DateTimeFormat(getLanguage(), { dateStyle: "medium", timeStyle: "short" });

  for (const entry of page) {
    const row = byId("activity-template").content.firstElementChild.cloneNode(true);
    row.querySelector(".row-name").textContent = t(`log_${entry.action}`);
    const extra = Object.entries(entry.details ?? {}).map(([key, value]) => `${key}: ${value}`);
    row.querySelector(".row-details").textContent =
      [entry.actor || "—", entry.school, ...extra, format.format(new Date(entry.created_at))]
        .filter(Boolean).join(" · ");
    list.append(row);
  }
}

applyLanguage();
byId("logout-btn").addEventListener("click", logout);

try {
  if (await requireRole(["platform_admin"])) {
    byId("activity-filter").addEventListener("change", () => load(true));
    more.addEventListener("click", () => load(false));
    await load(true);
  }
} catch (error) {
  console.error(error);
  byId("error").textContent = t("err_generic");
  byId("error").hidden = false;
}
