// SVG renderers for the six evidence plates. Each returns markup strings, so the same code draws the
// first paint at build time and every later state in the browser. Styling lives in monograph.css
// (classes prefixed pl-); no colour is written into the markup.
import {
  BIN_WIDTH,
  DATASET_KEYS,
  METRICS,
  binPoints,
  cachedErrorFit,
  cachedFit,
  describeFit,
  esc,
  matrixFor,
  metricAvailable,
  modelSummaries,
  pct,
  pointsFor,
  shortModel,
  type Bundle,
  type DatasetKey,
  type Fit,
  type State,
} from './breakeven'

export type Study = Record<DatasetKey, Bundle>

export interface Plate {
  svg: string
  label: string
  table: string
}

const pad = (cx: number, cy: number) => `<circle class="pl-pad" cx="${cx}" cy="${cy}" r="10"/>`
const f1 = (n: number) => (Math.round(n * 10) / 10).toString()
const n2 = (n: number) => n.toFixed(2)
const n3 = (n: number) => n.toFixed(3)

export const DATASET_SHORT: Record<DatasetKey, string> = {
  primock57: 'PriMock57 · real visits',
  betrac: 'BeTraC · synthetic',
  scotus: 'SCOTUS · pilot',
}

const PANEL_TITLE: Record<DatasetKey, string> = { primock57: 'PriMock57 · real', betrac: 'BeTraC · synthetic', scotus: 'SCOTUS · pilot' }

function tbl(caption: string, head: string[], rows: string[][]): string {
  return (
    `<table class="monograph-table plate-table"><caption>${esc(caption)}</caption><thead><tr>` +
    head.map((h) => `<th scope="col">${esc(h)}</th>`).join('') +
    '</tr></thead><tbody>' +
    rows.map((r) => `<tr>${r.map((c, i) => (i === 0 ? `<th scope="row">${c}</th>` : `<td>${c}</td>`)).join('')}</tr>`).join('') +
    '</tbody></table>'
  )
}

function ticks(lo: number, hi: number, step: number): number[] {
  const out: number[] = []
  for (let v = Math.ceil(lo / step - 1e-9) * step; v <= hi + 1e-9; v += step) out.push(Math.round(v * 1e6) / 1e6)
  return out
}

function unavailable(b: Bundle, s: State): Plate | null {
  if (metricAvailable(b, s.metric)) return null
  const msg = `${METRICS[s.metric].label} was not supplied for ${b.label}. Pick another score.`
  return {
    svg: `<svg viewBox="0 0 640 90" role="img" aria-label="${esc(msg)}"><text class="pl-t" x="16" y="48">${esc(msg)}</text></svg>`,
    label: msg,
    table: `<p class="plate-empty">${esc(msg)}</p>`,
  }
}

// =============================================================== plate 1: the matrix
export function renderMatrix(study: Study, s: State): Plate {
  const b = study[s.ds]
  const na = unavailable(b, s)
  if (na) return na
  const m = matrixFor(b, s.metric)
  const sums = modelSummaries(b)
  const cols = 1 + m.order.length
  const W = 640
  const L = 98
  const T = 10
  const cw = (W - L - 6) / cols
  const ch = 32
  const rotate = cols > 9
  const bottom = rotate ? 118 : 58
  const H = T + b.llms.length * ch + bottom
  const showNum = cw >= 40
  const span = m.max - m.min || 1
  const shade = (v: number) => 0.05 + 0.8 * (1 - (v - m.min) / span)
  const parts: string[] = []
  b.llms.forEach((llm, li) => {
    const y = T + li * ch
    parts.push(`<text class="pl-t" x="${L - 8}" y="${y + ch / 2 + 4}" text-anchor="end">${esc(llm)}</text>`)
    const cell = (ci: number, v: number | null, mi: number) => {
      const x = L + ci * cw
      if (v === null || Number.isNaN(v)) return `<rect class="pl-cell-na" x="${x}" y="${y}" width="${cw - 1}" height="${ch - 1}"/>`
      const a = shade(v)
      const label = mi < 0 ? 'human transcript' : b.models[mi]
      const aria = `${llm} on ${label}: mean ${METRICS[s.metric].label} ${n3(v)}`
      const dark = a > 0.5
      return (
        `<g class="pl-hit" tabindex="0" role="button" data-i="cell|${li}|${mi}" aria-label="${esc(aria)}">` +
        `<rect class="pl-cell" x="${x}" y="${y}" width="${cw - 1}" height="${ch - 1}" style="--a:${a.toFixed(3)}"/>` +
        (showNum
          ? `<text class="pl-t pl-n ${dark ? 'pl-on-dark' : ''}" x="${x + cw / 2 - 0.5}" y="${y + ch / 2 + 4}" text-anchor="middle">${n2(v)}</text>`
          : '') +
        '</g>'
      )
    }
    parts.push(cell(0, m.human[li], -1))
    m.order.forEach((mi, ci) => parts.push(cell(ci + 1, m.cells[li][ci], mi)))
  })
  // human-transcript column separator, as on the poster
  parts.push(`<line class="pl-axis" x1="${L + cw - 0.5}" x2="${L + cw - 0.5}" y1="${T - 4}" y2="${T + b.llms.length * ch + 2}"/>`)
  const yb = T + b.llms.length * ch + 12
  const colLabel = (ci: number, text: string) => {
    const x = L + ci * cw + cw / 2
    return rotate
      ? `<text class="pl-t pl-t-s" transform="translate(${x + 3},${yb}) rotate(-90)" text-anchor="end" dominant-baseline="auto">${esc(text)}</text>`
      : `<text class="pl-t pl-t-s" x="${x}" y="${yb + 6}" text-anchor="middle">${esc(text)}</text>`
  }
  parts.push(colLabel(0, 'human'))
  m.order.forEach((mi, ci) => parts.push(colLabel(ci + 1, shortModel(b.models[mi], b.models))))
  // legend: five steps from lowest to highest displayed score
  const ly = H - 22
  for (let i = 0; i < 5; i++) {
    const v = m.min + (span * i) / 4
    parts.push(`<rect class="pl-cell" x="${L + i * 26}" y="${ly}" width="24" height="10" style="--a:${shade(v).toFixed(3)}"/>`)
  }
  parts.push(`<text class="pl-t pl-t-s" x="${L - 8}" y="${ly + 9}" text-anchor="end">${n2(m.min)}</text>`)
  parts.push(`<text class="pl-t pl-t-s" x="${L + 5 * 26 + 4}" y="${ly + 9}">${n2(m.max)} · darker is lower, speech models sorted by WER, best first →</text>`)
  const label = `Heat map of mean ${METRICS[s.metric].label} for ${b.llms.length} LLMs by ${b.models.length} speech models plus the human transcript on ${b.label}. Values range from ${n2(m.min)} to ${n2(m.max)}.`
  const head = ['LLM', 'Human transcript', ...m.order.map((mi) => `${b.models[mi]} (${pct(sums[mi].wer)} WER)`)]
  const rows = b.llms.map((llm, li) => [esc(llm), n3(m.human[li]), ...m.cells[li].map((v) => (v === null ? 'n/a' : n3(v)))])
  return {
    svg: `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(label)}">${parts.join('')}</svg>`,
    label,
    table: tbl(`Mean ${METRICS[s.metric].label} per LLM and transcript source, ${b.label}`, head, rows),
  }
}

