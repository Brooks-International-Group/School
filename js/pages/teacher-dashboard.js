import { supabase } from "../supabase.js";
import { t, getLanguage, applyLanguage } from "../language.js";
import { byId, requireRole, logout } from "../app.js";

async function read(query) {
  const { data, error } = await query;
  if (error) throw error;
  return data;
}

function renderSessions(sessions, courseName) {
  const list = byId("upcoming-list");
  list.replaceChildren();
  byId("upcoming-empty").hidden = sessions.length > 0;
  const format = new Intl.DateTimeFormat(getLanguage(), { dateStyle: "medium", timeStyle: "short" });

  for (const session of sessions.slice(0, 5)) {
    const row = byId("row-template").content.firstElementChild.cloneNode(true);
    row.querySelector(".row-name").textContent = session.title;
    row.querySelector(".row-details").textContent =
      `${courseName(session.class_subject_id)} · ${format.format(new Date(session.scheduled_start))}`;
    list.append(row);
  }
}

async function load() {
  const context = await requireRole(["teacher"]);
  const membership = context?.memberships.find((m) => m.role === "teacher");
  if (!membership) return;

  byId("loading").hidden = false;
  const { first_name, last_name } = context.profile;
  byId("teacher-name").textContent = `${first_name} ${last_name}`.trim() || context.user.email;

  const [school, assignments] = await Promise.all([
    read(supabase.from("schools").select("name").eq("id", membership.school_id).single()),
    read(supabase.from("teacher_assignments").select("id, class_subject_id")
      .eq("teacher_membership_id", membership.id).eq("status", "active")),
  ]);
  byId("teacher-school-name").textContent = school.name;

  // Sans affectation, inutile d'interroger les autres tables.
  let courses = [], classes = [], subjects = [], sessions = [];
  if (assignments.length) {
    courses = await read(supabase.from("class_subjects").select("id, class_id, subject_id")
      .in("id", assignments.map((a) => a.class_subject_id)));
    [classes, subjects, sessions] = await Promise.all([
      read(supabase.from("classes").select("id, name").in("id", courses.map((c) => c.class_id))),
      read(supabase.from("subjects").select("id, name").in("id", courses.map((c) => c.subject_id))),
      read(supabase.from("live_sessions").select("title, class_subject_id, scheduled_start")
        .in("teacher_assignment_id", assignments.map((a) => a.id))
        .in("status", ["scheduled", "live"])
        .gte("scheduled_end", new Date().toISOString())
        .order("scheduled_start")),
    ]);
  }

  const courseName = (id) => {
    const course = courses.find((c) => c.id === id);
    const subject = subjects.find((s) => s.id === course?.subject_id)?.name ?? "";
    const room = classes.find((c) => c.id === course?.class_id)?.name ?? "";
    return `${subject} – ${room}`;
  };

  byId("count-classes").textContent = classes.length;
  byId("count-subjects").textContent = subjects.length;
  byId("count-sessions").textContent = sessions.length;
  renderSessions(sessions, courseName);
}

applyLanguage();
byId("logout-btn").addEventListener("click", logout);

try {
  await load();
} catch (error) {
  console.error(error);
  byId("error").textContent = t("err_generic");
  byId("error").hidden = false;
} finally {
  byId("loading").hidden = true;
}
