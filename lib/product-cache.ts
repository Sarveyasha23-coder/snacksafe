/**
 * Process-local cache only. No database, Redis, filesystem persistence or
 * external cache service is used. Serverless instances may have independent
 * short-lived caches; correctness never depends on cache persistence.
 */
type CacheEntry = { payload: unknown; expiresAt: number };
const memory = new Map<string, CacheEntry>();
const MAX_MEMORY_ENTRIES = 200;

export async function getCached<T>(key: string): Promise<T | null> {
  const entry = memory.get(key);
  if (!entry) return null;
  if (entry.expiresAt <= Date.now()) {
    memory.delete(key);
    return null;
  }
  // Refresh insertion order so the oldest entry can be evicted.
  memory.delete(key);
  memory.set(key, entry);
  return entry.payload as T;
}

export async function setCached(key: string, payload: unknown, ttlSeconds: number): Promise<void> {
  if (MAX_MEMORY_ENTRIES <= 0) return;
  if (memory.size >= MAX_MEMORY_ENTRIES && !memory.has(key)) {
    const oldest = memory.keys().next().value;
    if (oldest) memory.delete(oldest);
  }
  memory.set(key, { payload, expiresAt: Date.now() + ttlSeconds * 1000 });
}
