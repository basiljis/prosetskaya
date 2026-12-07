import { createFileRoute } from "@tanstack/react-router";
import { LegalPage } from "@/components/legal-page";
import { paymentTerms } from "@/lib/legal-copy";
export const Route = createFileRoute("/payment-terms")({ head: () => ({ meta: [
  { title: "Условия покупки, оплаты и возврата — Юлия Просецкая" }, { name: "description", content: "Условия покупки, оплаты и возврата в галерее Юлии Просецкой." }, { property: "og:title", content: "Условия покупки, оплаты и возврата — галерея Юлии Просецкой" }, { property: "og:description", content: "Условия покупки, оплаты и возврата на сайте художницы." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" },
] }), component: () => <LegalPage title="Условия покупки, оплаты и возврата" sections={paymentTerms} /> });
