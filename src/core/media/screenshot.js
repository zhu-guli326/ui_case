// Screenshot input shared by the AI pages (Design arena, Taste coach).
// A screenshot is redrawn on a canvas as a JPEG no wider or taller than
// 1600 px, which keeps text readable for the model and the request small
// (the server accepts up to 3.5M characters of base64).

export const SCREENSHOT_TYPES = "image/png,image/jpeg,image/webp,image/gif";
const MAX_BYTES = 15 * 1024 * 1024;
const MAX_SIDE = 1600;
const MAX_CHARS = 3_400_000;

// Resolves to a data URL, or rejects with Error("too_large" | "unreadable").
export async function screenshotToDataUrl(blob) {
  if (!blob?.type?.startsWith("image/")) throw new Error("unreadable");
  if (blob.size > MAX_BYTES) throw new Error("too_large");
  let bitmap;
  try {
    bitmap = await createImageBitmap(blob);
  } catch {
    throw new Error("unreadable");
  }
  let side = MAX_SIDE;
  let quality = 0.85;
  let dataUrl = "";
  for (let attempt = 0; attempt < 4; attempt += 1) {
    const scale = Math.min(1, side / Math.max(bitmap.width, bitmap.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(bitmap.width * scale));
    canvas.height = Math.max(1, Math.round(bitmap.height * scale));
    const context = canvas.getContext("2d");
    context.fillStyle = "#fff";
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    dataUrl = canvas.toDataURL("image/jpeg", quality);
    if (dataUrl.length <= MAX_CHARS) break;
    side = Math.round(side * 0.75);
    quality = 0.75;
  }
  bitmap.close?.();
  if (dataUrl.length > MAX_CHARS) throw new Error("too_large");
  return dataUrl;
}

// Image file from a paste or drop event, if any.
export function imageFromPaste(event) {
  return [...(event.clipboardData?.items || [])].find((item) => item.kind === "file" && item.type.startsWith("image/"))?.getAsFile() || null;
}
export function imageFromDrop(event) {
  return [...(event.dataTransfer?.files || [])].find((item) => item.type.startsWith("image/")) || null;
}
