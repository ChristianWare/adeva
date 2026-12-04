/** PREVIEW SIGN-IN. These two logins are made up and checked in the
 *  browser, so this is not real security: it only shows how signing in
 *  will work. Everything behind it is sample data. Replace with real
 *  accounts when the backend is built. */

export type Role = "owner" | "support";

export type AdminUser = { username: string; name: string; role: Role };

export const PREVIEW_USERS: (AdminUser & {
  password: string;
  about: string;
})[] = [
  {
    username: "dionna",
    password: "lotus2026",
    name: "Dionna",
    role: "owner",
    about: "Owner: sees everything",
  },
  {
    username: "support",
    password: "support2026",
    name: "Site support",
    role: "support",
    about: "Support: health details hidden",
  },
];

const KEY = "adeva-admin-preview";
const EVENT = "adeva-admin-auth";

/** The signed-in user as saved text, or null. */
export function readUser(): string | null {
  try {
    return window.localStorage.getItem(KEY);
  } catch {
    return null;
  }
}

export function parseUser(raw: string | null | undefined): AdminUser | null {
  if (!raw) return null;
  try {
    const u = JSON.parse(raw) as AdminUser;
    return u && u.username && u.role ? u : null;
  } catch {
    return null;
  }
}

export function checkLogin(username: string, password: string) {
  const u = PREVIEW_USERS.find(
    (p) =>
      p.username === username.trim().toLowerCase() && p.password === password,
  );
  if (!u) return null;
  return { username: u.username, name: u.name, role: u.role } as AdminUser;
}

export function signIn(user: AdminUser) {
  try {
    window.localStorage.setItem(KEY, JSON.stringify(user));
  } catch {
    /* Private browsing: the sign-in just won't be remembered. */
  }
  window.dispatchEvent(new Event(EVENT));
}

export function signOut() {
  try {
    window.localStorage.removeItem(KEY);
  } catch {
    /* Nothing to clear. */
  }
  window.dispatchEvent(new Event(EVENT));
}

export function subscribeUser(onChange: () => void) {
  window.addEventListener("storage", onChange);
  window.addEventListener(EVENT, onChange);
  return () => {
    window.removeEventListener("storage", onChange);
    window.removeEventListener(EVENT, onChange);
  };
}
