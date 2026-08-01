/**
 * Deterministic placeholder color for an option that doesn't have a real material/texture yet —
 * used so the 3D configurator can render something meaningful before real .glb assets with
 * per-option mesh variants exist. Same input always maps to the same color.
 */
export function stringToColor(input: string): string {
  let hash = 0;
  for (let i = 0; i < input.length; i++) {
    hash = input.charCodeAt(i) + ((hash << 5) - hash);
  }
  const hue = Math.abs(hash) % 360;
  return `hsl(${hue}, 55%, 55%)`;
}
