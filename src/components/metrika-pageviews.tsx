import { useEffect } from "react";
import { useRouterState } from "@tanstack/react-router";
export function MetrikaPageviews() {
  const path = useRouterState({ select: (s) => s.location.pathname });
  useEffect(() => { window.dispatchEvent(new Event("gallery-page-view")); }, [path]);
  return null;
}
