import { supabase } from "../supabase.js";
import * as auth from "../auth.js";
import { validators } from "../validators.js";
import { t, applyLanguage } from "../language.js";
import { byId, go } from "../app.js";

const form = byId("reset-password-form");
const button = byId("reset-button");

function show(id, key) {
  byId("error").hidden = true;
  byId("notice").hidden = true;
  const box = byId(id);
  box.textContent = t(key);
  box.hidden = false;
}

applyLanguage();
button.disabled = true;

// Lu avant que Supabase ne traite l'adresse : un lien expiré contient "error".
const linkFailed = window.location.hash.includes("error");

// Le lien reçu par courriel ouvre une session temporaire.
const { data: { session } } = await supabase.auth.getSession();
if (!session || linkFailed) show("error", "err_link");
else button.disabled = false;

form.addEventListener("submit", async (event) => {
  event.preventDefault();
  if (button.disabled) return;
  const password = byId("password").value;
  const problem = validators.reset({ password });
  if (problem) return show("error", problem);
  if (password !== byId("confirm-password").value) return show("error", "err_match");

  byId("error").hidden = true;
  byId("loading").hidden = false;
  button.disabled = true;
  try {
    const { error } = await auth.updatePassword(password);
    if (error) throw error;
    await auth.signOut();
    form.reset();
    show("notice", "ok_reset");
    setTimeout(() => go("login.html"), 2500);
  } catch (error) {
    console.error(error);
    show("error", "err_generic");
    button.disabled = false;
  } finally {
    byId("loading").hidden = true;
  }
});