// =============================================================== plate 2: the break-even curve
export interface CurveGeom {
  L: number
  T: number
  pw: number
  ph: number
  xmax: number
  ylo: number
  yhi: number
  slope: number
  vbW: number
  vbH: number
}

export function renderCurve(study: Study, s: State): Plate & { geom?: CurveGeom; fit?: Fit } {
  const b = study[s.ds]
  const na = unavailable(b, s)
  if (na) return na
  const pts = pointsFor(b, s.llm, s.metric)
  const fit = cachedFit(b, s.llm, s.metric, s.loss)
  const bins = binPoints(pts)
  const W = 640
  const H = 330
  const L = 64
  const R = 14
  const T = 14
  const B = 50
  const pw = W - L - R
  const ph = H - T - B
  const xmax = Math.max(15, Math.ceil(fit.werMax / 5) * 5)
  const floor = Math.min(...bins.map((x) => x.p25), 1 - s.loss - 0.03)
  const ylo = Math.min(0.85, Math.floor(floor / 0.05) * 0.05)
  const yhi = Math.min(1.1, Math.max(1.05, Math.ceil(Math.max(...bins.map((x) => x.p75)) / 0.05) * 0.05))
  const X = (w: number) => L + (w / xmax) * pw
  const Y = (q: number) => T + (1 - (q - ylo) / (yhi - ylo)) * ph
  const llm = b.llms[s.llm]
  const parts: string[] = []
  parts.push(`<clipPath id="clip-curve"><rect x="${L}" y="${T}" width="${pw}" height="${ph}"/></clipPath>`)
  parts.push(`<rect class="pl-plot-hit" data-curve-plot x="${L}" y="${T}" width="${pw}" height="${ph}" fill="transparent"/>`)
  for (const q of ticks(ylo, yhi, 0.05)) {
    parts.push(`<line class="${Math.abs(q - 1) < 1e-6 ? 'pl-axis' : 'pl-grid'}" x1="${L}" x2="${L + pw}" y1="${Y(q)}" y2="${Y(q)}"/>`)
    parts.push(`<text class="pl-t pl-n" x="${L - 7}" y="${Y(q) + 4}" text-anchor="end">${Math.round(q * 100)}%</text>`)
  }
  for (const w of ticks(0, xmax, 5)) {
    parts.push(`<line class="pl-grid" x1="${X(w)}" x2="${X(w)}" y1="${T}" y2="${T + ph}"/>`)
    parts.push(`<text class="pl-t pl-n" x="${X(w)}" y="${T + ph + 17}" text-anchor="middle">${w}%</text>`)
  }
  parts.push(`<text class="pl-t pl-b" x="${L + pw / 2}" y="${H - 8}" text-anchor="middle">Word error rate of the transcript (%)</text>`)
  parts.push(
    `<text class="pl-t pl-b" transform="translate(12,${T + ph / 2}) rotate(-90)" text-anchor="middle">${esc(METRICS[s.metric].label)} kept vs. human transcript</text>`,
  )
  // W* band and line (accent: threshold only)
  const thrY = Y(1 - s.loss)
  if (fit.status === 'break') {
    const x1 = X(Math.max(0, fit.lo))
    const x2 = X(Math.min(xmax, isFinite(fit.hi) ? fit.hi : xmax))
    parts.push(`<rect class="pl-band" x="${x1}" y="${T}" width="${Math.max(2, x2 - x1)}" height="${ph}"/>`)
  }
  parts.push(`<line class="pl-thr" x1="${L}" x2="${L + pw}" y1="${thrY}" y2="${thrY}"/>`)
  parts.push(`<text class="pl-t pl-t-acc" x="${L + pw - 4}" y="${thrY - 6}" text-anchor="end">${Math.round((1 - s.loss) * 100)}% kept</text>`)
  // every transcript as one faint mark (a single path keeps the DOM small)
  let cloud = ''
  let clipped = 0
  for (const p of pts) {
    if (p.q < ylo || p.q > yhi) clipped++
    cloud += `M${X(p.wer).toFixed(1)} ${Y(p.q).toFixed(1)}h0`
  }
  parts.push(`<path class="pl-cloud" clip-path="url(#clip-curve)" d="${cloud}"/>`)
  // fitted line
  const yEnd = 1 - fit.slope * fit.werMax
  parts.push(
    `<line class="pl-fit" clip-path="url(#clip-curve)" x1="${X(0)}" y1="${Y(1)}" x2="${X(fit.werMax)}" y2="${Y(yEnd)}" pathLength="1"/>`,
  )
  if (fit.status === 'break') {
    parts.push(`<line class="pl-wstar" x1="${X(fit.wStar)}" x2="${X(fit.wStar)}" y1="${T}" y2="${T + ph}"/>`)
    const right = X(fit.wStar) > L + pw * 0.7
    parts.push(
      `<text class="pl-t pl-t-acc pl-b" x="${X(fit.wStar) + (right ? -6 : 6)}" y="${T + 13}" text-anchor="${right ? 'end' : 'start'}">W* = ${f1(fit.wStar)}%</text>`,
    )
  } else {
    parts.push(
      `<text class="pl-t pl-t-acc pl-b" x="${L + 8}" y="${T + ph - 10}">${fit.status === 'beyond' ? `No W* inside the observed range (0–${f1(fit.werMax)}% WER)` : 'No W*: the fitted line does not fall'}</text>`,
    )
  }
  // WER bins: dot = mean, bar = middle half of transcripts
  const maxN = Math.max(...bins.map((x) => x.n))
  for (const bin of bins) {
    const cx = X(bin.meanWer)
    const r = 3 + 3.5 * Math.sqrt(bin.n / maxN)
    const few = bin.n < 10
    parts.push(
      `<g class="pl-hit" tabindex="0" role="button" data-i="bin|${bin.lo}" aria-label="${esc(`WER ${bin.lo} to ${bin.hi}%: ${bin.n} transcripts, mean quality kept ${pct(bin.meanQ * 100)}`)}">` +
        `<line class="pl-iqr" x1="${cx}" x2="${cx}" y1="${Y(Math.min(yhi, bin.p75))}" y2="${Y(Math.max(ylo, bin.p25))}"/>` +
        `<circle class="pl-dot ${few ? 'pl-dot-open' : ''}" cx="${cx}" cy="${Y(Math.min(yhi, Math.max(ylo, bin.meanQ)))}" r="${r.toFixed(1)}"/>${pad(cx, Y(Math.min(yhi, Math.max(ylo, bin.meanQ))))}</g>`,
    )
  }
  parts.push(
    `<g data-cursor style="display:none"><line class="pl-cursor" x1="0" x2="0" y1="${T}" y2="${T + ph}"/><circle class="pl-cursor-dot" r="4" cx="0" cy="0"/></g>`,
  )
  const label = `${llm} on ${b.label}, ${METRICS[s.metric].label}: transcript quality kept against WER, ${bins.length} bins of ${BIN_WIDTH} WER points from ${pts.length} transcripts. ${describeFit(fit, s.loss)}`
  const rows = bins.map((x) => [
    `${x.lo}–${x.hi}%`,
    String(x.n),
    String(x.nRec),
    pct(x.meanQ * 100),
    `${pct(x.p25 * 100)} to ${pct(x.p75 * 100)}`,
  ])
  const table =
    tbl(`${llm}, ${METRICS[s.metric].label} kept per ${BIN_WIDTH}-point WER bin, ${b.label}`, ['WER bin', 'Transcripts', 'Recordings', 'Mean quality kept', 'Middle half'], rows) +
    `<p class="plate-foot">${esc(describeFit(fit, s.loss))} ${clipped ? `${clipped} of ${pts.length} transcripts fall outside the drawn range and are clipped.` : ''}</p>`
  return {
    svg: `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(label)}" data-vbw="${W}" data-vbh="${H}">${parts.join('')}</svg>`,
    label,
    table,
    geom: { L, T, pw, ph, xmax, ylo, yhi, slope: fit.slope, vbW: W, vbH: H },
    fit,
  }
}

