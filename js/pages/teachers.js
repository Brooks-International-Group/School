import { supabase } from "../supabase.js";
import { t, applyLanguage } from "../language.js";
import { byId, requireRole, logout } from "../app.js";

let schoolId = null;
let userId = null;
let assignments = [];

function show(id, key) {
  byId("error").hidden = true;
  byId("notice").hidden = true;
  byId(id).textContent = t(key);
  byId(id).hidden = false;
}

function fail(error, key = "err_generic") {
  console.error(error);
  show("error", key);
}

async function read(query) {
  const { data, error } = await query;
  if (error) throw error;
  return data;
}

const table = (name) => supabase.from(name).select("*").eq("school_id", schoolId);

function renderList(prefix, items, name, details, question, action) {
  const list = byId(`${prefix}-list`);
  list.replaceChildren();
  byId(`${prefix}-empty`).hidden = items.length > 0;

  for (const item of items) {
    const row = byId("row-template").content.firstElementChild.cloneNode(true);
    row.querySelector(".row-name").textContent = name(item);
    row.querySelector(".row-details").textContent = details(item);
    const button = row.querySelector(".row-delete");
    button.textContent = t("remove");
    button.addEventListener("click", async () => {
      if (!window.confirm(t(question))) return;
      button.disabled = true;
      const { error } = await action(item);
      if (error) {
        button.disabled = false;
        return fail(error);
      }
      show("notice", "ok_deleted");
      await refresh().catch(fail);
    });
    list.append(row);
  }
}

function fillSelect(id, options) {
  const select = byId(id);
  const chosen = select.value;
  select.replaceChildren(select.options[0]);
  for (const [value, label] of options) select.add(new Option(label, value));
  if (options.some(([value]) => value === chosen)) select.value = chosen;
}

async function refresh() {
  const [teachers, years, classes, subjects, classSubjects, rows] = await Promise.all([
    read(table("school_memberships").eq("role", "teacher").eq("status", "active")),
    read(table("academic_years")), read(table("classes")), read(table("subjects")),
    read(table("class_subjects")),
    read(table("teacher_assignments").eq("status", "active")),
  ]);
  const profiles = teachers.length
    ? await read(supabase.from("profiles").select("id, first_name, last_name").in("id", teachers.map((m) => m.user_id)))
    : [];
  assignments = rows;

  const teacherName = (member) => {
    const p = profiles.find((x) => x.id === member?.user_id);
    return `${p?.first_name ?? ""} ${p?.last_name ?? ""}`.trim() || "—";
  };
  const courseName = (id) => {
    const link = classSubjects.find((x) => x.id === id);
    const room = classes.find((x) => x.id === link?.class_id);
    const year = years.find((x) => x.id === room?.academic_year_id);
    const subject = subjects.find((x) => x.id === link?.subject_id);
    return `${subject?.name ?? ""} – ${room?.name ?? ""} (${year?.name ?? ""})`;
  };

  renderList("teacher", teachers, teacherName,
    (m) => `${rows.filter((a) => a.teacher_membership_id === m.id).length} ${t("courses")}`,
    "confirm_remove_teacher",
    (m) => supabase.rpc("remove_teacher", { p_membership: m.id }));

  // Désactivée plutôt que supprimée : les anciens cours gardent leur professeur.
  renderList("assignment", rows,
    (a) => courseName(a.class_subject_id),
    (a) => teacherName(teachers.find((m) => m.id === a.teacher_membership_id)),
    "confirm_delete",
    (a) => supabase.from("teacher_assignments").update({ status: "inactive" }).eq("id", a.id));

  fillSelect("assign-teacher", teachers.map((m) => [m.id, teacherName(m)]));
  fillSelect("assign-subject", classSubjects.map((c) => [c.id, courseName(c.id)]));
}

async function busy(buttonId, work) {
  const button = byId(buttonId);
  button.disabled = true;
  byId("loading").hidden = false;
  byId("error").hidden = true;
  byId("notice").hidden = true;
  try { await work(); }
  catch (error) { fail(error); }
  finally {
    button.disabled = false;
    byId("loading").hidden = true;
  }
}

byId("invite-teacher-form").addEventListener("submit", (event) => {
  event.preventDefault();
  if (!schoolId) return;
  const email = byId("teacher-email").value.trim();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return show("error", "err_email");

  busy("invite-button", async () => {
    byId("invite-result").hidden = true;
    const { data, error } = await supabase.functions.invoke("invitations", {
      body: { action: "create", schoolId, email, role: "teacher" },
    });
    if (error) return fail(error, "err_invite_send");
    byId("invite-link").value =
      new URL(`invite.html?token=${encodeURIComponent(data.token)}`, window.location.href).href;
    byId("invite-result").hidden = false;
    byId("invite-teacher-form").reset();
    show("notice", "ok_link_created");
  });
});

byId("copy-button").addEventListener("click", async () => {
  const input = byId("invite-link");
  try {
    await navigator.clipboard.writeText(input.value);
    show("notice", "ok_copied");
  } catch {
    input.select(); // copie manuelle si le navigateur refuse
  }
});

byId("assign-form").addEventListener("submit", (event) => {
  event.preventDefault();
  if (!schoolId) return;
  const teacher_membership_id = byId("assign-teacher").value;
  const class_subject_id = byId("assign-subject").value;
  if (!teacher_membership_id || !class_subject_id) return show("error", "err_required");
  if (assignments.some((a) => a.teacher_membership_id === teacher_membership_id && a.class_subject_id === class_subject_id)) {
    return show("error", "err_duplicate");
  }

  busy("assign-button", async () => {
    // upsert : réactive une ancienne affectation si elle existe.
    const { error } = await supabase.from("teacher_assignments").upsert(
      { school_id: schoolId, teacher_membership_id, class_subject_id, assigned_by: userId, status: "active" },
      { onConflict: "teacher_membership_id,class_subject_id" });
    if (error) return fail(error);
    byId("assign-form").reset();
    show("notice", "ok_added");
    await refresh();
  });
});

applyLanguage();
byId("logout-btn").addEventListener("click", logout);

try {
  const context = await requireRole(["director", "school_admin"]);
  const membership = context?.memberships.find((m) => ["director", "school_admin"].includes(m.role));
  if (membership) {
    schoolId = membership.school_id;
    userId = context.user.id;
    byId("loading").hidden = false;
    await refresh();
  }
} catch (error) {
  fail(error);
} finally {
  byId("loading").hidden = true;
}
