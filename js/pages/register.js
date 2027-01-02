import * as auth from "../auth.js";
import { validators } from "../validators.js";
import { t, getLanguage, setLanguage, applyLanguage } from "../language.js";
import { byId, go } from "../app.js";

const form = byId("register-form");
const button = byId("register-button");
const select = byId("language-select");

function show(id, key) {
  byId("error").hidden = true;
  byId("notice").hidden = true;
  const box = byId(id);
  box.textContent = t(key);
  box.hidden = false;
}

function setBusy(busy) {
  button.disabled = busy;
  byId("loading").hidden = !busy;
}

select.value = getLanguage();
applyLanguage();
select.addEventListener("change", () => setLanguage(select.value));

form.addEventListener("submit", async (event) => {
  event.preventDefault();
  byId("error").hidden = true;
  byId("notice").hidden = true;

  const values = {
    firstName: byId("first-name").value.trim(),
    lastName: byId("last-name").value.trim(),
    email: byId("email").value.trim(),
    password: byId("password").value,
    language: select.value,
  };
  const problem = validators.register(values);
  if (problem) return show("error", problem);
  if (!byId("accept-terms")?.checked) return show("error", "err_terms");

  setBusy(true);
  try {
    const { data, error } = await auth.signUp(values);
    if (error) throw error;
    // Session immédiate (confirmation par courriel désactivée) : on continue.
    if (data.session) return go(auth.homeFor([]));
    form.reset();
    select.value = values.language;
    show("notice", "ok_register");
  } catch (error) {
    console.error(error);
    show("error", "err_generic");
  } finally {
    setBusy(false);
  }
});
