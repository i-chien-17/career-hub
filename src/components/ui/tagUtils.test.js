import { describe, expect, it } from 'vitest'
import { addTags, parseTagInput, removeTagAt } from './tagUtils.js'

describe('parseTagInput', () => {
  it('splits on commas and newlines, trims, and drops empty items', () => {
    expect(parseTagInput(' SQL, Python ,,\n Excel \n')).toEqual(['SQL', 'Python', 'Excel'])
  })

  it('handles empty and nullish input', () => {
    expect(parseTagInput('')).toEqual([])
    expect(parseTagInput('  ,  ')).toEqual([])
    expect(parseTagInput(undefined)).toEqual([])
  })

  it('keeps Chinese text intact', () => {
    expect(parseTagInput('資料分析, 顧問')).toEqual(['資料分析', '顧問'])
  })
})

describe('addTags', () => {
  it('appends new items', () => {
    expect(addTags(['SQL'], 'Python, Excel')).toEqual(['SQL', 'Python', 'Excel'])
  })

  it('skips case-insensitive duplicates, including within the same input', () => {
    expect(addTags(['SQL'], 'sql, Python, python')).toEqual(['SQL', 'Python'])
  })

  it('returns the same array reference when nothing is added', () => {
    const tags = ['SQL']
    expect(addTags(tags, ' , sql ')).toBe(tags)
  })

  it('does not mutate the input array', () => {
    const tags = ['SQL']
    addTags(tags, 'Python')
    expect(tags).toEqual(['SQL'])
  })
})

describe('removeTagAt', () => {
  it('removes the item at the index', () => {
    expect(removeTagAt(['a', 'b', 'c'], 1)).toEqual(['a', 'c'])
  })

  it('ignores out-of-range indexes', () => {
    expect(removeTagAt(['a'], 5)).toEqual(['a'])
  })
})
