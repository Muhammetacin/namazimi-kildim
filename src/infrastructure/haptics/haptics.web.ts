/**
 * Web: a short vibration where the browser supports it (Android Chrome);
 * elsewhere, such as iOS Safari and desktop browsers, nothing (NK-086).
 */
export function confirmTap(): void {
  try {
    if (typeof navigator !== 'undefined' && 'vibrate' in navigator)
      navigator.vibrate(15);
  } catch {
    // Blocked by the browser (no user gesture): no feedback.
  }
}
