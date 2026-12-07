import { createFileRoute } from "@tanstack/react-router";
import { LegalPage } from "@/components/legal-page";
import { dataConsent } from "@/lib/legal-copy";
export const Route = createFileRoute("/data-consent")({ head: () => ({ meta: [
  { title: "Согласие на обработку персональных данных — Юлия Просецкая" }, { name: "description", content: "Согласие на обработку персональных данных в галерее Юлии Просецкой." }, { property: "og:title", content: "Согласие на обработку персональных данных — галерея Юлии Просецкой" }, { property: "og:description", content: "Согласие на обработку персональных данных на сайте художницы." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" },
] }), component: () => <LegalPage title="Согласие на обработку персональных данных" sections={dataConsent} /> });
