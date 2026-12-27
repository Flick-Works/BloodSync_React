// Security & Rate Limiting utilities for BloodSync React

// Escape HTML to prevent XSS in raw HTML contexts (e.g. Leaflet popups)
export function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

// Strip control characters and trim user input
export function sanitizeText(str, maxLen = 200) {
  return String(str ?? '')
    .replace(/[\u0000-\u001F\u007F]/g, '')
    .trim()
    .slice(0, maxLen);
}

// Sliding-window client-side rate limiter (persisted in sessionStorage)
// Note: Server-side rate limiting is enforced natively by Supabase Auth & RLS.
export function checkRateLimit(actionKey, { maxAttempts = 5, windowMs = 60_000 } = {}) {
  const storageKey = `bs_rl_${actionKey}`;
  const now = Date.now();
  let timestamps = [];
  try {
    timestamps = JSON.parse(sessionStorage.getItem(storageKey) || '[]');
  } catch {
    timestamps = [];
  }
  timestamps = timestamps.filter((t) => now - t < windowMs);
  if (timestamps.length >= maxAttempts) {
    const retryAfterSec = Math.ceil((windowMs - (now - timestamps[0])) / 1000);
    return { allowed: false, retryAfterSec };
  }
  timestamps.push(now);
  sessionStorage.setItem(storageKey, JSON.stringify(timestamps));
  return { allowed: true, retryAfterSec: 0 };
}
