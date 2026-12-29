import { useState, type FormEvent } from "react";
import { useServerFn } from "@tanstack/react-start";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Loader2, Truck, X } from "lucide-react";
import * as Dialog from "@radix-ui/react-dialog";
import { toast } from "sonner";
import { setOrderDelivery } from "@/lib/order-delivery.functions";
import { canAddOrderDelivery, orderDeliverySchema, type OrderDeliveryInput } from "@/lib/order-delivery";
import { Button } from "./ui/button";
import { Input } from "./ui/input";

export function AccountOrderDelivery({ order }: { order: { id: string; status: string; artwork_title: string; delivery_city: string; delivery_address: string; postal_code: string; company: string } }) {
  const [open, setOpen] = useState(false); const [error, setError] = useState("");
  const save = useServerFn(setOrderDelivery); const qc = useQueryClient();
  const mutation = useMutation({ mutationFn: (data: OrderDeliveryInput) => save({ data }), onSuccess: async (result) => {
    if (!result.ok) { setError(result.error); return; }
    await Promise.all(["account", "admin", "bell"].map((key) => qc.invalidateQueries({ queryKey: [key] })));
    setError(""); setOpen(false); toast.success("Данные доставки сохранены");
  }, onError: () => setError("Не удалось сохранить доставку. Попробуйте позже.") });
  if (!canAddOrderDelivery(order.status)) return null;
  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault(); const form = new FormData(event.currentTarget);
    const parsed = orderDeliverySchema.safeParse({ orderId: order.id, city: form.get("city"), address: form.get("address"), postalCode: form.get("postalCode"), company: form.get("company") });
    if (!parsed.success) { setError(parsed.error.issues[0]?.message ?? "Проверьте поля"); return; }
    setError(""); mutation.mutate(parsed.data);
  };
  return <div className="mt-4"><Dialog.Root open={open} onOpenChange={setOpen}>
    <Dialog.Trigger asChild><Button variant="outline" className="rounded-full text-xs"><Truck />{order.delivery_address ? "Изменить доставку" : "Указать доставку"}</Button></Dialog.Trigger>
    <Dialog.Portal><Dialog.Overlay className="fixed inset-0 z-[95] bg-foreground/50 backdrop-blur-sm" /><Dialog.Content className="fixed left-1/2 top-1/2 z-[96] max-h-[90dvh] w-[min(94vw,520px)] -translate-x-1/2 -translate-y-1/2 overflow-y-auto bg-background p-6 text-foreground shadow-2xl">
      <Dialog.Close asChild><Button variant="ghost" size="icon" className="absolute right-2 top-2" aria-label="Закрыть"><X /></Button></Dialog.Close>
      <Dialog.Title className="pr-8 font-display text-3xl">Доставка картины</Dialog.Title><Dialog.Description className="mt-3 text-sm text-muted-foreground">«{order.artwork_title}». Эти данные увидит Юлия в вашей заявке.</Dialog.Description>
      <form onSubmit={submit} className="mt-6 grid gap-4 sm:grid-cols-2">
        <label className="text-xs">Город<Input name="city" required maxLength={100} defaultValue={order.delivery_city} autoComplete="address-level2" className="mt-1" /></label>
        <label className="text-xs">Индекс<Input name="postalCode" maxLength={20} defaultValue={order.postal_code} autoComplete="postal-code" className="mt-1" /></label>
        <label className="text-xs sm:col-span-2">Адрес доставки<Input name="address" required maxLength={500} defaultValue={order.delivery_address} autoComplete="street-address" className="mt-1" /></label>
        <label className="text-xs sm:col-span-2">Компания (если нужен счёт на юрлицо)<Input name="company" maxLength={200} defaultValue={order.company} className="mt-1" /></label>
        {error && <p role="alert" className="text-sm text-destructive sm:col-span-2">{error}</p>}
        <Button type="submit" disabled={mutation.isPending} className="sm:col-span-2">{mutation.isPending && <Loader2 className="animate-spin" />}Сохранить доставку</Button>
      </form>
    </Dialog.Content></Dialog.Portal>
  </Dialog.Root></div>;
}
