<!-- SEED: established with the user before implementation; re-run $impeccable document once there's code to capture the actual tokens and components. -->
---
name: Speech-to-Summary Break-Even
description: A research monograph on the web, where every claim sits beside its evidence in the margin.
---

# Design System: Speech-to-Summary Break-Even

## Overview

**Creative North Star: "The Annotated Monograph"**

The site reads like a scholarly book set for the screen: a generous reading column with a live margin beside it. The column carries the argument (what was measured, on which data, at which W\*). The margin carries the apparatus: the source of each figure, its uncertainty, its status, and the definition a reader may need. A reader can follow the argument without the margin, and can check any claim without leaving the page.

The world owns the frame and serves the column. The frame is the running head, the contents, the ground, the title and section openers, and the way figures, tables and sidenotes are set. There the palette, type and signature move commit fully. The reading column itself stays calm: a reading face, real contrast, a real measure, nothing performing behind the text. Interaction exists so a reader can verify and explore (filter, compare, trace a figure to its source), never as decoration.

The direction was chosen from a dealt hand over the assigned Break-Even Timetable, the Provenance Ribbon and Terminal Wayfinding alternates, and the standard academic project page. It is the most familiar of the options. That is accepted on purpose: researchers and reviewers identify with it at once, so the distinctiveness has to come from craft and from the margin system, not from a costume.

**Key Characteristics:**
- Cream book stock, near-black ink, one restrained accent used for evidence marks and the W\* threshold, never for decoration.
- Old-style reading serif for running text; a plain sans or tabular face for figures, labels and table numerals.
- A wide reading column with sidenotes in a right margin; on narrow screens the sidenote folds inline directly under its anchor.
- Small multiples inline: the same chart form repeated across LLMs or domains, so comparison is by position.
- Status and uncertainty are always stated in words and a mark, never by colour alone.

## Colors

A restrained, paper-and-ink palette: warm off-white ground, near-black text, one muted accent, one faint rule colour. Colour does real jobs only: marking the evidence anchor, the W\* threshold line, and links.

The direction was shown to the user as these chips, which are the intended roles, not resolved tokens. Resolve exact values during the first build against the contrast target.

- **Book stock** (direction chip `#fffff8`): page ground. [to be resolved during implementation]
- **Ink** (direction chip `#111111`): running text and rules. [to be resolved during implementation]
- **Oxblood evidence mark** (direction chip `#8a2a2a`): the single accent for the sidenote anchor, the W\* line and links. [to be resolved during implementation]
- **Faint rule** (direction chip `#d9d6c8`): hairlines, table rules, margin dividers. [to be resolved during implementation]

### Named Rules
**The One Mark Rule.** The accent colour marks evidence and the threshold only. If it appears on a decoration, it has been spent.
**The Words Before Hue Rule.** No status, series or threshold is carried by colour alone; each has a label, and a figure has a mark or pattern that survives greyscale.

## Typography

**Display Font:** [to be resolved during implementation]
**Body Font:** old-style or transitional reading serif [to be resolved during implementation; must not be one of the defaults new-work lists as training-data reflexes]
**Label/Mono Font:** plain sans with tabular numerals for tables and figure labels [to be resolved during implementation]

**Character:** A book face for the argument and a quiet, exact sans for the numbers, so a reader feels the difference between prose and evidence before reading either.

### Hierarchy
- **Display / Headline / Title:** [to be resolved during implementation] Section openers read as chapter heads; one title per page.
- **Body:** reading serif near 16–18px at a measure of about 60–75ch, with generous leading.
- **Sidenote:** smaller than body, same family, set in the margin beside its anchor.
- **Label:** small sans for figure captions, table headers and status words.

### Named Rules
**The Numerals Rule.** Every number in a table or figure uses tabular figures so columns align and values compare by eye.

## Layout

A two-part spread: a reading column and a margin, under a running head that carries the contents and where the reader stands. The column holds prose, figures and tables at a book measure. The margin holds sidenotes, sources and definitions, each pinned to its anchor. A narrow screen drops the margin: sidenotes collapse to an inline note under the anchor and the running head becomes a compact contents. Section headings are real headings, with previous and next at the foot of each part. Exact widths and breakpoints are [to be resolved during implementation].

## Elevation & Depth

Flat, like printed paper. Depth is conveyed by hairline rules, spacing and the margin, not by shadow. The only state-driven lift is a focus or hover emphasis on a margin anchor and its note together.

### Named Rules
**The Flat Page Rule.** Surfaces are flat at rest. No cards-with-shadows, no floating panels over the column.

## Shapes

Square, ruled and typographic. Corners are not rounded as a decorative gesture; forms come from rules, brackets and the grid of the page. Figures sit directly on the page with a caption and a source line, not inside framed boxes. Exact radii and rule weights are [to be resolved during implementation].

## Do's and Don'ts

Durable guardrails from the chosen world and the confirmed product commitments in `PRODUCT.md`.

### Do:
- **Do** put the source, uncertainty and status of every figure in its margin note, with a leader to the place it comes from (poster, data file, or an honest "not yet supplied").
- **Do** compare by repetition: use small multiples with identical axes so the eye does the work.
- **Do** keep a text or table equivalent beside every chart, and label any sample or placeholder data as such where a visitor could mistake it for real.
- **Do** keep the reading column free of animation and ornament.

### Don't:
- **Don't** let the margin system turn into decoration or cards; if a sidenote carries no evidence, remove it.
- **Don't** carry meaning by colour alone.
- **Don't** invent values, links, citations or peer-review claims to complete a figure; show "coming soon" instead.
- **Don't** push world material into the reading column: no textured text backgrounds, no display type in running prose.
