---
name: niche-adapter
description: Ask the user's niche and offer once, then map the kit's top, middle and bottom funnel formats onto that niche and write a slate of ideas - 10 top-of-funnel ideas (absurd what-ifs, niche paradoxes, info shocks, each with the true comparison it needs), 5 middle, 3 bottom - each tested for "not too niche" and each given a different style from styles/. Use when the user names a niche, business or offer and wants video ideas, a content plan, "what should I make", or says "adapt this to my niche".
---

# niche-adapter

Turn "I run a ___" into a slate of ideas that can be scripted, each with the true comparison it needs and a different look. Read `docs/FUNNEL.md` (definitions, five worked niches, idea tests), `docs/HOOKS-AND-STORY.md` (paradox rules) and `docs/TASTE.md` first. Do not skip them: the tests below come from there.

## 1. Ask once

Ask these in **one message** and wait. Do not ask anything else unless an answer is unusable.

1. **Your niche** in a few words (what you make or sell, and for whom).
2. **Your offer** in one line: what a viewer can do next (book, buy, call, sign up).
3. **Your middle audience**: who are the people already in your niche (customers, peers, patients, agents)?
4. **Anything off limits** (topics, claims, regulated areas such as medicine, finance, law).

Then do not ask again. Write what you understood back in two lines and continue.

If the niche is regulated (health, money, law, children), say that the middle and bottom stages need extra sourcing and no advice, and proceed.

## 2. Map the funnel to this niche

Fill in this card first and keep it at the top of the output.

| Item | Value |
|---|---|
| Niche prop (the everyday object people in this niche know) | e.g. a car, a plate, a bicep, a house, a dashboard |
| The offer's idea in one phrase (**never named in top films**) | e.g. "small steady upgrades stack" |
| Stage one rule: what the top film may carry | the idea, not the brand |
| Middle audience | from question 3 |
| Bottom proof you can legitimately show | real screens, real results **with written permission**, or nothing yet |

## 3. Generate the slate

Write into `projects/<niche>/IDEAS.md` (create the folder; never edit `styles/`).

### 3.1 Ten top ideas (reach, never sells)
Mix: **4 absurd what-ifs**, **3 niche paradoxes**, **3 info shocks**. For each one give:

| Field | What to write |
|---|---|
| # and working title | |
| Type | absurd what-if / niche paradox / info shock |
| **Hook** | one plain sentence naming the impossible rule (or the true shock) and the stake, with a tiny start. Built with the layers in `docs/HOOKS-AND-STORY.md` |
| **The rule** | an exact formula (1% eight times a second, doubles per share, one new part a day) or, for an info shock, the claim in one line |
| **True comparison it needs** | what to look up for every milestone (4 to 6 of them), from small and silly to enormous: a thing the viewer knows, with a value to source and the primary source to try first. **Never write the value as fact** until you have fetched the source. Show the arithmetic if you computed anything |
| The quiet lesson | what it teaches that matches the offer, without naming the offer |
| Not-too-niche test | pass or fail on the three questions below, with one line each |
| **Style** | one of `styles/`, with a reason, per section 4 |
| Risk | the claim most likely to be wrong or the part that could read as a skit or as bland |

