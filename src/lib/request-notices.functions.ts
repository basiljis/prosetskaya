import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { purchaseSchema } from "@/lib/purchase";
import { requireSupabaseAuth } from "@/lib/backend/auth-middleware";

export const submitContactNotice = createServerFn({ method: "POST" })
  .inputValidator((v: unknown) => z.object({ name: z.string().trim().min(1).max(100), contact: z.string().trim().min(3).max(150), message: z.string().trim().min(1).max(1500), topic: z.string().trim().max(200), consent: z.literal(true) }).parse(v))
  .handler(async ({ data }) => {
    const { submitContact } = await import("./request-notices.server");
    return submitContact(data);
  });

export const submitPurchaseNotice = createServerFn({ method: "POST" })
  .inputValidator((v: unknown) => purchaseSchema.parse(v))
  .handler(async ({ data }) => {
    const { submitPurchase } = await import("./request-notices.server");
    return submitPurchase(data);
  });

export const testSmtpNotice = createServerFn({ method: "POST" }).middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { data: admin, error } = await context.supabase.rpc("has_role", { _user_id: context.userId, _role: "admin" });
    if (error || !admin) throw new Error("Нет доступа.");
    const { sendTestNotice } = await import("./request-notices.server");
    return sendTestNotice();
  });