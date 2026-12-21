/** SMTP is deliberately restricted to the independent Node deployment on Timeweb. */
export function smtpConfig() {
  if (process.env["SMTP_NODE_RUNTIME"] !== "true") throw new Error("SMTP отправляет письма на сервере Timeweb. В предпросмотре отправка выключена.");
  const pass = process.env["SMTP_PASSWORD"];
  if (!pass) throw new Error("Для отправки писем сохраните SMTP_PASSWORD на сервере Timeweb.");
  return { host: "smtp.timeweb.ru", port: 465, secure: true,
    auth: { user: "info@prosetskaya.ru", pass },
    connectionTimeout: 10000, greetingTimeout: 10000, socketTimeout: 20000,
    logger: false, debug: false };
}
export async function smtpTransport() {
  const config = smtpConfig();
  const { default: nodemailer } = await import("nodemailer");
  return nodemailer.createTransport(config);
}
export const NOTICE_MAILBOX = "info@prosetskaya.ru";
export async function sendOwnerNotice(subject: string, html: string, eventId: string) {
  const transport = await smtpTransport();
  try {
    const result = await transport.sendMail({
      from: { name: "Галерея Юлии Просецкой", address: NOTICE_MAILBOX },
      to: NOTICE_MAILBOX, subject, html,
      text: "Новая заявка с сайта. Откройте https://prosetskaya.ru/admin?tab=requests",
      messageId: `<notice-${eventId.replace(/[^a-zA-Z0-9-]/g, "")}@prosetskaya.ru>`,
      disableFileAccess: true, disableUrlAccess: true,
    });
    if (!result.accepted?.includes(NOTICE_MAILBOX) || result.rejected?.length) throw new Error("SMTP rejected notice");
    return { sent: true as const };
  } finally { transport.close(); }
}
/** Never echo SMTP errors: provider errors can contain credentials or private message content. */
export async function notifyOwner(subject: string, html: string, eventId: string) {
  try { await sendOwnerNotice(subject, html, eventId); return true; }
  catch { console.warn("Owner SMTP notification failed; request remains in admin inbox."); return false; }
}