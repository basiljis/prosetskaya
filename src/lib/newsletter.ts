import { newsKind, type NewsItem } from "@/lib/news";
import { SITE_URL, absoluteUrl, mailButton, mailShell, paragraphs, type MailLang } from "@/lib/email-layout";

/** Newsletter letter in the gallery's editorial style; the link leads to the public site. */
export function buildNewsletterHtml(n: Pick<NewsItem, "kind" | "title_ru" | "title_en" | "body_ru" | "body_en" | "image_url" | "event_date"> & { link_url?: string | null }, lang: MailLang, siteUrl: string = SITE_URL) {
  const ru = lang === "ru";
  return mailShell({ lang, siteUrl, eyebrow: `${newsKind[n.kind][lang]}${n.event_date ? ` · ${n.event_date}` : ""}`, title: ru ? n.title_ru : n.title_en || n.title_ru, ...(n.image_url ? { image: n.image_url } : {}),
    content: paragraphs(ru ? n.body_ru : n.body_en || n.body_ru) + mailButton(absoluteUrl(n.link_url || "/", siteUrl), ru ? "Смотреть на сайте" : "View on the website"),
    footer: ru ? `Вы получили это письмо, потому что подписались на новости на сайте художника. Отписаться можно в личном кабинете: <a href="${absoluteUrl("/account", siteUrl)}" style="color:#8a847d">${absoluteUrl("/account", siteUrl).replace(/^https?:\/\//, "")}</a>.` : `You receive this because you subscribed on the artist's website. Unsubscribe in your account: <a href="${absoluteUrl("/account", siteUrl)}" style="color:#8a847d">${absoluteUrl("/account", siteUrl).replace(/^https?:\/\//, "")}</a>.` });
}
