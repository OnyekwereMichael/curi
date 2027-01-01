/**
 * supabase.functions.invoke returns no data on a non-2xx reply, so the function's own
 * { error: "..." } message has to be read from the raw response on the error.
 */
export async function functionErrorBody<T = { error?: string }>(error: unknown): Promise<T | null> {
  const response = (error as { context?: unknown } | null)?.context;
  if (!(response instanceof Response)) return null;
  return (await response.json().catch(() => null)) as T | null;
}
