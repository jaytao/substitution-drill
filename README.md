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

Claude writes five new drills, checks them and runs the tests. Starting sentences come from [Tatoeba](https://tatoeba.org), a free collection of everyday sentences ([CC BY 2.0](https://creativecommons.org/licenses/by/2.0/)), and the app credits each author. You can also ask for something specific, such as `/add-drills 3 HSK 2 medium about food`. When you're signed in with a Claude subscription, this uses your plan's limits, not API credit.

To edit drills by hand:

- `src/data/drills.txt` holds the drills, one sentence per line with its translation. The word in brackets is the cue.
- `src/data/words.tsv` is the dictionary behind the cues, pinyin and word lookups.

Helper scripts, which `/add-drills` also uses:

| Command | What it does |
|---|---|
| `npm run status` | Counts drills for each level and structure |
| `npm run check` | Lists every problem in the drills and dictionary, in plain language |
| `npm run lint` | Checks a draft of new drills in `.cache/draft.txt` against the rules and the existing bank; `-- --append` adds it to `drills.txt` once it passes |
| `npm run cues -- 3 medium` | Shows which cue words are used up at a setting, and which have never been cued |
| `npm run seeds -- 3 20` | Prints 20 unused Tatoeba sentences that fit HSK 3 |
| `npm run words` | Lists words the drills use that the dictionary lacks; `-- --add` adds them with pinyin and HSK level, `-- --verify` checks all pinyin, and `-- --levels` checks levels against the official HSK 2.0 lists |
| `npm run format` | Sorts the dictionary by level and the drills by level and structure, and tidies spacing |

`npm run words` gets pinyin from [CC-CEDICT](https://cc-cedict.org/wiki/) ([CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/)) and levels from the 2012 HSK 2.0 word lists in [hskhsk.com](https://github.com/glxxyz/hskhsk.com) (MIT). Tatoeba, CC-CEDICT and the HSK lists are downloaded once into `.cache/`, and the site never loads any of them.
