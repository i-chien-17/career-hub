/**
 * In-memory Storage for tests. `failWrites` simulates a quota/blocked storage.
 */
export function createMemoryStorage(initial = {}, { failWrites = false } = {}) {
  const data = new Map(Object.entries(initial))
  const storage = {
    failWrites,
    get length() {
      return data.size
    },
    key: (index) => Array.from(data.keys())[index] ?? null,
    getItem: (key) => (data.has(key) ? data.get(key) : null),
    setItem(key, value) {
      if (storage.failWrites) {
        const error = new Error('Quota exceeded')
        error.name = 'QuotaExceededError'
        throw error
      }
      data.set(key, String(value))
    },
    removeItem: (key) => data.delete(key),
    clear: () => data.clear(),
    snapshot: () => Object.fromEntries(data),
  }
  return storage
}
