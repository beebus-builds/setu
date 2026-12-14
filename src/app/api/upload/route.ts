import { randomUUID } from "node:crypto";
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { NextResponse } from "next/server";
import { getCurrentUser, roleRank } from "@/lib/auth";

export const runtime = "nodejs";

const MAX_BYTES = 6 * 1024 * 1024; // 6 MB

type Signature = { ext: string; matches: (buffer: Buffer) => boolean };

const signatures: Signature[] = [
  { ext: "jpg", matches: (b) => b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff },
  {
    ext: "png",
    matches: (b) =>
      b.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])),
  },
  {
    ext: "webp",
    matches: (b) => b.subarray(0, 4).toString() === "RIFF" && b.subarray(8, 12).toString() === "WEBP",
  },
  {
    ext: "avif",
    matches: (b) => b.subarray(4, 12).toString().includes("ftypavif"),
  },
];

export async function POST(request: Request) {
  const user = await getCurrentUser();
  if (!user || roleRank[user.role] < roleRank.EDITOR) {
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

  const directory = path.resolve(process.env.UPLOAD_DIR || "./public/uploads");
  await mkdir(directory, { recursive: true });

  const filename = `${Date.now()}-${randomUUID().slice(0, 8)}.${signature.ext}`;
  await writeFile(path.join(directory, filename), buffer);

  return NextResponse.json({ url: `/uploads/${filename}`, bytes: buffer.length });
}
