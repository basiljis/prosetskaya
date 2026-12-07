import { Link } from "@tanstack/react-router";
import { boutique } from "@/lib/boutique";
import { createFileRoute } from "@tanstack/react-router";
import { SimplePage } from "@/components/simple-page";
import { ContactForm } from "@/components/contact-form";
import { SocialLinks } from "@/components/social-links";
export const Route = createFileRoute("/contacts")({ head: () => ({ meta: [
  { title: "Контакты — Юлия Просецкая" }, { name: "description", content: "Связаться с художницей Юлией Просецкой: картины, индивидуальные проекты и сотрудничество. Москва." }, { property: "og:title", content: "Контакты Юлии Просецкой" }, { property: "og:description", content: "Напишите художнице о покупке картины, проекте или сотрудничестве." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" },
] }), component: Contacts });
function Contacts() { return <SimplePage title="Контакты" wide><div className="mt-8 grid gap-10 md:grid-cols-2"><div><h2 className="font-display text-3xl">Юлия Просецкая</h2><p className="mt-4 text-sm leading-7 text-muted-foreground">Приобретение картин, индивидуальные проекты и сотрудничество.</p><p className="mt-5 text-sm">Москва, Малый Каковинский переулок, 3</p><SocialLinks lang="ru" className="mt-6" /><p className="mt-6 max-w-lg text-xs leading-7 text-muted-foreground">{boutique.ru.legal}</p><Link to="/requisites" className="mt-3 inline-block border-b border-border text-xs">Реквизиты для оплаты</Link></div><section className="max-w-xl"><h2 className="font-display text-3xl">Написать Юлии</h2><ContactForm lang="ru" topics /></section></div></SimplePage>; }
