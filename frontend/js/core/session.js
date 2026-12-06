// @ts-check
/** Login state kept in localStorage ("token", "user"). Storage failures degrade to "logged out". */

/** @typedef {{id: number, username: string, email: string, role: string}} User */

const read = (/** @type {string} */ key) => {
  try { return localStorage.getItem(key); } catch { return null; }
};

export const getToken = () => read("token");
export const isAuthenticated = () => !!getToken();

/** @returns {User | null} */
export function getUser() {
  try { return JSON.parse(read("user") || "null"); } catch { return null; }
}

/** @param {string} token @param {User} user */
export function setSession(token, user) {
  localStorage.setItem("token", token);
  localStorage.setItem("user", JSON.stringify(user));
}

export function clearSession() {
  try {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
  } catch { /* nothing to clear */ }
}

/** @param {string} href */
export function goTo(href) {
  window.location.href = href;
}
