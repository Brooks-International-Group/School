import { supabase } from "../supabase.js";
import { t, applyLanguage } from "../language.js";
import { byId, requireRole, logout } from "../app.js";

let schools = [];

function show(id, key) {
  byId("error").hidden = true;
  byId("notice").hidden = true;
  byId(id).textContent = t(key);
  byId(id).hidden = false;
}

function fail(error) {
  console.error(error);
  show("error", "err_generic");
}

const stateOf = (school) => (school.status === "active" ? school.verification_status : school.status);
const join = (...parts) => parts.filter(Boolean).join(" · ");

function render() {
  const search = byId("school-search").value.trim().toLowerCase();
  const filter = byId("school-filter").value;
  const found = schools.filter((s) => (filter === "all" || stateOf(s) === filter)
    && join(s.name, s.email, s.city, s.director_email).toLowerCase().includes(search));
  const list = byId("school-list");
  list.replaceChildren();
  byId("school-empty").hidden = found.length > 0;

  for (const school of found) {
    const card = byId("school-template").content.firstElementChild.cloneNode(true);
    const set = (selector, text) => { card.querySelector(selector).textContent = text; };
    const state = stateOf(school);
    set(".school-name", school.name);
    set(".school-contact", join(school.email, school.phone, school.website));
    set(".school-details", join(school.city, school.country_name, school.director, school.director_email));
    set(".school-status", t(`status_${state}`));

    const actions = {
      approve: { label: state === "suspended" ? "reactivate" : "approve", hidden: state === "verified" },
      reject: { label: "reject", hidden: state === "rejected" },
      suspend: { label: "suspend", hidden: state === "suspended" },
    };
    for (const [action, { label, hidden }] of Object.entries(actions)) {
      const button = card.querySelector(`.school-${action}`);
      button.textContent = t(label);
      button.hidden = hidden;
      button.addEventListener("click", async () => {
        if (!window.confirm(`${t(label)} : ${school.name} ?`)) return;
        button.disabled = true;
        const { error } = await supabase.rpc("admin_set_school", { p_school: school.id, p_action: action });
        if (error) {
          button.disabled = false;
          return fail(error);
        }
        show("notice", "ok_saved");
        await refresh().catch(fail);
      });
    }
    list.append(card);
  }
}

async function refresh() {
  const { data, error } = await supabase.rpc("admin_schools");
  if (error) throw error;
  schools = data;
  render();
}

applyLanguage();
byId("logout-btn").addEventListener("click", logout);
byId("school-search").addEventListener("input", render);
byId("school-filter").addEventListener("change", render);

try {
  if (await requireRole(["platform_admin"])) {
    byId("loading").hidden = false;
    await refresh();
  }
} catch (error) {
  fail(error);
} finally {
  byId("loading").hidden = true;
}
