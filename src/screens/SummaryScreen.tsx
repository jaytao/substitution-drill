import { DIFFICULTIES, type Drill } from "../drills.ts";
import { suggestDifficulty, type History, type Settings } from "../history.ts";
import { useI18n } from "../i18n/index.tsx";

interface Props {
  right: number;
  total: number;
  /** The drill just finished. */
  drill: Drill;
  history: History;
  settings: Settings;
  onStart: (settings?: Settings) => void;
  onExit: () => void;
}

export function SummaryScreen({ right, total, drill, history, settings, onStart, onExit }: Props) {
  const { t } = useI18n();
  const { source } = drill;
  // Only suggest a structure when one is chosen; a mix is already a deliberate choice.
  const suggestion = settings.difficulties.length === 1 ? suggestDifficulty(history, drill) : undefined;
  const harder =
    suggestion && drill.difficulty && DIFFICULTIES.indexOf(suggestion) > DIFFICULTIES.indexOf(drill.difficulty);
  return (
    <main>
      <div className="content summary">
        <h1>{t("summary.score", { right, total })}</h1>
        <p>{t("summary.firstTime")}</p>
        {suggestion && (
          <button onClick={() => onStart({ ...settings, difficulties: [suggestion] })}>
            {t(harder ? "summary.harder" : "summary.easier", { structure: t(`structure.${suggestion}.inline`) })}
          </button>
        )}
        {source && (
          <p className="credit">
            {t("summary.basedOn")}{" "}
            <a href={`https://tatoeba.org/en/sentences/show/${source.id}`}>{t("summary.tatoebaSentence")}</a>{" "}
            {t("summary.by")}{" "}
            {source.author}, <a href="https://creativecommons.org/licenses/by/2.0/">CC BY 2.0</a>
          </p>
        )}
      </div>
      <footer>
        <button onClick={onExit}>{t("summary.settings")}</button>
        <button className="primary" onClick={() => onStart()}>{t("summary.next")}</button>
      </footer>
    </main>
  );
}
