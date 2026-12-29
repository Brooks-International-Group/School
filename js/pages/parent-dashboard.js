import { supabase } from "../supabase.js";
import { t, applyLanguage } from "../language.js";
import { byId, requireRole, logout } from "../app.js";

function render(children) {
  const list = byId("child-list");
  list.replaceChildren();
  byId("child-empty").hidden = children.length > 0;

  for (const child of children) {
    const card = byId("child-template").content.firstElementChild.cloneNode(true);
    const set = (name, text) => { card.querySelector(name).textContent = text; };
    const verified = child.link_status === "verified";

    set(".child-name", verified ? `${child.first_name} ${child.last_name}`.trim() : t("child_hidden"));
    set(".child-school", child.school_name);
    set(".child-class", verified ? child.class_name ?? t("no_class") : "");
    set(".child-link-status", t(`link_${child.link_status}`));
    set(".child-consent-status", verified ? t(`consent_${child.consent_status ?? "none"}`) : "");

    const link = card.querySelector(".child-consent-link");
    link.hidden = !verified;
    link.href = `parent-consent.html?link=${encodeURIComponent(child.link_id)}`;
    list.append(card);
  }
}

applyLanguage();
byId("logout-btn").addEventListener("click", logout);

try {
  const context = await requireRole(["parent"]);
  if (context) {
    byId("loading").hidden = false;
    const { first_name, last_name } = context.profile;
    byId("parent-name").textContent = `${first_name} ${last_name}`.trim() || context.user.email;
    const { data, error } = await supabase.rpc("my_children");
    if (error) throw error;
    render(data);
  }
} catch (error) {
  console.error(error);
  byId("error").textContent = t("err_generic");
  byId("error").hidden = false;
} finally {
  byId("loading").hidden = true;
}