Ways to build absurd what-ifs and niche paradoxes (pick a different one for each idea):
- **Compounding:** the niche prop grows 1% per step, many steps per second (1.01^(8 x seconds)).
- **Doubling:** a second thing doubles every step; look for the step where it passes a real number (world population, a country's area).
- **Substitution:** one part replaced per day: after how many years is it a different object? The parts count is a real, sourceable number.
- **Scale swap:** the same object at the price, size or speed of a very different place.
- **Fairness flip:** every X must tell the truth / everyone gets one.
- **Niche paradox:** apply the idea to the prop itself ("what if your house were upgraded every day?", "what if your car got one new part a day?").
- **Info shock:** a true fact that sounds false about the prop, its price, its history *as a modern surprise* (never a history lesson), its geometry (e.g. area of two small things against one big one).

### 3.2 Five middle ideas (teach, prove, name the brand once)
Formats: mistakes and the fix; two versions of the same thing and which one gets sent; a how-to in three steps; a data explainer with one sourced hero number. Each: hook (problem plus number, no unsourced timeframe), the three steps shown being done, the **one sourced fact** (platform page, named study, official guideline: URL and date), the soft brand line, the style.

### 3.3 Three bottom ideas (clean, on brand, the offer)
No narrator. Each: the pain as a question, the real product or process on screen, the proof you are allowed to show (permission and source), one call to action, the style. If the user has no real results yet, say so and propose process films only.

## 4. Pick a style per idea (no two share a look)

1. List `styles/*/STYLE.md` and read each one's **When to use** line. Do not trust the table below over the folder: it may have more or fewer styles than this list.
2. Assign by **fit first**, then by variety.
3. **Within one list (top, middle, bottom) no two ideas share a style.** Across lists a style may repeat, but never on consecutive posts.
4. If there are fewer styles than ideas in a list, say so, assign the best fits, and mark the rest "needs a new style: [palette, type, camera]" or "defer".
5. Match style to subject: a social post is digital, so it gets digital or UI looks; physical things can use clay, collage or cartoon.

Fit guide (check the folder for the current list):

| Style | Best for | Needs |
|---|---|---|
| paper-collage | an info shock with real photos for every beat | CC0 or public-domain photos |
| flat-2d-globe | scale and geography thought experiments | map data |
| hand-drawn-2d | a what-if with characters and faces | characters |
| clay-3d | runaway growth, "tiny thing gets huge" | a GPU, slow render |
| anime-90s | an emotional or comic story with one lead | a lead character |
| swiss-poster | an offer and its catches; rules, numbers, conditions | clear conditions |
| cartoon-3d-world | crowds, escalation, "a million of X" | a GPU, instanced crowds |
| retro-web-desktop | an internet-era story; auctions, forms, pop-ups | a dated web gag |
| newsroom-explainer | "3 mistakes and the fix" (middle) | sourced claims |
| kinetic-type-phone | a how-to with phone UI and a beat (middle) | a song grid, or narration |
| product-film | the offer from real screens (bottom) | real captures |

## 5. The tests (run every idea through them)

**Viral bar**
1. Would someone who has never heard of the niche finish it?
2. Is the hook one plain sentence naming the rule and the stake?
3. Is there a **true comparison at every milestone**, the last the biggest laugh?
4. Is it a story, a paradox or an info shock, **not a skit**?
5. Would a viewer **send it** to a friend outside the niche?

**Not too niche**
6. Remove the jargon: still funny or surprising?
7. Is the niche only the prop, and the idea universal?
8. Does the lesson match the offer without naming it?

Reject and replace anything that fails 1, 3 or 4. Never present an idea with a failed test.

## 6. Truth rules for the slate

- A comparison is a **to-do**, not a fact: write "needs: sourced X" until you have fetched a primary source.
- No "best", "#1" or "only"; no promised views, leads or sales; no price on a visual; no advice in regulated fields.
- No other creator's characters, footage or scripts; no real person's likeness.
- Middle claims about a platform or an industry need the platform's own page or a named study with a URL and the date read.
- Nothing about results unless real, sourced and permitted.

## 7. Deliver

1. Show the user a **compact table** (number, title, type, hook, style) for all 18 ideas, then the full IDEAS.md path.
2. Say which three you would script first (one info shock, one paradox, one wacky what-if, each in a different style, per `docs/TASTE.md`), and why.
3. Ask which to write. Then start the normal pipeline in `CLAUDE.md`: script and sources, user approval before spending any credits.

## Example (shape only; do not copy numbers)

```
Niche: independent car detailing shop. Offer: book a slot. Middle audience: car owners.
TOP 03 · niche paradox · "What if your car got one new part every day?"
  Rule: 1 part replaced per day. Comparison needs: a sourced parts count for a typical car,
  divide by 365 for years until it is a different car; is it still your car?
  Lesson: maintenance and upgrades are the product. Style: clay-3d (a car in clay, parts popping off).
```
