import { supabase } from "../supabase.js";
import { t, getLanguage, applyLanguage } from "../language.js";
import { byId, requireRole, logout } from "../app.js";

// Change ce numéro chaque fois que le texte du consentement change.
const CONSENT_VERSION = "online-classes-v1";
const select = byId("consent-child");
const check = byId("consent-check");
let children = [];
let history = [];
let saving = false;

function show(id, key) {
  byId("error").hidden = true;
  byId("notice").hidden = true;
  byId(id).textContent = t(key);
  byId(id).hidden = false;
}

function fail(error) {
  console.error(error);
  show("error", "err_generic");
}

const selected = () => children.find((c) => c.link_id === select.value);
const currentStatus = () => history[0]?.status ?? "none";

function updateButtons() {
  const status = currentStatus();
  const ready = !saving && Boolean(selected());
  byId("grant-button").disabled = !ready || status === "granted" || !check.checked;
  byId("deny-button").disabled = !ready || status === "granted" || status === "denied";
  byId("withdraw-button").disabled = !ready || status !== "granted";
}

function renderHistory() {
  const list = byId("history-list");
  list.replaceChildren();
  byId("history-empty").hidden = history.length > 0;
  const format = new Intl.DateTimeFormat(getLanguage(), { dateStyle: "medium", timeStyle: "short" });

  for (const entry of history) {
    const row = byId("history-template").content.firstElementChild.cloneNode(true);
    row.querySelector(".row-name").textContent = t(`consent_${entry.status}`);
    row.querySelector(".row-details").textContent =
      `${format.format(new Date(entry.created_at))} · ${entry.consent_version}`;
    list.append(row);
  }
}

async function showChild() {
  const child = selected();
  byId("consent-panel").hidden = true;
  check.checked = false;
  history = [];
  if (child) {
    const { data, error } = await supabase.from("parent_consents")
      .select("status, consent_version, created_at")
      .eq("parent_student_link_id", child.link_id).eq("consent_type", "online_classes")
      .order("created_at", { ascending: false });
    if (error) throw error;
    if (child !== selected()) return; // l'utilisateur a changé d'enfant entre-temps
    history = data;
    byId("consent-current").textContent = t(`consent_${currentStatus()}`);
    byId("consent-panel").hidden = false;
  }
  renderHistory();
  updateButtons();
}

async function save(status) {
  const child = selected();
  if (!child || saving) return;
  if (status === "revoked" && !window.confirm(t("confirm_withdraw"))) return;

  saving = true;
  updateButtons();
  byId("error").hidden = true;
  byId("notice").hidden = true;
  byId("loading").hidden = false;
  try {
    // Toujours une nouvelle ligne : les anciennes décisions restent. La base fixe la date.
    const { error } = await supabase.from("parent_consents").insert({
      school_id: child.school_id,
      parent_student_link_id: child.link_id,
      consent_type: "online_classes",
      consent_version: CONSENT_VERSION,
      status,
    });
    if (error) return fail(error);
    show("notice", "ok_saved");
    await showChild();
  } catch (error) {
    fail(error);
  } finally {
    saving = false;
    byId("loading").hidden = true;
    updateButtons();
  }
}

async function load() {
  const [mine, links] = await Promise.all([
    supabase.rpc("my_children"),
    supabase.from("parent_student_links").select("id, school_id").eq("verification_status", "verified"),
  ]);
  if (mine.error || links.error) throw mine.error || links.error;

  children = mine.data
    .filter((c) => c.link_status === "verified")
    .map((c) => ({ ...c, school_id: links.data.find((l) => l.id === c.link_id)?.school_id }))
    .filter((c) => c.school_id);

  for (const child of children) {
    select.add(new Option(`${child.first_name} ${child.last_name} – ${child.school_name}`, child.link_id));
  }
  byId("consent-empty").hidden = children.length > 0;

  const wanted = new URLSearchParams(window.location.search).get("link");
  if (children.some((c) => c.link_id === wanted)) select.value = wanted;
  else if (children.length === 1) select.value = children[0].link_id;
  await showChild();
}

applyLanguage();
byId("logout-btn").addEventListener("click", logout);
updateButtons();
select.addEventListener("change", () => {
  byId("error").hidden = true;
  byId("notice").hidden = true;
  showChild().catch(fail);
});
check.addEventListener("change", updateButtons);
byId("grant-button").addEventListener("click", () => check.checked && save("granted"));
byId("deny-button").addEventListener("click", () => save("denied"));
byId("withdraw-button").addEventListener("click", () => save("revoked"));

try {
  if (await requireRole(["parent"])) {
    byId("loading").hidden = false;
    await load();
  }
} catch (error) {
  fail(error);
} finally {
  byId("loading").hidden = true;
}
