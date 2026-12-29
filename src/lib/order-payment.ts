/** Local states that may still be settled by the payment provider. */
export function canManageUnpaidOrder(order: { status: string; method: string }) {
  return order.status === "new" || order.status === "confirmed" || order.status === "awaiting_payment";
}
export function paymentOrderStatus(status: string) {
  return status === "succeeded" ? "paid" : status === "canceled" ? "cancelled" : null;
}
export function canReleaseReservation(paymentStatus: string | null) {
  return paymentStatus === null || paymentStatus === "canceled";
}
