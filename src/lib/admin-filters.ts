import type { ContactMessage } from "./extra-db";
export function matchesPrice(price: number | null | undefined, filter: string) {
  return filter === "priced" ? price != null : filter === "unpriced" ? price == null : true;
}
export function isProjectRequest(message: Pick<ContactMessage, "topic">) {
  return /^(Спецпроект:|Декорации \/ работа в кино$|Роспись стен$|Картины для интерьера$|Другой проект$|Film sets$|Murals$|Interior paintings$|Other project$)/.test(message.topic);
}
export function pendingPurchases(orders: readonly { status: string }[]) {
  return orders.filter((o) => o.status === "new").length;
}

export function matchesArtworkScope(work: { project_id?: string | null; category: string; categories: readonly string[] }, scope: string) {
  const project = !!work.project_id || work.category === "projects" || work.categories.includes("projects");
  return scope === "gallery" ? !project : scope === "projects" ? project : true;
}
