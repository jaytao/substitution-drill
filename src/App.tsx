import { useEffect, useState } from "react";
import { dictionary, drills, MAX_LEVEL } from "./data/index.ts";
import { chooseDrill } from "./drill.ts";
import type { Drill } from "./drills.ts";
import {
  DEFAULT_SETTINGS, emptyHistory, load, recordDrill, recordScore, recordWord, save,
  type History, type Settings,
} from "./history.ts";
import { DrillScreen } from "./screens/DrillScreen.tsx";
import { SettingsScreen } from "./screens/SettingsScreen.tsx";
import { SummaryScreen } from "./screens/SummaryScreen.tsx";

type Screen =
  | { name: "settings" }
  | { name: "drill"; drill: Drill; id: number }
  | { name: "summary"; right: number; total: number; source: Drill["source"] };

export function App() {
  const [settings, setSettings] = useState<Settings>(() => load("drill-settings", DEFAULT_SETTINGS));
  const [history, setHistory] = useState<History>(() => load("drill-history", emptyHistory()));
  const [screen, setScreen] = useState<Screen>({ name: "settings" });

  useEffect(() => save("drill-settings", settings), [settings]);
  useEffect(() => save("drill-history", history), [history]);

  const start = (next: Settings = settings) => {
    const drill = chooseDrill(drills, next.difficulty, next.level, history);
    setSettings(next);
    setHistory(recordDrill(history, drill.id));
    setScreen({ name: "drill", drill, id: history.drills });
  };

  switch (screen.name) {
    case "settings":
      return (
        <SettingsScreen
          settings={settings}
          maxLevel={MAX_LEVEL}
          onChange={setSettings}
          onStart={() => start()}
        />
      );
    case "drill":
      return (
        <DrillScreen
          key={screen.id}
          dictionary={dictionary}
          drill={screen.drill}
          settings={settings}
          onSettings={setSettings}
          onWord={(hanzi, result) => setHistory((h) => recordWord(h, hanzi, result))}
          onExit={() => setScreen({ name: "settings" })}
          onFinish={(right, total) => {
            setHistory((h) => recordScore(h, settings, right / total));
            setScreen({ name: "summary", right, total, source: screen.drill.source });
          }}
        />
      );
    case "summary":
      return (
        <SummaryScreen
          right={screen.right}
          total={screen.total}
          source={screen.source}
          history={history}
          settings={settings}
          onStart={start}
          onExit={() => setScreen({ name: "settings" })}
        />
      );
  }
}
