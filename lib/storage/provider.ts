import "server-only";

import { randomUUID } from "node:crypto";
import { access, mkdir, readFile, unlink, writeFile } from "node:fs/promises";
import path from "node:path";
import {
  DeleteObjectCommand,
  HeadBucketCommand,
  PutObjectCommand,
  S3Client,
} from "@aws-sdk/client-s3";
import { env } from "@/lib/env";

export type StoredObject = { key: string; url: string };
type StorageFolder = "avatars" | "content";

function localRoot() {
  return path.join(process.cwd(), ".local-uploads");
}

function safeLocalPath(key: string) {
  if (!/^(avatars|content)\/[a-f0-9-]+\.webp$/i.test(key))
    throw new Error("Invalid object key");
  const root = localRoot();
  const target = path.resolve(root, key);
  if (!target.startsWith(`${root}${path.sep}`))
    throw new Error("Invalid object path");
  return target;
}

function s3Client() {
  return new S3Client({
    region: env.S3_REGION!,
    endpoint: env.S3_ENDPOINT,
    forcePathStyle: env.S3_FORCE_PATH_STYLE,
    credentials: {
      accessKeyId: env.S3_ACCESS_KEY_ID!,
      secretAccessKey: env.S3_SECRET_ACCESS_KEY!,
    },
  });
}

// save an image to Postgres, local disk or S3/R2.
async function putImage(
  data: Buffer,
  folder: StorageFolder,
): Promise<StoredObject> {
  const key = `${folder}/${randomUUID()}.webp`;

  if (env.STORAGE_PROVIDER === "s3") {
    await s3Client().send(
      new PutObjectCommand({
        Bucket: env.S3_BUCKET!,
        Key: key,
        Body: data,
        ContentType: "image/webp",
        CacheControl: "public, max-age=31536000, immutable",
      }),
    );
    return {
      key,
      url: `${env.S3_PUBLIC_BASE_URL!.replace(/\/$/, "")}/${key}`,
    };
  }

  if (env.STORAGE_PROVIDER === "postgres") {
    const { prisma } = await import("@/lib/prisma");
    await prisma.storedImage.create({
      data: { key, data: new Uint8Array(data) },
      select: { key: true },
    });
  } else {
    const target = safeLocalPath(key);
    await mkdir(path.dirname(target), { recursive: true });
    await writeFile(target, data, { flag: "wx" });
  }
  return {
    key,
    url: `${env.APP_URL.replace(/\/$/, "")}/api/uploads/${key}`,
  };
}

// save avatar image.
export async function putAvatar(data: Buffer): Promise<StoredObject> {
  return putImage(data, "avatars");
}

export async function putContentImage(data: Buffer): Promise<StoredObject> {
  return putImage(data, "content");
}

export async function deleteByUrl(url: string) {
  if (env.STORAGE_PROVIDER === "s3") {
    const prefix = `${env.S3_PUBLIC_BASE_URL!.replace(/\/$/, "")}/`;
    if (!url.startsWith(prefix)) return;
    const key = url.slice(prefix.length);
    if (!/^(avatars|content)\/[a-f0-9-]+\.webp$/i.test(key)) return;
    await s3Client().send(
      new DeleteObjectCommand({ Bucket: env.S3_BUCKET!, Key: key }),
    );
    return;
  }

  const prefix = `${env.APP_URL.replace(/\/$/, "")}/api/uploads/`;
  if (!url.startsWith(prefix)) return;
  try {
    const key = url.slice(prefix.length);
    const target = safeLocalPath(key);
    if (env.STORAGE_PROVIDER === "postgres") {
      const { prisma } = await import("@/lib/prisma");
      await prisma.storedImage.deleteMany({ where: { key } });
      return;
    }
    await unlink(target);
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== "ENOENT") throw error;
  }
}

export async function storageHealth() {
  if (env.STORAGE_PROVIDER === "s3") {
    try {
      await s3Client().send(new HeadBucketCommand({ Bucket: env.S3_BUCKET! }));
      return true;
    } catch {
      return false;
    }
  }

  try {
    if (env.STORAGE_PROVIDER === "postgres") {
      const { prisma } = await import("@/lib/prisma");
      await prisma.storedImage.findFirst({ select: { key: true } });
      return true;
    }
    await mkdir(localRoot(), { recursive: true });
    await access(localRoot());
    return true;
  } catch {
    return false;
  }
}

export async function readLocalObject(key: string) {
  if (env.STORAGE_PROVIDER === "postgres") {
    safeLocalPath(key);
    const { prisma } = await import("@/lib/prisma");
    const image = await prisma.storedImage.findUniqueOrThrow({
      where: { key },
      select: { data: true },
    });
    return Buffer.from(image.data);
  }
  if (env.STORAGE_PROVIDER !== "local")
    throw new Error("Local storage is disabled");
  return readFile(safeLocalPath(key));
}
