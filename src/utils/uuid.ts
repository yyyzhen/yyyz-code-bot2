/**
 * Generates a universally unique identifier using the Web Crypto API.
 *
 * @returns A UUID v4 string
 */
export function generateUuid(): string {
  return crypto.randomUUID()
}
