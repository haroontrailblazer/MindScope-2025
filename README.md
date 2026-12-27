# MindScope

A private two-week check-in for mood and worry. It asks the PHQ-9 (depression) and GAD-7 (anxiety) questions one at a time while dawn breaks over a lake, then gives you scores a doctor will recognise along with a few next steps.

It also has a small machine learning model, trained on 12,031 real people, that estimates how common symptoms of depression are among adults with days like yours: their sleep, work, money and health. Open `#model` to change the answers and watch it think.

It is a TypeScript app that runs entirely in the browser. There is no server, account, tracking or storage.

![MindScope home screen](assets/og-image.png)

> **MindScope is an educational project. It is not a medical device or a diagnosis.**
> If you are in crisis: India, call **14416** (Tele-MANAS, 24 hours) or **112**. US, call or text **988**. UK, call **116 123**. Elsewhere, see [findahelpline.com](https://findahelpline.com).

## Run it

Needs Node 22 or later.

```bash
npm install
npm run dev      # start locally
npm test         # scoring, safety and model tests
npm run build    # type-check and build to dist/
npm run data     # download the survey files and rebuild Data/nhanes.csv
npm run train    # retrain and retest the model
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

The overall level (Low, Moderate, High) is the **more cautious** of two checks:

1. **Average of both scores.** Under 5 is Low, under 12 is Moderate, otherwise High.
2. **Higher single score.** 10 or more is at least Moderate, 15 or more is High. Averaging alone can hide one severe scale behind a calm one.

**Any answer above "Not at all" to PHQ-9 question 9 (thoughts of death or self-harm) always puts crisis support first**, during the check-in and in the result. Tests cover this.

The model has no say in the level, and its estimate is left out when the answers call for support.

The combined level is this project's own rule, not a clinically validated measure. The two questionnaires are validated separately.

## The model

**Question:** of 100 adults with days like these, how many would score 10 or more on the PHQ-9, the usual cut-off for moderate symptoms of depression?

**Data:** [NHANES](https://wwwn.cdc.gov/nchs/nhanes/), the public health survey run by the US CDC. `npm run data` downloads the original files and keeps adults aged 20 and over with a complete PHQ-9 and all ten answers. The rows carry no names or survey IDs. Please use them for statistics only, as the CDC asks.

**Inputs:** age, sex, sleep, bedtime, exercise, smoking, work, relationship, money for food and general health. It never sees a questionnaire answer or score.

**Method:** a penalised logistic regression written from scratch in TypeScript (`scripts/fit.ts`), with survey weights. The model is a sum of ten numbers, so the reasons shown in the app are exact, not approximations.

| | |
|---|---|
| Trained on | 7,286 people surveyed 2017 to 2020 |
| Tested on | 4,745 different people surveyed 2021 to 2023 |
| **AUC on the later people** | **0.785** (95% interval 0.765 to 0.804; guessing is 0.5) |
| Symptomatic people found in the top-rated fifth | 54% |

The same split with scikit-learn gave 0.786 for gradient boosting, 0.779 for plain logistic regression and 0.778 for a random forest, so the simple model gives nothing up.

Do the numbers come true? People from 2021 to 2023 in five equal groups, each scored by a model that never saw them:

| | Lowest | Second | Middle | Fourth | Highest |
|---|---|---|---|---|---|
| Predicted | 2.9% | 5.1% | 8.1% | 13.4% | 31.9% |
| Actual | 2.0% | 5.2% | 7.1% | 12.8% | 34.6% |

The app's model is then refitted on both waves and matched to the 2021 to 2023 rate.

**Limits**

- It finds patterns, not causes, and it describes groups, not a person.
- It misses almost half of symptomatic people at the top-fifth cut, so it is no use as a screening test. The questionnaires do that job.
- It underestimates people in their twenties (15% predicted, 19% actual). It works about equally well for women (0.78) and men (0.80).
- Over 50% it overshot (60% predicted, 50% actual, only 102 people), so the app shows nothing higher than 50.
- Everyone in the data lives in the United States.
- The survey sorts people into the four food groups with ten questions. The app asks one question, worded after those groups, so that answer is an approximation.
- Alternatives were compared on the later wave while the inputs were being chosen, so treat 0.785 as slightly optimistic.

**Why the data changed.** The first version used the synthetic *Global Mental Health Dataset 2025*. Its lifestyle columns are unrelated to its scores: every model tried did no better than always guessing the commonest level. That file and its notebook are still in `Data/` for reference.

## The scene

The lake is one fragment shader drawn live in the browser. Its time of day follows your progress through the questions, not your answers, so it never passes judgement. It runs at 30 frames a second, lowers its resolution on slower devices, pauses off screen, holds still when reduced motion is on, and falls back to a still image without WebGL.

## Project layout

```text
src/lib/          questions, scoring, model, guidance, helplines, tests
src/components/   Home, CheckIn, Results, ModelPage, Support, Scene
src/lib/shader.ts the lake: a WebGL scene driven by check-in progress
scripts/          prepare-data.ts, fit.ts, train.ts
Data/             nhanes.csv, plus the original dataset and notebook
```

Helpline details live in `src/lib/support.ts`. Check them against each service's own website before every release.

## License

See [LICENSE](./LICENSE). Built by [Haroon K M](https://haroon.pro).
