/** Only allow ordinary absolute http(s) links to leave the app. Blocks javascript:, data:, relative paths, etc. */
export function safeExternalUrl(value: string): string | null {
  try {
    const url = new URL(value);
    if (!url.hostname) return null;
    if (url.username || url.password) return null;
    return url.protocol === 'https:' || url.protocol === 'http:' ? url.href : null;
  } catch {
    return null;
  }
}

/** Basic display hygiene for user-authored text. React escapes rendering; this guards exports/logs. */
export function cleanText(value: string, max = 600): string {
  const sanitized = Array.from(value)
    .map((char) => {
      const code = char.charCodeAt(0);
      return code < 32 || code === 127 ? ' ' : char;
    })
    .join('');
  return sanitized.trim().slice(0, max);
}
