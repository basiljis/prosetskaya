import { createFileRoute, Outlet, redirect } from "@tanstack/react-router";
import { getPageAccess } from "@/lib/page-session.functions";
import { privateArea } from "@/lib/private-gate";

export const Route = createFileRoute("/_authenticated")({
  ssr: false,
  head: () => ({ meta: [{ name: "robots", content: "noindex, nofollow" }] }),
  beforeLoad: async ({ location }) => {
    const admin = privateArea(location.pathname) === "admin";
    const access = await getPageAccess({ data: { admin } });
    if (!access.signedIn) throw redirect({ to: "/auth", search: { redirect: location.href } });
    if (admin && !access.admin) throw redirect({ to: "/account" });
  },
  component: () => <Outlet />,
});
