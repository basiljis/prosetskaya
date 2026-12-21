import logo from "@/assets/prosetskaya/logo.png.asset.json";
import signature from "@/assets/prosetskaya/signature.png.asset.json";

/** Public address of the gallery: every link and image in a letter points here, never at a preview host. */
export const SITE_URL = "https://prosetskaya.ru";
export type MailLang = "ru" | "en";

export const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]!);
/** Mail clients cannot resolve relative paths, so site paths become absolute links on the public domain. */
export const absoluteUrl = (path: string, base: string = SITE_URL) => /^https?:\/\//i.test(path) ? path : `${base.replace(/\/+$/, "")}/${path.replace(/^\/+/, "")}`;
export const paragraphs = (text: string) => esc(text).split(/\n+/).filter(Boolean).map((p) => `<p style="margin:0 0 16px;font-size:15px;line-height:1.7;color:#3a3633">${p}</p>`).join("");
export const mailButton = (href: string, label: string) => `<p style="margin:28px 0 0"><a href="${esc(href)}" style="display:inline-block;background:#6e1728;color:#f2efea;font-size:12px;letter-spacing:.1em;text-transform:uppercase;text-decoration:none;padding:14px 26px">${esc(label)} &#8599;</a></p>`;
export const mailRows = (rows: readonly (readonly [string, string])[]) => `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:8px 0 0;border-top:1px solid #e4e0da">${rows.filter(([, v]) => v.trim()).map(([k, v]) => `<tr><td style="padding:10px 16px 10px 0;border-bottom:1px solid #e4e0da;font-size:11px;letter-spacing:.08em;text-transform:uppercase;color:#8a847d;vertical-align:top;width:38%">${esc(k)}</td><td style="padding:10px 0;border-bottom:1px solid #e4e0da;font-size:14px;line-height:1.6;color:#151413">${esc(v).replace(/\n/g, "<br>")}</td></tr>`).join("")}</table>`;

export type MailShell = { lang: MailLang; eyebrow: string; title: string; content: string; image?: string; footer?: string; signed?: boolean; siteUrl?: string };
/** One editorial frame for every letter: burgundy gallery header, serif title and public-domain links. */
export function mailShell({ lang, eyebrow, title, content, image, footer, signed = true, siteUrl = SITE_URL }: MailShell) {
  const ru = lang === "ru"; const name = ru ? "Юлия Просецкая" : "Yulia Prosetskaya"; const url = (p: string) => esc(absoluteUrl(p, siteUrl));
  const link = (p: string, label: string) => `<a href="${url(p)}" style="color:#8a847d;text-decoration:underline">${label}</a>`;
  return `<!doctype html><html lang="${lang}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(title)}</title></head><body style="margin:0;background:#ebe8e3;font-family:Helvetica,Arial,sans-serif">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#ebe8e3;padding:32px 12px"><tr><td align="center">
<table role="presentation" width="600" cellpadding="0" cellspacing="0" style="max-width:600px;width:100%;background:#ffffff">
<tr><td style="background:#6e1728;padding:28px 40px"><table role="presentation" width="100%"><tr>
<td><a href="${url("/")}"><img src="${url(logo.url)}" alt="${name}" height="44" style="display:block;height:44px;border:0"></a></td>
<td align="right"><a href="${url("/")}" style="color:#f2efea;font-size:15px;line-height:1.5;letter-spacing:.04em;text-decoration:none">${ru ? "Галерея Юлии Просецкой" : "Yulia Prosetskaya Gallery"}</a></td></tr></table></td></tr>
${image ? `<tr><td><img src="${url(image)}" alt="" width="600" style="display:block;width:100%;height:auto"></td></tr>` : ""}
<tr><td style="padding:36px 40px 8px">
<p style="margin:0 0 12px;font-size:11px;letter-spacing:.12em;text-transform:uppercase;color:#7a1f2b">${esc(eyebrow)}</p>
<h1 style="margin:0 0 20px;font-family:Georgia,'Times New Roman',serif;font-weight:400;font-size:32px;line-height:1.2;color:#151413">${esc(title)}</h1>
${content}
</td></tr>
${signed ? `<tr><td style="padding:28px 0 0"><table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td style="background:#151413;padding:18px 40px"><img src="${url(signature.url)}" alt="${name}" height="56" style="display:block;height:56px"></td></tr></table></td></tr>` : ""}
<tr><td style="padding:20px 40px 0"><table role="presentation" width="100%" style="border-top:${signed ? "0" : "1px solid #e4e0da"}"><tr><td style="padding:18px 0 0;font-size:11px;letter-spacing:.08em;text-transform:uppercase;color:#8a847d">${link("/", ru ? "Галерея" : "Gallery")} &nbsp;·&nbsp; ${link("/projects", ru ? "Спецпроекты" : "Projects")} &nbsp;·&nbsp; ${link("/contacts", ru ? "Контакты" : "Contacts")} &nbsp;·&nbsp; ${link("/account", ru ? "Личный кабинет" : "Account")}</td></tr></table></td></tr>
<tr><td style="padding:14px 40px 32px;font-size:11px;line-height:1.6;color:#8a847d">${footer ?? (ru ? "Это письмо отправлено с сайта художника Юлии Просецкой." : "This letter was sent from the website of the artist Yulia Prosetskaya.")} ${link("/privacy", ru ? "Политика конфиденциальности" : "Privacy policy")}.</td></tr>
</table></td></tr></table></body></html>`;
}
