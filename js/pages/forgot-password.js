import * as auth from "../auth.js";
import { validators } from "../validators.js";
import { t, applyLanguage } from "../language.js";
import { byId } from "../app.js";

const form = byId("forgot-password-form");
const button = byId("recovery-button");

function show(id, key) {
  byId("error").hidden = true;
  byId("notice").hidden = true;
  const box = byId(id);
  box.textContent = t(key);
  box.hidden = false;
}

applyLanguage();

form.addEventListener("submit", async (event) => {
  event.preventDefault();
  const email = byId("email").value.trim();
  const problem = validators.forgot({ email });
  if (problem) return show("error", problem);

  byId("error").hidden = true;
  byId("notice").hidden = true;
  byId("loading").hidden = false;
  button.disabled = true;
  try {
    const { error } = await auth.sendReset(email);
    if (error) throw error;
    // Même message que le compte existe ou non.
    show("notice", "ok_forgot");
    form.reset();
  } catch (error) {
    console.error(error);
    show("error", "err_generic");
  } finally {
    byId("loading").hidden = true;
    button.disabled = false;
  }
});
