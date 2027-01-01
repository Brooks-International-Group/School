import { supabase } from "../supabase.js";
import { t, applyLanguage } from "../language.js";
import { byId, requireRole, logout } from "../app.js";

let schoolId = null;

function show(id, key) {
  byId("error").hidden = true;
  byId("notice").hidden = true;
  byId(id).textContent = t(key);
  byId(id).hidden = false;
}

function fail(error) {
  console.error(error);
  show("error", "err_generic");
}

function renderList(prefix, links) {
  // Élève sans e-mail : on affiche seulement son identifiant.
  links = links.map((l) => ({ ...l, child_email: l.child_email.replace("@students.brooks-campus.invalid", "") }));
  const list = byId(`${prefix}-list`);
  list.replaceChildren();
  byId(`${prefix}-empty`).hidden = links.length > 0;

  for (const link of links) {
    const row = byId("row-template").content.firstElementChild.cloneNode(true);
    row.querySelector(".row-name").textContent =
      `${link.parent_name || link.parent_email} → ${link.child_name || link.child_email}`;
    row.querySelector(".row-details").textContent =
      `${t(`rel_${link.relationship}`)} · ${link.parent_email} · ${link.child_email} · ${t(`link_${link.status}`)}`;

    const approve = row.querySelector(".row-approve");
    const reject = row.querySelector(".row-reject");
    approve.textContent = t("approve");
    reject.textContent = t(link.status === "verified" ? "remove" : "reject");
    approve.hidden = link.status === "verified";
    reject.hidden = link.status === "rejected";

    const decide = async (accept) => {
      if (!window.confirm(t(accept ? "confirm_approve_link" : "confirm_reject_link"))) return;
      approve.disabled = reject.disabled = true;
      const { error } = await supabase.rpc("review_parent_link", { p_link: link.link_id, p_approve: accept });
      if (error) {
        approve.disabled = reject.disabled = false;
        return fail(error);
      }
      show("notice", "ok_saved");
      await refresh().catch(fail);
    };
    approve.addEventListener("click", () => decide(true));
    reject.addEventListener("click", () => decide(false));
    list.append(row);
  }
}

async function refresh() {
  const { data, error } = await supabase.rpc("school_parent_links", { p_school: schoolId });
  if (error) throw error;
  // Les demandes refusées restent visibles pour pouvoir corriger une erreur.
  renderList("request", data.filter((l) => l.status !== "verified"));
  renderList("link", data.filter((l) => l.status === "verified"));
}

byId("invite-parent-form").addEventListener("submit", async (event) => {
  event.preventDefault();
  if (!schoolId) return;
  const email = byId("parent-email").value.trim();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return show("error", "err_email");

  const button = byId("invite-button");
  button.disabled = true;
  byId("invite-result").hidden = true;
  byId("loading").hidden = false;
  const { data, error } = await supabase.functions.invoke("invitations", {
    body: { action: "create", schoolId, email, role: "parent" },
  });
  byId("loading").hidden = true;
  button.disabled = false;
  if (error) {
    console.error(error);
    return show("error", "err_invite_send");
  }
  byId("invite-link").value =
    new URL(`invite.html?token=${encodeURIComponent(data.token)}`, window.location.href).href;
  byId("invite-result").hidden = false;
  byId("invite-parent-form").reset();
  show("notice", "ok_link_created");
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
