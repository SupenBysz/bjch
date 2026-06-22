const flagAssetModules = import.meta.glob<string>('./twemoji/*.svg', {
  eager: true,
  import: 'default',
  query: '?url'
});

export const FLAG_ASSET_COUNT = Object.keys(flagAssetModules).length;

function normalizeFlagAssetCode(value: string | null | undefined) {
  const normalized = String(value ?? '').trim().replace(/_/g, '-').toUpperCase();
  if (/^[A-Z]{2}$/.test(normalized)) {
    return normalized;
  }
  if (/^GB-(ENG|SCT|WLS)$/.test(normalized)) {
    return normalized;
  }
  return '';
}

export function resolveFlagAssetUrl(value: string | null | undefined) {
  const normalized = normalizeFlagAssetCode(value);
  if (!normalized) {
    return '';
  }

  return flagAssetModules[`./twemoji/${normalized.toLowerCase()}.svg`] ?? '';
}
