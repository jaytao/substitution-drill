import type { Course } from "../data/course.ts";
import { DIFFICULTIES } from "../drills.ts";
import type { Settings } from "../history.ts";
import { useI18n } from "../i18n/index.tsx";
import { Choice, MultiChoice } from "./Choice.tsx";

interface Props {
  settings: Settings;
  /** Every target language the site offers. */
  courses: Record<string, Course>;
  onChange: (settings: Settings) => void;
  onStart: () => void;
}

export function SettingsScreen({ settings, courses, onChange, onStart }: Props) {
  const { base, t, languageName } = useI18n();
  const { language, maxLevel } = courses[settings.target];
  const targetName = languageName(language.code);
  return (
    <main>
      <div className="content">
        <h1>{t("app.title")}</h1>
        {/* The language pickers only appear once there's more than one to choose from. */}
        {Object.keys(courses).length > 1 && (
          <Choice
            label={t("settings.learn")}
            value={settings.target}
            onChange={(target) => {
              const bases = courses[target].language.bases;
              onChange({ ...settings, target, base: bases.includes(settings.base) ? settings.base : bases[0] });
            }}
            options={Object.keys(courses).map((code) => ({ value: code, label: languageName(code) }))}
          />
        )}
        {language.bases.length > 1 && (
          <Choice
            label={t("settings.from")}
            value={settings.base}
            onChange={(base) => onChange({ ...settings, base })}
            options={language.bases.map((code) => ({ value: code, label: languageName(code) }))}
          />
        )}
        <MultiChoice
          label={t("settings.vocabulary")}
          values={settings.levels.filter((l) => l <= maxLevel)}
          onChange={(levels) => onChange({ ...settings, levels })}
          options={Array.from({ length: maxLevel }, (_, i) => ({
            value: i + 1,
            label: language.levelLabel(i + 1),
            hint: i ? t("settings.levelsBelow") : undefined,
          }))}
        />
        {/* Only the first levels split drills by structure; later ones mix them all. */}
        {settings.levels.some((l) => l <= language.structuredLevels) && (
          <MultiChoice
            label={t("settings.structure")}
            values={settings.difficulties}
            onChange={(difficulties) => onChange({ ...settings, difficulties })}
            options={DIFFICULTIES.map((d) => ({
              value: d,
              label: t(`structure.${d}`),
              hint: language.structureHints[base]?.[d],
            }))}
          />
        )}
        <Choice
          label={t("settings.cueLanguage")}
          value={settings.cueLanguage}
          onChange={(cueLanguage) => onChange({ ...settings, cueLanguage })}
          options={[
            { value: "base", label: languageName(base), hint: t("settings.cueBaseHint", { target: targetName }) },
            { value: "target", label: targetName, hint: t("settings.cueTargetHint") },
          ]}
        />
      </div>
      <footer>
        <button className="primary" onClick={onStart}>{t("settings.start")}</button>
      </footer>
    </main>
  );
}
