import "server-only";
import type { SquareEnv } from "./config";
import { squareCall } from "./http";
import type { SquareLocation } from "./types";

/** The parts of Square's API the site uses: who the account belongs to,
 *  its locations, and taking a card payment. */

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

type PaymentReply = {
  payment: {
    id: string;
    status: string;
    receipt_url?: string;
  };
};

/** Charges a card token from the booking page. The idempotency key makes
 *  a retry of the same charge safe: Square won't take the money twice. */
export async function createPayment(
  env: SquareEnv,
  accessToken: string,
  p: {
    token: string;
    idempotencyKey: string;
    cents: number;
    locationId: string;
    referenceId: string;
    note: string;
    email: string;
  },
) {
  const { payment } = await squareCall<PaymentReply>(env, "/v2/payments", {
    method: "POST",
    authorization: bearer(accessToken),
    body: {
      source_id: p.token,
      idempotency_key: p.idempotencyKey,
      amount_money: { amount: p.cents, currency: "USD" },
      location_id: p.locationId,
      autocomplete: true,
      reference_id: p.referenceId,
      note: p.note.slice(0, 500),
      buyer_email_address: p.email,
    },
  });
  return {
    id: payment.id,
    status: payment.status,
    receiptUrl: payment.receipt_url ?? null,
  };
}

type RefundReply = { refund: { id: string; status: string } };

/** Sends money back to the card a payment came from. Square sends it to
 *  the card; it can take a few business days to show. The idempotency key
 *  makes a retry safe: Square won't refund twice. */
export async function refundPayment(
  env: SquareEnv,
  accessToken: string,
  p: {
    paymentId: string;
    cents: number;
    idempotencyKey: string;
    reason: string;
  },
) {
  const { refund } = await squareCall<RefundReply>(env, "/v2/refunds", {
    method: "POST",
    authorization: bearer(accessToken),
    body: {
      idempotency_key: p.idempotencyKey,
      payment_id: p.paymentId,
      amount_money: { amount: p.cents, currency: "USD" },
      reason: p.reason.slice(0, 192),
    },
  });
  return { id: refund.id, status: refund.status };
}

/** What to tell the person paying when Square turns a card down. */
export function declineMessage(code: string) {
  switch (code) {
    case "CVV_FAILURE":
    case "VERIFY_CVV_FAILURE":
      return "The security code (CVV) didn't match. Please check it and try again.";
    case "ADDRESS_VERIFICATION_FAILURE":
    case "VERIFY_AVS_FAILURE":
      return "The ZIP code didn't match the card. Please check it and try again.";
    case "INVALID_EXPIRATION":
    case "EXPIRATION_FAILURE":
    case "CARD_EXPIRED":
      return "The expiry date didn't match, or the card has expired.";
    case "INSUFFICIENT_FUNDS":
      return "The card was declined for insufficient funds. Please try another card.";
    case "CARD_DECLINED_VERIFICATION_REQUIRED":
      return "Your bank needs to verify this payment. Please try again and follow your bank's steps.";
    case "INVALID_CARD":
    case "INVALID_CARD_DATA":
    case "PAN_FAILURE":
    case "CARD_NOT_SUPPORTED":
      return "That card number didn't work. Please check it or try another card.";
    default:
      return "The card was declined. Please try another card, or text Dionna.";
  }
}
