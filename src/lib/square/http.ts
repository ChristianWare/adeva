import "server-only";
import { SQUARE_VERSION, squareHost, type SquareEnv } from "./config";

/** One place that calls Square, so every call is pinned to the same API
 *  version, times out, and fails the same way. */

export class SquareError extends Error {
  constructor(
    /** The HTTP status, or 0 when Square couldn't be reached at all. */
    readonly status: number,
    /** Square's own error code, e.g. ACCESS_TOKEN_REVOKED. */
    readonly code: string,
    message: string,
  ) {
    super(message);
    this.name = "SquareError";
  }

  /** Square refused the token (expired, revoked or unknown). */
  get unauthorized() {
    return this.status === 401;
  }

  /** Square was down or unreachable: worth trying again later. */
  get temporary() {
    return this.status === 0 || this.status === 429 || this.status >= 500;
  }
}

type SquareErrorBody = {
  errors?: { code?: string; detail?: string }[];
  // The OAuth endpoints sometimes answer in this older shape.
  type?: string;
  message?: string;
};

type CallOptions = {
  method?: "GET" | "POST";
  /** "Bearer <token>" for the seller's data, "Client <secret>" to revoke. */
  authorization?: string;
  body?: unknown;
};

export async function squareCall<T>(
  env: SquareEnv,
  path: string,
  { method = "GET", authorization, body }: CallOptions = {},
): Promise<T> {
  let response: Response;
  try {
    response = await fetch(`${squareHost(env)}${path}`, {
      method,
      headers: {
        "Square-Version": SQUARE_VERSION,
        "Content-Type": "application/json",
        ...(authorization && { Authorization: authorization }),
      },
      body: body === undefined ? undefined : JSON.stringify(body),
      cache: "no-store",
      signal: AbortSignal.timeout(12_000),
    });
  } catch {
    throw new SquareError(0, "UNREACHABLE", "Square couldn't be reached.");
  }

  const text = await response.text();
  let data: unknown = null;
  try {
    data = text ? JSON.parse(text) : null;
  } catch {
    /* Not JSON: handled below as an error with no details. */
  }

  if (!response.ok) {
    const err = (data ?? {}) as SquareErrorBody;
    const first = err.errors?.[0];
    throw new SquareError(
      response.status,
      first?.code ?? err.type ?? `HTTP_${response.status}`,
      first?.detail ?? err.message ?? `Square answered ${response.status}.`,
    );
  }
  return data as T;
}
