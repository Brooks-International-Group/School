// Présences de l'enfant sur le tableau de bord parent.
import { supabase } from "./supabase.js";
import { getContext } from "./auth.js";
import { t, getLanguage } from "./language.js";
import { byId } from "./app.js";

const select = byId("attendance-child");
const summary = byId("attendance-summary");

function render(lessons) {
  const list = byId("attendance-list");
  list.replaceChildren();
  byId("attendance-empty").hidden = lessons.length > 0;

  const recorded = lessons.filter((l) => l.status !== "no_record");
  summary.textContent = lessons.length
    ? `${recorded.filter((l) => l.status === "present").length} / ${recorded.length} ${t("att_attended")}`
    : "";
  const format = new Intl.DateTimeFormat(getLanguage(), { dateStyle: "medium", timeStyle: "short" });

  for (const lesson of lessons) {
    const row = byId("attendance-template").content.firstElementChild.cloneNode(true);
    const time = lesson.status === "present" ? ` · ${lesson.minutes} min` : "";
    row.querySelector(".row-name").textContent = lesson.lesson;
    row.querySelector(".row-details").textContent =
      `${format.format(new Date(lesson.starts_at))} · ${t(`att_${lesson.status}`)}${time}`;
    list.append(row);
  }
}

async function show() {
  const link = select.value;
  byId("attendance-list").replaceChildren();
  byId("attendance-empty").hidden = true;
  summary.textContent = "";
  if (!link) return;

  const { data, error } = await supabase.rpc("child_attendance", { p_link: link });
  if (link !== select.value) return; // l'enfant choisi a changé
  if (error) {
    console.error(error);
    summary.textContent = t("err_generic");
    return;
  }
  render(data);
}

async function start() {
  const context = await getContext();
  if (!context?.roles.includes("parent")) return; // parent-dashboard.js gère la redirection

  const { data, error } = await supabase.rpc("my_children");
  if (error) throw error;
  const children = data.filter((c) => c.link_status === "verified");
  for (const child of children) {
    select.add(new Option(`${child.first_name} ${child.last_name} – ${child.school_name}`, child.link_id));
  }
  select.addEventListener("change", () => show().catch(console.error));
  if (children.length === 1) {
    select.value = children[0].link_id;
    await show();
  }
}

start().catch((error) => {
  console.error(error);
  summary.textContent = t("err_generic");
});