// =============================================================== plate 3: W* by LLM size (H2)
export function renderSize(study: Study, s: State): Plate {
  const W = 640
  const H = 316
  const panelW = 172
  const gap = 22
  const L0 = 40
  const T = 58
  const ph = 190
  const ycap = 40
  const sizes = study.primock57.llmParamsB
  const lx = (p: number, x0: number) => x0 + ((Math.log(p) - Math.log(1)) / (Math.log(40) - Math.log(1))) * panelW
  const Y = (v: number) => T + (1 - v / ycap) * ph
  const parts: string[] = []
  const rows: string[][] = []
  DATASET_KEYS.forEach((key, di) => {
    const b = study[key]
    const x0 = L0 + di * (panelW + gap)
    const sel = key === s.ds
    parts.push(
      `<text class="pl-t ${sel ? 'pl-b' : ''}" x="${x0}" y="${T - 38}">${esc(PANEL_TITLE[key])}</text>` +
        (sel ? `<line class="pl-axis" x1="${x0}" x2="${x0 + panelW}" y1="${T - 33}" y2="${T - 33}" stroke-width="2"/>` : ''),
    )
    for (const v of ticks(0, ycap, 10)) {
      parts.push(`<line class="pl-grid" x1="${x0}" x2="${x0 + panelW}" y1="${Y(v)}" y2="${Y(v)}"/>`)
      if (di === 0) parts.push(`<text class="pl-t pl-n" x="${x0 - 6}" y="${Y(v) + 4}" text-anchor="end">${v}%</text>`)
    }
    parts.push(`<line class="pl-axis" x1="${x0}" x2="${x0 + panelW}" y1="${T + ph}" y2="${T + ph}"/>`)
    sizes.forEach((p, i) => {
      const label = p < 10 ? String(Math.round(p * 10) / 10) : String(Math.round(p))
      parts.push(`<text class="pl-t pl-t-s pl-n" x="${lx(p, x0)}" y="${T + ph + 15}" text-anchor="middle">${label}</text>`)
      void i
    })
    if (!metricAvailable(b, s.metric)) {
      parts.push(`<text class="pl-t pl-t-s" x="${x0 + 6}" y="${T + 20}">${esc(METRICS[s.metric].label)} not supplied</text>`)
      return
    }
    const f0 = cachedFit(b, 0, s.metric, s.loss)
    parts.push(`<line class="pl-seen" x1="${x0}" x2="${x0 + panelW}" y1="${Y(Math.min(ycap, f0.werMax))}" y2="${Y(Math.min(ycap, f0.werMax))}"/>`)
    parts.push(`<text class="pl-t pl-t-s" x="${x0 + panelW - 2}" y="${Y(Math.min(ycap, f0.werMax)) + 12}" text-anchor="end">highest WER seen ${f1(f0.werMax)}%</text>`)
    b.llms.forEach((llm, li) => {
      const f = cachedFit(b, li, s.metric, s.loss)
      const x = lx(b.llmParamsB[li], x0)
      const hi = isFinite(f.hi) ? Math.min(ycap, f.hi) : ycap
      const lo = Math.min(ycap, f.lo)
      const aria = `${llm} on ${b.label}: ${describeFit(f, s.loss)}`
      let mark: string
      if (f.status === 'break') {
        mark = `<line class="pl-iqr" x1="${x}" x2="${x}" y1="${Y(lo)}" y2="${Y(hi)}"/><circle class="pl-dot" cx="${x}" cy="${Y(f.wStar)}" r="4.5"/>${pad(x, Y(f.wStar))}`
      } else {
        mark = `<line class="pl-iqr pl-iqr-open" x1="${x}" x2="${x}" y1="${Y(lo)}" y2="${T - 10}"/><path class="pl-tri" d="M${x} ${T - 20}l-5 9h10z"/>${pad(x, T - 15)}`
      }
      parts.push(`<g class="pl-hit" tabindex="0" role="button" data-i="llm|${key}|${li}" aria-label="${esc(aria)}">${mark}</g>`)
      rows.push([
        `${esc(DATASET_SHORT[key])}`,
        esc(llm),
        `${b.llmParamsB[li].toFixed(1)}B`,
        f.status === 'break' ? pct(f.wStar) : f.status === 'beyond' ? `above ${pct(f.werMax)} (no break seen)` : 'none (line does not fall)',
        f.status === 'none' ? 'n/a' : `${pct(f.lo)} to ${isFinite(f.hi) ? pct(f.hi) : 'no bound'}`,
      ])
    })
  })
  parts.push(
    `<text class="pl-t pl-b" x="${W / 2}" y="${H - 8}" text-anchor="middle">LLM size, billions of parameters (log scale) · triangle: no break seen · same axes in every panel</text>`,
  )
  const label = `Break-even WER by LLM size for three datasets, ${METRICS[s.metric].label}, ${Math.round(s.loss * 100)}% lost. Open triangles mark LLMs with no break inside the observed WER range.`
  return {
    svg: `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(label)}">${parts.join('')}</svg>`,
    label,
    table: tbl(`W* per LLM, ${METRICS[s.metric].label}, ${Math.round(s.loss * 100)}% lost`, ['Dataset', 'LLM', 'Size', 'W*', '95% interval'], rows),
  }
}

