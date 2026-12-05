import type { Dictionary, Sentence as Text, Word } from "../drills.ts";

interface Props {
  dictionary: Dictionary;
  sentence: Text;
  /** The words to highlight, as [start, end). */
  marked: readonly [number, number];
  pinyin: boolean;
  translation: boolean;
  onLookup: (word: Word) => void;
}

export function Sentence({ dictionary, sentence, marked, pinyin, translation, onLookup }: Props) {
  return (
    <>
      <p className="sentence" lang="zh-Hans">
        {sentence.words.map((text, i) => {
          const word = dictionary.get(text);
          if (!word) return null;
          const next = sentence.words[i + 1];
          return (
            // Punctuation stays with the word before it, so it never starts a line.
            <span key={i} className="unit">
              <button
                className={i >= marked[0] && i < marked[1] ? "word marked" : "word"}
                onClick={() => onLookup(word)}
              >
                {pinyin && <span className="pinyin">{word.pinyin}</span>}
                {text}
              </button>
              {next && !dictionary.has(next) && next}
            </span>
          );
        })}
      </p>
      {translation && <p className="english">{sentence.english}</p>}
    </>
  );
}
