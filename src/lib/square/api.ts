import "server-only";
import type { SquareEnv } from "./config";
import { squareCall } from "./http";
import type { SquareLocation } from "./types";

/** The parts of Square's API the connection itself needs: who the account
 *  belongs to, and its locations. Payments will be added here next. */

type MerchantReply = {
  merchant: { id: string; business_name?: string; main_location_id?: string };
};

type LocationsReply = {
  locations?: {
    id: string;
    name?: string;
    status?: string;
    capabilities?: string[];
    address?: { locality?: string; administrative_district_level_1?: string };
  }[];
};

const bearer = (accessToken: string) => `Bearer ${accessToken}`;

export async function retrieveMerchant(
  env: SquareEnv,
  accessToken: string,
  merchantId: string,
) {
  const { merchant } = await squareCall<MerchantReply>(
    env,
    `/v2/merchants/${encodeURIComponent(merchantId)}`,
    { authorization: bearer(accessToken) },
  );
  return {
    id: merchant.id,
    businessName: merchant.business_name?.trim() || "Square account",
    mainLocationId: merchant.main_location_id ?? null,
  };
}

export async function listLocations(
  env: SquareEnv,
  accessToken: string,
): Promise<SquareLocation[]> {
  const { locations = [] } = await squareCall<LocationsReply>(
    env,
    "/v2/locations",
    { authorization: bearer(accessToken) },
  );
  return locations.map((l) => ({
    id: l.id,
    name: l.name?.trim() || "Unnamed location",
    active: l.status === "ACTIVE",
    cards: (l.capabilities ?? []).includes("CREDIT_CARD_PROCESSING"),
    place:
      [l.address?.locality, l.address?.administrative_district_level_1]
        .filter(Boolean)
        .join(", ") || null,
  }));
}