// =============================================================== plate 4: where each domain's speech models sit (H3)
export function renderDomains(study: Study, s: State): Plate {
  const W = 640
  const L = 168
  const R = 24
  const pw = W - L - R
  const xmax = 30
  const X = (w: number) => L + (w / xmax) * pw
  const rowsDef: Array<{ key: DatasetKey | 'ted' | 'ami'; title: string; h: number }> = [
    { key: 'primock57', title: 'Real clinical visits (PriMock57)', h: 52 },
    { key: 'betrac', title: 'Synthetic clinical (BeTraC)', h: 52 },
    { key: 'scotus', title: 'Court hearings (SCOTUS pilot)', h: 86 },
    { key: 'ted', title: 'TED talks (SLUE-TED)', h: 34 },
    { key: 'ami', title: 'Meetings (AMI)', h: 34 },
  ]
  const T = 8
  const total = rowsDef.reduce((a, r) => a + r.h, 0)
  const H = T + total + 50
  const parts: string[] = []
  for (const w of ticks(0, xmax, 5)) {
    parts.push(`<line class="pl-grid" x1="${X(w)}" x2="${X(w)}" y1="${T}" y2="${T + total}"/>`)
    parts.push(`<text class="pl-t pl-n" x="${X(w)}" y="${T + total + 16}" text-anchor="middle">${w}%</text>`)
  }
  parts.push(`<text class="pl-t pl-b" x="${L + pw / 2}" y="${H - 8}" text-anchor="middle">Pooled word error rate of each speech model (%)</text>`)
  const trows: string[][] = []
  let y = T
  for (const def of rowsDef) {
    const mid = y + def.h / 2
    parts.push(`<line class="pl-rule" x1="${L - 160}" x2="${L + pw}" y1="${y}" y2="${y}"/>`)
    parts.push(`<text class="pl-t pl-b" x="${L - 160}" y="${mid - 2}">${esc(def.title)}</text>`)
    if (def.key === 'ted' || def.key === 'ami') {
      parts.push(`<rect class="pl-pending" x="${X(2)}" y="${mid - 7}" width="${X(28) - X(2)}" height="14"/>`)
      parts.push(`<text class="pl-t pl-t-s" x="${L - 160}" y="${mid + 12}">in progress · no data yet</text>`)
      trows.push([esc(def.title), 'in progress', '—', '—', '—'])
      y += def.h
      continue
    }
    const b = study[def.key]
    const sums = modelSummaries(b)
    const list = [...sums].sort((a, c) => a.wer - c.wer)
    const lo = list[0].wer
    const hi = list[list.length - 1].wer
    const avail = metricAvailable(b, s.metric)
    const f = avail ? cachedFit(b, s.llm, s.metric, s.loss) : null
    parts.push(`<line class="pl-iqr" x1="${X(lo)}" x2="${X(hi)}" y1="${mid}" y2="${mid}"/>`)
    // dodge overlapping dots: try levels 0, 1, -1, 2, -2 ... until no neighbour within 8px
    const placed: Array<{ x: number; lvl: number }> = []
    const levels = [0, 1, -1, 2, -2, 3, -3]
    list.forEach((m) => {
      const x = X(m.wer)
      const lvl = levels.find((l) => !placed.some((p) => p.lvl === l && Math.abs(p.x - x) < 8)) ?? 0
      placed.push({ x, lvl })
      const cy = mid + lvl * 7.5
      const isWhisper = m.name.startsWith('whisper')
      parts.push(
        `<g class="pl-hit" tabindex="0" role="button" data-i="model|${def.key}|${m.index}" aria-label="${esc(`${m.name} on ${b.label}: pooled WER ${pct(m.wer)}`)}"><circle class="pl-dot ${isWhisper ? '' : 'pl-dot-open'}" cx="${x}" cy="${cy}" r="3.6"/>${pad(x, cy)}</g>`,
      )
    })
    let over = 0
    if (f && f.status === 'break') {
      parts.push(`<line class="pl-wstar" x1="${X(Math.min(xmax, f.wStar))}" x2="${X(Math.min(xmax, f.wStar))}" y1="${y + 6}" y2="${y + def.h - 6}"/>`)
      over = sums.filter((m) => m.wer > f.wStar).length
    }
    const note = !avail
      ? `${METRICS[s.metric].label} not supplied`
      : f && f.status === 'break'
        ? `W* ${f1(f.wStar)}% · ${over} of ${sums.length} above`
        : `no W* seen · ${sums.length} models`
    parts.push(`<text class="pl-t pl-t-s ${f && f.status === 'break' ? 'pl-t-acc' : ''}" x="${L - 160}" y="${mid + 12}">${esc(note)}</text>`)
    trows.push([esc(def.title), esc(b.kind === 'pilot' ? 'Stage 1 pilot' : 'results'), `${sums.length}`, `${pct(lo)} to ${pct(hi)}`, esc(note)])
    y += def.h
  }
  const label = `Pooled WER of every speech model on each domain, with the selected LLM's W* where the fit finds one. Real clinical ${pct(Math.min(...modelSummaries(study.primock57).map((m) => m.wer)))} to ${pct(Math.max(...modelSummaries(study.primock57).map((m) => m.wer)))}.`
  return {
    svg: `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(label)}">${parts.join('')}</svg>`,
    label,
    table: tbl(`Speech-model WER range per domain, W* of ${study.primock57.llms[s.llm]} (${METRICS[s.metric].label})`, ['Domain', 'Status', 'Speech models', 'Pooled WER range', 'Against W*'], trows),
  }
}

