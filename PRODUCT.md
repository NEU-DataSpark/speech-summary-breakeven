# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

Primary: researchers and reviewers (ASR/NLP researchers, conference reviewers, funders). They arrive to judge whether the study is rigorous, so the job is to inspect the method, definitions, data and results, and to cite or reproduce the work.

Secondary: practitioners choosing a speech model plus LLM for a real workflow (the poster's example is an AI scribe for a clinic). Their job is to read the Use Case and find the cheapest good-enough system. They can trust it only because the researchers' evidence is open to inspection.

## Product Purpose

Public website and demo for the study **The Break-Even Point of Speech-to-Summary AI**. It asks: when does better speech recognition stop improving the summary? It exists to present the study's step-by-step process, data and team so readers can see how the conclusions were reached, and to let them explore the results themselves instead of reading a static poster. Success: a reader can follow how to read the evidence (what was measured, on which data, at which W*), verify it, and reach a cite-ready or decision-ready conclusion without guessing.

## Positioning

The site is built around **W\***: the word error rate (WER) at which a summary loses 5% of its quality, defined as Q(W\*) = 0.95 × Q(human transcript). W\* is estimated per LLM and per domain, then linked to transcription cost to find the cheapest good-enough system. The poster's framing is the pairing at scale (41 LLMs × 40 speech models), not a single-model leaderboard.

## Operating Context

- A reader meets the site as the public face of an academic study, likely alongside the poster (`public/poster/break-even-poster.pdf`), a paper, or a talk.
- The study pipeline (from the poster): per recording there is audio, a human transcript and a reference summary. Stage 1: 40 speech models transcribe the audio (outputs WER, a meaning check, GPU time). Stage 2: 41 LLMs summarize every transcript, including the human one. Stage 3: compute break-even W\* per LLM and domain, then pick the cheapest good-enough system. Audio LLMs (9 models) skip Stage 1 and write the summary directly from audio.
- Quality is graded two ways: "Is it true?" (MiniCheck-7B checks each summary sentence against the human transcript) and "Is it complete?" (gpt-oss-120b lists the reference summary's key facts; MiniCheck finds which survive).
- Hypotheses on the poster: H1 no cliff in quality as WER rises; H2 scale (bigger LLMs have higher W\*); H3 domain (whether W\* is crossed depends on the speech); H4 error type (swapped words hurt more than dropped words).
- Hosting: GitHub Pages at https://neu-dataspark.github.io/speech-summary-breakeven/, deployed from `main` by `.github/workflows/deploy.yml`.

## Capabilities and Constraints

- Stack is existing: Astro static site (`astro` ^7), pnpm, no backend. Any interactivity must run client-side from data bundled with the site.
- English only.
- Every number, chart value, and claim shown must trace to the poster or to a data file the team supplies. Nothing may be estimated or invented to make a chart look complete.
- The team will make data and code public and link them; the URLs are not yet supplied. Until they are, show a clearly marked "coming soon" rather than a made-up link.
- Current implementation is a placeholder (`src/pages/index.astro`: title, tagline, "Site under construction"), so there is no visual system to preserve.
- Open product decisions (not confirmed by the team, so the site must not assert them):
  - Publication/peer-review status of the study. The site must not imply peer review.
  - Whether to display per-domain status (the poster labels Clinical real/synthetic as "results", Court hearings as "Stage 1 pilot", TED talks and Meetings as "in progress"). If shown, copy the poster's labels exactly.
  - Citation format, DOI or preprint link, and the dataset license.

## Brand Commitments

- Project name: "Speech-to-Summary Break-Even"; study title: "The Break-Even Point of Speech-to-Summary AI".
- Owner: NEU-DataSpark, Northeastern University (per `NOTICE`).
- Code and site content are Apache License 2.0 (`LICENSE`, `NOTICE`).
- The brief's binding intent: it is an outward-facing academic site. It must stay academically rigorous, while using the step-by-step process, data and team introduction to draw readers in, and adding interactivity and better data presentation so readers can easily understand how to read the evidence.

## Evidence on Hand

- `public/poster/break-even-poster.pdf` (1.2 MB). Headline figures it states: 1,649 LLM–speech systems; 41 LLMs (0.5B–72B, 13 families); 40 speech models (13 families); 9 audio LLMs; ~850 GPU-hours on NVIDIA B200s. Datasets: PriMock57 (57 real clinical visits), BeTraC dev (400 synthetic clinical), SCOTUS (20 hearings, pilot), SLUE-TED, AMI.
- Worked example on the poster (Gemma 4 E2B on real visits): W\* = 12% WER, 95% interval 9–16%; 13 of 40 speech models qualify on real voices. Cost per 1,000 real visits: Parakeet CTC 0.6B $1.02 (94.5% projected quality kept), Whisper large-v3 $33 (96.5%), Qwen3-ASR 1.7B $38 (95.9%). These come from a poster, not a raw data file, and must be cited as such until the raw data is supplied.
- Team (from the poster): Ladityarsa Ilyankusuma, Billy Saputra, Vinatha Viswanathan, Kun Yu. Advisor: Ruidong Ma. Roles, affiliations beyond Northeastern, photos and links are not on hand.
- Not on hand, and must not be fabricated: raw result data files, a paper or preprint, code/dataset URLs, team photos or bios, testimonials, partner or customer names, and any numbers not on the poster.

## Product Principles

1. **Show the work, not just the verdict.** The route from recording to W\* (definitions, stages, grading) is part of the content, not a footnote.
2. **Evidence before persuasion.** Claims earn trust through traceable data, stated uncertainty (for example intervals) and an honest status for each result. A weaker, true claim beats a stronger one without support.
3. **Interaction serves comprehension.** Interactivity exists so a reader can verify and explore (filter, compare, trace a figure to its source), never as decoration.
4. **The team is part of the evidence.** People and process credit make the study findable, accountable and citable.
5. **Researchers first, practitioners welcome.** Rigor sets the default; the practical takeaway is reachable without diluting the method.

## Accessibility & Inclusion

No product-specific standard has been confirmed. Because the site is public and data-heavy, charts need non-visual equivalents (readable data and text alternatives), and no meaning may rely on color alone. Treat WCAG 2.2 AA as a working target until the team states otherwise.
