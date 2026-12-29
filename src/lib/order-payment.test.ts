import { describe, expect, it } from "vitest";
import { canManageUnpaidOrder, canReleaseReservation, paymentOrderStatus } from "./order-payment";
describe("unfinished orders", () => {
  it("offers actions only before payment or cancellation", () => {
    expect(canManageUnpaidOrder({ status: "awaiting_payment", method: "online" })).toBe(true);
    expect(canManageUnpaidOrder({ status: "new", method: "invoice" })).toBe(true);
    expect(canManageUnpaidOrder({ status: "confirmed", method: "invoice" })).toBe(true);
    for (const status of ["paid", "completed", "cancelled"]) expect(canManageUnpaidOrder({ status, method: "online" })).toBe(false);
  });
  it("keeps the reservation while a payment may still succeed", () => {
    expect(canReleaseReservation("pending")).toBe(false);
    expect(canReleaseReservation("waiting_for_capture")).toBe(false);
    expect(canReleaseReservation("succeeded")).toBe(false);
    expect(canReleaseReservation("unknown")).toBe(false);
    expect(canReleaseReservation("canceled")).toBe(true);
    expect(canReleaseReservation(null)).toBe(true);
  });
  it("uses verified provider status without treating pending as cancellation", () => {
    expect(paymentOrderStatus("succeeded")).toBe("paid");
    expect(paymentOrderStatus("canceled")).toBe("cancelled");
    expect(paymentOrderStatus("pending")).toBeNull();
  });
});
