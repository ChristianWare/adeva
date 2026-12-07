import "server-only";
import { SQUARE_SCOPES, squareHost, type SquareSetup } from "./config";
import { squareCall } from "./http";

/** The four steps of connecting a Square account (OAuth, code flow):
 *  send the owner to Square, swap the code Square sends back for tokens,
 *  renew the access token, and take access away again. */

export type SquareTokens = {
  accessToken: string;
  refreshToken: string;
  expiresAt: Date;
  merchantId: string;
};

type TokenReply = {
  access_token: string;
  refresh_token?: string;
  expires_at: string;
  merchant_id: string;
};

/** Square leaves the refresh token out of some replies, so the one already
 *  held is passed in as the fallback. */
function toTokens(reply: TokenReply, heldRefreshToken?: string): SquareTokens {
  const refreshToken = reply.refresh_token ?? heldRefreshToken;
  if (!reply.access_token || !refreshToken || !reply.merchant_id) {
    throw new Error("Square's token reply was missing a value");
  }
  return {
    accessToken: reply.access_token,
    refreshToken,
    expiresAt: new Date(reply.expires_at),
    merchantId: reply.merchant_id,
  };
}

/** Square's Allow page for this app. `state` comes back unchanged, which
 *  is how the callback knows the answer belongs to the request we sent.
 *
 *  There is no redirect_uri here on purpose: Square then uses the Redirect
 *  URL registered in the developer console, so the two can't disagree. */
export function authorizeUrl(setup: SquareSetup, state: string) {
  const url = new URL(`${squareHost(setup.env)}/oauth2/authorize`);
  url.searchParams.set("client_id", setup.appId);
  url.searchParams.set("scope", SQUARE_SCOPES.join(" "));
  // Always ask the owner to sign in, even if a Square session is open, so
  // the right account is the one that gets connected.
  url.searchParams.set("session", "false");
  url.searchParams.set("state", state);
  return url.toString();
}

/** Swaps the one-time code from Square (good for 5 minutes) for tokens. */
export async function exchangeCode(setup: SquareSetup, code: string) {
  const reply = await squareCall<TokenReply>(setup.env, "/oauth2/token", {
    method: "POST",
    body: {
      client_id: setup.appId,
      client_secret: setup.secret,
      grant_type: "authorization_code",
      code,
    },
  });
  return toTokens(reply);
}

/** A new 30-day access token. The refresh token itself doesn't change and
 *  keeps working until access is revoked. */
export async function refreshTokens(setup: SquareSetup, refreshToken: string) {
  const reply = await squareCall<TokenReply>(setup.env, "/oauth2/token", {
    method: "POST",
    body: {
      client_id: setup.appId,
      client_secret: setup.secret,
      grant_type: "refresh_token",
      refresh_token: refreshToken,
    },
  });
  return toTokens(reply, refreshToken);
}

/** Ends this app's access to the seller's account altogether. */
export async function revokeAccess(setup: SquareSetup, merchantId: string) {
  await squareCall<{ success: boolean }>(setup.env, "/oauth2/revoke", {
    method: "POST",
    authorization: `Client ${setup.secret}`,
    body: {
      client_id: setup.appId,
      merchant_id: merchantId,
      revoke_only_access_token: false,
    },
  });
}