// =============================================================== plate 5: which errors cost quality (H4)
export function renderErrors(study: Study, s: State): Plate {
  const b = study[s.ds]
  const na = unavailable(b, s)
  if (na) return na
  const fits = b.llms.map((_, li) => cachedErrorFit(b, li, s.metric))
  const W = 640
  const H = 290
  const L0 = 112
  const T = 40
  const gap = 18
  const panelW = (W - L0 - 12 - 2 * gap) / 3
  const ph = 200
  const names = ['Wrong word (substitution)', 'Missing word (deletion)', 'Extra word (insertion)']
  const all = fits.filter((f) => f.usable).flatMap((f) => [...f.lo, ...f.hi, ...f.per10]).filter((v) => Number.isFinite(v))
  const dmin = Math.min(-2, ...all)
  const dmax = Math.max(4, ...all)
  const lo = Math.max(-40, Math.floor(dmin / 5) * 5)
  const hi = Math.min(80, Math.ceil(dmax / 5) * 5)
  const step = hi - lo > 60 ? 20 : hi - lo > 30 ? 10 : 5
  const trackH = ph / b.llms.length
  const parts: string[] = []
  const rows: string[][] = []
  b.llms.forEach((llm, li) => {
    parts.push(`<text class="pl-t" x="${L0 - 8}" y="${T + li * trackH + trackH / 2 + 4}" text-anchor="end">${esc(llm)}</text>`)
  })
  names.forEach((nm, ti) => {
    const x0 = L0 + ti * (panelW + gap)
    const X = (v: number) => x0 + ((v - lo) / (hi - lo)) * panelW
    parts.push(`<text class="pl-t pl-b" x="${x0}" y="${T - 22}">${nm}</text>`)
    parts.push(`<text class="pl-t pl-t-s" x="${x0}" y="${T - 9}">poster: ${['+8.2', '+0.3', '+0.4'][ti]} (41 LLMs)</text>`)
    for (const v of ticks(lo, hi, step)) {
      parts.push(`<line class="${v === 0 ? 'pl-axis' : 'pl-grid'}" x1="${X(v)}" x2="${X(v)}" y1="${T}" y2="${T + ph}"/>`)
      parts.push(`<text class="pl-t pl-t-s pl-n" x="${X(v)}" y="${T + ph + 14}" text-anchor="middle">${v}</text>`)
    }
    fits.forEach((f, li) => {
      if (!f.usable) return
      const cy = T + li * trackH + trackH / 2
      const aria = `${b.llms[li]}: ${nm}, ${f.per10[ti].toFixed(1)} quality points lost per 10 points of error, interval ${f.lo[ti].toFixed(1)} to ${f.hi[ti].toFixed(1)}`
      parts.push(
        `<g class="pl-hit" tabindex="0" role="button" data-i="err|${li}|${ti}" aria-label="${esc(aria)}">` +
          `<line class="pl-iqr" x1="${X(Math.max(lo, f.lo[ti]))}" x2="${X(Math.min(hi, f.hi[ti]))}" y1="${cy}" y2="${cy}"/>` +
          `<circle class="pl-dot" cx="${X(Math.min(hi, Math.max(lo, f.per10[ti])))}" cy="${cy}" r="4"/>${pad(X(Math.min(hi, Math.max(lo, f.per10[ti]))), cy)}</g>`,
      )
    })
  })
  parts.push(
    `<text class="pl-t pl-b" x="${L0 + (W - L0) / 2}" y="${H - 8}" text-anchor="middle">${esc(METRICS[s.metric].label)} points lost per 10 points of error · bars: 95% interval</text>`,
  )
  fits.forEach((f, li) => {
    rows.push([
      esc(b.llms[li]),
      ...[0, 1, 2].map((ti) => (f.usable ? `${f.per10[ti].toFixed(1)} (${f.lo[ti].toFixed(1)} to ${f.hi[ti].toFixed(1)})` : 'not estimable')),
    ])
  })
  const label = `Quality points lost per 10 points of substitution, deletion and insertion error for ${b.llms.length} LLMs on ${b.label}, ${METRICS[s.metric].label}.`
  return {
    svg: `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(label)}">${parts.join('')}</svg>`,
    label,
    table: tbl(`${METRICS[s.metric].label} points lost per 10 points of error, ${b.label}`, ['LLM', 'Substitution', 'Deletion', 'Insertion'], rows),
  }
}

