import { supabase } from "../supabase.js";
import { t, applyLanguage } from "../language.js";
import { byId, requireRole, logout } from "../app.js";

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

function render(users) {
  const list = byId("user-list");
  list.replaceChildren();
  byId("user-empty").hidden = users.length > 0;

  for (const user of users) {
    const card = byId("user-template").content.firstElementChild.cloneNode(true);
    const set = (selector, text) => { card.querySelector(selector).textContent = text; };
    const name = user.full_name || user.email;
    set(".user-initial", name.charAt(0).toUpperCase());
    set(".user-name", name);
    set(".user-email", user.email);
    const roles = user.roles.map((r) => `${t(`role_${r.role}`)} – ${r.school}`);
    if (user.is_admin) roles.unshift(t("role_platform_admin"));
    set(".user-roles", roles.join(", ") || "—");
    set(".user-status", t(`status_${user.account_status}`));

    const suspend = card.querySelector(".user-suspend");
    const reactivate = card.querySelector(".user-reactivate");
    suspend.textContent = t("suspend");
    reactivate.textContent = t("reactivate");
    suspend.hidden = user.is_admin || user.account_status !== "active";
    reactivate.hidden = user.is_admin || user.account_status !== "suspended";

    const change = async (button, p_status) => {
      if (!window.confirm(`${button.textContent} : ${user.email} ?`)) return;
      button.disabled = true;
      const { error } = await supabase.rpc("admin_set_account", { p_user: user.id, p_status });
      if (error) {
        button.disabled = false;
        return fail(error);
      }
      show("notice", "ok_saved");
      await refresh().catch(fail);
    };
    suspend.addEventListener("click", () => change(suspend, "suspended"));
    reactivate.addEventListener("click", () => change(reactivate, "active"));
    list.append(card);
  }
}

async function refresh() {
  const { data, error } = await supabase.rpc("admin_users", {
    p_search: byId("user-search").value.trim(),
    p_status: byId("user-filter").value,
  });
  if (error) throw error;
  render(data);
}

async function search() {
  byId("user-search-button").disabled = true;
  byId("loading").hidden = false;
  try { await refresh(); }
  catch (error) { fail(error); }
  finally {
    byId("user-search-button").disabled = false;
    byId("loading").hidden = true;
  }
}

applyLanguage();
byId("logout-btn").addEventListener("click", logout);
byId("user-search-form").addEventListener("submit", (event) => {
  event.preventDefault();
  byId("error").hidden = true;
  byId("notice").hidden = true;
  search();
});

try {
  if (await requireRole(["platform_admin"])) await search();
} catch (error) {
  fail(error);
}
