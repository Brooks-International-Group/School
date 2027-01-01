import { toEmail } from "../validators.js";
import { supabase } from "../supabase.js";
import { t, applyLanguage } from "../language.js";
import { byId, requireRole, logout } from "../app.js";

const button = byId("link-button");

function show(id, key) {
  byId("error").hidden = true;
  byId("notice").hidden = true;
  byId(id).textContent = t(key);
  byId(id).hidden = false;
}

applyLanguage();
byId("logout-btn").addEventListener("click", logout);
button.disabled = true;

byId("link-form").addEventListener("submit", async (event) => {
  event.preventDefault();
  if (button.disabled) return;

  const p_email = toEmail(byId("child-email").value);
  const p_relationship = byId("relationship").value;
  if (!p_relationship) return show("error", "err_required");
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(p_email)) return show("error", "err_email");

  button.disabled = true;
  byId("error").hidden = true;
  byId("notice").hidden = true;
  byId("loading").hidden = false;
  const { error } = await supabase.rpc("request_child_link", { p_email, p_relationship });
  byId("loading").hidden = true;
  button.disabled = false;

  if (error) {
    console.error(error);
    return show("error", "err_generic");
  }
  byId("link-form").reset();
  show("notice", "ok_link_request");
});

try {
  if (await requireRole(["parent"])) button.disabled = false;
} catch (error) {
  console.error(error);
  show("error", "err_generic");
}
