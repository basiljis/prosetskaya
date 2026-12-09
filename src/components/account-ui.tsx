import type { ReactNode } from "react";
import { Link } from "@tanstack/react-router";
import { Camera, LogOut, ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/button";

/** Empty state for an account tab: icon, explanation and one next step. */
export function AccountEmpty({ icon, title, text, action }: { icon: ReactNode; title: string; text: string; action?: ReactNode }) {
  return <div className="flex flex-col items-center gap-3 rounded-lg border border-dashed border-border px-5 py-12 text-center">
    <span className="grid size-12 place-items-center rounded-full bg-muted text-muted-foreground [&_svg]:size-5">{icon}</span>
    <p className="font-display text-2xl">{title}</p>
    <p className="max-w-md text-sm leading-6 text-muted-foreground">{text}</p>
    {action && <div className="mt-2">{action}</div>}
  </div>;
}

/** Bordered block used for every account form section. */
export function AccountCard({ title, hint, children, className = "" }: { title: string; hint?: string; children: ReactNode; className?: string }) {
  return <section className={`rounded-lg border border-border p-5 md:p-6 ${className}`}>
    <h3 className="text-sm font-medium">{title}</h3>
    {hint && <p className="mt-1 text-xs leading-5 text-muted-foreground">{hint}</p>}
    <div className="mt-5">{children}</div>
  </section>;
}

/** Message shown when a tab's data cannot be loaded; admins also see what to run. */
export function AccountUnavailable({ admin }: { admin: boolean }) {
  return <div role="alert" className="rounded-lg border border-destructive/40 bg-destructive/5 p-4 text-sm leading-6">
    <p>Этот раздел пока не подключён к базе данных.</p>
    {admin && <p className="mt-1 text-xs text-muted-foreground">Администратору: откройте SQL Editor вашей базы, вставьте целиком файл <b>supabase/migration-export/09_all_pending.sql</b> и нажмите Run. После этого обновите страницу.</p>}
  </div>;
}

type Stat = { label: string; value: string; tab: string };
/** Greeting block at the top of the account: avatar, name, quick numbers and actions. */
export function AccountSummary({ name, email, avatar, admin, stats, onTab, onSignOut }: { name: string; email: string; avatar: string; admin: boolean; stats: Stat[]; onTab: (tab: string) => void; onSignOut: () => void }) {
  return <div className="mt-6 grid gap-5 rounded-lg border border-border p-5 md:grid-cols-[minmax(0,1fr)_auto] md:items-center md:p-6">
    <div className="grid grid-cols-[auto_minmax(0,1fr)] items-center gap-4">
      <button type="button" onClick={() => onTab("profile")} title="Персональные данные" aria-label="Персональные данные" className="grid size-16 shrink-0 place-items-center overflow-hidden rounded-full border border-border bg-muted text-muted-foreground transition-colors hover:border-primary md:size-20">
        {avatar ? <img src={avatar} alt="" className="size-full object-cover" /> : <Camera className="size-5" />}
      </button>
      <div className="min-w-0">
        <p className="truncate font-display text-2xl md:text-3xl">{name || "Добро пожаловать"}</p>
        <p className="mt-1 truncate text-xs text-muted-foreground">{email}</p>
        <div className="mt-3 flex flex-wrap gap-2">
          {admin && <Button asChild size="sm" variant="outline" className="rounded-full"><Link to="/admin"><ShieldCheck />Админ-панель</Link></Button>}
          <Button size="sm" variant="ghost" className="rounded-full text-muted-foreground" onClick={onSignOut}><LogOut />Выйти</Button>
        </div>
      </div>
    </div>
    <div className="grid grid-cols-3 divide-x divide-border border-t border-border pt-4 md:border-t-0 md:pt-0">
      {stats.map((s) => <button key={s.tab} type="button" onClick={() => onTab(s.tab)} className="px-3 text-center transition-colors hover:text-primary md:px-6">
        <span className="block font-display text-3xl leading-none md:text-4xl">{s.value}</span>
        <span className="mt-2 block text-[11px] text-muted-foreground">{s.label}</span>
      </button>)}
    </div>
  </div>;
}
