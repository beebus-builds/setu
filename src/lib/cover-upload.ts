import type { Locale } from "@/lib/i18n";

/** Downscale oversized covers in the browser so uploads stay small and fast. */
export async function prepareCover(file: File): Promise<File> {
  try {
    const bitmap = await createImageBitmap(file);
    const maxDim = 1920;
    const scale = Math.min(1, maxDim / Math.max(bitmap.width, bitmap.height));
    if (scale >= 1 && file.size <= 2_500_000) {
      bitmap.close();
      return file;
    }
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(bitmap.width * scale));
    canvas.height = Math.max(1, Math.round(bitmap.height * scale));
    const context = canvas.getContext("2d");
    if (!context) {
      bitmap.close();
      return file;
    }
    context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    bitmap.close();
    const blob = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob(resolve, "image/jpeg", 0.85),
    );
    return blob ? new File([blob], "cover.jpg", { type: "image/jpeg" }) : file;
  } catch {
    return file;
  }
}

export type UploadResult = { url: string } | { error: string; status: number };

/** Upload one image file to /api/upload (editor/admin session required). */
export async function uploadCoverFile(file: File): Promise<UploadResult> {
  const prepared = await prepareCover(file);
  const body = new FormData();
  body.set("file", prepared);
  const response = await fetch("/api/upload", {
    method: "POST",
    body,
    credentials: "same-origin",
    cache: "no-store",
  });
  const json = (await response.json().catch(() => ({}))) as { url?: string; error?: string };
  if (!response.ok || !json.url) {
    return { error: json.error ?? "UPLOAD_FAILED", status: response.status };
  }
  return { url: json.url };
}

export function uploadErrorText(locale: Locale, status: number, code?: string): string {
  if (status === 401 || status === 403 || code === "UNAUTHORIZED" || code === "FORBIDDEN") {
    return locale === "ne"
      ? "तस्बिर अपलोड गर्न सम्पादक वा प्रशासक खाता चाहिन्छ। सही खाताले साइन इन गरेर फेरि प्रयास गर्नुहोस्।"
      : locale === "de"
        ? "Zum Hochladen ist ein Redakteurs- oder Admin-Konto nötig. Melden Sie sich mit dem richtigen Konto an und versuchen Sie es erneut."
        : "You need an editor or admin account to upload images. Sign in with the right account and try again.";
  }
  if (status === 413) {
    return locale === "ne"
      ? "तस्बिर धेरै ठूलो छ। ६ MB भन्दा सानो तस्बिर प्रयोग गर्नुहोस्।"
      : locale === "de"
        ? "Das Bild ist zu groß. Verwenden Sie ein Bild unter 6 MB."
        : "That image is too large. Use an image under 6 MB.";
  }
  if (status === 415) {
    return locale === "ne"
      ? "JPG, PNG, WebP, AVIF वा GIF तस्बिर प्रयोग गर्नुहोस्।"
      : locale === "de"
        ? "Verwenden Sie ein JPG-, PNG-, WebP-, AVIF- oder GIF-Bild."
        : "Use a JPG, PNG, WebP, AVIF or GIF image.";
  }
  return locale === "ne"
    ? "अपलोड असफल भयो। कृपया फेरि प्रयास गर्नुहोस्।"
    : locale === "de"
      ? "Upload fehlgeschlagen. Bitte versuchen Sie es erneut."
      : "Upload failed. Please try again.";
}
