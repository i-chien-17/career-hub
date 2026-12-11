/**
 * Ordered sub-item lists stored on a record ({ id, sortOrder, … }): coffee chat
 * follow-ups, interview preparation checklists and questions (V0.4). Pure:
 * each function returns a new list with sortOrder renumbered 0…n-1.
 */
import { createId } from '../utils/id.js'

/** Items in display (sortOrder) order. */
export const sortedItems = (items) => [...(items ?? [])].sort((a, b) => a.sortOrder - b.sortOrder)

const renumber = (items) => items.map((item, index) => (item.sortOrder === index ? item : { ...item, sortOrder: index }))

/** Appends an item with the given fields. */
export const appendItem = (items, fields, newId = createId) => renumber([...sortedItems(items), { id: newId(), ...fields, sortOrder: 0 }])

/** Merges `changes` into one item. */
export const updateItem = (items, itemId, changes) => renumber(sortedItems(items).map((item) => (item.id === itemId ? { ...item, ...changes } : item)))

export const removeItem = (items, itemId) => renumber(sortedItems(items).filter((item) => item.id !== itemId))

/** Moves one item up or down; returns null when it cannot move. */
export function moveItem(items, itemId, direction) {
  const list = sortedItems(items)
  const index = list.findIndex((item) => item.id === itemId)
  const target = direction === 'up' ? index - 1 : index + 1
  if (index < 0 || target < 0 || target >= list.length) return null
  ;[list[index], list[target]] = [list[target], list[index]]
  return renumber(list)
}

/** { done, total } for checklist-style items. */
export function doneCount(items) {
  const list = items ?? []
  return { done: list.filter((item) => item.done).length, total: list.length }
}
