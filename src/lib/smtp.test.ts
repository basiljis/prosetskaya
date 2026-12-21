import { afterEach, describe, expect, it, vi } from "vitest";
const mocks = vi.hoisted(() => ({ send: vi.fn(), close: vi.fn(), create: vi.fn() }));
vi.mock("nodemailer", () => ({ default: { createTransport: mocks.create } }));
import { sendOwnerNotice, smtpConfig, notifyOwner } from "./smtp.server";
describe("SMTP owner notices", () => {
  afterEach(() => { vi.unstubAllEnvs(); vi.restoreAllMocks(); vi.resetAllMocks(); });
  it("blocks SMTP outside the independent Node runtime", () => {
    vi.stubEnv("SMTP_NODE_RUNTIME", "false");
    expect(() => smtpConfig()).toThrow("предпросмотре");
    expect(mocks.create).not.toHaveBeenCalled();
  });
  it("sends only to the artist mailbox with encrypted transport", async () => {
    vi.stubEnv("SMTP_NODE_RUNTIME", "true"); vi.stubEnv("SMTP_PASSWORD", "test-fixture-not-a-credential");
    mocks.create.mockReturnValue({ sendMail: mocks.send, close: mocks.close });
    mocks.send.mockResolvedValue({ accepted: ["info@prosetskaya.ru"], rejected: [] });
    expect(await sendOwnerNotice("Тест", "<p>Тест</p>", "event-id")).toEqual({ sent: true });
    const configuration = mocks.create.mock.calls[0]?.[0];
    expect(configuration.host).toBe("smtp.timeweb.ru"); expect(configuration.port).toBe(465); expect(configuration.secure).toBe(true);
    const message = mocks.send.mock.calls[0]?.[0];
    expect(message.to).toBe("info@prosetskaya.ru"); expect(message.disableFileAccess).toBe(true); expect(message.disableUrlAccess).toBe(true);
    expect(mocks.close).toHaveBeenCalled();
  });
  it("does not log provider errors or pretend a rejected email was sent", async () => {
    vi.stubEnv("SMTP_NODE_RUNTIME", "true"); vi.stubEnv("SMTP_PASSWORD", "test-fixture-not-a-credential");
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    mocks.create.mockReturnValue({ sendMail: mocks.send, close: mocks.close });
    mocks.send.mockRejectedValue(new Error("private provider response"));
    expect(await notifyOwner("Тест", "<p>Тест</p>", "event-id")).toBe(false);
    expect(warn).toHaveBeenCalledWith("Owner SMTP notification failed; request remains in admin inbox.");
    expect(mocks.close).toHaveBeenCalled();
  });
});