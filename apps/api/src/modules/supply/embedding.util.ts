/**
 * Deterministic 1536-dimensional unit-normalized embedding utility
 * compatible with PostgreSQL pgvector `VECTOR(1536)` columns.
 * In production, swaps cleanly to EU ZDR embedding API (Azure EU / Bedrock).
 */
export const PGVECTOR_DIMENSIONS = 1536;

export function computeDeterministicEmbedding(text: string): number[] {
  const vec = new Float64Array(PGVECTOR_DIMENSIONS);
  const tokens = text
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .split(/[^a-z0-9]+/)
    .filter((t) => t.length >= 2);

  for (const token of tokens) {
    let h1 = 2166136261;
    let h2 = 5381;
    for (let i = 0; i < token.length; i += 1) {
      const c = token.charCodeAt(i);
      h1 = Math.imul(h1 ^ c, 16777619);
      h2 = (h2 * 33) ^ c;
    }
    const idx1 = Math.abs(h1) % PGVECTOR_DIMENSIONS;
    const idx2 = Math.abs(h2) % PGVECTOR_DIMENSIONS;
    vec[idx1] = (vec[idx1] ?? 0) + 1.0;
    vec[idx2] = (vec[idx2] ?? 0) + 0.5;
  }

  let norm = 0;
  for (let i = 0; i < PGVECTOR_DIMENSIONS; i += 1) {
    const v = vec[i] ?? 0;
    norm += v * v;
  }
  const denom = Math.sqrt(norm) || 1;
  return Array.from(vec, (v) => Number((v / denom).toFixed(6)));
}

export function cosineSimilarity(a: readonly number[], b: readonly number[]): number {
  const len = Math.min(a.length, b.length);
  if (len === 0) return 0;
  let dot = 0;
  let normA = 0;
  let normB = 0;
  for (let i = 0; i < len; i += 1) {
    const va = a[i] ?? 0;
    const vb = b[i] ?? 0;
    dot += va * vb;
    normA += va * va;
    normB += vb * vb;
  }
  const denom = Math.sqrt(normA) * Math.sqrt(normB);
  if (denom === 0) return 0;
  return Math.max(0, Math.min(1, dot / denom));
}
