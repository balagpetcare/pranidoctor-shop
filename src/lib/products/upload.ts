import { ApiError } from "@/lib/medicines/api";

export const IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp"] as const;
export const IMAGE_MAX_MB = 5;

export type UploadedImage = { fileId: string; url: string };

/** Why a picture cannot be uploaded, or null when it is fine. */
export function imageProblem(file: File): "type" | "size" | null {
  if (!(IMAGE_TYPES as readonly string[]).includes(file.type)) return "type";
  if (file.size > IMAGE_MAX_MB * 1024 * 1024) return "size";
  return null;
}

/**
 * Uploads one product picture to the shared admin upload service (same storage the other admin screens use)
 * and returns the link that serves it back. Reports progress 0–100.
 */
export function uploadProductImage(file: File, onProgress?: (pct: number) => void, signal?: AbortSignal): Promise<UploadedImage> {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open("POST", "/api/admin/uploads");
    xhr.withCredentials = true;
    xhr.responseType = "json";
    xhr.upload.onprogress = (e) => {
      if (e.lengthComputable) onProgress?.(Math.min(100, Math.round((100 * e.loaded) / e.total)));
    };
    xhr.onload = () => {
      if (xhr.status === 401) {
        window.location.href = "/admin/login";
        reject(new ApiError("UNAUTHORIZED", "Not signed in", 401));
        return;
      }
      const body = xhr.response as { ok?: boolean; data?: { fileId?: string }; error?: { code?: string; message?: string } } | null;
      const id = body?.data?.fileId;
      if (!body || body.ok !== true || !id) {
        reject(new ApiError(body?.error?.code ?? "UPLOAD_FAILED", body?.error?.message ?? "Upload failed", xhr.status));
        return;
      }
      resolve({ fileId: id, url: `${window.location.origin}/api/admin/uploads/${id}` });
    };
    xhr.onerror = () => reject(new ApiError("NETWORK", "Could not reach the server", 0));
    xhr.onabort = () => reject(new DOMException("Upload cancelled", "AbortError"));
    signal?.addEventListener("abort", () => xhr.abort(), { once: true });
    const fd = new FormData();
    fd.set("purpose", "ADMIN_PD_PRODUCT_IMAGE");
    fd.set("file", file, file.name);
    xhr.send(fd);
  });
}
