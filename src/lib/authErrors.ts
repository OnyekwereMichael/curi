/**
 * Most Supabase auth error messages are already safe to show as-is (e.g.
 * "User already registered", "Invalid login credentials"). A failed network
 * request is the exception — the browser's raw fetch error can expose the
 * backend's own URL, so that one case gets a friendly message instead.
 */
export function friendlyAuthError(error: unknown): string {
  const raw = error instanceof Error ? error.message : String(error);
  if (/failed to fetch|networkerror|network request failed|load failed/i.test(raw)) {
    return "We couldn't connect. Check your internet and try again.";
  }
  return raw;
}
