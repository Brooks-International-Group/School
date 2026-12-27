import { supabase } from "../supabase.js";
import { t, applyLanguage } from "../language.js";
import { byId, requireRole, logout } from "../app.js";

applyLanguage();
byId("logout-btn").addEventListener("click", logout);

async function count(table, filters) {
  let query = supabase.from(table).select("id", { count: "exact", head: true });
  for (const [column, value] of Object.entries(filters)) query = query.eq(column, value);
  const { count: total, error } = await query;
  if (error) throw error;
  return total;
}

async function load() {
  const context = await requireRole(["director", "school_admin"]);
  if (!context) return;

  const membership = context.memberships.find((m) => ["director", "school_admin"].includes(m.role));
  // Un administrateur de la plateforme sans école n'a rien à afficher ici.
  if (!membership) return;
  const school_id = membership.school_id;

  byId("loading").hidden = false;
  const [school, teachers, students, classes, subjects] = await Promise.all([
    supabase.from("schools").select("name, status, verification_status").eq("id", school_id).single(),
    count("school_memberships", { school_id, role: "teacher", status: "active" }),
    count("school_memberships", { school_id, role: "student", status: "active" }),
    count("classes", { school_id, status: "active" }),
    count("subjects", { school_id }),
  ]);
  if (school.error) throw school.error;

  const { name, status, verification_status } = school.data;
  byId("dashboard-school-name").textContent = name;
  byId("school-status").lastElementChild.textContent =
    t(`status_${status === "active" ? verification_status : status}`);
  byId("count-teachers").textContent = teachers;
  byId("count-students").textContent = students;
  byId("count-classes").textContent = classes;
  byId("count-subjects").textContent = subjects;
}

try {
  await load();
} catch (error) {
  console.error(error);
  byId("error").textContent = t("err_generic");
  byId("error").hidden = false;
} finally {
  byId("loading").hidden = true;
}
