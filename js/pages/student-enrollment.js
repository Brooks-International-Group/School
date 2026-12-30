import { supabase } from "../supabase.js";
import { t, getLanguage, applyLanguage } from "../language.js";
import { byId, requireRole, logout } from "../app.js";

let membership = null;
const button = byId("request-button");

function show(id, key) {
  byId("error").hidden = true;
  byId("notice").hidden = true;
  byId(id).textContent = t(key);
  byId(id).hidden = false;
}

function fail(error) {
  console.error(error);
  const known = { already_enrolled: "err_already_enrolled", already_requested: "err_already_requested" };
  show("error", known[error.message] ?? "err_generic");
}

async function read(query) {
  const { data, error } = await query;
  if (error) throw error;
  return data;
}

function fillSelect(id, items) {
  const select = byId(id);
  const chosen = select.value;
  select.replaceChildren(select.options[0]);
  for (const item of items) select.add(new Option(item.name, item.id));
  if (items.some((item) => item.id === chosen)) select.value = chosen;
}

async function refresh() {
  const [years, grades, requests] = await Promise.all([
    read(supabase.from("academic_years").select("id, name, status")
      .eq("school_id", membership.school_id).order("start_date")),
    read(supabase.from("grade_levels").select("id, name")
      .eq("school_id", membership.school_id).order("sort_order")),
    read(supabase.from("enrollment_requests").select("*")
      .eq("student_membership_id", membership.id).order("created_at", { ascending: false })),
  ]);
  fillSelect("request-year", years.filter((y) => ["upcoming", "active"].includes(y.status)));
  fillSelect("request-grade", grades);

  const list = byId("request-list");
  list.replaceChildren();
  byId("request-empty").hidden = requests.length > 0;
  const nameOf = (items, id) => items.find((item) => item.id === id)?.name ?? "";
  const format = new Intl.DateTimeFormat(getLanguage(), { dateStyle: "medium" });

  for (const request of requests) {
    const row = byId("request-template").content.firstElementChild.cloneNode(true);
    row.querySelector(".row-name").textContent =
      `${nameOf(grades, request.requested_grade_level_id)} · ${nameOf(years, request.academic_year_id)}`;
    row.querySelector(".row-details").textContent =
      `${t(`request_${request.status}`)} · ${format.format(new Date(request.created_at))}`;
    list.append(row);
  }
}

byId("request-form").addEventListener("submit", async (event) => {
  event.preventDefault();
  if (button.disabled) return;
  const p_year = byId("request-year").value;
  const p_grade = byId("request-grade").value;
  if (!p_year || !p_grade) return show("error", "err_required");

  button.disabled = true;
  byId("error").hidden = true;
  byId("notice").hidden = true;
  byId("loading").hidden = false;
  try {
    const { error } = await supabase.rpc("request_enrollment", { p_membership: membership.id, p_year, p_grade });
    if (error) return fail(error);
    byId("request-form").reset();
    show("notice", "ok_request_sent");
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
button.disabled = true;

try {
  const context = await requireRole(["student"]);
  membership = context?.memberships.find((m) => m.role === "student") ?? null;
  if (membership) {
    byId("loading").hidden = false;
    await refresh();
    button.disabled = false;
  }
} catch (error) {
  fail(error);
} finally {
  byId("loading").hidden = true;
}
