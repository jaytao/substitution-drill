# Mandarin substitution drill

A mobile-first site for practicing Mandarin sentence patterns. You see a sentence and a cue, swap the cue into the sentence, then check your answer.

It is a static site with no server or API key. Settings and progress are saved in your browser.

## Run it locally

```sh
npm install
npm run dev
```

`npm test` checks the drills, dictionary and app logic. `npm run build` makes the production site in `dist/`.

## Deploy to GitHub Pages

1. In the repo settings, open **Pages** and set the source to **GitHub Actions**.
2. Push to `main`. The site is tested, built and published automatically.

The site works under any repo name.

## Add drills

In Claude Code, run:

```
/add-drills
```

Claude writes five new drills, checks them and runs the tests. Starting sentences come from [Tatoeba](https://tatoeba.org), a free collection of everyday sentences ([CC BY 2.0](https://creativecommons.org/licenses/by/2.0/)), and the app credits each author. You can also ask for something specific, such as `/add-drills 3 HSK 4 about food`, or `/add-drills 3 HSK 2 medium` (only HSK 1 and 2 split drills by sentence structure; later levels mix them). When you're signed in with a Claude subscription, this uses your plan's limits, not API credit.

To edit drills by hand:

- `src/data/zh/drills.txt` holds the drills, one sentence per line with its translation. The word in brackets is the cue.
- `src/data/zh/words.tsv` is the dictionary behind the cues, pinyin and word lookups.

Helper scripts, which `/add-drills` also uses:

| Command | What it does |
|---|---|
| `npm run status` | Counts drills for each level, and for each structure at HSK 1–2 |
| `npm run check` | Lists every problem in the drills and dictionary, in plain language, then warnings such as words in too many drills that older drills may still break |
| `npm run lint` | Checks a draft of new drills in `.cache/draft.txt` against the rules and the existing bank; `-- --append` adds it to `drills.txt` once it passes |
| `npm run cues -- 3` | Shows which words are used up at a level (add a structure at HSK 1–2, like `-- 2 medium`), and which are in no drill yet |
| `npm run gaps -- 3` | Lists HSK 3 words no drill cues yet, grouped by kind of word, to build new drills around |
| `npm run seeds -- 3 20` | Prints 20 unused Tatoeba sentences that fit HSK 3; add a pattern like `'签证\|航班'` to pick ones containing those words |
| `npm run words` | Lists words the drills use that the dictionary lacks; `-- --add` adds them with pinyin and HSK level, `-- --verify` checks all pinyin, and `-- --levels` checks levels against the HSK 3.0 syllabus |
| `npm run format` | Sorts the dictionary by level and the drills by level (and structure at HSK 1–2), and tidies spacing |

`npm run words` gets pinyin from [CC-CEDICT](https://cc-cedict.org/wiki/) ([CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/)) and levels from the HSK 3.0 vocabulary of the November 2025 exam syllabus, as transcribed in [hsk-3.0-vocabulary-dataset](https://github.com/uranbekanarbaev/hsk-3.0-vocabulary-dataset) (the syllabus content belongs to the Center for Language Education and Cooperation, so the lists are used only at writing time and not redistributed). Tatoeba, CC-CEDICT and the HSK lists are downloaded once into `.cache/`, and the site never loads any of them.

Every script works on Chinese unless you add `--target CODE`, as in `npm run check -- --target ja`.

## Adding a language

The site is built so other languages can be added without changing how it works. The *target* is the language being drilled, and the *base* is the language of cues, translations and the interface. Only Chinese and English exist so far.

A new target language needs:

1. A config in `src/languages/`, like `zh.ts`, listed in `src/languages/index.ts`. It sets the reading shown above words (pinyin, furigana or none), whether words are spaced, punctuation, level names, how many words a step may change, how many of the first levels split drills by sentence structure, and a hint for each structure in each base language.
2. A folder in `src/data/` named after its code, with `drills.txt` and `words.tsv` in the same format as Chinese, and at least 3 drills at each level, and for each structure at the levels split by structure. `npm run check -- --target CODE` lists anything missing.
3. A module in `scripts/sources/`, like `zh/`, listed in `scripts/sources/index.ts`, giving the scripts a dictionary for readings and glosses, official level lists, and how to pick Tatoeba sentences.

A new base language needs:

1. A copy of `src/i18n/en.ts` with every string translated, listed in `src/i18n/index.tsx`. The build fails if any string is missing.
2. A gloss column for it in each target's `words.tsv`, named in the `#cols` line, and a translation of every sentence, tagged with its code: `我 想 喝 [水] | I want to drink water. | es: Quiero beber agua.`
3. Its code added to `bases` in each target's config, once the checks pass.

Pickers for the target and base languages appear on the settings screen once there's more than one to choose from.
