import { supabase } from "../supabase.js";
import { t, applyLanguage } from "../language.js";
import { byId, requireRole, logout } from "../app.js";

let schoolId = null;
let data = { years: [], grades: [], classes: [], subjects: [], links: [] };

function show(id, key) {
  byId("error").hidden = true;
  byId("notice").hidden = true;
  byId(id).textContent = t(key);
  byId(id).hidden = false;
}

const errorKey = (error) =>
  error.code === "23505" ? "err_duplicate" : error.code === "23503" ? "err_in_use" : "err_generic";

function fail(error) {
  console.error(error);
  show("error", errorKey(error));
}

async function read(table, order) {
  const result = await supabase.from(table).select("*").eq("school_id", schoolId).order(order);
  if (result.error) throw result.error;
  return result.data;
}

const nameOf = (items, id) => items.find((item) => item.id === id)?.name ?? "";
const same = (a, b) => a.trim().toLowerCase() === b.trim().toLowerCase();

function renderList(prefix, table, items, name, details, question = "confirm_delete") {
  const list = byId(`${prefix}-list`);
  list.replaceChildren();
  byId(`${prefix}-empty`).hidden = items.length > 0;

  for (const item of items) {
    const row = byId("row-template").content.firstElementChild.cloneNode(true);
    row.querySelector(".row-name").textContent = name(item);
    row.querySelector(".row-details").textContent = details(item);
    const button = row.querySelector(".row-delete");
    button.textContent = t("delete");
    button.addEventListener("click", async () => {
      if (!window.confirm(t(question))) return;
      button.disabled = true;
      const { error } = await supabase.from(table).delete().eq("id", item.id).eq("school_id", schoolId);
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

// Garde la première option "Select" et le choix en cours.
function fillSelect(id, items, label = (item) => item.name) {
  const select = byId(id);
  const chosen = select.value;
  select.replaceChildren(select.options[0]);
  for (const item of items) select.add(new Option(label(item), item.id));
  if (items.some((item) => item.id === chosen)) select.value = chosen;
}

async function refresh() {
  const [years, grades, classes, subjects, links] = await Promise.all([
    read("academic_years", "start_date"), read("grade_levels", "sort_order"),
    read("classes", "name"), read("subjects", "name"), read("class_subjects", "created_at"),
  ]);
  data = { years, grades, classes, subjects, links };
  const classLabel = (item) => `${item.name} (${nameOf(years, item.academic_year_id)})`;

  renderList("grade", "grade_levels", grades, (g) => g.name, (g) => `#${g.sort_order}`);
  renderList("class", "classes", classes, (c) => c.name,
    (c) => [nameOf(grades, c.grade_level_id), nameOf(years, c.academic_year_id), c.capacity].filter(Boolean).join(" · "),
    "confirm_delete_class");
  renderList("subject", "subjects", subjects, (s) => s.name, (s) => s.code ?? "", "confirm_delete_subject");
  renderList("link", "class_subjects", links,
    (l) => nameOf(subjects, l.subject_id),
    (l) => { const c = classes.find((x) => x.id === l.class_id); return c ? classLabel(c) : ""; });

  fillSelect("class-year", years);
  fillSelect("class-grade", grades);
  fillSelect("link-class", classes, classLabel);
  fillSelect("link-subject", subjects);
}

// build() renvoie les valeurs à enregistrer, ou une clé d'erreur (texte).
function handleForm(prefix, table, build) {
  byId(`${prefix}-form`).addEventListener("submit", async (event) => {
    event.preventDefault();
    if (!schoolId) return;
    const values = build();
    if (typeof values === "string") return show("error", values);

    const button = byId(`${prefix}-button`);
    button.disabled = true;
    byId("loading").hidden = false;
    try {
      const { error } = await supabase.from(table).insert({ school_id: schoolId, ...values });
      if (error) return fail(error);
      byId(`${prefix}-form`).reset();
      show("notice", "ok_added");
      await refresh();
    } catch (error) {
      fail(error);
    } finally {
      button.disabled = false;
      byId("loading").hidden = true;
    }
  });
}

const text = (id) => byId(id).value.trim();

applyLanguage();
byId("logout-btn").addEventListener("click", logout);

handleForm("grade", "grade_levels", () => {
  const name = text("grade-name");
  const sort_order = Number(text("grade-order") || 0);
  if (!name || !Number.isInteger(sort_order)) return "err_required";
  return { name, sort_order };
});

handleForm("class", "classes", () => {
  const academic_year_id = text("class-year");
  const grade_level_id = text("class-grade");
  const name = text("class-name");
  const capacity = Number(text("class-capacity"));
  if (!academic_year_id || !grade_level_id || !name || !Number.isInteger(capacity) || capacity < 1) return "err_required";
  if (data.classes.some((c) => c.academic_year_id === academic_year_id && same(c.name, name))) return "err_duplicate";
  return { academic_year_id, grade_level_id, name, capacity };
});

handleForm("subject", "subjects", () => {
  const name = text("subject-name");
  if (!name) return "err_required";
  if (data.subjects.some((s) => same(s.name, name))) return "err_duplicate";
  return { name, code: text("subject-code") || null };
});

handleForm("link", "class_subjects", () => {
  const class_id = text("link-class");
  const subject_id = text("link-subject");
  return class_id && subject_id ? { class_id, subject_id } : "err_required";
});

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
