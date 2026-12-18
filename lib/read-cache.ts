import "server-only";
import { createHash } from "node:crypto";

const endpoint = process.env.CACHE_REDIS_URL;
const token = process.env.CACHE_REDIS_TOKEN;
export const cacheEnabled = Boolean(endpoint?.startsWith("https://") && token);
let retryAfter = 0;

export function cacheKey(scope: string, args: unknown) {
  const digest = createHash("sha256")
    .update(JSON.stringify(args))
    .digest("hex");
  return [
    "queryhub",
    process.env.VERCEL_ENV ?? process.env.NODE_ENV,
    "v1",
    scope,
    digest,
  ].join(":");
}

async function command(args: string[]) {
  if (!cacheEnabled || !endpoint || Date.now() < retryAfter) return null;
  try {
    const response = await fetch(endpoint, {
      method: "POST",
      redirect: "error",
      cache: "no-store",
      headers: {
        Authorization: "Bearer " + token,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(args),
      signal: AbortSignal.timeout(600),
    });
    if (!response.ok) throw new Error("Redis unavailable");
    const data = await response.json();
    if (data.error) throw new Error("Redis command failed");
    return data.result;
  } catch {
    retryAfter = Date.now() + 30000;
    return null;
  }
}

export async function readCache<T>(key: string): Promise<T | null> {
  const raw = await command(["GET", key]);
  if (typeof raw !== "string") return null;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return null;
  }
}

export async function writeCache(key: string, value: unknown, seconds: number) {
  if (!cacheEnabled) return;
  const body = JSON.stringify(value);
  if (Buffer.byteLength(body) <= 256000)
    await command(["SET", key, body, "EX", String(seconds)]);
}

export async function cached<T>(
  key: string,
  seconds: number,
  load: () => Promise<T>,
): Promise<T> {
  if (!cacheEnabled) return load();
  const hit = await readCache<T>(key);
  if (hit !== null) return hit;
  const value = await load();
  if (value != null) await writeCache(key, value, seconds);
  return value;
}
