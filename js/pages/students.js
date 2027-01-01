import { supabase } from "../supabase.js";
import { t, applyLanguage } from "../language.js";
import { byId, requireRole, logout } from "../app.js";

let schoolId = null;
let students = [];
let usernames = new Map();

function show(id, key) {
  byId("error").hidden = true;
  byId("notice").hidden = true;
  byId(id).textContent = t(key);
  byId(id).hidden = false;
}

function fail(error) {
  console.error(error);
  const known = { class_full: "err_class_full", already_enrolled: "err_already_enrolled" };
  show("error", known[error.message] ?? "err_generic");
}

async function read(query) {
  const { data, error } = await query;
  if (error) throw error;
  return data;
}

const table = (name) => supabase.from(name).select("*").eq("school_id", schoolId);

function renderList(prefix, items, name, details, question, action, extra) {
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
    extra?.(row, item);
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

function renderStudents() {
  const search = byId("student-search").value.trim().toLowerCase();
  renderList("student", students.filter((s) => s.name.toLowerCase().includes(search)),
    (s) => s.name, (s) => usernames.get(s.id) ?? "", "confirm_remove_student",
    (s) => supabase.rpc("remove_student", { p_membership: s.id }),
    (row, student) => {
      const button = row.querySelector(".row-reset");
      if (!button || !usernames.has(student.id)) return;
      button.hidden = false;
      button.textContent = t("reset_password");
      button.addEventListener("click", () => {
        if (!window.confirm(`${t("confirm_reset_password")} ${student.name}`)) return;
        accountAction({ action: "reset", membershipId: student.id }, button);
      });
    });
}

function renderRequests(requests, grades, years, classes) {
  const list = byId("request-list");
  list.replaceChildren();
  byId("request-empty").hidden = requests.length > 0;
  const nameOf = (items, id) => items.find((item) => item.id === id)?.name ?? "";

  for (const request of requests) {
    const row = byId("request-template").content.firstElementChild.cloneNode(true);
    row.querySelector(".row-name").textContent =
      students.find((s) => s.id === request.student_membership_id)?.name ?? "—";
    row.querySelector(".row-details").textContent =
      `${nameOf(grades, request.requested_grade_level_id)} · ${nameOf(years, request.academic_year_id)}`;

    // Seules les classes de la bonne année et du bon niveau sont proposées.
    const select = row.querySelector(".row-class");
    for (const room of classes.filter((c) => c.status === "active"
        && c.academic_year_id === request.academic_year_id
        && c.grade_level_id === request.requested_grade_level_id)) {
      select.add(new Option(room.name, room.id));
    }

    const approve = row.querySelector(".row-approve");
    const reject = row.querySelector(".row-reject");
    approve.textContent = t("approve");
    reject.textContent = t("reject");

    const review = async (p_class) => {
      approve.disabled = reject.disabled = true;
      const { error } = await supabase.rpc("review_enrollment_request", { p_request: request.id, p_class });
      if (error) {
        approve.disabled = reject.disabled = false;
        return fail(error);
      }
      show("notice", "ok_saved");
      await refresh().catch(fail);
    };
    approve.addEventListener("click", () => select.value ? review(select.value) : show("error", "err_select_class"));
    reject.addEventListener("click", () => window.confirm(t("confirm_reject_request")) && review(null));
    list.append(row);
  }
}

async function refresh() {
  const [members, years, classes, enrollments, grades, requests] = await Promise.all([
    read(table("school_memberships").eq("role", "student").eq("status", "active")),
    read(table("academic_years")), read(table("classes")),
    read(table("student_enrollments").eq("status", "active")),
    read(table("grade_levels")),
    read(table("enrollment_requests").eq("status", "pending")),
  ]);
  const profiles = members.length
    ? await read(supabase.from("profiles").select("id, first_name, last_name").in("id", members.map((m) => m.user_id)))
    : [];

  students = members.map((m) => {
    const p = profiles.find((x) => x.id === m.user_id);
    return { id: m.id, name: `${p?.first_name ?? ""} ${p?.last_name ?? ""}`.trim() || "—" };
  });
  const studentName = (id) => students.find((s) => s.id === id)?.name ?? "—";
  const classLabel = (room) =>
    room ? `${room.name} (${years.find((y) => y.id === room.academic_year_id)?.name ?? ""})` : "—";

  const { data: managed, error } = await supabase.rpc("managed_students", { p_school: schoolId });
  if (error) console.error(error); // le reste de la page continue de fonctionner
  usernames = new Map((managed ?? []).map((row) => [row.membership_id, row.username]));

  renderStudents();
  renderRequests(requests, grades, years, classes);
  renderList("enrollment", enrollments,
    (e) => studentName(e.student_membership_id),
    (e) => classLabel(classes.find((c) => c.id === e.class_id)),
    "confirm_unenroll",
    (e) => supabase.rpc("unenroll_student", { p_enrollment: e.id }));

  fillSelect("enroll-student", students.map((s) => [s.id, s.name]));
  fillSelect("enroll-class", classes.filter((c) => c.status === "active").map((c) => [c.id, classLabel(c)]));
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

// Crée un compte ou un nouveau mot de passe, puis affiche les identifiants une seule fois.
async function accountAction(body, button) {
  button.disabled = true;
  byId("credentials-box").hidden = true;
  byId("error").hidden = true;
  byId("notice").hidden = true;
  byId("loading").hidden = false;
  const { data, error } = await supabase.functions.invoke("student-accounts", { body });
  byId("loading").hidden = true;
  button.disabled = false;
  if (error) {
    console.error(error);
    return show("error", "err_student_account");
  }
  byId("new-identifier").textContent = data.username;
  byId("new-password").textContent = data.password;
  byId("credentials-box").hidden = false;
  show("notice", "ok_credentials");
  if (body.action === "create") byId("create-student-form").reset();
  await refresh().catch(fail);
}

byId("create-student-form").addEventListener("submit", (event) => {
  event.preventDefault();
  if (!schoolId) return;
  const firstName = byId("new-first-name").value.trim();
  const lastName = byId("new-last-name").value.trim();
  if (!firstName || !lastName) return show("error", "err_required");
  accountAction({ action: "create", schoolId, firstName, lastName }, byId("create-student-button"));
});

byId("invite-student-form").addEventListener("submit", (event) => {
  event.preventDefault();
  if (!schoolId) return;
  const email = byId("student-email").value.trim();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return show("error", "err_email");

  busy("invite-button", async () => {
    byId("invite-result").hidden = true;
    const { data, error } = await supabase.functions.invoke("invitations", {
      body: { action: "create", schoolId, email, role: "student" },
    });
    if (error) {
      console.error(error);
      return show("error", "err_invite_send");
    }
    byId("invite-link").value =
      new URL(`invite.html?token=${encodeURIComponent(data.token)}`, window.location.href).href;
    byId("invite-result").hidden = false;
    byId("invite-student-form").reset();
    show("notice", "ok_link_created");
  });
});

byId("copy-button").addEventListener("click", async () => {
  const input = byId("invite-link");
  try {
    await navigator.clipboard.writeText(input.value);
    show("notice", "ok_copied");
  } catch {
    input.select();
  }
});

byId("enroll-form").addEventListener("submit", (event) => {
  event.preventDefault();
  if (!schoolId) return;
  const p_membership = byId("enroll-student").value;
  const p_class = byId("enroll-class").value;
  if (!p_membership || !p_class) return show("error", "err_required");

  busy("enroll-button", async () => {
    const { error } = await supabase.rpc("enroll_student", { p_membership, p_class });
    if (error) return fail(error);
    byId("enroll-form").reset();
    show("notice", "ok_added");
    await refresh();
  });
});

byId("student-search").addEventListener("input", renderStudents);
applyLanguage();
byId("logout-btn").addEventListener("click", logout);

try {
  const context = await requireRole(["director", "school_admin"]);
  const membership = context?.memberships.find((m) => ["director", "school_admin"].includes(m.role));
  if (membership) {
    schoolId = membership.school_id;
    byId("loading").hidden = false;
    await refresh();
  }
} catch (error) {
  fail(error);
} finally {
  byId("loading").hidden = true;
}
