import { Link } from "@tanstack/react-router";
import { ArrowUpRight, Settings } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ContactDialog } from "@/components/contact-dialog";
import { SocialLinks } from "@/components/social-links";
import { SectionMarker } from "@/components/section-marker";
import { SubscribeForm } from "@/components/subscribe-form";
import { copy } from "@/lib/gallery-copy";
import { boutique } from "@/lib/boutique";
import type { Lang } from "@/lib/artworks";

export function SiteFooter({ lang = "ru" }: { lang?: Lang }) {
  const t = copy[lang]; const ru = lang === "ru";
  return <footer id="contact" className="bg-footer text-footer-foreground">
    <div className="gallery-shell pb-7 pt-5 md:pt-7">
      <SectionMarker number="04" inverse>{t.contact}</SectionMarker>
      <div className="grid gap-7 md:grid-cols-[1.2fr_1fr] md:gap-12">
        <div><h2 className="section-heading font-display">{t.enquiryTitle}</h2><p className="mt-4 max-w-sm text-xs leading-6 opacity-60">{t.enquiryText}</p>
          <ContactDialog lang={lang}><Button variant="artwork" className="mt-5 gap-6 border-b border-footer-foreground/50 pb-2 text-sm text-footer-foreground">{t.write}<ArrowUpRight /></Button></ContactDialog>
        </div>
        <div className="flex flex-col justify-end gap-5"><p className="text-xs opacity-60">{t.address}</p><SocialLinks lang={lang} /><SubscribeForm lang={lang} /></div>
      </div>
      <div className="mt-8 border-t border-footer-foreground/20">
        <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-4 py-4">
          <nav aria-label={ru ? "Информация" : "Information"} className="grid min-w-0 grid-cols-2 gap-x-5 gap-y-1 text-xs leading-6 sm:flex sm:flex-wrap sm:gap-x-7">
            <Link to="/buy">{ru ? "Как купить" : "How to buy"}</Link><Link to="/delivery">{ru ? "Доставка" : "Delivery"}</Link><Link to="/requisites">{ru ? "Реквизиты" : "Bank details"}</Link><Link to="/instructions">{ru ? "Инструкции" : "Guide"}</Link><Link to="/account">{ru ? "Личный кабинет" : "Account"}</Link>
          </nav>
          <Button asChild variant="artwork" size="icon" className="size-10 text-footer-foreground/70"><Link to="/admin" onClick={() => sessionStorage.setItem("after-login", "/admin")} title={ru ? "Админ-панель" : "Administration"} aria-label={ru ? "Админ-панель" : "Administration"}><Settings className="size-4" /></Link></Button>
        </div>
        <div className="grid gap-4 border-t border-footer-foreground/15 pt-5 xl:grid-cols-[minmax(0,1fr)_auto]">
          <span className="text-[10px] leading-5 opacity-50">© 2026 {t.rights} · {boutique[lang].legal}</span>
          <nav className="flex flex-wrap gap-x-6 gap-y-2 text-[11px] opacity-65"><Button variant="artwork" className="text-[11px] text-footer-foreground" onClick={() => window.dispatchEvent(new Event("open-cookie-settings"))}>{ru ? "Настройки cookies" : "Cookie settings"}</Button><Link to="/data-consent">{ru ? "Согласие на обработку данных" : "Data consent"}</Link><Link to="/payment-terms">{ru ? "Оплата и возврат" : "Payment and refunds"}</Link><Link to="/privacy">{ru ? "Политика конфиденциальности" : "Privacy policy"}</Link><Link to="/terms">{ru ? "Пользовательское соглашение" : "Terms of use"}</Link></nav>
        </div>
      </div>
    </div>
  </footer>;
}
