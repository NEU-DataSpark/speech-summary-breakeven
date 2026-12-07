# Speech-to-Summary Break-Even

Website and demo for the study **The Break-Even Point of Speech-to-Summary AI**: when does better speech recognition stop improving the summary?

The study pairs 41 LLMs with 40 speech models, from clinical visits to court hearings, and estimates the word error rate (W*) at which a summary loses 5% of its quality.

This repository hosts the site's source and content. The site is built with [Astro](https://astro.build) and published with GitHub Pages.

## License

Licensed under the Apache License 2.0. See `LICENSE` and `NOTICE`.

## Development

```bash
pnpm install
pnpm dev      # local dev server
pnpm build    # static build into dist/
```

Pushing to `main` builds and deploys the site through `.github/workflows/deploy.yml`. The site is served at https://neu-dataspark.github.io/speech-summary-breakeven/.
