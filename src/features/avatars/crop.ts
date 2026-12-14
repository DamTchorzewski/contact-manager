/** The square a photo is cropped to: enough for a 2× display of the 80 px detail avatar. */
export const AVATAR_SIZE = 256;

export interface CropState {
  /** 1 = the shorter side fills the square. */
  zoom: number;
  /** Shift of the image centre from the square centre, in output pixels. */
  x: number;
  y: number;
}

/** Where the image lands on the square for a crop state, with the shift held so no empty edge shows. */
export function placement(
  width: number,
  height: number,
  crop: CropState,
  size = AVATAR_SIZE,
): { dx: number; dy: number; dw: number; dh: number; x: number; y: number } {
  const scale = (size / Math.min(width, height)) * crop.zoom;
  const dw = width * scale;
  const dh = height * scale;
  const maxX = (dw - size) / 2;
  const maxY = (dh - size) / 2;
  const x = Math.max(-maxX, Math.min(maxX, crop.x));
  const y = Math.max(-maxY, Math.min(maxY, crop.y));
  return { dx: (size - dw) / 2 + x, dy: (size - dh) / 2 + y, dw, dh, x, y };
}

/** Draws the crop and compresses it: WebP where the browser can encode it, JPEG otherwise. */
export async function renderAvatar(
  image: CanvasImageSource & { width: number; height: number },
  crop: CropState,
): Promise<Blob> {
  const canvas = document.createElement("canvas");
  canvas.width = AVATAR_SIZE;
  canvas.height = AVATAR_SIZE;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("no 2d canvas");
  const p = placement(image.width, image.height, crop);
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(image, p.dx, p.dy, p.dw, p.dh);
  const toBlob = (type: string) =>
    new Promise<Blob | null>((resolve) => {
      canvas.toBlob(resolve, type, 0.85);
    });
  const webp = await toBlob("image/webp");
  if (webp?.type === "image/webp") return webp;
  const jpeg = await toBlob("image/jpeg");
  if (!jpeg) throw new Error("the photo could not be encoded");
  return jpeg;
}
