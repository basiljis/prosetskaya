import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

/** Also used by the pathless layout before any private component is loaded during client navigation. */
export const getPageAccess = createServerFn({ method: "GET" })
  .inputValidator((input: { admin: boolean }) => z.object({ admin: z.boolean() }).parse(input))
  .handler(async ({ data }) => {
    const { pageAccess } = await import("./page-session.server");
    return pageAccess(data.admin);
  });

export const syncPageSession = createServerFn({ method: "POST" }).handler(async () => {
  const { syncPageSession: sync } = await import("./page-session.server");
  return sync();
});
