import * as Dialog from "@radix-ui/react-dialog";
import { X } from "lucide-react";
import type { ReactNode } from "react";
import { ContactForm } from "@/components/contact-form";
import { Button } from "@/components/ui/button";
import type { Lang } from "@/lib/artworks";
export function ContactDialog({ lang, children, topics = false }: { lang: Lang; children: ReactNode; topics?: boolean }) {
  const en = lang === "en";
  return <Dialog.Root><Dialog.Trigger asChild>{children}</Dialog.Trigger><Dialog.Portal><Dialog.Overlay className="fixed inset-0 z-[95] bg-foreground/50 backdrop-blur-sm" />
    <Dialog.Content className="fixed left-1/2 top-1/2 z-[96] max-h-[92dvh] w-[min(92vw,480px)] -translate-x-1/2 -translate-y-1/2 overflow-y-auto bg-background p-6 text-foreground shadow-2xl md:p-8">
      <Dialog.Close asChild><Button variant="editorial" size="icon" className="absolute right-2 top-2" aria-label={en ? "Close" : "Закрыть"}><X /></Button></Dialog.Close>
      <Dialog.Title className="pr-6 font-display text-3xl">{topics ? en ? "Discuss a project" : "Обсудить проект" : en ? "Write to Yulia" : "Написать Юлии"}</Dialog.Title>
      <Dialog.Description className="mt-2 text-xs text-muted-foreground">{en ? "Artwork enquiries, commissions and collaboration." : "Вопрос о работе, заказ или сотрудничество."}</Dialog.Description>
      <ContactForm lang={lang} topics={topics} />
    </Dialog.Content></Dialog.Portal></Dialog.Root>;
}