// =============================================================== plate 6: cost against WER
function logTicks(lo: number, hi: number): number[] {
  const out: number[] = []
  for (let e = Math.floor(Math.log10(lo)); e <= Math.ceil(Math.log10(hi)); e++) {
    for (const m of [1, 2, 3, 5, 7]) {
      const v = m * 10 ** e
      if (v >= lo && v <= hi) out.push(v)
    }
  }
  return out
}

export function renderCost(study: Study, s: State): Plate {
  const b = study[s.ds]
  const sums = modelSummaries(b)
  const W = 640
  const H = 330
  if (sums.every((m) => m.usdPer1000 === null)) {
    const msg = `Cost is not drawn for ${b.label}: it ran on ${b.gpu}, and the poster prices only NVIDIA B200 hours.`
    return { svg: `<svg viewBox="0 0 ${W} 90" role="img" aria-label="${esc(msg)}"><text class="pl-t" x="16" y="48">${esc(msg)}</text></svg>`, label: msg, table: `<p class="plate-empty">${esc(msg)}</p>` }
  }
  const na = unavailable(b, s)
  const fit = na ? null : cachedFit(b, s.llm, s.metric, s.loss)
  const L = 56
  const R = 24
  const T = 14
  const B = 50
  const pw = W - L - R
  const ph = H - T - B
  const costs = sums.map((m) => m.usdPer1000!)
  const cmin = Math.min(...costs) * 0.7
  const cmax = Math.max(...costs) * 1.5
  const ymax = Math.max(10, Math.ceil(Math.max(...sums.map((m) => m.wer)) / 5) * 5 + 5)
  const X = (c: number) => L + ((Math.log(c) - Math.log(cmin)) / (Math.log(cmax) - Math.log(cmin))) * pw
  const Y = (w: number) => T + (1 - w / ymax) * ph
  const parts: string[] = []
  for (const w of ticks(0, ymax, 5)) {
    parts.push(`<line class="pl-grid" x1="${L}" x2="${L + pw}" y1="${Y(w)}" y2="${Y(w)}"/>`)
    parts.push(`<text class="pl-t pl-n" x="${L - 7}" y="${Y(w) + 4}" text-anchor="end">${w}%</text>`)
  }
  for (const c of logTicks(cmin, cmax)) {
    parts.push(`<line class="pl-grid" x1="${X(c)}" x2="${X(c)}" y1="${T}" y2="${T + ph}"/>`)
    parts.push(`<text class="pl-t pl-n" x="${X(c)}" y="${T + ph + 17}" text-anchor="middle">$${c}</text>`)
  }
  parts.push(`<text class="pl-t pl-b" x="${L + pw / 2}" y="${H - 8}" text-anchor="middle">Transcription cost per 1,000 recordings (USD, log scale, ${esc(b.gpu)} hours)</text>`)
  parts.push(`<text class="pl-t pl-b" transform="translate(12,${T + ph / 2}) rotate(-90)" text-anchor="middle">Pooled WER on ${esc(b.kind === 'real' ? 'real visits' : 'synthetic visits')} (%)</text>`)
  if (fit && fit.status === 'break') {
    const x1 = Y(Math.min(ymax, isFinite(fit.hi) ? fit.hi : ymax))
    const x2 = Y(Math.max(0, fit.lo))
    parts.push(`<rect class="pl-band" x="${L}" y="${x1}" width="${pw}" height="${Math.max(2, x2 - x1)}"/>`)
    parts.push(`<line class="pl-wstar" x1="${L}" x2="${L + pw}" y1="${Y(fit.wStar)}" y2="${Y(fit.wStar)}"/>`)
    parts.push(`<text class="pl-t pl-t-acc pl-b" x="${L + 6}" y="${Y(fit.wStar) - 6}">${esc(b.llms[s.llm])}: W* = ${f1(fit.wStar)}%</text>`)
  } else {
    parts.push(
      `<text class="pl-t pl-t-acc" x="${L + 6}" y="${T + 14}">${na ? esc(METRICS[s.metric].label) + ' not supplied' : `${esc(b.llms[s.llm])}: no W* inside the observed range, so every model counts as under W*`}</text>`,
    )
  }
  const trows: string[][] = []
  const labelled: Array<{ x: number; y: number }> = []
  ;[...sums].sort((a, c) => a.usdPer1000! - c.usdPer1000!).forEach((m) => {
    const x = X(m.usdPer1000!)
    let ly = Y(m.wer) + 4
    while (labelled.some((o) => Math.abs(o.y - ly) < 11 && x + 9 < o.x + 62 && o.x < x + 71)) ly += 11
    labelled.push({ x: x + 9, y: ly })
    const under = !fit || fit.status !== 'break' ? true : m.wer <= fit.wStar
    parts.push(
      `<g class="pl-hit" tabindex="0" role="button" data-i="model|${b.key}|${m.index}" aria-label="${esc(`${m.name}: $${m.usdPer1000!.toFixed(2)} per 1,000 recordings, pooled WER ${pct(m.wer)}, ${under ? 'under' : 'over'} W*`)}">` +
        `<circle class="pl-dot ${under ? '' : 'pl-dot-open'}" cx="${x}" cy="${Y(m.wer)}" r="5"/>${pad(x, Y(m.wer))}` +
        `<text class="pl-t pl-t-s" x="${x + 9}" y="${ly}">${esc(shortModel(m.name, b.models))}</text></g>`,
    )
    trows.push([esc(m.name), pct(m.wer), `$${m.usdPer1000!.toFixed(2)}`, `${m.gpuSeconds!.toFixed(1)} s`, under ? 'under W*' : 'over W*'])
  })
  const label = `Pooled WER against transcription cost per 1,000 recordings for ${sums.length} Whisper sizes on ${b.label}. ${fit ? describeFit(fit, s.loss) : ''}`
  return {
    svg: `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(label)}">${parts.join('')}</svg>`,
    label,
    table: tbl(`Cost and WER per speech model, ${b.label}`, ['Speech model', 'Pooled WER', 'Cost / 1,000', 'GPU time / recording', 'Against W*'], trows),
  }
}

