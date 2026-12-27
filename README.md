# MindScope

A private two-week check-in for mood and worry. It asks the PHQ-9 (depression) and GAD-7 (anxiety) questions one at a time while dawn breaks over a lake, then gives you scores a doctor will recognise along with a few next steps.

It is a TypeScript app that runs entirely in the browser. There is no server, account, tracking or storage.

![MindScope home screen](assets/og-image.png)

> **MindScope is an educational project. It is not a medical device or a diagnosis.**
> If you are in crisis: India, call **14416** (Tele-MANAS, 24 hours) or **112**. US, call or text **988**. UK, call **116 123**. Elsewhere, see [findahelpline.com](https://findahelpline.com).

## Run it

Needs Node 22 or later.

```bash
npm install
npm run dev      # start locally
npm test         # scoring and safety tests
npm run build    # type-check and build to dist/
npm run train    # retrain the model from the dataset
```

With Docker (also works as a Render Docker service):

```bash
docker build -t mindscope .
docker run -p 8501:8501 mindscope
```

`dist/` is a plain static site, so any static host works. The Docker image also sends a content security policy that stops the page from making network requests.

## How a result is decided

Each answer scores 0 to 3. The totals use the published cut-offs:

| Scale | Minimal | Mild | Moderate | Moderately severe | Severe |
|---|---|---|---|---|---|
| PHQ-9 (0–27) | 0–4 | 5–9 | 10–14 | 15–19 | 20–27 |
| GAD-7 (0–21) | 0–4 | 5–9 | 10–14 | – | 15–21 |

The overall level (Low, Moderate, High) is the **most cautious** of three checks:

1. **Average of both scores.** Under 5 is Low, under 12 is Moderate, otherwise High.
2. **Higher single score.** 10 or more is at least Moderate, 15 or more is High. Averaging alone can hide one severe scale behind a calm one.
3. **The trained model.** It can raise the level but never lower it.

**Any answer above "Not at all" to PHQ-9 question 9 (thoughts of death or self-harm) always puts crisis support first**, during the check-in and in the result. Tests cover this.

The combined level is this project's own rule, not a clinically validated measure. The two questionnaires are validated separately.

## About the model

`scripts/train.ts` trains a logistic regression on the synthetic *Global Mental Health Dataset 2025* (2,500 rows, 80/20 split) and writes `src/lib/model.json`.

It scores 100% on the 500 held-out rows, against 50.6% for always guessing the commonest level. **That is not evidence of clinical accuracy.** The dataset has no risk label, so the label is computed from the two scores, and the model is given those same scores. It is relearning a known formula. The project shows a full training and inference pipeline, not a medical finding.

## The scene

The lake is one fragment shader drawn live in the browser. Its time of day follows your progress through the questions, not your answers, so it never passes judgement. It runs at 30 frames a second, lowers its resolution on slower devices, pauses off screen, holds still when reduced motion is on, and falls back to a still image without WebGL.

## Project layout

```text
src/lib/          questions, scoring, model, guidance, helplines, tests
src/components/   Home, CheckIn, Results, Support, Scene
src/lib/shader.ts the lake: a WebGL scene driven by check-in progress
scripts/train.ts  model training
Data/             dataset and the original exploratory notebook
```

Helpline details live in `src/lib/support.ts`. Check them against each service's own website before every release.

## License

See [LICENSE](./LICENSE). Built by [Haroon K M](https://haroon.pro).
