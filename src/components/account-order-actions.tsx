import { useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { AlertDialog, AlertDialogContent, AlertDialogHeader, AlertDialogTitle, AlertDialogDescription, AlertDialogFooter, AlertDialogCancel, AlertDialogAction } from "@/components/ui/alert-dialog";
import { manageOrderPayment } from "@/lib/shop.functions";
import { canManageUnpaidOrder } from "@/lib/order-payment";

export function AccountOrderActions({ order }: { order: { id: string; status: string; method: string; artwork_title: string } }) {
  const act = useServerFn(manageOrderPayment); const qc = useQueryClient();
  const [confirm, setConfirm] = useState(false); const [error, setError] = useState("");
  const mutation = useMutation({ mutationFn: (action: "resume" | "cancel") => act({ data: { orderId: order.id, action } }), onSuccess: async (result) => {
    await Promise.all(["account", "admin", "shop", "bell"].map((key) => qc.invalidateQueries({ queryKey: [key] })));
    if (!result.ok) { setError(result.error); return; }
    setError(""); toast.success(result.message);
    if ("paymentUrl" in result && result.paymentUrl) window.location.assign(result.paymentUrl);
  }, onError: () => setError("Не удалось связаться с сайтом. Бронь сохранена, повторите позже.") });
  if (!canManageUnpaidOrder(order)) return null;
  return <div className="mt-4">
    <div className="flex flex-wrap gap-2 md:justify-end">
      {order.method === "online" && <Button disabled={mutation.isPending} onClick={() => mutation.mutate("resume")} className="rounded-full text-xs">{mutation.isPending && <Loader2 className="animate-spin" />}Продолжить оплату</Button>}
      <Button variant="outline" disabled={mutation.isPending} className="rounded-full text-xs" onClick={() => setConfirm(true)}>Отменить заказ</Button>
    </div>
    {error && <p role="alert" className="mt-3 text-left text-xs leading-5 text-destructive">{error}</p>}
    <AlertDialog open={confirm} onOpenChange={setConfirm}><AlertDialogContent className="w-[min(94vw,480px)]"><AlertDialogHeader><AlertDialogTitle>Отменить заказ?</AlertDialogTitle><AlertDialogDescription>Картина «{order.artwork_title}». Бронь будет снята после подтверждённой отмены. Если ЮKassa ещё обрабатывает платёж, бронь сохранится, чтобы не допустить двойную продажу.</AlertDialogDescription></AlertDialogHeader><AlertDialogFooter><AlertDialogCancel>Оставить заказ</AlertDialogCancel><AlertDialogAction onClick={() => mutation.mutate("cancel")}>Подтвердить отмену</AlertDialogAction></AlertDialogFooter></AlertDialogContent></AlertDialog>
  </div>;
}
