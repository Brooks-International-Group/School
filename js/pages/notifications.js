import { supabase } from "../supabase.js";
import { homeFor } from "../auth.js";
import { t, getLanguage, applyLanguage } from "../language.js";
import { byId, requireRole, logout } from "../app.js";

const readAll = byId("read-all-button");
let userId = null;

function fail(error) {
  console.error(error);
  byId("error").textContent = t("err_generic");
  byId("error").hidden = false;
}

const markRead = () => supabase.from("notifications")
  .update({ is_read: true, read_at: new Date().toISOString() })
  .eq("recipient_user_id", userId).eq("is_read", false);

async function refresh() {
  const { data, error } = await supabase.from("notifications")
    .select("id, title, body, is_read, created_at")
    .eq("recipient_user_id", userId)
    .order("created_at", { ascending: false }).limit(50);
  if (error) throw error;

  const list = byId("notification-list");
  list.replaceChildren();
  byId("notification-empty").hidden = data.length > 0;
  readAll.disabled = !data.some((n) => !n.is_read);
  const format = new Intl.DateTimeFormat(getLanguage(), { dateStyle: "medium", timeStyle: "short" });

  for (const item of data) {
    const card = byId("notification-template").content.firstElementChild.cloneNode(true);
    card.classList.toggle("unread", !item.is_read);
    card.querySelector(".notification-title").textContent = item.title;
    card.querySelector(".notification-body").textContent = item.body;
    card.querySelector(".notification-date").textContent = format.format(new Date(item.created_at));

    const button = card.querySelector(".notification-read");
    button.textContent = t("mark_read");
    button.hidden = item.is_read;
    button.addEventListener("click", async () => {
      button.disabled = true;
      const result = await markRead().eq("id", item.id);
      if (result.error) {
        button.disabled = false;
        return fail(result.error);
      }
      await refresh().catch(fail);
    });
    list.append(card);
  }
}

applyLanguage();
byId("logout-btn").addEventListener("click", logout);
readAll.disabled = true;
readAll.addEventListener("click", async () => {
  readAll.disabled = true;
  const { error } = await markRead();
  if (error) return fail(error);
  await refresh().catch(fail);
});

try {
  const context = await requireRole();
  if (context) {
    userId = context.user.id;
    byId("back-link").href = homeFor(context.roles);
    byId("loading").hidden = false;
    await refresh();
  }
} catch (error) {
  fail(error);
} finally {
  byId("loading").hidden = true;
}
