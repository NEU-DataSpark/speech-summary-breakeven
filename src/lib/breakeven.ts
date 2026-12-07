// Pure computation behind the evidence plates. Runs at build time (first paint) and in the
// browser (live refits). Every number is derived from rows in src/data/evidence/*.json; nothing
// here supplies a value of its own.

export interface Bundle {
  key: string
  label: string
  kind: 'real' | 'synthetic' | 'pilot'
  note: string
  metrics: string[]
  llms: string[]
  llmParamsB: number[]
  models: string[]
  recordings: string[]
  gpuSecondsPerRecording: Record<string, number>
  gpu: string
  /** [recordingIndex, modelIndex, wer%, sub%, del%, ins%, referenceWords, per-LLM [per-metric score|null]] */
  rows: Array<[number, number, number, number, number, number, number, Array<Array<number | null>>]>
  /** per recording, per LLM, per metric: the score of the summary of the human transcript */
  oracle: Array<Array<Array<number | null>>>
  source: {
    repo: string
    branch: string
    commit: string
    files: Record<string, string>
    sheets: string
  }
}

export const DATASET_KEYS = ['primock57', 'betrac', 'scotus'] as const
export type DatasetKey = (typeof DATASET_KEYS)[number]

export const METRICS = [
  { id: 'alignscore', label: 'AlignScore', long: 'AlignScore (consistency score kept from the upstream pipeline)' },
  { id: 'rougeL', label: 'ROUGE-L', long: 'ROUGE-L (word overlap with the reference summary)' },
  { id: 'concept_f1', label: 'Concept F1', long: 'Concept F1 (clinical-concept overlap with the reference summary)' },
] as const

export interface State {
  ds: DatasetKey
  llm: number
  metric: number
  /** quality lost at W*, as a fraction (0.05 is the poster's definition) */
  loss: number
}

export const DEFAULT_STATE: State = { ds: 'primock57', llm: 2, metric: 0, loss: 0.05 }
export const LOSS_CHOICES = [0.01, 0.02, 0.05, 0.1]
export const B200_USD_PER_HOUR = 8.99

export interface Point {
  rec: number
  model: number
  wer: number
  sub: number
  del: number
  ins: number
  q: number
  raw: number
  oracle: number
}

export function metricAvailable(b: Bundle, mi: number): boolean {
  return b.rows.some((r) => r[7][0][mi] !== null)
}

export function pointsFor(b: Bundle, li: number, mi: number): Point[] {
  const out: Point[] = []
  for (const r of b.rows) {
    const v = r[7][li][mi]
    const o = b.oracle[r[0]][li][mi]
    if (v === null || o === null || o <= 0) continue
    out.push({ rec: r[0], model: r[1], wer: r[2], sub: r[3], del: r[4], ins: r[5], q: v / o, raw: v, oracle: o })
  }
  return out
}

