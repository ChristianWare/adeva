/** Shapes shared by the server and the Settings card. Types only, so this
 *  file is safe to import from the browser. */

export type SquareLocation = {
  id: string;
  name: string;
  /** Open for business in Square. */
  active: boolean;
  /** Set up to take card payments. */
  cards: boolean;
  /** City and state, when Square has them. */
  place: string | null;
};

/** What the admin is allowed to see of a connection: everything except
 *  the tokens. */
export type PublicConnection = {
  businessName: string;
  status: "active" | "revoked";
  locations: SquareLocation[];
  locationId: string | null;
  connectedAt: string;
  connectedBy: string;
  refreshedAt: string;
  expiresAt: string;
  lastCheckedAt: string | null;
  lastError: string | null;
};

/** The reply from GET /api/admin/square. */
export type SquareStatus = {
  /** "sandbox" is test mode: no real cards are charged. */
  environment: "sandbox" | "production";
  /** False until the site's Square settings are all in place. */
  ready: boolean;
  problems: string[];
  /** The address to register as the Redirect URL in Square. */
  redirectUrl: string;
  /** Only the owner can connect, change or disconnect. */
  canManage: boolean;
  connection: PublicConnection | null;
};
