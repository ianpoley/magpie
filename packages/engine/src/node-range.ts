export class UnreadableRange extends Error {}

const versionParts = (text: string) => text.replace(/^v/, '').split('.').map(Number);

export function compareVersions(a: string, b: string): number {
  const have = versionParts(a);
  const want = versionParts(b);
  for (let i = 0; i < 3; i++) {
    const diff = (have[i] ?? 0) - (want[i] ?? 0);
    if (diff !== 0) return Math.sign(diff);
  }
  return 0;
}

export function inRange(version: string, range: string): boolean {
  return range
    .trim()
    .split(/\s+/)
    .every((comparator) => {
      const match = /^(>=|<=|>|<|=)?(\d+(?:\.\d+){0,2})$/.exec(comparator);
      if (!match) throw new UnreadableRange(`The Node range "${range}" uses syntax this check does not read.`);
      const order = compareVersions(version, match[2]);
      switch (match[1]) {
        case '>=':
          return order >= 0;
        case '<=':
          return order <= 0;
        case '>':
          return order > 0;
        case '<':
          return order < 0;
        default:
          return order === 0;
      }
    });
}
