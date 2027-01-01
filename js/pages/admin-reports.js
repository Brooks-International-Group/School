import { supabase } from "../supabase.js";
import { t, getLanguage, applyLanguage } from "../language.js";
import { byId, requireRole, logout } from "../app.js";

function show(id, key) {
  byId("error").hidden = true;
  byId("notice").hidden = true;
  byId(id).textContent = t(key);
  byId(id).hidden = false;
}

function fail(error) {
  console.error(error);
  show("error", error.message === "protected_account" ? "err_protected" : "err_generic");
}

function render(reports) {
  const list = byId("report-list");
  list.replaceChildren();
  byId("report-empty").hidden = reports.length > 0;
  const format = new Intl.DateTimeFormat(getLanguage(), { dateStyle: "medium", timeStyle: "short" });

  for (const report of reports) {
    const card = byId("report-template").content.firstElementChild.cloneNode(true);
    const set = (selector, text) => { card.querySelector(selector).textContent = text; };
    set(".report-reason", t(`reason_${report.reason}`));
    set(".report-status", t(`report_${report.status}`));
    set(".report-message", report.message ?? "—");
    set(".report-details", `${report.school} · ${t("reported_author")}: ${report.author || "—"} · ` +
      `${t("reported_by")}: ${report.reporter || "—"} · ${format.format(new Date(report.created_at))}`);

    const open = ["pending", "reviewing"].includes(report.status);
    for (const action of ["hide", "suspend", "resolve", "dismiss"]) {
      const button = card.querySelector(`.report-${action}`);
      button.textContent = t(`action_${action}`);
      button.hidden = !open || (action === "hide" && report.message_status === "deleted");
      button.addEventListener("click", async () => {
        if (!window.confirm(`${t(`action_${action}`)} ?`)) return;
        button.disabled = true;
        const { error } = await supabase.rpc("admin_report_action", { p_report: report.id, p_action: action });
        if (error) {
          button.disabled = false;
          return fail(error);
        }
        show("notice", "ok_saved");
        await refresh().catch(fail);
      });
    }
    list.append(card);
  }
}

async function refresh() {
  const filter = byId("report-filter").value;
  const { data, error } = await supabase.rpc("admin_reports", { p_filter: filter });
  if (error) throw error;
  if (filter === byId("report-filter").value) render(data);
}

async function load() {
  byId("loading").hidden = false;
  try { await refresh(); }
  catch (error) { fail(error); }
  finally { byId("loading").hidden = true; }
}

applyLanguage();
byId("logout-btn").addEventListener("click", logout);
byId("report-filter").addEventListener("change", load);

try {
  if (await requireRole(["platform_admin"])) await load();
} catch (error) {
  fail(error);
}
