export const STATIONERY_IMAGE_FALLBACK =
  "data:image/svg+xml;utf8," +
  encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 300" fill="none">
      <rect width="400" height="300" fill="#EFF6FF"/>
      <rect x="110" y="65" width="130" height="170" rx="12" fill="#FFFFFF" stroke="#CBD5E1" stroke-width="4"/>
      <rect x="128" y="88" width="94" height="14" rx="4" fill="#DBEAFE"/>
      <rect x="128" y="116" width="76" height="8" rx="4" fill="#CBD5E1"/>
      <rect x="128" y="134" width="84" height="8" rx="4" fill="#CBD5E1"/>
      <rect x="128" y="152" width="64" height="8" rx="4" fill="#CBD5E1"/>
      <path d="M262 82 L286 82 L286 208 L274 228 L262 208 Z" fill="#173B68"/>
      <rect x="262" y="82" width="24" height="22" rx="3" fill="#2563EB"/>
      <circle cx="274" cy="224" r="3" fill="#172033"/>
    </svg>`
  );

export function handleProductImageError(e: React.SyntheticEvent<HTMLImageElement>) {
  const img = e.currentTarget;
  if (img.dataset.fallbackApplied === 'true') return;
  img.dataset.fallbackApplied = 'true';
  img.src = STATIONERY_IMAGE_FALLBACK;
}
