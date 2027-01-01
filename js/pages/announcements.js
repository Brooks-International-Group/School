import { supabase } from "../supabase.js";
import { t, applyLanguage } from "../language.js";
import { byId, requireRole, logout } from "../app.js";

const button = byId("announcement-button");
let schoolId = null;

function show(id, text) {
  byId("error").hidden = true;
  byId("notice").hidden = true;
  byId(id).textContent = text;
  byId(id).hidden = false;
}

applyLanguage();
byId("logout-btn").addEventListener("click", logout);
button.disabled = true;

byId("announcement-form").addEventListener("submit", async (event) => {
  event.preventDefault();
  if (button.disabled) return;
  const p_title = byId("announcement-title").value.trim();
  const p_body = byId("announcement-body").value.trim();
  const select = byId("announcement-audience");
  if (!p_title || !p_body) return show("error", t("err_required"));
  if (!window.confirm(`${t("confirm_publish")} (${select.selectedOptions[0].textContent})`)) return;

  button.disabled = true;
  byId("loading").hidden = false;
  const { data, error } = await supabase.rpc("send_announcement",
    { p_school: schoolId, p_audience: select.value, p_title, p_body });
  byId("loading").hidden = true;
  button.disabled = false;

  if (error) {
    console.error(error);
    const known = { too_fast: "err_announcement_fast", not_allowed: "err_announcement_school" };
    return show("error", t(known[error.message] ?? "err_generic"));
  }
  byId("announcement-form").reset();
  show("notice", `${t("ok_announcement")} ${data}`);
});

try {
  const context = await requireRole(["director", "school_admin"]);
  const membership = context?.memberships.find((m) => ["director", "school_admin"].includes(m.role));
  if (membership) {
    schoolId = membership.school_id;
    button.disabled = false;
  }
} catch (error) {
  console.error(error);
  show("error", t("err_generic"));
}
