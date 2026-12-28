import { supabase } from "../supabase.js";
import { t, applyLanguage } from "../language.js";
import { byId, requireRole, logout } from "../app.js";

let cards = [];

async function read(query) {
  const { data, error } = await query;
  if (error) throw error;
  return data;
}

// Ignore les majuscules et les accents : "francais" trouve "Français".
const plain = (text) => text.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();

function render() {
  const search = plain(byId("class-search").value.trim());
  const found = cards.filter((c) => plain([c.name, ...c.subjects].join(" ")).includes(search));
  const list = byId("class-list");
  list.replaceChildren();
  byId("class-empty").hidden = found.length > 0;

  for (const item of found) {
    const card = byId("class-template").content.firstElementChild.cloneNode(true);
    card.querySelector(".class-name").textContent = item.name;
    card.querySelector(".class-details").textContent = item.details;
    for (const subject of item.subjects) {
      const line = document.createElement("li");
      line.textContent = subject;
      card.querySelector(".class-subjects").append(line);
    }
    card.querySelector(".class-schedule-link").href =
      `teacher-schedule.html?class=${encodeURIComponent(item.id)}`;
    list.append(card);
  }
}

async function load() {
  const context = await requireRole(["teacher"]);
  const membership = context?.memberships.find((m) => m.role === "teacher");
  if (!membership) return;

  byId("loading").hidden = false;
  const assignments = await read(supabase.from("teacher_assignments").select("class_subject_id")
    .eq("teacher_membership_id", membership.id).eq("status", "active"));

  if (assignments.length) {
    const courses = await read(supabase.from("class_subjects").select("class_id, subject_id")
      .in("id", assignments.map((a) => a.class_subject_id)));
    const [classes, subjects] = await Promise.all([
      read(supabase.from("classes").select("id, name, grade_level_id, academic_year_id")
        .in("id", courses.map((c) => c.class_id)).order("name")),
      read(supabase.from("subjects").select("id, name").in("id", courses.map((c) => c.subject_id))),
    ]);
    const [grades, years] = await Promise.all([
      read(supabase.from("grade_levels").select("id, name").in("id", classes.map((c) => c.grade_level_id))),
      read(supabase.from("academic_years").select("id, name").in("id", classes.map((c) => c.academic_year_id))),
    ]);
    const nameOf = (items, id) => items.find((item) => item.id === id)?.name ?? "";

    cards = classes.map((room) => ({
      id: room.id,
      name: room.name,
      details: [nameOf(grades, room.grade_level_id), nameOf(years, room.academic_year_id)].filter(Boolean).join(" · "),
      subjects: courses.filter((c) => c.class_id === room.id).map((c) => nameOf(subjects, c.subject_id)).sort(),
    }));
  }
  render();
}

applyLanguage();
byId("logout-btn").addEventListener("click", logout);
byId("class-search").addEventListener("input", render);

try {
  await load();
} catch (error) {
  console.error(error);
  byId("error").textContent = t("err_generic");
  byId("error").hidden = false;
} finally {
  byId("loading").hidden = true;
}
