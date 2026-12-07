export interface HeadlineMetric {
  value: string;
  label: string;
  detail: string;
}

export interface PipelineStage {
  stage: string;
  title: string;
  summary: string;
  outputs: string;
}

export interface DatasetRow {
  domain: string;
  dataset: string;
  status: 'results' | 'Stage 1 pilot' | 'in progress';
  werSpread: string;
  passRate: string;
}

export interface HypothesisFinding {
  code: string;
  verdict: string;
  title: string;
  finding: string;
  evidence: string;
}

export interface ClinicSystem {
  id: string;
  name: string;
  tag: string;
  costPer1000: number;
  costLabel: string;
  qualityKept: number;
  qualityLabel: string;
  werNote: string;
  withinWStar: boolean;
}

export interface ArchiveSlot {
  id: string;
  title: string;
  kind: string;
  status: 'available' | 'coming soon';
  href?: string;
  description: string;
}

export const STUDY_META = {
  shortName: 'Speech-to-Summary Break-Even',
  title: 'The Break-Even Point of Speech-to-Summary AI',
  question:
    'When does better speech recognition stop improving the summary? 41 LLMs × 40 speech models, from clinical visits to court hearings.',
  preliminaryDate: '30 Nov 2026',
  institution: 'Northeastern University',
  computeResource: 'Massachusetts AI Compute Resource (AICR), NVIDIA B200 GPUs',
  modelPolicy: 'Open-weight models only, no cloud APIs',
  b200Rate: '$8.99 per B200 hour',
  equation: 'Q(W*) = 0.95 × Q(human transcript)',
  gradedProgress: '777 of 1,640 clinical systems plus all 9 audio LLMs (406,647 graded summaries)',
  projectionValidation:
    'On 1,301 systems graded after the fit, projected scores were off by 0.009–0.016 on average (r ≥ 0.97).',
  posterPath: '/poster/break-even-poster.pdf',
};

export const HEADLINE_METRICS: HeadlineMetric[] = [
  {
    value: '41',
    label: 'LLMs',
    detail: '0.5B–72B parameters, 13 model families',
  },
  {
    value: '40',
    label: 'Speech models',
    detail: '13 ASR families across open weights',
  },
  {
    value: '1,649',
    label: 'Evaluated systems',
    detail: '41 × 40 cascaded pairs plus 9 audio LLMs',
  },
  {
    value: '~850',
    label: 'B200 GPU-hours',
    detail: 'Costed at $8.99 per NVIDIA B200 hour',
  },
];

export const PIPELINE_STAGES: PipelineStage[] = [
  {
    stage: 'Stage 0',
    title: 'Data',
    summary: 'Per recording: source audio, a human transcript, and a reference summary.',
    outputs: 'Oracle baseline inputs',
  },
  {
    stage: 'Stage 1',
    title: 'Speech to text',
    summary: '40 speech models transcribe the audio. 9 audio LLMs bypass this stage and summarize audio directly.',
    outputs: 'WER (wrong, missing, extra words), meaning check, GPU time',
  },
  {
    stage: 'Stage 2',
    title: 'Summary & grading',
    summary:
      '41 LLMs summarize every transcript and the human transcript. Graded for truthfulness (MiniCheck-7B vs. human transcript) and completeness (gpt-oss-120b key facts + MiniCheck), with gpt-oss-120b as a second AI judge.',
    outputs: 'Fact-check, key facts, AI judge, GPU time',
  },
  {
    stage: 'Stage 3',
    title: 'Combine & choose',
    summary:
      'Damage equals human-transcript score minus speech-model score. Fit W* per LLM and domain on 7 anchor transcripts (Whisper’s 6 sizes + Parakeet TDT) until all 40 finish, then pick the cheapest system under W*.',
    outputs: 'Break-even W* & cheapest good-enough pairing',
  },
];

export const DATASETS_DOMAINS: DatasetRow[] = [
  {
    domain: 'Clinical visits, real voices',
    dataset: 'PriMock57, 57 visits (Babylon Health, 2022)',
    status: 'results',
    werSpread: '9–26% WER',
    passRate: '36 of 40 pass typical W*',
  },
  {
    domain: 'Clinical visits, synthetic',
    dataset: 'BeTraC dev, 400',
    status: 'results',
    werSpread: '2–12% WER',
    passRate: '3 of 40 pass typical W*',
  },
  {
    domain: 'Court hearings',
    dataset: 'SCOTUS, 20 (pilot)',
    status: 'Stage 1 pilot',
    werSpread: '6–12% WER (Whisper only)',
    passRate: 'Stages 2–3 next',
  },
  {
    domain: 'TED talks',
    dataset: 'SLUE-TED',
    status: 'in progress',
    werSpread: 'Pending pipeline run',
    passRate: 'In progress',
  },
  {
    domain: 'Meetings',
    dataset: 'AMI',
    status: 'in progress',
    werSpread: 'Pending pipeline run',
    passRate: 'In progress',
  },
];

