import { supabase } from "../supabase.js";
import { t, applyLanguage } from "../language.js";
import { byId, go, logout } from "../app.js";

const form = byId("invite-form");
const button = byId("accept-button");

function show(id, key) {
  byId("error").hidden = true;
  byId("notice").hidden = true;
  const box = byId(id);
  box.textContent = t(key);
  box.hidden = false;
}

applyLanguage();
byId("logout-btn").addEventListener("click", logout);

const fromUrl = new URLSearchParams(window.location.search).get("token");
let saved = null;
try { saved = localStorage.getItem("invite"); } catch {}
const token = fromUrl || saved;

const { data: { session } } = await supabase.auth.getSession();

if (!token) {
  show("error", "err_invite_invalid");
} else if (!session) {
  // On garde le lien pour le retrouver après la connexion ou l'inscription.
  try { localStorage.setItem("invite", token); } catch {}
  byId("invite-guest").hidden = false;
} else {
  try { localStorage.removeItem("invite"); } catch {}
  history.replaceState(null, "", `?token=${encodeURIComponent(token)}`);
  form.hidden = false;
  byId("logout-btn").hidden = false;
}

form.addEventListener("submit", async (event) => {
  event.preventDefault();
  button.disabled = true;
  byId("loading").hidden = false;
  const { error } = await supabase.functions.invoke("invitations", { body: { action: "accept", token } });
  byId("loading").hidden = true;

  if (!error) {
    show("notice", "ok_invite");
    form.hidden = true;
    // login.html reconnaît le rôle et ouvre le bon tableau de bord.
    setTimeout(() => go("login.html"), 2000);
    return;
  }
  let code = "";
  try { code = (await error.context.json()).error; } catch {}
  const keys = { invalid: "err_invite_invalid", wrong_email: "err_invite_email", member: "err_invite_member" };
  if (code === "wrong_email") {
    // Permet de changer de compte sans perdre l'invitation.
    try { localStorage.setItem("invite", token); } catch {}
  }
  show("error", keys[code] ?? "err_generic");
  button.disabled = false;
});
