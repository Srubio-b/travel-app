import "server-only";

import { createAdminClient } from "@/lib/supabase/admin";

export type SupportedImageFormat = "jpg" | "png" | "webp" | "gif";

/**
 * Inspects the first 12 bytes of a File to determine its true image format,
 * preventing MIME-type spoofing on file uploads.
 */
export async function validateImageMagicBytes(file: File): Promise<SupportedImageFormat | null> {
  if (file.size < 12) return null;

  const buffer = await file.slice(0, 12).arrayBuffer();
  const bytes = new Uint8Array(buffer);

  // JPEG: FF D8 FF
  if (bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) {
    return "jpg";
  }

  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (
    bytes[0] === 0x89 &&
    bytes[1] === 0x50 &&
    bytes[2] === 0x4e &&
    bytes[3] === 0x47 &&
    bytes[4] === 0x0d &&
    bytes[5] === 0x0a &&
    bytes[6] === 0x1a &&
    bytes[7] === 0x0a
  ) {
    return "png";
  }

  // GIF: 47 49 46 38 ("GIF8")
  if (bytes[0] === 0x47 && bytes[1] === 0x49 && bytes[2] === 0x46 && bytes[3] === 0x38) {
    return "gif";
  }

  // WEBP: "RIFF" .... "WEBP"
  if (
    bytes[0] === 0x52 &&
    bytes[1] === 0x49 &&
    bytes[2] === 0x46 &&
    bytes[3] === 0x46 &&
    bytes[8] === 0x57 &&
    bytes[9] === 0x45 &&
    bytes[10] === 0x42 &&
    bytes[11] === 0x50
  ) {
    return "webp";
  }

  return null;
}

const EXT_TO_MIME: Record<SupportedImageFormat, string> = {
  jpg: "image/jpeg",
  png: "image/png",
  webp: "image/webp",
  gif: "image/gif",
};

function assertSafeStoragePath(filePath: string): void {
  if (
    !filePath ||
    filePath.startsWith("/") ||
    filePath.includes("..") ||
    filePath.includes("\\") ||
    filePath.includes("\0")
  ) {
    throw new Error("Invalid storage path.");
  }
}

function resolveImageMimeAndExt(pathOrName: string): { ext: SupportedImageFormat; mime: string } {
  const rawExt = pathOrName.split(".").pop()?.toLowerCase() ?? "jpg";
  if (rawExt === "png" || rawExt === "webp" || rawExt === "gif") {
    return { ext: rawExt, mime: EXT_TO_MIME[rawExt] };
  }
  return { ext: "jpg", mime: EXT_TO_MIME.jpg };
}

/**
 * Uploads a file to the specified Storage bucket using the admin client
 * (service_role — bypasses RLS).
 */
export async function uploadImage(bucket: string, file: File, path?: string): Promise<string> {
  const supabase = createAdminClient();

  const { ext, mime } = resolveImageMimeAndExt(path ?? file.name);
  const filePath = path ?? `${crypto.randomUUID()}.${ext}`;
  assertSafeStoragePath(filePath);

  const { error: uploadError } = await supabase.storage
    .from(bucket)
    .upload(filePath, file, { upsert: true, contentType: mime });

  if (uploadError) {
    throw new Error(uploadError.message);
  }

  return filePath;
}

/**
 * Builds a public URL for a relative path inside a Storage bucket.
 */
export function getPublicUrl(bucket: string, path: string): string {
  const supabase = createAdminClient();

  const {
    data: { publicUrl },
  } = supabase.storage.from(bucket).getPublicUrl(path);

  return publicUrl;
}

/**
 * Moves an object within the same Storage bucket.
 */
export async function moveImage(bucket: string, fromPath: string, toPath: string): Promise<string> {
  assertSafeStoragePath(fromPath);
  assertSafeStoragePath(toPath);

  const supabase = createAdminClient();

  const { error } = await supabase.storage.from(bucket).move(fromPath, toPath);

  if (error) {
    throw new Error(error.message);
  }

  return toPath;
}

/**
 * Deletes a file from the specified Storage bucket using the admin client.
 */
export async function deleteImage(bucket: string, path: string): Promise<void> {
  if (!path || path.startsWith("http://") || path.startsWith("https://")) {
    return;
  }

  assertSafeStoragePath(path);

  const supabase = createAdminClient();

  const { error } = await supabase.storage.from(bucket).remove([path]);

  if (error) {
    throw new Error(error.message);
  }
}
