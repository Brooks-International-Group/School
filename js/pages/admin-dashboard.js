import { supabase } from "../supabase.js";
import { t, applyLanguage } from "../language.js";
import { byId, requireRole, logout } from "../app.js";

applyLanguage();
byId("logout-btn").addEventListener("click", logout);

try {
  // La vraie vérification est faite par admin_stats() dans la base.
  if (await requireRole(["platform_admin"])) {
    byId("loading").hidden = false;
    const { data, error } = await supabase.rpc("admin_stats");
    if (error) throw error;
    for (const name of ["schools", "pending", "users", "live", "reports"]) {
      byId(`count-${name}`).textContent = data[0][name];
    }
  }
} catch (error) {
  console.error(error);
  byId("error").textContent = t("err_generic");
  byId("error").hidden = false;
} finally {
  byId("loading").hidden = true;
}
