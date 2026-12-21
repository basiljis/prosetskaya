import { SITE_URL, absoluteUrl, esc, mailButton, mailRows, mailShell, paragraphs } from "@/lib/email-layout";
import { statusLabel } from "@/lib/shop";

const note = (t: string) => `<p style="margin:20px 0 0;font-size:12px;line-height:1.6;color:#8a847d">${t}</p>`;

/** To the artist: a visitor wrote through «Написать Юлии» or proposed a project. */
export function contactNoticeHtml(m: { name: string; email: string; phone?: string; topic?: string; message: string }) {
  return mailShell({ lang: "ru", signed: false, eyebrow: m.topic?.startsWith("Спецпроект") ? "Заявка на спецпроект" : "Сообщение с сайта", title: `Новое сообщение от ${m.name}`,
    content: mailRows([["Имя", m.name], ["Почта", m.email], ["Телефон", m.phone ?? ""], ["Тема", m.topic ?? ""], ["Сообщение", m.message]]) + mailButton(absoluteUrl("/admin?tab=requests"), "Открыть в админ-панели"),
    footer: "Служебное уведомление для администратора сайта." });
}
/** To the sender: confirmation that the message reached the artist. */
export function contactReceiptHtml(m: { name: string; message: string }) {
  return mailShell({ lang: "ru", eyebrow: "Сообщение получено", title: `${m.name}, спасибо за письмо`,
    content: paragraphs("Ваше сообщение получено. Юлия ответит вам в ближайшее время.") + `<blockquote style="margin:8px 0 0;padding:0 0 0 16px;border-left:2px solid #7a1f2b;font-size:14px;line-height:1.7;color:#3a3633">${esc(m.message).replace(/\n/g, "<br>")}</blockquote>` + mailButton(absoluteUrl("/"), "Вернуться в галерею") });
}
/** To the artist: a new purchase request, with or without an account. */
export function purchaseNoticeHtml(o: { artworkTitle: string; name: string; email: string; phone: string; city?: string; comment?: string; guest?: boolean }) {
  return mailShell({ lang: "ru", signed: false, eyebrow: o.guest ? "Заявка без личного кабинета" : "Заявка на покупку", title: `Заявка: ${o.artworkTitle}`,
    content: mailRows([["Работа", o.artworkTitle], ["Покупатель", o.name], ["Почта", o.email], ["Телефон", o.phone], ["Город", o.city ?? ""], ["Комментарий", o.comment ?? ""]]) + mailButton(absoluteUrl("/admin?tab=requests"), "Открыть заявку"),
    footer: "Служебное уведомление для администратора сайта." });
}
/** To the buyer: the request is accepted or its status changed. */
export function orderStatusHtml(o: { artworkTitle: string; name: string; status: string; amount?: string; image?: string }) {
  const fresh = o.status === "new";
  return mailShell({ lang: "ru", ...(o.image ? { image: o.image } : {}), eyebrow: fresh ? "Заявка принята" : "Статус заявки изменён", title: o.artworkTitle,
    content: paragraphs(fresh ? `${o.name}, ваша заявка получена. Юлия свяжется с вами, чтобы согласовать оплату и доставку.` : `${o.name}, статус вашей заявки обновлён.`) + mailRows([["Работа", o.artworkTitle], ["Статус", statusLabel[o.status] ?? o.status], ["Сумма", o.amount ?? ""]]) + mailButton(absoluteUrl("/account"), "Открыть личный кабинет") + note(`Условия оплаты и возврата: <a href="${absoluteUrl("/payment-terms")}" style="color:#8a847d">${SITE_URL.replace("https://", "")}/payment-terms</a>`) });
}

export type AuthLetter = "confirm" | "recovery" | "invite" | "magic" | "email-change";
const auth: Record<AuthLetter, { subject: string; eyebrow: string; title: string; text: string; button: string }> = {
  confirm: { subject: "Подтвердите адрес — галерея Юлии Просецкой", eyebrow: "Регистрация", title: "Подтвердите адрес почты", text: "Вы создали личный кабинет на сайте художника Юлии Просецкой. Подтвердите адрес, чтобы сохранять избранные работы, интерьеры и следить за заявками.", button: "Подтвердить адрес" },
  recovery: { subject: "Восстановление пароля — галерея Юлии Просецкой", eyebrow: "Вход в кабинет", title: "Новый пароль", text: "Мы получили запрос на смену пароля для вашего личного кабинета. Нажмите кнопку, чтобы задать новый пароль.", button: "Задать новый пароль" },
  invite: { subject: "Приглашение в галерею Юлии Просецкой", eyebrow: "Приглашение", title: "Вас пригласили в личный кабинет", text: "Для вас создан личный кабинет на сайте художника Юлии Просецкой. Примите приглашение и задайте пароль.", button: "Принять приглашение" },
  magic: { subject: "Ссылка для входа — галерея Юлии Просецкой", eyebrow: "Вход в кабинет", title: "Ссылка для входа", text: "Нажмите кнопку, чтобы войти в личный кабинет. Ссылка действует ограниченное время и только один раз.", button: "Войти" },
  "email-change": { subject: "Подтвердите новый адрес — галерея Юлии Просецкой", eyebrow: "Персональные данные", title: "Подтвердите новый адрес", text: "Вы изменили адрес почты в личном кабинете. Подтвердите новый адрес, чтобы изменение вступило в силу.", button: "Подтвердить новый адрес" },
};
export const authSubject = (kind: AuthLetter) => auth[kind].subject;
/** Account letters; `actionUrl` is the confirmation link (the auth service's placeholder when exported as a template). */
export function authLetterHtml(kind: AuthLetter, actionUrl: string) {
  const a = auth[kind];
  return mailShell({ lang: "ru", signed: false, eyebrow: a.eyebrow, title: a.title, content: paragraphs(a.text) + mailButton(actionUrl, a.button) + note("Если вы не запрашивали это письмо, просто проигнорируйте его."),
    footer: `Письмо отправлено автоматически с сайта ${SITE_URL.replace("https://", "")}.` });
}

export const letterSamples = (): { id: string; label: string; html: string }[] => [
  { id: "contact-notice", label: "Сообщение с сайта — администратору", html: contactNoticeHtml({ name: "Анна Смирнова", email: "anna@example.ru", phone: "+7 900 000-00-00", topic: "Вопрос о работе", message: "Здравствуйте! Подскажите, пожалуйста, возможна ли доставка в Казань?" }) },
  { id: "contact-receipt", label: "Сообщение получено — отправителю", html: contactReceiptHtml({ name: "Анна", message: "Подскажите, пожалуйста, возможна ли доставка в Казань?" }) },
  { id: "purchase-notice", label: "Заявка на покупку — администратору", html: purchaseNoticeHtml({ artworkTitle: "Свод времени", name: "Анна Смирнова", email: "anna@example.ru", phone: "+7 900 000-00-00", city: "Казань", comment: "Удобно связаться после 18:00" }) },
  { id: "order-new", label: "Заявка принята — покупателю", html: orderStatusHtml({ artworkTitle: "Свод времени", name: "Анна", status: "new" }) },
  { id: "order-status", label: "Статус заявки изменён — покупателю", html: orderStatusHtml({ artworkTitle: "Свод времени", name: "Анна", status: "paid" }) },
  ...(["confirm", "recovery", "invite", "magic", "email-change"] as const).map((k) => ({ id: `auth-${k}`, label: `Аккаунт: ${auth[k].title}`, html: authLetterHtml(k, absoluteUrl("/account")) })),
];
