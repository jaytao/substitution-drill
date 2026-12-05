import { DIFFICULTIES, type Drill } from "../drills.ts";
import { suggestDifficulty, type History, type Settings } from "../history.ts";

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
  const { source } = drill;
  // Only suggest a structure when one is chosen; a mix is already a deliberate choice.
  const suggestion = settings.difficulties.length === 1 ? suggestDifficulty(history, drill) : undefined;
  const harder =
    suggestion && DIFFICULTIES.indexOf(suggestion) > DIFFICULTIES.indexOf(drill.difficulty);
  return (
    <main>
      <div className="content summary">
        <h1>{right} of {total}</h1>
        <p>right the first time</p>
        {suggestion && (
          <button onClick={() => onStart({ ...settings, difficulties: [suggestion] })}>
            {harder ? "Doing well. Try" : "Finding it hard? Try"} {suggestion} sentences
          </button>
        )}
        {source && (
          <p className="credit">
            Based on{" "}
            <a href={`https://tatoeba.org/en/sentences/show/${source.id}`}>a Tatoeba sentence</a> by{" "}
            {source.author}, <a href="https://creativecommons.org/licenses/by/2.0/">CC BY 2.0</a>
          </p>
        )}
      </div>
      <footer>
        <button onClick={onExit}>Settings</button>
        <button className="primary" onClick={() => onStart()}>Next drill</button>
      </footer>
    </main>
  );
}
