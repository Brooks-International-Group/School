// Fonctions communes, importées par les scripts de js/pages/.
import * as auth from "./auth.js";

export const byId = (id) => document.getElementById(id);
export const go = (page) => window.location.assign(page);

export async function logout() {
  await auth.signOut();
  go("login.html");
}

// À appeler en haut d'une page protégée : await requireRole(["teacher"])
// (La vraie protection des données reste les règles RLS.)
export async function requireRole(roles) {
  const context = await auth.getContext();
  if (!context) return go("login.html");
  if (context.profile.account_status !== "active") return logout();
  if (roles && !roles.some((role) => context.roles.includes(role))) return go(auth.homeFor(context.roles));
  return context;
}

import { supabase } from "./supabase.js";

// =========================================
// EMAIL CONFIRMATION
// =========================================

async function handleEmailConfirmation() {
    const loading = document.getElementById("loading");
    const errorBox = document.getElementById("error");
    const notice = document.getElementById("notice");

    const icon = document.getElementById("confirmIcon");
    const title = document.getElementById("confirmTitle");
    const description = document.getElementById("confirmDescription");

    const loginLink = document.getElementById("loginLink");
    const registerLink = document.getElementById("registerLink");

    function showError(message) {
        loading.hidden = true;
        notice.hidden = true;

        errorBox.textContent = message;
        errorBox.hidden = false;

        title.textContent = "Confirmation failed";
        description.textContent =
            "We could not verify your email address.";

        icon.className = "confirm-icon confirm-icon-error";
        icon.innerHTML = `
            <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
                <circle cx="12" cy="12" r="9" stroke="currentColor" stroke-width="1.8"/>
                <path d="M12 8V12" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>
                <circle cx="12" cy="16" r="1" fill="currentColor"/>
            </svg>
        `;

        loginLink.hidden = true;
        registerLink.hidden = false;
    }

    function showSuccess(email) {
        loading.hidden = true;
        errorBox.hidden = true;

        notice.textContent = email
            ? `Your email address (${email}) has been successfully confirmed. Your account is ready.`
            : "Your email address has been successfully confirmed. Your account is ready.";

        notice.hidden = false;

        title.textContent = "Email confirmed!";
        description.textContent =
            "Your email verification is complete. You can now sign in to your account.";

        icon.className = "confirm-icon confirm-icon-success";
        icon.innerHTML = `
            <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
                <circle cx="12" cy="12" r="9" stroke="currentColor" stroke-width="1.8"/>
                <path d="M8 12L10.5 14.5L16 9" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>
            </svg>
        `;

        loginLink.hidden = false;
        registerLink.hidden = true;
    }

    function getConfirmationError() {
        const query = new URLSearchParams(window.location.search);
        const hash = new URLSearchParams(
            window.location.hash.replace(/^#/, "")
        );

        const code =
            query.get("error_code") ||
            query.get("error") ||
            hash.get("error_code") ||
            hash.get("error");

        const description =
            query.get("error_description") ||
            hash.get("error_description");

        if (!code && !description) {
            return null;
        }

        const knownErrors = {
            otp_expired: "The confirmation link has expired or has already been used. Request a new confirmation email.",
            access_denied: "Access was denied. The confirmation link may be invalid or expired.",
            invalid_token: "The confirmation token is invalid. Please request a new email.",
            email_not_confirmed: "Your email address has not yet been confirmed."
        };

        return knownErrors[code] ||
            description ||
            "The confirmation link could not be verified.";
    }

    try {
        const confirmationError = getConfirmationError();

        if (confirmationError) {
            showError(confirmationError);
            return;
        }

        // Supabase processes the confirmation URL and establishes
        // the session when the configured email flow supports it.
        const { data: sessionData, error: sessionError } =
            await supabase.auth.getSession();

        if (sessionError) {
            throw sessionError;
        }

        if (!sessionData.session) {
            showError(
                "No verified session was found. The link may have expired, already been used, or the confirmation redirect may be incorrectly configured."
            );
            return;
        }

        // Verify the authenticated user with Supabase Auth.
        const { data: userData, error: userError } =
            await supabase.auth.getUser();

        if (userError) {
            throw userError;
        }

        const user = userData.user;

        if (!user) {
            showError("Supabase could not identify the confirmed account.");
            return;
        }

        if (!user.email_confirmed_at && !user.confirmed_at) {
            showError(
                "Your account session exists, but Supabase has not confirmed this email address."
            );
            return;
        }

        showSuccess(user.email);

    } catch (err) {
        console.error("Email confirmation error:", err);

        const message = err?.message ||
            "An unexpected error occurred while verifying your email.";

        showError(message);
    }
}


// Run only on the confirmation page.
if (document.body.dataset.page === "confirm-mail") {
    handleEmailConfirmation();
}
