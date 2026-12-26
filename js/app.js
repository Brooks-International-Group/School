// Seul script à mettre dans chaque page : <script type="module" src="js/app.js"></script>
import { supabase } from "./supabase.js";
import * as auth from "./auth.js";
import { validators } from "./validators.js";
import { t, getLanguage, setLanguage, applyLanguage } from "./language.js";

const byId = (id) => document.getElementById(id);
const go = (page) => window.location.assign(page);
const toggle = (id, visible) => { const el = byId(id); if (el) el.hidden = !visible; };

export function notify(key, isError = false) {
  const box = byId(isError ? "error" : "notice");
  toggle(isError ? "notice" : "error", false);
  if (!box) return;
  box.textContent = t(key);
  box.hidden = false;
}

function onSubmit(formId, check, action) {
  const form = byId(formId);
  if (!form) return;
  form.noValidate = true;
  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    const value = (id) => byId(id)?.value ?? "";
    const values = {
      firstName: value("first-name").trim(), lastName: value("last-name").trim(),
      email: value("email").trim(), password: value("password"),
    };
    const problem = check(values);
    if (problem) return notify(problem, true);
    const button = form.querySelector('[type="submit"]');
    if (button) button.disabled = true;
    toggle("error", false);
    toggle("loading", true);
    try { await action(values); }
    catch (error) { console.error(error); notify("err_generic", true); }
    finally { if (button) button.disabled = false; toggle("loading", false); }
  });
}

onSubmit("login-form", validators.login, async (v) => {
  const { error } = await auth.signIn(v);
  if (error) return notify("err_login", true);
  const context = await auth.getContext();
  if (context.profile.account_status !== "active") {
    await auth.signOut();
    return notify("err_suspended", true);
  }
  await setLanguage(context.profile.preferred_language);
  go(auth.homeFor(context.roles));
});

onSubmit("register-form", validators.register, async (v) => {
  const { data, error } = await auth.signUp(v);
  if (error) throw error;
  if (data.session) return go("school-setup.html");
  notify("ok_register");
});

onSubmit("forgot-password-form", validators.forgot, async ({ email }) => {
  const { error } = await auth.sendReset(email);
  if (error) throw error;
  notify("ok_forgot");
});

onSubmit("reset-password-form", validators.reset, async ({ password }) => {
  const { error } = await auth.updatePassword(password);
  if (error) throw error;
  notify("ok_reset");
});

byId("logout-btn")?.addEventListener("click", async () => {
  await auth.signOut();
  go("login.html");
});

const select = byId("language-select");
if (select) {
  select.value = getLanguage();
  select.addEventListener("change", () => setLanguage(select.value));
}
applyLanguage();

// Page protégée : <body data-auth="required"> ou <body data-role="director,school_admin">
// (La vraie protection des données reste les règles RLS.)
const { auth: needsAuth, role } = document.body.dataset;
if (needsAuth || role) {
  document.body.hidden = true;
  try {
    const context = await auth.getContext();
    if (!context) go("login.html");
    else if (context.profile.account_status !== "active") { await supabase.auth.signOut(); go("login.html"); }
    else if (role && !role.split(",").some((r) => context.roles.includes(r.trim()))) go(auth.homeFor(context.roles));
    else document.body.hidden = false;
  } catch (error) {
    console.error(error);
    document.body.hidden = false;
    document.querySelector("main")?.setAttribute("hidden", "");
    notify("err_generic", true);
  }
}
