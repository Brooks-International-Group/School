import { supabase } from "../supabase.js";
import { t, getLanguage, applyLanguage } from "../language.js";
import { byId, requireRole, logout } from "../app.js";

let schoolId = null;
let years = [];

function show(id, key) {
  byId("error").hidden = true;
  byId("notice").hidden = true;
  byId(id).textContent = t(key);
  byId(id).hidden = false;
}

const errorKey = (error) =>
  error.code === "23505" ? "err_duplicate" : error.code === "23503" ? "err_in_use" : "err_generic";

const formatDate = (value) =>
  new Date(value).toLocaleDateString(getLanguage(), { timeZone: "UTC", dateStyle: "medium" });

function renderList(prefix, table, items, label) {
  const list = byId(`${prefix}-list`);
  list.replaceChildren();
  byId(`${prefix}-empty`).hidden = items.length > 0;

  for (const item of items) {
    const row = byId("row-template").content.firstElementChild.cloneNode(true);
    row.querySelector(".row-name").textContent = label(item);
    row.querySelector(".row-dates").textContent = `${formatDate(item.start_date)} – ${formatDate(item.end_date)}`;
    row.querySelector(".row-status").textContent = t(`period_${item.status}`);
    const button = row.querySelector(".row-delete");
    button.textContent = t("delete");
    button.addEventListener("click", () => remove(table, item.id, button));
    list.append(row);
  }
}

async function refresh() {
  const [yearResult, termResult] = await Promise.all([
    supabase.from("academic_years").select("*").eq("school_id", schoolId).order("start_date", { ascending: false }),
    supabase.from("academic_terms").select("*").eq("school_id", schoolId).order("start_date"),
  ]);
  const error = yearResult.error || termResult.error;
  if (error) throw error;
  years = yearResult.data;

  const yearName = (id) => years.find((year) => year.id === id)?.name ?? "";
  renderList("year", "academic_years", years, (year) => year.name);
  renderList("term", "academic_terms", termResult.data,
    (term) => `${term.name} (${yearName(term.academic_year_id)})`);

  const select = byId("term-year");
  const chosen = select.value;
  select.replaceChildren(select.options[0]);
  for (const year of years) select.add(new Option(year.name, year.id));
  if (years.some((year) => year.id === chosen)) select.value = chosen;
}

async function remove(table, id, button) {
  const question = table === "academic_years" ? "confirm_delete_year" : "confirm_delete";
  if (!window.confirm(t(question))) return;
  button.disabled = true;
  const { error } = await supabase.from(table).delete().eq("id", id).eq("school_id", schoolId);
  if (error) {
    console.error(error);
    button.disabled = false;
    return show("error", errorKey(error));
  }
  show("notice", "ok_deleted");
  await refresh().catch(fail);
}

function fail(error) {
  console.error(error);
  show("error", "err_generic");
}

// Les deux formulaires fonctionnent de la même façon.
function handleForm(prefix, table, extra) {
  byId(`${prefix}-form`).addEventListener("submit", async (event) => {
    event.preventDefault();
    if (!schoolId) return;

    const values = {
      school_id: schoolId,
      name: byId(`${prefix}-name`).value.trim(),
      start_date: byId(`${prefix}-start`).value,
      end_date: byId(`${prefix}-end`).value,
      status: byId(`${prefix}-status`).value,
    };
    if (!values.name || !values.start_date || !values.end_date) return show("error", "err_required");
    // Les dates au format AAAA-MM-JJ se comparent comme du texte.
    if (values.end_date <= values.start_date) return show("error", "err_dates");
    const problem = extra?.(values);
    if (problem) return show("error", problem);

    const button = byId(`${prefix}-button`);
    button.disabled = true;
    byId("loading").hidden = false;
    try {
      const { error } = await supabase.from(table).insert(values);
      if (error) {
        console.error(error);
        return show("error", errorKey(error));
      }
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

applyLanguage();
byId("logout-btn").addEventListener("click", logout);
handleForm("year", "academic_years");
handleForm("term", "academic_terms", (values) => {
  const year = years.find((item) => item.id === byId("term-year").value);
  if (!year) return "err_required";
  if (values.start_date < year.start_date || values.end_date > year.end_date) return "err_term_range";
  values.academic_year_id = year.id;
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
