const SIZE_UNITS = ['B', 'KB', 'MB', 'GB'] as const
const SIZE_THRESHOLD = 1024

/**
 * Formats a byte count into a human-readable string with appropriate unit.
 *
 * @param bytes - The number of bytes to format
 * @param decimals - The number of decimal places (default: 2)
 * @returns A formatted string like "1.23 KB"
 */
export function formatFileSize(bytes: number, decimals = 2): string {
  if (bytes < 0) return '0 B'
  if (bytes === 0) return '0 B'

  let value = bytes
  let unitIndex = 0

  while (value >= SIZE_THRESHOLD && unitIndex < SIZE_UNITS.length - 1) {
    value /= SIZE_THRESHOLD
    unitIndex++
  }

  const rounded = parseFloat(value.toFixed(decimals))
  return `${rounded} ${SIZE_UNITS[unitIndex]}`
}
