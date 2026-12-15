import { createWorker } from "tesseract.js";
import { parseBusinessCard, type CardFields } from "@/domain/businessCard";

/**
 * Reads a photo of a business card on this device: Tesseract.js runs in a Web Worker from /ocr/ (our own files,
 * no CDN) and the image never leaves the browser. Loaded only when the user scans a card.
 */
export async function scanBusinessCard(
  image: Blob,
  onProgress?: (progress: number) => void,
): Promise<{ text: string; fields: CardFields }> {
  const worker = await createWorker(["eng", "pol"], 1, {
    workerPath: "/ocr/worker.min.js",
    corePath: "/ocr/tesseract-core-simd-lstm.wasm.js",
    langPath: "/ocr/lang",
    workerBlobURL: false,
    logger: (m: { status: string; progress: number }) => {
      if (m.status === "recognizing text") onProgress?.(m.progress);
    },
  });
  try {
    const { data } = await worker.recognize(image);
    return { text: data.text, fields: parseBusinessCard(data.text) };
  } finally {
    await worker.terminate();
  }
}
