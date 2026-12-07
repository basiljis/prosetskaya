import * as Dialog from "@radix-ui/react-dialog";
import { useEffect, useState } from "react";
import { Link, useRouterState } from "@tanstack/react-router";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { needsAnswer, onConsentChange, readChoice, saveChoices } from "@/lib/consent";
export function CookieNotice() {
  const [open, setOpen] = useState(false); const [settings, setSettings] = useState(false); const [analytics, setAnalytics] = useState(false);
  const path = useRouterState({ select: (s) => s.location.pathname });
  const policy = path === "/privacy" || path === "/data-consent";
  useEffect(() => {
    const refresh = () => { void needsAnswer(["analytics"]).then(setOpen); setAnalytics(readChoice("analytics") === "granted"); };
    refresh(); const settings = () => { setSettings(true); setAnalytics(readChoice("analytics") === "granted"); setOpen(true); };
    window.addEventListener("open-cookie-settings", settings); const off = onConsentChange(refresh);
    return () => { off(); window.removeEventListener("open-cookie-settings", settings); };
  }, []);
  useEffect(() => { const app = document.getElementById("app-content"); if (app) app.inert = open && !policy; return () => { if (app) app.inert = false; }; }, [open, policy]);
  const save = (on: boolean) => { saveChoices({ analytics: on ? "granted" : "denied" }); setOpen(false); setSettings(false); };
  const content = <><h2 className="font-display text-2xl">{settings ? "Настройки cookies" : "Cookies и статистика"}</h2><p className="mt-3 text-xs leading-6 text-muted-foreground">Мы считаем посещения, не определяя вашу личность. Если вы согласитесь, мы также измеряем нажатия. Это помогает улучшать сайт. <Link to="/privacy" className="underline">Политика конфиденциальности</Link></p>
    {settings && <div className="mt-4 space-y-4 text-xs"><p>Необходимые — всегда включены</p><label className="flex items-center justify-between gap-4"><span>Статистика, предоставляемая Lovable</span><Switch checked={analytics} onCheckedChange={setAnalytics} disabled={typeof navigator !== "undefined" && (navigator as Navigator & { globalPrivacyControl?: boolean }).globalPrivacyControl === true} /></label></div>}
    <div className="mt-5 grid grid-cols-2 gap-2"><Button variant="outline" onClick={() => save(false)}>Отклонить</Button><Button variant="outline" onClick={() => save(true)}>Принять</Button></div><Button variant="editorial" className="mt-2 w-full text-xs" onClick={() => settings ? save(analytics) : setSettings(true)}>{settings ? "Сохранить настройки" : "Настроить cookies"}</Button></>;
  if (!open) return null;
  if (policy) return <aside className="fixed inset-x-0 bottom-0 z-[120] max-h-[45dvh] overflow-auto border-t border-border bg-background p-5"><div className="mx-auto max-w-md">{content}</div></aside>;
  return <Dialog.Root open modal><Dialog.Portal><Dialog.Overlay className="fixed inset-0 z-[119] bg-foreground/40" /><Dialog.Content aria-describedby={undefined} onEscapeKeyDown={(e) => e.preventDefault()} onPointerDownOutside={(e) => e.preventDefault()} className="fixed left-1/2 top-1/2 z-[120] w-[min(92vw,380px)] -translate-x-1/2 -translate-y-1/2 bg-background p-6 text-foreground shadow-2xl"><Dialog.Title className="sr-only">Cookies</Dialog.Title>{content}</Dialog.Content></Dialog.Portal></Dialog.Root>;
}
