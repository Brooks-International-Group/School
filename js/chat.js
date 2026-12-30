// Panneau des questions, commun au professeur et à l'élève.
import { supabase } from "./supabase.js";
import { getContext } from "./auth.js";
import { t, getLanguage } from "./language.js";
import { byId } from "./app.js";

const sessionId = new URLSearchParams(window.location.search).get("session");
const form = byId("chat-form");
const input = byId("chat-input");
const button = byId("chat-button");
const list = byId("chat-list");
let sender = null; // { school_id, sender_membership_id, message_type }

function showError(key) {
  byId("chat-error").textContent = t(key);
  byId("chat-error").hidden = !key;
}

function render(messages) {
  const atBottom = list.scrollHeight - list.scrollTop - list.clientHeight < 40;
  list.querySelectorAll(".chat-message").forEach((element) => element.remove());
  byId("chat-empty").hidden = messages.length > 0;
  const format = new Intl.DateTimeFormat(getLanguage(), { timeStyle: "short" });

  for (const item of messages) {
    const row = byId("message-template").content.firstElementChild.cloneNode(true);
    const hidden = item.status === "hidden";
    row.querySelector(".message-author").textContent =
      `${item.author || "—"}${item.by_teacher ? ` (${t("teacher_label")})` : ""}`;
    row.querySelector(".message-time").textContent = format.format(new Date(item.created_at));
    // textContent : un message n'est jamais interprété comme du HTML.
    row.querySelector(".message-text").textContent = hidden ? `[${t("hidden_label")}] ${item.message}` : item.message;

    const hide = row.querySelector(".message-hide");
    hide.hidden = !item.can_moderate;
    hide.textContent = t(hidden ? "show_message" : "hide_message");
    hide.addEventListener("click", async () => {
      hide.disabled = true;
      const { data: { user } } = await supabase.auth.getUser();
      const { error } = await supabase.from("chat_messages")
        .update({ status: hidden ? "visible" : "hidden", moderated_by: user.id, moderated_at: new Date().toISOString() })
        .eq("id", item.id);
      if (error) { console.error(error); showError("err_generic"); }
      await refresh();
    });
    list.append(row);
  }
  if (atBottom) list.scrollTop = list.scrollHeight;
}

let latest = 0;
async function refresh() {
  const request = ++latest;
  const { data, error } = await supabase.rpc("session_messages", { p_session: sessionId });
  if (error) return console.error(error);
  if (request === latest) render(data); // ignore une réponse dépassée
}

form.addEventListener("submit", async (event) => {
  event.preventDefault();
  const message = input.value.trim();
  if (!sender || !message || button.disabled) return;
  button.disabled = true;
  showError(null);
  const { error } = await supabase.from("chat_messages").insert({ ...sender, live_session_id: sessionId, message });
  button.disabled = false;
  if (error) {
    console.error(error);
    const known = { too_fast: "err_chat_fast", chat_closed: "err_chat_closed" };
    return showError(known[error.message] ?? "err_generic");
  }
  input.value = "";
  await refresh();
});

async function start() {
  button.disabled = true;
  const context = await getContext();
  if (!context || !sessionId) return; // le script de la page gère la redirection

  // La base ne renvoie le cours que si la personne y a accès.
  const { data: session, error } = await supabase.from("live_sessions")
    .select("school_id").eq("id", sessionId).maybeSingle();
  if (error) throw error;
  const membership = context.memberships.find((m) => m.school_id === session?.school_id);
  if (!membership) return showError("err_forbidden");

  sender = {
    school_id: session.school_id,
    sender_membership_id: membership.id,
    message_type: membership.role === "student" ? "question" : "message",
  };
  button.disabled = false;
  await refresh();

  supabase.channel(`chat-${sessionId}`)
    .on("postgres_changes",
      { event: "*", schema: "public", table: "chat_messages", filter: `live_session_id=eq.${sessionId}` },
      refresh)
    .subscribe();
  // Filet de sécurité : messages masqués ou coupure de connexion.
  setInterval(() => { if (!document.hidden) refresh(); }, 10000);
}

start().catch((error) => {
  console.error(error);
  showError("err_generic");
});