// =============================================================== the margin inspector
function sourceLine(b: Bundle): string {
  const first = Object.keys(b.source.files)[0]
  return `<span class="sidenote-source">Source: <code>${esc(b.source.repo)}</code> @ <code>${esc(b.source.commit.slice(0, 8))}</code> (${esc(b.source.branch)}), <code>${esc(first)}</code> and siblings. SHA-256 of every file is in the bundle.</span>`
}

export function inspect(study: Study, s: State, token: string): string {
  const [kind, a, c] = token.split('|')
  const metric = METRICS[s.metric].label
  if (kind === 'bin') {
    const b = study[s.ds]
    const pts = pointsFor(b, s.llm, s.metric)
    const lo = Number(a)
    const inBin = pts.filter((p) => p.wer >= lo && p.wer < lo + BIN_WIDTH)
    const bin = binPoints(pts).find((x) => x.lo === lo)!
    const per = Object.entries(bin.byModel)
      .sort((x, y) => y[1] - x[1])
      .map(([m, n]) => `${esc(shortModel(b.models[Number(m)], b.models))} ${n}`)
      .join(', ')
    const worst = [...inBin].sort((x, y) => x.q - y.q)[0]
    return (
      `<span class="sidenote-label">WER ${lo}–${lo + BIN_WIDTH}%</span>` +
      `<strong>${bin.n}</strong> transcripts from <strong>${bin.nRec}</strong> recordings on ${esc(b.label)}. Mean ${metric} kept: <strong>${pct(bin.meanQ * 100)}</strong>, middle half ${pct(bin.p25 * 100)} to ${pct(bin.p75 * 100)}. ` +
      `By speech model: ${per}. Lowest in this bin: <code>${esc(b.recordings[worst.rec])}</code> with ${esc(b.models[worst.model])} at ${pct(worst.q * 100)} (raw ${n3(worst.raw)} against ${n3(worst.oracle)} on the human transcript).` +
      sourceLine(b)
    )
  }
  if (kind === 'cell') {
    const b = study[s.ds]
    const li = Number(a)
    const mi = Number(c)
    const m = matrixFor(b, s.metric)
    const sums = modelSummaries(b)
    if (mi < 0)
      return `<span class="sidenote-label">${esc(b.llms[li])} · human transcript</span>Mean ${metric} of the summaries this LLM wrote from the <strong>human transcript</strong>: <strong>${n3(m.human[li])}</strong> over ${b.recordings.length} recordings. Every other cell is read against this one.${sourceLine(b)}`
    const ci = m.order.indexOf(mi)
    const v = m.cells[li][ci]
    return (
      `<span class="sidenote-label">${esc(b.llms[li])} × ${esc(b.models[mi])}</span>` +
      `Mean ${metric}: <strong>${v === null ? 'n/a' : n3(v)}</strong>; the same LLM on the human transcript: ${n3(m.human[li])}${v === null ? '' : ` (ratio of means ${pct((v / m.human[li]) * 100)})`}. ` +
      `Speech model WER ${pct(sums[mi].wer)}: wrong ${pct(sums[mi].sub)}, missing ${pct(sums[mi].del)}, extra ${pct(sums[mi].ins)}.` +
      sourceLine(b)
    )
  }
  if (kind === 'llm') {
    const b = study[a as DatasetKey]
    const li = Number(c)
    const f = cachedFit(b, li, s.metric, s.loss)
    return (
      `<span class="sidenote-label">${esc(b.llms[li])} · ${esc(DATASET_SHORT[a as DatasetKey])}</span>` +
      `${esc(describeFit(f, s.loss))} Fitted on ${f.n.toLocaleString('en-US')} transcripts from ${f.nRec} recordings; the line starts at 100% and loses ${(f.slope * 100).toFixed(3)} points per WER point. Highest WER seen: ${pct(f.werMax)}.` +
      sourceLine(b)
    )
  }
  if (kind === 'model') {
    const b = study[a as DatasetKey]
    const m = modelSummaries(b)[Number(c)]
    const poster = b.key === 'primock57' && m.name === 'whisper-large-v3' ? ' The poster prices this model at $33 per 1,000 real visits.' : ''
    return (
      `<span class="sidenote-label">${esc(m.name)} · ${esc(DATASET_SHORT[a as DatasetKey])}</span>` +
      `Pooled WER <strong>${pct(m.wer)}</strong>: wrong ${pct(m.sub)}, missing ${pct(m.del)}, extra ${pct(m.ins)}. ` +
      (m.usdPer1000 !== null
        ? `GPU time ${m.gpuSeconds!.toFixed(2)} s per recording × 1,000 ÷ 3,600 × $8.99 = <strong>$${m.usdPer1000.toFixed(2)}</strong> per 1,000.${poster}`
        : `Cost not shown: ran on ${esc(b.gpu)}.`) +
      sourceLine(b)
    )
  }
  if (kind === 'err') {
    const b = study[s.ds]
    const li = Number(a)
    const ti = Number(c)
    const f = cachedErrorFit(b, li, s.metric)
    const nm = ['wrong word (substitution)', 'missing word (deletion)', 'extra word (insertion)'][ti]
    return (
      `<span class="sidenote-label">${esc(b.llms[li])} · ${nm}</span>` +
      `Per 10 points of ${nm}, ${metric} falls by <strong>${f.per10[ti].toFixed(1)}</strong> points (95% interval ${f.lo[ti].toFixed(1)} to ${f.hi[ti].toFixed(1)}). All three error rates are fitted together over ${f.nRec} recordings, resampled by recording.` +
      sourceLine(b)
    )
  }
  return ''
}

export function defaultInspector(study: Study, s: State): string {
  const b = study[s.ds]
  return `<span class="sidenote-label">Evidence inspector</span>Select any dot, bar or cell. Its source rows, counts and raw values appear here. Now showing <strong>${esc(b.label)}</strong>: ${b.recordings.length} recordings, ${b.models.length} speech models, ${b.llms.length} LLMs.${sourceLine(b)}`
}
