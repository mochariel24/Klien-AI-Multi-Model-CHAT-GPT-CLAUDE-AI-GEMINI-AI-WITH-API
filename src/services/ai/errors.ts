export function safeProviderError(error: unknown, key?: string): string {
  const raw = error instanceof Error ? error.message : '';
  let safe = raw || 'Permintaan gagal. Periksa koneksi, kunci API, dan model.';
  safe = safe
    .replace(/\bsk-[A-Za-z0-9_-]{8,}\b/g, '[kunci disamarkan]')
    .replace(/\bAIza[A-Za-z0-9_-]{20,}\b/g, '[kunci disamarkan]')
    .replace(/\bBearer\s+[A-Za-z0-9._~+/-]+=*/gi, 'Bearer [disamarkan]')
    .replace(/([?&](?:key|api_key|apikey|authorization)=)[^&\s]+/gi, '$1[disamarkan]');
  if (key) {
    safe = safe.split(key).join('[kunci disamarkan]');
  }
  return safe.slice(0, 500);
}
