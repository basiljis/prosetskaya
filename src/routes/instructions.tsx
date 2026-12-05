import { createFileRoute, Link } from "@tanstack/react-router";
import { SimplePage } from "@/components/simple-page";
import { Button } from "@/components/ui/button";
import { ArrowUpRight } from "lucide-react";
export const Route = createFileRoute("/instructions")({ head: () => ({ meta: [
  { title: "Инструкции — галерея Юлии Просецкой" }, { name: "description", content: "Как подобрать картину, посмотреть её в своём интерьере и посетить виртуальную выставку Юлии Просецкой." },
  { property: "og:title", content: "Инструкции галереи Юлии Просецкой" }, { property: "og:description", content: "Подбор картин, примерка в интерьере, виртуальная выставка и оформление покупки." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" },
] }), component: Instructions });
function Instructions() {
  return <SimplePage title="Инструкции"><div className="mt-8 space-y-8">
    <section className="border-t border-border pt-5"><h2 className="font-display text-2xl">Подобрать картину</h2><p className="mt-3 text-sm leading-7 text-muted-foreground">В коллекции выберите жанр, направление или год. Фильтры с линейкой и палитрой помогут подобрать размер и цветовую гамму.</p><Button asChild variant="editorial" className="mt-3 px-0"><Link to="/" hash="works">Все работы<ArrowUpRight /></Link></Button></section>
    <section className="border-t border-border pt-5"><h2 className="font-display text-2xl">Картина в вашем интерьере</h2><p className="mt-3 text-sm leading-7 text-muted-foreground">Откройте картину, нажмите «В интерьере», затем «Мой интерьер». Загрузите или перетащите фотографию комнаты. Укажите ширину стены или известный размер объекта в сантиметрах и отметьте два его края на фото. После этого перетащите картину в нужное место. При перспективе фотографии сопоставление остаётся приблизительным. В личном кабинете можно сохранить свои комнаты и примерять избранные картины.</p></section>
    <section className="border-t border-border pt-5"><h2 className="font-display text-2xl">Виртуальная выставка</h2><p className="mt-3 text-sm leading-7 text-muted-foreground">Выберите фильтры или отметьте картины вручную и войдите в зал. Если работ много, кнопка «Ещё картины» открывает следующую часть экспозиции.</p><Button asChild variant="editorial" className="mt-3 px-0"><Link to="/exhibition">Выбрать картины<ArrowUpRight /></Link></Button></section>
    <section className="border-t border-border pt-5"><h2 className="font-display text-2xl">Покупка</h2><p className="mt-3 text-sm leading-7 text-muted-foreground">Заявку можно отправить без регистрации или через личный кабинет, где будет виден статус заказа. Укажите контакты и пожелания по доставке — Юлия свяжется с вами.</p></section>
  </div></SimplePage>;
}
