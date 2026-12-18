import { toast } from "sonner";

import { apiFile, type Query } from "@/lib/api/client";
import i18n from "@/lib/i18n";

/**
 * Save a file from the API under its own name: a card, a receipt, a report card, an export. It is saved rather
 * than opened in a new tab because phones cannot show a PDF made in the page, and a saved file can be printed,
 * sent and found again. The message says the file is on its way, then offers to open it.
 */
export async function downloadFile(path: string, query?: Query, fallbackName = "document.pdf"): Promise<void> {
  const id = toast.loading(i18n.t("files.preparing"));
  try {
    const { blob, filename } = await apiFile(path, query);
    const name = filename ?? fallbackName;
    saveBlob(blob, name);
    toast.success(i18n.t("files.saved", { name }), {
      id,
      duration: 8_000,
      // Only what a browser can show: a spreadsheet would be saved a second time.
      action: /^(application\/pdf|image\/)/.test(blob.type)
        ? { label: i18n.t("files.open"), onClick: () => openBlob(blob) }
        : undefined,
    });
  } catch (error) {
    toast.dismiss(id);
    throw error;
  }
}

function openBlob(blob: Blob): void {
  const url = URL.createObjectURL(blob);
  window.open(url, "_blank", "noopener");
  // The tab reads the file again when the person prints or saves it from there.
  window.setTimeout(() => URL.revokeObjectURL(url), 10 * 60_000);
}

export function saveBlob(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 60_000);
}
