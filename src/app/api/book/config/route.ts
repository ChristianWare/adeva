import { connection } from "next/server";
import { json } from "@/lib/admin/http";
import { dbConfigured } from "@/lib/db";
import { squareSetup } from "@/lib/square/config";
import { getConnection } from "@/lib/square/connection";

/** What the payment step needs to show Square's card field: the public
 *  application ID and the location. Nothing secret. */
export async function GET() {
  await connection();
  const setup = squareSetup();
  try {
    const row = setup.ready && dbConfigured() ? await getConnection(setup.env) : null;
    const ready = Boolean(row && row.status === "active" && row.locationId);
    return json({
      ready,
      environment: setup.env,
      applicationId: ready ? setup.appId : null,
      locationId: ready ? row!.locationId : null,
    });
  } catch (error) {
    console.error("[book config]", error);
    return json({ ready: false, environment: setup.env });
  }
}