// ---------- seeded resampling (same generator family as the upstream pipeline) ----------
function mulberry32(seed: number) {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

function percentile(sorted: number[], p: number): number {
  if (!sorted.length) return NaN
  const i = (sorted.length - 1) * p
  const lo = Math.floor(i)
  const hi = Math.ceil(i)
  if (sorted[lo] === sorted[hi]) return sorted[lo]
  return sorted[lo] + (sorted[hi] - sorted[lo]) * (i - lo)
}

// ---------- break-even fit ----------
export interface Fit {
  /** fitted loss of quality per WER point (fraction), line through (0, 100%) */
  slope: number
  n: number
  nRec: number
  werMax: number
  loss: number
  /** WER (%) at which the fitted line has lost `loss` of the human-transcript quality; Infinity if it never does */
  wStar: number
  lo: number
  hi: number
  status: 'break' | 'beyond' | 'none'
}

const RESAMPLES = 400

export function fitBreakEven(pts: Point[], loss: number, seed = 42): Fit {
  const A = new Map<number, number>()
  const B = new Map<number, number>()
  let werMax = 0
  for (const p of pts) {
    A.set(p.rec, (A.get(p.rec) ?? 0) + p.wer * (1 - p.q))
    B.set(p.rec, (B.get(p.rec) ?? 0) + p.wer * p.wer)
    if (p.wer > werMax) werMax = p.wer
  }
  const recs = [...A.keys()]
  let a = 0
  let bb = 0
  for (const r of recs) {
    a += A.get(r)!
    bb += B.get(r)!
  }
  const slope = bb > 0 ? a / bb : 0
  const wAt = (s: number) => (s > 1e-12 ? loss / s : Infinity)
  const rand = mulberry32(seed)
  const draws: number[] = []
  const nr = recs.length
  const Av = recs.map((r) => A.get(r)!)
  const Bv = recs.map((r) => B.get(r)!)
  for (let k = 0; k < RESAMPLES; k++) {
    let sa = 0
    let sb = 0
    for (let j = 0; j < nr; j++) {
      const i = Math.floor(rand() * nr)
      sa += Av[i]
      sb += Bv[i]
    }
    draws.push(wAt(sb > 0 ? sa / sb : 0))
  }
  draws.sort((x, y) => x - y)
  const wStar = wAt(slope)
  const status: Fit['status'] = !isFinite(wStar) ? 'none' : wStar > werMax ? 'beyond' : 'break'
  return {
    slope,
    n: pts.length,
    nRec: nr,
    werMax,
    loss,
    wStar,
    lo: percentile(draws, 0.025),
    hi: percentile(draws, 0.975),
    status,
  }
}

const fitCache = new Map<string, Fit>()
export function cachedFit(b: Bundle, li: number, mi: number, loss: number): Fit {
  const k = `${b.key}|${li}|${mi}|${loss}`
  let f = fitCache.get(k)
  if (!f) {
    f = fitBreakEven(pointsFor(b, li, mi), loss)
    fitCache.set(k, f)
  }
  return f
}

// ---------- WER bins (the poster's dots are 3-point WER bins) ----------
export interface Bin {
  lo: number
  hi: number
  n: number
  nRec: number
  meanWer: number
  meanQ: number
  p25: number
  p75: number
  byModel: Record<number, number>
}

export const BIN_WIDTH = 3

export function binPoints(pts: Point[]): Bin[] {
  const m = new Map<number, Point[]>()
  for (const p of pts) {
    const k = Math.floor(p.wer / BIN_WIDTH)
    ;(m.get(k) ?? m.set(k, []).get(k)!).push(p)
  }
  return [...m.entries()]
    .sort((x, y) => x[0] - y[0])
    .map(([k, list]) => {
      const qs = list.map((p) => p.q).sort((x, y) => x - y)
      const byModel: Record<number, number> = {}
      for (const p of list) byModel[p.model] = (byModel[p.model] ?? 0) + 1
      return {
        lo: k * BIN_WIDTH,
        hi: (k + 1) * BIN_WIDTH,
        n: list.length,
        nRec: new Set(list.map((p) => p.rec)).size,
        meanWer: list.reduce((s, p) => s + p.wer, 0) / list.length,
        meanQ: qs.reduce((s, v) => s + v, 0) / qs.length,
        p25: percentile(qs, 0.25),
        p75: percentile(qs, 0.75),
        byModel,
      }
    })
}

// ---------- per speech model summaries ----------
export interface ModelSummary {
  index: number
  name: string
  wer: number
  sub: number
  del: number
  ins: number
  usdPer1000: number | null
  gpuSeconds: number | null
}

export function modelSummaries(b: Bundle): ModelSummary[] {
  const acc = b.models.map(() => ({ w: 0, s: 0, d: 0, i: 0, n: 0 }))
  for (const r of b.rows) {
    const a = acc[r[1]]
    const nref = r[6]
    a.w += (r[2] / 100) * nref
    a.s += (r[3] / 100) * nref
    a.d += (r[4] / 100) * nref
    a.i += (r[5] / 100) * nref
    a.n += nref
  }
  return b.models.map((name, index) => {
    const a = acc[index]
    const sec = b.gpuSecondsPerRecording[name]
    const costComparable = b.gpu === 'NVIDIA B200' && sec !== undefined
    return {
      index,
      name,
      wer: (a.w / a.n) * 100,
      sub: (a.s / a.n) * 100,
      del: (a.d / a.n) * 100,
      ins: (a.i / a.n) * 100,
      gpuSeconds: sec ?? null,
      usdPer1000: costComparable ? (sec * 1000 * B200_USD_PER_HOUR) / 3600 : null,
    }
  })
}

// ---------- matrix of mean scores ----------
export interface Matrix {
  order: number[]
  human: number[]
  cells: Array<Array<number | null>>
  min: number
  max: number
}

export function matrixFor(b: Bundle, mi: number): Matrix {
  const sums = modelSummaries(b)
  const order = sums.map((s) => s.index).sort((x, y) => sums[x].wer - sums[y].wer)
  const human = b.llms.map((_, li) => {
    const v = b.oracle.map((o) => o[li][mi]).filter((x): x is number => x !== null)
    return v.length ? v.reduce((s, x) => s + x, 0) / v.length : NaN
  })
  const cells = b.llms.map((_, li) =>
    order.map((m) => {
      const v = b.rows.filter((r) => r[1] === m).map((r) => r[7][li][mi]).filter((x): x is number => x !== null)
      return v.length ? v.reduce((s, x) => s + x, 0) / v.length : null
    }),
  )
  const all = [...human, ...cells.flat().filter((x): x is number => x !== null)].filter((x) => !Number.isNaN(x))
  return { order, human, cells, min: Math.min(...all), max: Math.max(...all) }
}

// ---------- which kind of error costs quality (H4) ----------
export interface ErrorFit {
  /** quality points lost per 10 points of that error, [sub, del, ins] */
  per10: [number, number, number]
  lo: [number, number, number]
  hi: [number, number, number]
  nRec: number
  usable: boolean
}

function solve3(m: number[], v: number[]): [number, number, number] | null {
  // m is row-major 3x3 (symmetric), Gaussian elimination with partial pivoting
  const a = [
    [m[0], m[1], m[2], v[0]],
    [m[3], m[4], m[5], v[1]],
    [m[6], m[7], m[8], v[2]],
  ]
  for (let c = 0; c < 3; c++) {
    let p = c
    for (let r = c + 1; r < 3; r++) if (Math.abs(a[r][c]) > Math.abs(a[p][c])) p = r
    if (Math.abs(a[p][c]) < 1e-9) return null
    ;[a[c], a[p]] = [a[p], a[c]]
    for (let r = c + 1; r < 3; r++) {
      const f = a[r][c] / a[c][c]
      for (let k = c; k < 4; k++) a[r][k] -= f * a[c][k]
    }
  }
  const x: [number, number, number] = [0, 0, 0]
  for (let r = 2; r >= 0; r--) {
    let s = a[r][3]
    for (let k = r + 1; k < 3; k++) s -= a[r][k] * x[k]
    x[r] = s / a[r][r]
  }
  return x
}

export function fitErrorTypes(pts: Point[], seed = 7): ErrorFit {
  const byRec = new Map<number, { xx: number[]; xy: number[] }>()
  for (const p of pts) {
    const e = byRec.get(p.rec) ?? byRec.set(p.rec, { xx: new Array(9).fill(0), xy: [0, 0, 0] }).get(p.rec)!
    const x = [p.sub, p.del, p.ins]
    const y = 1 - p.q
    for (let i = 0; i < 3; i++) {
      for (let j = 0; j < 3; j++) e.xx[i * 3 + j] += x[i] * x[j]
      e.xy[i] += x[i] * y
    }
  }
  const list = [...byRec.values()]
  const total = (idx: number[]) => {
    const xx = new Array(9).fill(0)
    const xy = [0, 0, 0]
    for (const i of idx) {
      const e = list[i]
      for (let k = 0; k < 9; k++) xx[k] += e.xx[k]
      for (let k = 0; k < 3; k++) xy[k] += e.xy[k]
    }
    return solve3(xx, xy)
  }
  const base = total(list.map((_, i) => i))
  const empty: ErrorFit = { per10: [NaN, NaN, NaN], lo: [NaN, NaN, NaN], hi: [NaN, NaN, NaN], nRec: list.length, usable: false }
  if (!base) return empty
  const rand = mulberry32(seed)
  const draws: number[][] = [[], [], []]
  for (let k = 0; k < RESAMPLES; k++) {
    const idx = Array.from({ length: list.length }, () => Math.floor(rand() * list.length))
    const s = total(idx)
    if (s) for (let c = 0; c < 3; c++) draws[c].push(s[c] * 1000)
  }
  draws.forEach((d) => d.sort((x, y) => x - y))
  const q = (p: number) => draws.map((d) => percentile(d, p)) as [number, number, number]
  return {
    per10: [base[0] * 1000, base[1] * 1000, base[2] * 1000],
    lo: q(0.025),
    hi: q(0.975),
    nRec: list.length,
    usable: true,
  }
}

const errCache = new Map<string, ErrorFit>()
export function cachedErrorFit(b: Bundle, li: number, mi: number): ErrorFit {
  const k = `${b.key}|${li}|${mi}`
  let f = errCache.get(k)
  if (!f) {
    f = fitErrorTypes(pointsFor(b, li, mi))
    errCache.set(k, f)
  }
  return f
}

// ---------- formatting ----------
export const pct = (x: number, d = 1) => `${x.toFixed(d)}%`
export const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')

export function shortModel(name: string, all: string[]): string {
  return all.every((m) => m.startsWith('whisper-')) ? name.replace('whisper-', '') : name
}

export function describeFit(f: Fit, loss: number): string {
  const l = `${Math.round(loss * 100)}%`
  if (f.status === 'none') return `No W*: the fitted line does not fall as WER rises (slope ${(f.slope * 100).toFixed(3)} points per WER point).`
  if (f.status === 'beyond') {
    const need = f.wStar > 100 ? 'WER above 100%' : `WER ${pct(f.wStar, 0)}`
    return `No break inside the observed range: the line loses ${(f.slope * 100).toFixed(3)} points per WER point, so ${l} lost would need ${need}, beyond the highest WER seen (${pct(f.werMax)}).`
  }
  const hi = isFinite(f.hi) ? pct(f.hi) : 'no upper bound'
  return `W* = ${pct(f.wStar)} WER (95% interval ${pct(f.lo)} to ${hi}) for ${l} lost.`
}
