import { afterEach, expect, it, vi } from "vitest";
import { metrikaScript } from "./metrika-script";
afterEach(() => { localStorage.clear(); vi.restoreAllMocks(); });
it("keeps counter 114919408 off before consent and starts after a grant", () => {
  localStorage.clear(); const script = document.createElement("script"); document.head.append(script);
  const ym = vi.fn(); (window as unknown as { ym: typeof ym }).ym = ym;
  const listeners: Record<string, EventListener> = {};
  vi.spyOn(window, "addEventListener").mockImplementation((name, fn) => { if (typeof fn === "function") listeners[name] = fn as EventListener; });
  Function(metrikaScript)(); expect(ym).not.toHaveBeenCalled();
  localStorage.setItem("cookie_consent_analytics", JSON.stringify({ choice: "granted", at: Date.now() }));
  listeners['consent-change']?.(new Event('consent-change'));
  expect(ym).toHaveBeenCalledWith(114919408, "init", expect.objectContaining({ webvisor: true }));
  localStorage.setItem("cookie_consent_analytics", JSON.stringify({ choice: "denied", at: Date.now() }));
  listeners['consent-change']?.(new Event('consent-change'));
  expect(ym).toHaveBeenCalledWith(114919408, "destruct");
});
