export function sumKopecks(values: readonly number[]): number {
  return values.reduce((total, value) => total + value, 0);
}
