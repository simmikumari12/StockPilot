import type { ExtractedItem, ExtractedKind, Product } from '@/types'

/**
 * Deterministic, rule-based extraction used in demo mode.
 * The interface mirrors what an LLM-backed `/extract` endpoint would return.
 */
export interface ExtractionService {
  extract(text: string, products: Product[]): Promise<ExtractedItem[]>
}

const NUMBER_WORDS: Record<string, number> = {
  zero: 0, no: 0, none: 0, one: 1, a: 1, an: 1, single: 1, two: 2, couple: 2, pair: 2, three: 3, few: 3, four: 4, five: 5,
  six: 6, seven: 7, eight: 8, nine: 9, ten: 10, eleven: 11, twelve: 12, dozen: 12, fifteen: 15, twenty: 20, thirty: 30,
}

const OUT_RE = /\b(out of|ran out|run out|no more|none left|all gone|empty|zero|are out|is out|we're out|we are out|completely out)\b/
const REQUEST_RE = /\b(need|needs|more|additional|extra|send|order|bring|request|another)\b/
const REMAIN_RE = /\b(left|remaining|have|has|got|down to|only|there (?:is|are)|about|maybe)\b/
const FINE_RE = /\b(fine|good|plenty|enough|stocked|full|ok|okay)\b/
const LOW_RE = /\b(low|running low|almost|nearly|short)\b/

function findNumber(clause: string): number | null {
  if (/half a dozen/.test(clause)) return 6
  const digit = clause.match(/\b(\d{1,4})\b/)
  if (digit) return Number(digit[1])
  const tokens = clause.split(/[^a-z']+/)
  for (const t of tokens) {
    if (t in NUMBER_WORDS && !['a', 'an', 'no'].includes(t)) return NUMBER_WORDS[t]
  }
  for (const t of tokens) {
    if (t === 'a' || t === 'an') return 1
  }
  return null
}

function matchProducts(clause: string, products: Product[]) {
  const candidates = products
    .flatMap((p) => p.aliases.map((alias) => ({ product: p, alias })))
    .sort((a, b) => b.alias.length - a.alias.length)
  const found: { product: Product; index: number }[] = []
  let remaining = ` ${clause} `
  for (const { product, alias } of candidates) {
    const re = new RegExp(`[^a-z]${alias.replace(/[-]/g, '[- ]?')}[^a-z]`)
    const m = remaining.match(re)
    if (m && m.index !== undefined && !found.some((f) => f.product.id === product.id)) {
      found.push({ product, index: m.index })
      remaining = remaining.slice(0, m.index) + ' '.repeat(m[0].length) + remaining.slice(m.index + m[0].length)
    }
  }
  return found.sort((a, b) => a.index - b.index).map((f) => f.product)
}

export function extractItems(text: string, products: Product[]): ExtractedItem[] {
  const normalized = text.toLowerCase().replace(/[’]/g, "'")
  const clauses = normalized
    .split(/[.;!?\n]|,|\bbut\b|\balso\b|\band\b(?=\s+(?:we|i|there|the|need|only|about|maybe|\d|one|two|three|four|five|six))/)
    .map((c) => c.trim())
    .filter(Boolean)

  const results: ExtractedItem[] = []
  let seq = 0
  for (const clause of clauses) {
    const matched = matchProducts(clause, products)
    if (!matched.length) continue
    // "shampoo and conditioner are out" — the same status applies to each product in the clause
    const subClauses = matched.length > 1 && !/\d|\b(one|two|three|four|five|six|seven|eight|nine|ten|twelve)\b/.test(clause) ? matched.map(() => clause) : clause.split(/\band\b/)
    matched.forEach((product, i) => {
      const scope = subClauses.length === matched.length ? subClauses[i] : clause
      if (FINE_RE.test(scope) && !LOW_RE.test(scope) && !OUT_RE.test(scope)) return
      let kind: ExtractedKind
      let quantity: number | null = findNumber(scope)
      if (OUT_RE.test(scope) && !REQUEST_RE.test(scope.replace(/out of/, ''))) {
        kind = 'out'
        quantity = 0
      } else if (REQUEST_RE.test(scope) && quantity !== null) {
        kind = 'requested'
      } else if (quantity !== null && (REMAIN_RE.test(scope) || !REQUEST_RE.test(scope))) {
        kind = 'remaining'
      } else {
        kind = 'unknown'
        quantity = null
      }
      const unit = quantity === 1 ? product.unit : product.unitPlural
      results.push({
        id: `ext-${Date.now().toString(36)}-${seq++}`,
        productId: product.id,
        name: product.name,
        kind,
        quantity,
        unit,
        confidence: kind === 'unknown' ? 0.62 : 0.94,
      })
    })
  }

  const deduped = new Map<string, ExtractedItem>()
  for (const r of results) {
    const existing = deduped.get(`${r.productId}-${r.kind}`)
    if (!existing) deduped.set(`${r.productId}-${r.kind}`, r)
  }
  return [...deduped.values()]
}

export const mockExtractionService: ExtractionService = {
  async extract(text, products) {
    await new Promise((r) => setTimeout(r, 900))
    return extractItems(text, products)
  },
}

export const DEMO_PHRASES = [
  "We have two rolls of toilet paper left, we're out of shampoo, and we need four more towels.",
  'Coffee pods are down to one box. Dish soap is out and we need 12 more bottles of water.',
  'Only three hand towels remaining, paper towels running low, please send 2 more sheet sets.',
]
