/**
 * Converts Prisma records containing BigInt money fields (minor units) into plain
 * JSON-serializable objects using safe JavaScript integers.
 */
export function toPlainJson<T>(value: T): T {
  if (typeof value === 'bigint') {
    return Number(value) as unknown as T;
  }
  if (Array.isArray(value)) {
    return value.map((item) => toPlainJson(item)) as unknown as T;
  }
  if (value && typeof value === 'object' && !(value instanceof Date)) {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
      out[k] = toPlainJson(v);
    }
    return out as T;
  }
  return value;
}
