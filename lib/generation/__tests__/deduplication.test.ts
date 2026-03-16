import { calculateSimilarity } from '../deduplication'

describe('calculateSimilarity', () => {
  it('returns 1.0 for identical texts', () => {
    const text = 'The quick brown fox jumps over the lazy dog'
    expect(calculateSimilarity(text, text)).toBe(1.0)
  })

  it('returns 1.0 for identical texts with whitespace differences', () => {
    expect(calculateSimilarity('  hello world  ', 'hello world')).toBe(1.0)
  })

  it('returns 0.0 when one text is empty', () => {
    expect(calculateSimilarity('hello', '')).toBe(0.0)
    expect(calculateSimilarity('', 'hello')).toBe(0.0)
  })

  it('returns 1.0 for two empty strings', () => {
    expect(calculateSimilarity('', '')).toBe(1.0)
  })

  it('returns high similarity for nearly identical short texts', () => {
    const a = 'The quick brown fox'
    const b = 'The quick brown box'
    const similarity = calculateSimilarity(a, b)
    expect(similarity).toBeGreaterThan(0.8)
  })

  it('returns low similarity for completely different texts', () => {
    const a = 'The quick brown fox jumps over the lazy dog'
    const b = 'A completely unrelated sentence about mathematics'
    const similarity = calculateSimilarity(a, b)
    expect(similarity).toBeLessThan(0.5)
  })

  it('uses Levenshtein for short texts (< 200 chars)', () => {
    const a = 'abc'
    const b = 'abd'
    // Levenshtein distance = 1, max length = 3, similarity = 1 - 1/3 = 0.667
    const similarity = calculateSimilarity(a, b)
    expect(similarity).toBeCloseTo(0.667, 2)
  })

  it('uses Jaccard for longer texts (>= 200 chars)', () => {
    // 'word' repeated 50 times produces a single unique token 'word' in the set,
    // so we need genuinely diverse tokens to test Jaccard properly
    const sharedTokens = Array.from({ length: 50 }, (_, i) => `token${i}`).join(' ')
    const a = sharedTokens + ' alpha beta gamma'
    const b = sharedTokens + ' alpha beta delta'
    const similarity = calculateSimilarity(a, b)
    // 52 of 53 tokens overlap → high Jaccard similarity
    expect(similarity).toBeGreaterThan(0.9)
  })

  it('handles single character texts', () => {
    expect(calculateSimilarity('a', 'a')).toBe(1.0)
    expect(calculateSimilarity('a', 'b')).toBe(0.0)
  })

  it('returns moderate similarity for texts with partial overlap', () => {
    const a = 'Write a function that sorts an array of integers'
    const b = 'Write a function that reverses an array of strings'
    const similarity = calculateSimilarity(a, b)
    expect(similarity).toBeGreaterThan(0.4)
    expect(similarity).toBeLessThan(0.9)
  })
})
