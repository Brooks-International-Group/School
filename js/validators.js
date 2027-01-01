// Chaque fonction renvoie null si tout va bien, sinon une clé de traduction.
const emailOk = (v) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v);

export const validators = {
  login: ({ email, password }) =>
    !emailOk(email) ? "err_email" : !password ? "err_required" : null,
  register: ({ firstName, lastName, email, password }) =>
    !firstName || !lastName ? "err_required"
    : !emailOk(email) ? "err_email"
    : password.length < 8 ? "err_password" : null,
  forgot: ({ email }) => (!emailOk(email) ? "err_email" : null),
  reset: ({ password }) => (password.length < 8 ? "err_password" : null),
};

// "marie.jean48213" devient l'adresse technique du compte ; une adresse e-mail reste telle quelle.
export const toEmail = (value) => {
  const text = value.trim();
  return !text || text.includes("@") ? text : `${text.toLowerCase()}@students.brooks-campus.invalid`;
};