export const HYPOTHESES: HypothesisFinding[] = [
  {
    code: 'H1',
    verdict: 'REFINED',
    title: 'No flat cliff: quality slides from the first error',
    finding:
      'For 39 of 41 LLMs, summary quality declines gradually from the very first transcription error rather than holding flat until a cliff. W* marks the 5% quality loss threshold.',
    evidence: 'Median W* = 10.8% WER (fact-check); 9.0% for key facts.',
  },
  {
    code: 'H2',
    verdict: 'YES',
    title: 'Bigger LLMs absorb more transcription error',
    finding:
      'Break-even W* rises substantially with LLM parameter count, spanning from roughly 3% on small models to over 20% on larger models.',
    evidence: 'Qwen2.5 0.5B breaks at 2.8% WER; half of tested LLMs above 20B hold to 14–22% WER.',
  },
  {
    code: 'H3',
    verdict: 'YES',
    title: 'The speech domain decides whether W* is crossed',
    finding:
      'LLMs tolerate nearly identical error across both clinical datasets (W* ≈ 11%), yet real clinical voices push 36 of 40 speech models past W* while synthetic speech stays mostly safe.',
    evidence: 'Real visits: 9–26% WER (36/40 over W*) vs. synthetic: 2–12% WER (3/40 over W*).',
  },
  {
    code: 'H4',
    verdict: 'YES',
    title: 'Swapped words cause the damage, so WER misleads',
    finding:
      'Word substitutions drive nearly all summary degradation, yet standard WER weights substitutions, deletions, and insertions equally.',
    evidence:
      'Per 10 points of error: +8.2 pts lost for wrong word (substitution), +0.3 for missing word (deletion), +0.4 for extra word (insertion). True for 40 of 41 LLMs.',
  },
];

export const CLINIC_USE_CASE = {
  llm: 'Gemma 4 E2B',
  llmFactCheck: '0.91',
  llmCostPer1000: '$2.46',
  llmExplainVariance: '93–98%',
  wStarPercent: 12,
  wStarInterval: '9–16%',
  qualifyingSpeechModels: '13 of 40',
  audioLlmNote: 'Qwen3-Omni 30B-A3B already beats its text twin at a third of the cost.',
  takeaway: 'Choose the LLM for quality first, then pick the cheapest speech model under its W* for your audio. Under W*, paying 33× more buys 2 points of quality.',
};

export const CLINIC_SYSTEMS: ClinicSystem[] = [
  {
    id: 'parakeet-ctc-0.6b',
    name: 'Parakeet CTC 0.6B',
    tag: 'PICK · cheapest under W*',
    costPer1000: 1.02,
    costLabel: '$1.02',
    qualityKept: 94.5,
    qualityLabel: '94.5% (projected)',
    werNote: 'Within Gemma 4 E2B W* = 12% zone',
    withinWStar: true,
  },
  {
    id: 'whisper-large-v3',
    name: 'Whisper large-v3',
    tag: 'Common default',
    costPer1000: 33.0,
    costLabel: '$33.00',
    qualityKept: 96.5,
    qualityLabel: '96.5%',
    werNote: '32.4× the transcription cost of Parakeet CTC 0.6B',
    withinWStar: true,
  },
  {
    id: 'qwen3-asr-1.7b',
    name: 'Qwen3-ASR 1.7B',
    tag: 'Most accurate ASR',
    costPer1000: 38.0,
    costLabel: '$38.00',
    qualityKept: 95.9,
    qualityLabel: '95.9%',
    werNote: '37.3× the transcription cost of Parakeet CTC 0.6B',
    withinWStar: true,
  },
];

export const ERROR_DAMAGE_RATES = [
  {
    id: 'substitution',
    label: 'Wrong word (substitution)',
    lossPer10Pts: 8.2,
    description: 'Replaces an observed clinical or domain term with a plausible but false word.',
  },
  {
    id: 'deletion',
    label: 'Missing word (deletion)',
    lossPer10Pts: 0.3,
    description: 'Drops tokens; LLMs frequently reconstruct omitted grammatical context.',
  },
  {
    id: 'insertion',
    label: 'Extra word (insertion)',
    lossPer10Pts: 0.4,
    description: 'Adds spurious filler or repetition with minimal impact on key facts.',
  },
];

export const FUTURE_ARCHIVE: ArchiveSlot[] = [
  {
    id: 'poster-pdf',
    title: 'Research Poster (30 Nov 2026)',
    kind: 'PDF Artifact · 1.2 MB',
    status: 'available',
    href: '/poster/break-even-poster.pdf',
    description: 'Full four-panel poster presenting the preliminary clinical results, W* methodology, and clinic AI scribe case study.',
  },
  {
    id: 'paper-preprint',
    title: 'Full Paper & Preprint',
    kind: 'Manuscript & BibTeX',
    status: 'coming soon',
    description: 'Complete experimental write-up, formal W* regression details, and cite-ready bibliography once released.',
  },
  {
    id: 'matrix-explorer',
    title: 'Interactive 41 × 40 Matrix Explorer',
    kind: 'Live Data Table & Traces',
    status: 'coming soon',
    description: 'Filterable results across all 1,649 systems and remaining clinical, SCOTUS, SLUE-TED, and AMI runs.',
  },
  {
    id: 'code-data',
    title: 'Open Pipeline Code & Result Bundle',
    kind: 'Repository & Dataset',
    status: 'coming soon',
    description: 'Reproducible evaluation scripts, model manifests, and graded summary artifacts under Apache-2.0.',
  },
];
