import { supabase } from "../supabase.js";
import { t, getLanguage, applyLanguage } from "../language.js";
import { byId, requireRole, logout } from "../app.js";

// teacher-classes.html peut demander une seule classe : ?class=...
const classFilter = new URLSearchParams(window.location.search).get("class");
let membership = null;

function show(id, key) {
  byId("error").hidden = true;
  byId("notice").hidden = true;
  byId(id).textContent = t(key);
  byId(id).hidden = false;
}

function fail(error) {
  console.error(error);
  const known = {
    overlap: "err_overlap", past_date: "err_past", bad_duration: "err_duration",
    school_not_verified: "err_unverified",
  };
  show("error", known[error.message] ?? "err_generic");
}

async function read(query) {
  const { data, error } = await query;
  if (error) throw error;
  return data;
}

async function refresh() {
  const assignments = await read(supabase.from("teacher_assignments").select("id, class_subject_id")
    .eq("teacher_membership_id", membership.id).eq("status", "active"));

  let courses = [], classes = [], subjects = [], sessions = [];
  if (assignments.length) {
    courses = await read(supabase.from("class_subjects").select("id, class_id, subject_id")
      .in("id", assignments.map((a) => a.class_subject_id)));
    [classes, subjects, sessions] = await Promise.all([
      read(supabase.from("classes").select("id, name").in("id", courses.map((c) => c.class_id))),
      read(supabase.from("subjects").select("id, name").in("id", courses.map((c) => c.subject_id))),
      read(supabase.from("live_sessions").select("id, title, class_subject_id, scheduled_start, status")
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
  const wanted = courses.filter((c) => !classFilter || c.class_id === classFilter);

  const select = byId("session-course");
  const chosen = select.value;
  select.replaceChildren(select.options[0]);
  for (const course of wanted) select.add(new Option(courseName(course.id), course.id));
  if (wanted.some((c) => c.id === chosen)) select.value = chosen;

  const shown = sessions.filter((s) => wanted.some((c) => c.id === s.class_subject_id));
  const list = byId("session-list");
  list.replaceChildren();
  byId("session-empty").hidden = shown.length > 0;
  const format = new Intl.DateTimeFormat(getLanguage(), { dateStyle: "medium", timeStyle: "short" });

  for (const session of shown) {
    const row = byId("row-template").content.firstElementChild.cloneNode(true);
    row.querySelector(".row-name").textContent = session.title;
    row.querySelector(".row-details").textContent =
      `${courseName(session.class_subject_id)} · ${format.format(new Date(session.scheduled_start))}`;

    const open = row.querySelector(".row-open");
    open.textContent = t("open_classroom");
    open.href = `teacher-classroom.html?session=${encodeURIComponent(session.id)}`;

    const cancel = row.querySelector(".row-cancel");
    cancel.textContent = t("cancel_session");
    cancel.hidden = session.status !== "scheduled";
    cancel.addEventListener("click", async () => {
      if (!window.confirm(t("confirm_cancel"))) return;
      cancel.disabled = true;
      const { error } = await supabase.rpc("cancel_session", { p_session: session.id });
      if (error) {
        cancel.disabled = false;
        return fail(error);
      }
      show("notice", "ok_cancelled");
      await refresh().catch(fail);
    });
    list.append(row);
  }
}

byId("session-form").addEventListener("submit", async (event) => {
  event.preventDefault();
  if (!membership) return;

  const p_class_subject = byId("session-course").value;
  const p_title = byId("session-title").value.trim();
  const start = new Date(byId("session-start").value); // heure locale de l'ordinateur
  const p_minutes = Number(byId("session-duration").value);

  if (!p_class_subject || !p_title || Number.isNaN(start.getTime())) return show("error", "err_required");
  if (!Number.isInteger(p_minutes) || p_minutes < 15 || p_minutes > 240) return show("error", "err_duration");
  if (start <= new Date()) return show("error", "err_past");

  const button = byId("session-button");
  button.disabled = true;
  byId("loading").hidden = false;
  try {
    const { error } = await supabase.rpc("create_session", {
      p_class_subject, p_title, p_minutes,
      p_description: byId("session-description").value,
      p_start: start.toISOString(),
    });
    if (error) return fail(error);
    byId("session-form").reset();
    show("notice", "ok_scheduled");
    await refresh();
  } catch (error) {
    fail(error);
  } finally {
    button.disabled = false;
    byId("loading").hidden = true;
  }
});

applyLanguage();
byId("logout-btn").addEventListener("click", logout);

try {
  const context = await requireRole(["teacher"]);
  membership = context?.memberships.find((m) => m.role === "teacher") ?? null;
  if (membership) {
    byId("loading").hidden = false;
    await refresh();
  }
} catch (error) {
  fail(error);
} finally {
  byId("loading").hidden = true;
}
