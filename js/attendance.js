// Liste des présences dans la salle du professeur.
import { supabase } from "./supabase.js";
import { getContext } from "./auth.js";
import { t, getLanguage } from "./language.js";
import { byId } from "./app.js";

const sessionId = new URLSearchParams(window.location.search).get("session");
const button = byId("attendance-refresh");

function render(students) {
  const list = byId("attendance-list");
  list.replaceChildren();
  byId("attendance-empty").textContent = t("att_empty");
  byId("attendance-empty").hidden = students.length > 0;
  byId("attendance-summary").textContent =
    `${students.filter((s) => s.present).length} / ${students.length} ${t("att_present_count")}`;
  const format = new Intl.DateTimeFormat(getLanguage(), { timeStyle: "short" });

  for (const student of students) {
    const row = byId("attendance-template").content.firstElementChild.cloneNode(true);
    let details = t("att_absent");
    if (student.first_joined) {
      details = `${t(student.present ? "att_present" : "att_left")} · ` +
        `${t("att_arrived")} ${format.format(new Date(student.first_joined))} · ${student.minutes} min`;
    }
    row.querySelector(".row-name").textContent = student.student || "—";
    row.querySelector(".row-details").textContent = details;
    list.append(row);
  }
}

async function refresh() {
  button.disabled = true;
  const { data, error } = await supabase.rpc("session_attendance", { p_session: sessionId });
  button.disabled = false;
  if (error) {
    console.error(error);
    byId("attendance-summary").textContent = t("err_generic");
    return;
  }
  render(data);
}

async function start() {
  if (!sessionId || !(await getContext())) return;
  button.addEventListener("click", refresh);
  await refresh();
  setInterval(() => { if (!document.hidden) refresh(); }, 15000);
}

start().catch((error) => console.error(error));
