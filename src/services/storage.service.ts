import Dexie, { type Table } from 'dexie'
import type { MarkdownDocument } from '../types/document'
import { DB_NAME, DB_VERSION } from '../constants/defaults'

class MarkdownEditorDatabase extends Dexie {
  documents!: Table<MarkdownDocument, string>

  constructor() {
    super(DB_NAME)
    this.version(DB_VERSION).stores({
      // id is the primary key; index title, updatedAt, createdAt for queries
      documents: 'id, title, updatedAt, createdAt',
    })
  }
}

export const db = new MarkdownEditorDatabase()

/**
 * Retrieve all documents ordered by updatedAt descending.
 *
 * @returns Array of MarkdownDocument sorted newest-first
 */
export async function getAllDocuments(): Promise<MarkdownDocument[]> {
  return db.documents.orderBy('updatedAt').reverse().toArray()
}

/**
 * Retrieve a single document by its ID.
 *
 * @param id - Document UUID
 * @returns MarkdownDocument or undefined if not found
 */
export async function getDocument(id: string): Promise<MarkdownDocument | undefined> {
  return db.documents.get(id)
}

/**
 * Persist a new document to the database.
 *
 * @param doc - Full MarkdownDocument object to insert
 * @returns The id of the created document
 * @throws {StorageQuotaError} When the browser storage quota is exceeded
 */
export async function createDocument(doc: MarkdownDocument): Promise<string> {
  try {
    await db.documents.add(doc)
    return doc.id
  } catch (err) {
    if (isQuotaError(err)) {
      throw new StorageQuotaError()
    }
    throw err
  }
}

/** Error thrown when the browser's storage quota is exceeded. */
export class StorageQuotaError extends Error {
  constructor(message = '存储空间不足，请删除部分文件后重试') {
    super(message)
    this.name = 'StorageQuotaError'
  }
}

/**
 * Determine whether a caught error is a storage quota exceeded error.
 *
 * @param err - Unknown thrown value
 */
function isQuotaError(err: unknown): boolean {
  if (!(err instanceof Error)) return false
  return (
    err.name === 'QuotaExceededError' ||
    err.name === 'NS_ERROR_DOM_QUOTA_REACHED' ||
    err.message.toLowerCase().includes('quota')
  )
}

/**
 * Apply partial updates to an existing document.
 *
 * @param id - Document UUID
 * @param changes - Partial fields to update
 * @returns Number of records updated (0 if not found)
 * @throws {StorageQuotaError} When the browser storage quota is exceeded
 */
export async function updateDocument(
  id: string,
  changes: Partial<Omit<MarkdownDocument, 'id' | 'createdAt'>>,
): Promise<number> {
  try {
    return await db.documents.update(id, changes)
  } catch (err) {
    if (isQuotaError(err)) {
      throw new StorageQuotaError()
    }
    throw err
  }
}

/**
 * Remove a document from the database.
 *
 * @param id - Document UUID
 */
export async function deleteDocument(id: string): Promise<void> {
  return db.documents.delete(id)
}
