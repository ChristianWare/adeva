/** Who can use the admin. Safe to import anywhere: types only.
 *
 *  - owner: sees everything, and is the only one who can connect or
 *    disconnect Square.
 *  - support: runs the site; health details and signed forms are hidden. */

export type Role = "owner" | "support";

export type AdminUser = { username: string; name: string; role: Role };
