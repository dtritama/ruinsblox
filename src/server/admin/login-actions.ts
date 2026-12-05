"use server";

import { eq } from "drizzle-orm";
import { normalizeOrderId } from "@/lib/orders/order-id";
import { requireAdmin } from "@/server/auth/admin";
import { getDb, schema } from "@/server/db";
import { openLoginDetails, type LoginDetails } from "@/server/orders/login-vault";

/**
 * "Via Login" orders: the buyer's Roblox password, decrypted only when an admin asks for it
 * (never sent with the page). Any admin can open it, as any admin can deliver the order.
 */
export async function revealLoginAction(orderId: string): Promise<LoginDetails | { error: true }> {
  const admin = await requireAdmin();
  if (typeof orderId !== "string") return { error: true };
  const id = normalizeOrderId(orderId.slice(0, 32));
  try {
    const [row] = await getDb()
      .select({ secret: schema.orderLogins.secret })
      .from(schema.orderLogins)
      .where(eq(schema.orderLogins.orderId, id))
      .limit(1);
    const details = row ? openLoginDetails(row.secret) : null;
    if (!details) return { error: true };
    console.info(`[admin] ${admin.id} opened the Via Login details of ${id}`);
    return details;
  } catch (error) {
    console.error("[admin] reveal login failed", error);
    return { error: true };
  }
}
