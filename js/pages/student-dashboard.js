import { supabase } from "../supabase.js";
import { t, getLanguage, applyLanguage } from "../language.js";
import { byId, requireRole, logout } from "../app.js";

async function read(query) {
  const { data, error } = await query;
  if (error) throw error;
  return data;
}

function renderSessions(sessions, subjectName) {
  const list = byId("upcoming-list");
  list.replaceChildren();
  byId("upcoming-empty").hidden = sessions.length > 0;
  const format = new Intl.DateTimeFormat(getLanguage(), { dateStyle: "medium", timeStyle: "short" });

  for (const session of sessions) {
    const row = byId("row-template").content.firstElementChild.cloneNode(true);
    row.querySelector(".row-name").textContent = session.title;
    row.querySelector(".row-details").textContent =
      `${subjectName(session.class_subject_id)} · ${format.format(new Date(session.scheduled_start))}`;
    const join = row.querySelector(".row-join");
    join.textContent = t("join_class");
    join.href = `student-classroom.html?session=${encodeURIComponent(session.id)}`;
    list.append(row);
  }
}

async function load() {
  const context = await requireRole(["student"]);
  const membership = context?.memberships.find((m) => m.role === "student");
  if (!membership) return;

  byId("loading").hidden = false;
  const { first_name, last_name } = context.profile;
  byId("student-name").textContent = `${first_name} ${last_name}`.trim() || context.user.email;

  const [school, enrollments, consent] = await Promise.all([
    read(supabase.from("schools").select("name").eq("id", membership.school_id).single()),
    read(supabase.from("student_enrollments").select("class_id")
      .eq("student_membership_id", membership.id).eq("status", "active")),
    read(supabase.rpc("my_consent_ok", { p_membership: membership.id })),
  ]);
  byId("student-school-name").textContent = school.name;
  byId("consent-warning").hidden = consent;

  let classes = [], courses = [], subjects = [], sessions = [];
  const classIds = enrollments.map((e) => e.class_id);
  if (classIds.length) {
    [classes, courses] = await Promise.all([
      read(supabase.from("classes").select("name").in("id", classIds)),
      read(supabase.from("class_subjects").select("id, subject_id").in("class_id", classIds)),
    ]);
  }
  byId("student-class-name").textContent = classes.map((c) => c.name).join(", ") || t("no_class");

  if (courses.length) {
    // Sans accord parental, la base ne renvoie aucun cours.
    [subjects, sessions] = await Promise.all([
      read(supabase.from("subjects").select("id, name").in("id", courses.map((c) => c.subject_id))),
      read(supabase.from("live_sessions").select("id, title, class_subject_id, scheduled_start")
        .in("class_subject_id", courses.map((c) => c.id))
        .in("status", ["scheduled", "live"])
        .gte("scheduled_end", new Date().toISOString())
        .order("scheduled_start")),
    ]);
  }
  const subjectName = (id) =>
    subjects.find((s) => s.id === courses.find((c) => c.id === id)?.subject_id)?.name ?? "";
  renderSessions(sessions, subjectName);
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
