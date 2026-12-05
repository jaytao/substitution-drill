import { useEffect, useState } from "react";
import { courses } from "./data/index.ts";
import { chooseDrill } from "./drill.ts";
import type { Drill } from "./drills.ts";
import {
  loadHistory, loadSettings, recordDrill, recordScore, recordWord, save, saveHistory,
  type History, type Settings,
} from "./history.ts";
import { I18nProvider } from "./i18n/index.tsx";
import { DrillScreen } from "./screens/DrillScreen.tsx";
import { SettingsScreen } from "./screens/SettingsScreen.tsx";
import { SummaryScreen } from "./screens/SummaryScreen.tsx";

type Screen =
  | { name: "settings" }
  | { name: "drill"; drill: Drill; id: number }
  | { name: "summary"; right: number; total: number; drill: Drill };

export function App() {
  const [settings, setSettings] = useState<Settings>(() => loadSettings("drill-settings", navigator.languages));
  // History is kept for each target language, and reloaded when the target changes.
  const [historyTarget, setHistoryTarget] = useState(settings.target);
  const [history, setHistory] = useState<History>(() => loadHistory(settings.target));
  const [screen, setScreen] = useState<Screen>({ name: "settings" });
  const course = courses[settings.target];

  if (historyTarget !== settings.target) {
    setHistoryTarget(settings.target);
    setHistory(loadHistory(settings.target));
  }

  useEffect(() => save("drill-settings", settings), [settings]);
  useEffect(() => saveHistory(historyTarget, history), [historyTarget, history]);
  useEffect(() => {
    document.documentElement.lang = settings.base;
  }, [settings.base]);

  const start = (next: Settings = settings) => {
    // Levels the target doesn't have yet, say after switching language, are dropped.
    const levels = next.levels.filter((l) => l <= courses[next.target].maxLevel);
    const chosen = { ...next, levels: levels.length ? levels : [1] };
    const drill = chooseDrill(courses[chosen.target].drills, chosen.difficulties, chosen.levels, history);
    setSettings(chosen);
    setHistory(recordDrill(history, drill.id));
    setScreen({ name: "drill", drill, id: history.drills });
  };

  return <I18nProvider base={settings.base}>{renderScreen()}</I18nProvider>;

  function renderScreen() {
    switch (screen.name) {
      case "settings":
        return (
          <SettingsScreen
            settings={settings}
            courses={courses}
            onChange={setSettings}
            onStart={() => start()}
          />
        );
      case "drill":
        return (
          <DrillScreen
            key={screen.id}
            course={course}
            drill={screen.drill}
            settings={settings}
            onSettings={setSettings}
            onWord={(word, result) => setHistory((h) => recordWord(h, word, result))}
            onExit={() => setScreen({ name: "settings" })}
            onFinish={(right, total) => {
              setHistory((h) => recordScore(h, screen.drill, right / total));
              setScreen({ name: "summary", right, total, drill: screen.drill });
            }}
          />
        );
      case "summary":
        return (
          <SummaryScreen
            right={screen.right}
            total={screen.total}
            drill={screen.drill}
            history={history}
            settings={settings}
            onStart={start}
            onExit={() => setScreen({ name: "settings" })}
          />
        );
    }
  }
}
