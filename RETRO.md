# Retro

> Answer all five in your own words, 150–400 words each. These are about your experience, so they are not pre-written. The notes under each question are real events from this build that you can verify in the code and use as starting points.

## 1. The hardest bug you hit, and how you found it

_Your answer._

Starting points from the build:
- A test for "already-efficient setup" failed because the engine recommended switching GPT-6 Luna to Ministral 3 to save $0.16 a month. Fix: a switch must save at least 10% **and** $10 a month (`MIN_SWITCH_USD`).
- A test assumed DeepSeek would stay recommended with 100% batchable traffic; the engine correctly preferred a model with a batch discount. The test was wrong, not the engine.

## 2. A decision you reversed during the week, and what changed your mind

_Your answer._

## 3. How your intake prompt evolved

_Show one input that broke an early version and how you fixed it._

Starting point: "a nightly job that tags 200k tickets" is ambiguous (200k a month, or 200k every night?). The current prompt reads it as a monthly total and says so in `notes`. Try inputs of your own and record what breaks.

## 4. How you used AI coding tools

_Which ones, for what, what you didn't trust them with, and one time they were wrong and you caught it._

Be accurate here: the first version of this codebase was generated with Lovable (an AI coding agent) in one session on Day 1. The brief says a one-shot codebase tells reviewers nothing about you, so what you change, verify and decide over the following days is what this answer should be about. Things worth checking yourself rather than trusting: every price against its official page, and every "Judgment" row in `MODEL_TIERS.md`.

## 5. Self-rating, 1 to 10, with one sentence each

- **Discipline:**
- **Code quality:**
- **Design sense:**
- **Problem-solving:**
- **Product thinking:**
