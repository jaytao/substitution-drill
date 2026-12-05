import type { Settings } from "../history.ts";
import { Choice } from "./Choice.tsx";

interface Props {
  settings: Settings;
  maxLevel: number;
  onChange: (settings: Settings) => void;
  onStart: () => void;
}

export function SettingsScreen({ settings, maxLevel, onChange, onStart }: Props) {
  return (
    <main>
      <div className="content">
        <h1>Substitution drill</h1>
        <Choice
          label="Vocabulary"
          value={settings.level}
          onChange={(level) => onChange({ ...settings, level })}
          options={Array.from({ length: maxLevel }, (_, i) => ({
            value: i + 1,
            label: `HSK ${i + 1}`,
            hint: i ? "Includes words from the levels below." : undefined,
          }))}
        />
        <Choice
          label="Sentence structure"
          value={settings.difficulty}
          onChange={(difficulty) => onChange({ ...settings, difficulty })}
          options={[
            { value: "simple", label: "Simple", hint: "One short clause, like 我想喝茶。" },
            { value: "medium", label: "Medium", hint: "Adds time, place or comparison, like 我明天去学校。" },
            { value: "complex", label: "Complex", hint: "Several clauses, 把 and 被, like 请把书放在桌子上。" },
          ]}
        />
        <Choice
          label="Cue language"
          value={settings.cueLanguage}
          onChange={(cueLanguage) => onChange({ ...settings, cueLanguage })}
          options={[
            { value: "english", label: "English", hint: "Harder: you recall the Chinese word." },
            { value: "chinese", label: "Chinese", hint: "Easier: you place the word you're given." },
          ]}
        />
      </div>
      <footer>
        <button className="primary" onClick={onStart}>Start</button>
      </footer>
    </main>
  );
}
