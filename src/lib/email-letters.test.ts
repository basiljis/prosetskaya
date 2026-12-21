import { describe, expect, it } from "vitest";
import { letterSamples, contactNoticeHtml } from "./email-letters";
import { absoluteUrl } from "./email-layout";
import { buildNewsletterHtml } from "./newsletter";
describe("site letters", () => {
  it("links and images use only the public domain", () => {
    const all = [...letterSamples().map((s) => s.html), buildNewsletterHtml({ kind: "other", title_ru: "Т", title_en: "", body_ru: "Б", body_en: "", image_url: "", event_date: "" }, "ru")];
    for (const html of all) for (const m of html.matchAll(/(?:href|src)="([^"]+)"/g)) expect(m[1]).toMatch(/^https:\/\/prosetskaya\.ru(\/|$)/);
  });
  it("makes site paths absolute and keeps external links", () => {
    expect(absoluteUrl("/account")).toBe("https://prosetskaya.ru/account");
    expect(absoluteUrl("https://t.me/x")).toBe("https://t.me/x");
  });
  it("escapes visitor text", () => { expect(contactNoticeHtml({ name: "<b>", email: "a@b.ru", message: "<script>" })).not.toContain("<script>"); });
});
