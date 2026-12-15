/** Quarter-turn dimensions; image processing stays in the browser. */
export function rotatedDimensions(width: number, height: number, turns: number) {
  return Math.abs(turns % 2) === 1 ? { width: height, height: width } : { width, height };
}
export async function rotateImage(url: string): Promise<File> {
  const response = await fetch(url);
  if (!response.ok) throw new Error("Не удалось загрузить фото картины.");
  const bmp = await createImageBitmap(await response.blob());
  const canvas = document.createElement("canvas");
  canvas.width = bmp.height; canvas.height = bmp.width;
  const ctx = canvas.getContext("2d");
  if (!ctx) { bmp.close(); throw new Error("Не удалось повернуть фото."); }
  ctx.translate(canvas.width, 0); ctx.rotate(Math.PI / 2); ctx.drawImage(bmp, 0, 0); bmp.close();
  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/webp", 0.92));
  if (!blob) throw new Error("Не удалось повернуть фото.");
  return new File([blob], "rotated.webp", { type: "image/webp" });
}
export async function downloadArtwork(url: string, title: string) {
  const response = await fetch(url);
  if (!response.ok) throw new Error("Не удалось скачать фото картины.");
  const blob = await response.blob();
  const objectUrl = URL.createObjectURL(blob);
  const a = document.createElement("a"); a.href = objectUrl;
  const ext = blob.type.includes("webp") ? "webp" : blob.type.includes("png") ? "png" : "jpg";
  a.download = `${title.replace(/[\\/:*?"<>|]/g, "-")}.${ext}`;
  a.click(); setTimeout(() => URL.revokeObjectURL(objectUrl), 1000);
}
