#!/usr/bin/env tsx
/**
 * Extracts frame-0 WebP poster from `editorial/hero-loop.mp4`, optimizes the MP4
 * with `faststart`, generates a compressed WebM stream, and uploads all assets
 * back to Supabase Storage (`package-images/editorial/`).
 *
 * Run with:
 *   npx tsx --env-file=.env.local scripts/optimize-hero-media.ts
 */

import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { createClient } from "@supabase/supabase-js";
import type { Database } from "@/lib/supabase/database.types";

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!supabaseUrl || !serviceRoleKey) {
  console.error("[optimize-hero] Missing NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY");
  process.exit(1);
}

const supabase = createClient<Database>(supabaseUrl, serviceRoleKey, {
  auth: { autoRefreshToken: false, persistSession: false },
});

const BUCKET = "package-images";
const FFMPEG_CANDIDATES = ["C:\\Users\\USUARIO\\scoop\\shims\\ffmpeg.exe", "ffmpeg"];

function resolveFfmpeg(): string {
  for (const candidate of FFMPEG_CANDIDATES) {
    if (candidate === "ffmpeg" || existsSync(candidate)) {
      return candidate;
    }
  }
  throw new Error("[optimize-hero] ffmpeg executable not found");
}

async function uploadFile(storagePath: string, filePath: string, contentType: string) {
  const bytes = readFileSync(filePath);
  const { error } = await supabase.storage.from(BUCKET).upload(storagePath, bytes, {
    upsert: true,
    contentType,
    cacheControl: "31536000",
  });

  if (error) {
    throw new Error(`[optimize-hero] Upload failed for ${storagePath}: ${error.message}`);
  }

  console.log(
    `[optimize-hero] Uploaded ${storagePath} (${(bytes.byteLength / 1024).toFixed(1)} KB)`,
  );
}

async function main() {
  const ffmpeg = resolveFfmpeg();
  const workDir = join(tmpdir(), `travel-hero-${Date.now()}`);
  mkdirSync(workDir, { recursive: true });

  const inputMp4 = join(workDir, "hero-source.mp4");
  const posterWebp = join(workDir, "hero-poster.webp");
  const optimizedMp4 = join(workDir, "hero-loop.mp4");
  const optimizedWebm = join(workDir, "hero-loop.webm");

  try {
    const publicUrl = `${supabaseUrl}/storage/v1/object/public/${BUCKET}/editorial/hero-loop.mp4`;
    console.log(`[optimize-hero] Downloading ${publicUrl}...`);
    const res = await fetch(publicUrl);
    if (!res.ok) {
      throw new Error(`Failed to fetch hero-loop.mp4: HTTP ${res.status}`);
    }
    const sourceBuffer = Buffer.from(await res.arrayBuffer());
    writeFileSync(inputMp4, sourceBuffer);
    console.log(`[optimize-hero] Source MP4: ${(sourceBuffer.byteLength / 1024).toFixed(1)} KB`);

    execFileSync(
      ffmpeg,
      [
        "-y",
        "-i",
        inputMp4,
        "-frames:v",
        "1",
        "-vf",
        "scale=1600:-2",
        "-c:v",
        "libwebp",
        "-quality",
        "82",
        posterWebp,
      ],
      { stdio: "inherit" },
    );

    execFileSync(
      ffmpeg,
      [
        "-y",
        "-i",
        inputMp4,
        "-an",
        "-vf",
        "scale=1280:-2",
        "-c:v",
        "libx264",
        "-preset",
        "medium",
        "-crf",
        "25",
        "-pix_fmt",
        "yuv420p",
        "-movflags",
        "+faststart",
        optimizedMp4,
      ],
      { stdio: "inherit" },
    );

    execFileSync(
      ffmpeg,
      [
        "-y",
        "-i",
        inputMp4,
        "-an",
        "-vf",
        "scale=1280:-2",
        "-c:v",
        "libvpx-vp9",
        "-crf",
        "33",
        "-b:v",
        "0",
        "-deadline",
        "good",
        "-cpu-used",
        "4",
        optimizedWebm,
      ],
      { stdio: "inherit" },
    );

    await uploadFile("editorial/hero-poster.webp", posterWebp, "image/webp");
    await uploadFile("editorial/hero-loop.mp4", optimizedMp4, "video/mp4");
    await uploadFile("editorial/hero-loop.webm", optimizedWebm, "video/webm");
  } finally {
    rmSync(workDir, { recursive: true, force: true });
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
