export function parseQuantity(value, label, optional = false) {
  const trimmed = value.trim();
  if (!trimmed && optional) return 0;
  if (!/^(?:\d+(?:\.\d*)?|\.\d+)$/.test(trimmed)) {
    throw new Error(`${label} must be a non-negative number`);
  }
  const parsed = Number(trimmed);
  if (!Number.isFinite(parsed)) throw new Error(`${label} must be a finite number`);
  return parsed;
}