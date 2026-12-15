import { randomUUID } from "node:crypto";
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { NextResponse } from "next/server";
import { put } from "@vercel/blob";
import { getCurrentUser, roleRank } from "@/lib/auth";

// @ts-ignore - @vercel/blob types
export const runtime = "nodejs";

const MAX_BYTES = 6 * 1024 * 1024; // 6 MB

type Signature = { ext: string; mime: string; matches: (buffer: Buffer) => boolean };

const signatures: Signature[] = [
  { ext: "jpg", mime: "image/jpeg", matches: (b) => b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff },
  {
    ext: "png",
    mime: "image/png",
    matches: (b) =>
      b.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])),
  },
  {
    ext: "gif",
    mime: "image/gif",
    matches: (b) => b.subarray(0, 6).toString() === "GIF87a" || b.subarray(0, 6).toString() === "GIF89a",
  },
  {
    ext: "webp",
    mime: "image/webp",
    matches: (b) => b.subarray(0, 4).toString() === "RIFF" && b.subarray(8, 12).toString() === "WEBP",
  },
  {
    ext: "avif",
    mime: "image/avif",
    matches: (b) => b.subarray(4, 12).toString().includes("ftypavif"),
  },
];

/**
 * Upload an image file. Tries Vercel Blob first (preferred for serverless),
 * falls back to local filesystem (for Docker/self-hosted), then to data URI.
 */
export async function POST(request: Request) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "UNAUTHORIZED" }, { status: 401 });
  }
  if (roleRank[user.role] < roleRank.EDITOR) {
    return NextResponse.json({ error: "FORBIDDEN" }, { status: 403 });
  }

  let form: FormData;
  try {
    form = await request.formData();
  } catch {
    return NextResponse.json({ error: "INVALID_BODY" }, { status: 400 });
  }

  const file = form.get("file");
  if (!(file instanceof File)) {
    return NextResponse.json({ error: "NO_FILE" }, { status: 400 });
  }
  if (file.size === 0 || file.size > MAX_BYTES) {
    return NextResponse.json({ error: "FILE_TOO_LARGE" }, { status: 413 });
  }

  const buffer = Buffer.from(await file.arrayBuffer());
  const signature = signatures.find((candidate) => candidate.matches(buffer));
  if (!signature) {
    return NextResponse.json({ error: "UNSUPPORTED_TYPE" }, { status: 415 });
  }

  const filename = `images/${Date.now()}-${randomUUID().slice(0, 8)}.${signature.ext}`;

  // 1. Try Vercel Blob first (preferred for serverless hosts)
  try {
    const blob = await put(filename, buffer, {
      access: "public",
      contentType: signature.mime,
    });
    return NextResponse.json({ url: blob.url, bytes: buffer.length });
  } catch (error) {
    console.error("Blob upload failed:", error);
  }

  // 2. Self-hosted/Docker: persist under public/uploads and serve as a file.
  try {
    const directory = path.resolve(process.env.UPLOAD_DIR || "./public/uploads");
    await mkdir(directory, { recursive: true });
    await writeFile(path.join(directory, filename), buffer);
    // Return relative URL for local filesystem
    return NextResponse.json({ url: `/uploads/${path.basename(filename)}`, bytes: buffer.length });
  } catch (error) {
    // 3. Fallback to an inline data URI as last resort
    console.error("Upload disk write failed, using data URI fallback:", error);
    return NextResponse.json({
      url: `data:${signature.mime};base64,${buffer.toString("base64")}`,
      bytes: buffer.length,
    });
  }
}
