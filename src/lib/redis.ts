import Redis from "ioredis";

/**
 * Redis access layer with a transparent in-memory fallback.
 *
 * - If REDIS_URL is reachable, all OTP codes, rate-limit counters and
 *   cache entries live in Redis (production behaviour).
 * - If Redis is not installed (e.g. a quick local demo), the same API is
 *   served from an in-process store so the whole CRM still works.
 */

type Entry = { value: string; expiresAt: number | null };

const globalStore = globalThis as unknown as {
  __crmMemory?: Map<string, Entry>;
  __crmRedis?: Redis | null;
  __crmRedisStatus?: "unknown" | "ready" | "down";
  __crmRedisInit?: Promise<Redis | null> | null;
};

const memory = (globalStore.__crmMemory ??= new Map<string, Entry>());

function memRead(key: string): Entry | null {
  const e = memory.get(key);
  if (!e) return null;
  if (e.expiresAt !== null && e.expiresAt <= Date.now()) {
    memory.delete(key);
    return null;
  }
  return e;
}

function memSet(key: string, value: string, ttlSeconds?: number) {
  memory.set(key, {
    value,
    expiresAt: ttlSeconds && ttlSeconds > 0 ? Date.now() + ttlSeconds * 1000 : null,
  });
}

async function initRedis(): Promise<Redis | null> {
  if (globalStore.__crmRedisStatus === "ready") return globalStore.__crmRedis ?? null;
  if (globalStore.__crmRedisStatus === "down") return null;
  if (globalStore.__crmRedisInit) return globalStore.__crmRedisInit;

  globalStore.__crmRedisInit = (async () => {
    const url = process.env.REDIS_URL;
    if (!url) {
      globalStore.__crmRedisStatus = "down";
      return null;
    }
    const client = new Redis(url, {
      lazyConnect: true,
      connectTimeout: 1200,
      maxRetriesPerRequest: null,
      enableOfflineQueue: false,
      retryStrategy: () => null,
    });
    client.on("error", () => {
      /* connection errors are surfaced through the fallback */
    });
    try {
      await client.connect();
      await client.ping();
      globalStore.__crmRedis = client;
      globalStore.__crmRedisStatus = "ready";
      return client;
    } catch {
      globalStore.__crmRedisStatus = "down";
      try {
        client.disconnect();
      } catch {
        /* ignore */
      }
      return null;
    }
  })();

  return globalStore.__crmRedisInit;
}

export async function getRedis(): Promise<Redis | null> {
  return initRedis();
}

export async function redisStatus(): Promise<"connected" | "fallback"> {
  const r = await initRedis();
  return r ? "connected" : "fallback";
}

export const kv = {
  async get(key: string): Promise<string | null> {
    const r = await initRedis();
    if (r) return r.get(key);
    return memRead(key)?.value ?? null;
  },

  async set(key: string, value: string, ttlSeconds?: number): Promise<void> {
    const r = await initRedis();
    if (r) {
      if (ttlSeconds && ttlSeconds > 0) await r.set(key, value, "EX", ttlSeconds);
      else await r.set(key, value);
      return;
    }
    memSet(key, value, ttlSeconds);
  },

  async del(...keys: string[]): Promise<void> {
    if (!keys.length) return;
    const r = await initRedis();
    if (r) {
      await r.del(...keys);
      return;
    }
    keys.forEach((k) => memory.delete(k));
  },

  async incr(key: string, ttlSeconds: number): Promise<number> {
    const r = await initRedis();
    if (r) {
      const n = await r.incr(key);
      if (n === 1) await r.expire(key, ttlSeconds);
      return n;
    }
    const existing = memRead(key);
    const next = Number(existing?.value ?? 0) + 1;
    if (existing) existing.value = String(next);
    else memSet(key, String(next), ttlSeconds);
    return next;
  },

  async ttl(key: string): Promise<number> {
    const r = await initRedis();
    if (r) return r.ttl(key);
    const e = memRead(key);
    if (!e || e.expiresAt === null) return -1;
    return Math.max(0, Math.ceil((e.expiresAt - Date.now()) / 1000));
  },
};

/** Distributed-ish lock used to avoid double-processing a campaign. */
export async function acquireLock(key: string, ttlSeconds = 60): Promise<boolean> {
  const r = await initRedis();
  if (r) {
    const res = await r.set(key, "1", "EX", ttlSeconds, "NX");
    return res === "OK";
  }
  if (memRead(key)) return false;
  memSet(key, "1", ttlSeconds);
  return true;
}
