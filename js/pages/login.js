import { translate } from "../translate.js";
import * as auth from "../auth.js";
import { validators, toEmail } from "../validators.js";
import { t, setLanguage } from "../language.js";
import { go, byId } from "../app.js";

const form = byId("loginForm");
const alertBox = byId("loginAlert");
const button = byId("loginButton");
const label = button.querySelector(".button-text");

function showAlert(key) {
  alertBox.textContent = t(key);
  alertBox.hidden = false;
}

function setFieldError(field, key) {
  byId(`${field}Error`).textContent = key ? t(key) : "";
  byId(field).setAttribute("aria-invalid", key ? "true" : "false");
}

function setBusy(busy) {
  button.disabled = busy;
  label.textContent = busy ? "..." : translate("Sign in");
}

// Vérifie le compte puis envoie vers le bon tableau de bord.
async function enter() {
  const context = await auth.getContext();
  if (!context) return;
  if (context.profile.account_status !== "active") {
    await auth.signOut();
    return showAlert("err_suspended");
  }
  await setLanguage(context.profile.preferred_language);
  go(auth.homeFor(context.roles));
}

form.addEventListener("submit", async (event) => {
  event.preventDefault();
  alertBox.hidden = true;

  const email = toEmail(byId("email").value);
  const password = byId("password").value;

  setFieldError("email", null);
  setFieldError("password", null);
  const problem = validators.login({ email, password });
  if (problem) {
    const field = problem === "err_email" ? "email" : "password";
    setFieldError(field, problem);
    return byId(field).focus();
  }

  setBusy(true);
  try {
    // Décoché : la session s'arrête à la fermeture de l'onglet.
    try { localStorage.setItem("remember", byId("rememberMe").checked ? "1" : "0"); } catch {}
    const { error } = await auth.signIn({ email, password });
    if (error) return showAlert("err_login");
    await enter();
  } catch (error) {
    console.error(error);
    showAlert("err_generic");
  } finally {
    setBusy(false);
  }
});

byId("currentYear").textContent = new Date().getFullYear();

// Déjà connecté ? On n'affiche pas le formulaire une deuxième fois.
enter().catch((error) => console.error(error));
