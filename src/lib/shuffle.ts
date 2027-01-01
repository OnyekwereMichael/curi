export function shuffled<T>(list: T[], random = Math.random): T[] {
  return list.map((v) => [random(), v] as const).sort((a, b) => a[0] - b[0]).map(([, v]) => v);
}
