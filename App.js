import React, { useState, useEffect, useCallback, useRef, useMemo } from "react";
import { StatusBar } from "expo-status-bar";
import { SafeAreaProvider, SafeAreaView } from "react-native-safe-area-context";
import { NavigationContainer } from "@react-navigation/native";
import { createBottomTabNavigator } from "@react-navigation/bottom-tabs";
import { View, Text, AppState } from "react-native";
// Safe haptics — can be unavailable on web/simulator
let Haptics = null;
try { Haptics = require("expo-haptics"); } catch {}
const hapticImpact = (style) => {
  try { Haptics?.impactAsync?.(style); } catch {}
};

import { DEFAULT_SETTINGS, THEMES, THEME_ORDER } from "./src/constants/theme";
import {
  loadSettings, saveSettings, loadTodaySteps, saveTodaySteps,
  loadHourlySteps, saveHourlySteps, loadHistory, saveToHistory,
  loadStreak, saveStreak, calculateStreak, loadUnlockedThemes, saveUnlockedThemes,
} from "./src/utils/storage";
import { useStepTracker } from "./src/hooks/useStepTracker";

import HomeScreen from "./src/screens/HomeScreen";
import StatsScreen from "./src/screens/StatsScreen";
import SettingsScreen from "./src/screens/SettingsScreen";

const Tab = createBottomTabNavigator();

const navTheme = {
  dark: true,
  colors: {
    primary: "#4ade80",
    background: "#0a0a0a",
    card: "#0a0a0a",
    text: "#fff",
    border: "rgba(255,255,255,0.05)",
    notification: "#4ade80",
  },
  fonts: {
    regular: { fontFamily: "System", fontWeight: "400" },
    medium: { fontFamily: "System", fontWeight: "500" },
    bold: { fontFamily: "System", fontWeight: "700" },
    heavy: { fontFamily: "System", fontWeight: "900" },
  },
};

export default function App() {
  const [settings, setSettings] = useState(DEFAULT_SETTINGS);
  const [manualSteps, setManualSteps] = useState(0);
  const [theme, setTheme] = useState("forest");
  const [streak, setStreak] = useState(0);
  const [bestStreak, setBestStreak] = useState(0);
  const [weekData, setWeekData] = useState([0, 0, 0, 0, 0, 0, 0]);
  const [hourlySteps, setHourlySteps] = useState(new Array(24).fill(0));
  const [unlockedThemes, setUnlockedThemes] = useState(["forest"]);
  const [loaded, setLoaded] = useState(false);

  const stepTracker = useStepTracker();
  const lastStepsRef = useRef(0);

  const steps = manualSteps + stepTracker.sensorSteps;

  const liveWeekData = useMemo(() => {
    const d = [...weekData];
    d[6] = steps;
    return d;
  }, [weekData, steps]);

  // ─── Load persisted data ───────────────────────────────────────
  useEffect(() => {
    (async () => {
      const [savedSettings, savedSteps, savedHourly, history, savedStreak, savedThemes] =
        await Promise.all([
          loadSettings(), loadTodaySteps(), loadHourlySteps(),
          loadHistory(), loadStreak(), loadUnlockedThemes(),
        ]);

      if (savedSettings) {
        setSettings({ ...DEFAULT_SETTINGS, ...savedSettings });
        setTheme(savedSettings.theme || "forest");
      }
      setManualSteps(savedSteps.steps);
      setHourlySteps(savedHourly);
      setStreak(savedStreak.current || 0);
      setBestStreak(savedStreak.best || 0);
      setUnlockedThemes(savedThemes);

      // Build week data from history
      const weekArr = new Array(7).fill(0);
      const today = new Date();
      for (let i = 0; i < 7; i++) {
        const d = new Date(today);
        d.setDate(d.getDate() - (6 - i));
        const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
        const entry = history.find((h) => h.date === key);
        weekArr[i] = entry ? entry.steps : 0;
      }
      weekArr[6] = savedSteps.steps;
      setWeekData(weekArr);
      setLoaded(true);
    })();
  }, []);

  // ─── Persist on step changes ───────────────────────────────────
  useEffect(() => {
    if (!loaded) return;
    if (steps === lastStepsRef.current) return;
    lastStepsRef.current = steps;

    saveTodaySteps(steps);

    // Hourly
    const hour = new Date().getHours();
    setHourlySteps((prev) => {
      const prevTotal = prev.reduce((a, b) => a + b, 0);
      const diff = steps - prevTotal;
      if (diff <= 0) return prev;
      const next = [...prev];
      next[hour] = (next[hour] || 0) + diff;
      saveHourlySteps(next);
      return next;
    });

    // History
    const today = new Date();
    const dateKey = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, "0")}-${String(today.getDate()).padStart(2, "0")}`;
    saveToHistory(dateKey, steps);

    // Streak
    loadStreak().then((streakData) => {
      const updated = calculateStreak(streakData, steps, settings.goal);
      setStreak(updated.current);
      setBestStreak(updated.best);
      saveStreak(updated);
    });

    // Theme unlocks — driven by each theme's unlockSteps threshold
    const newThemes = [...unlockedThemes];
    THEME_ORDER.forEach((key) => {
      const threshold = THEMES[key].unlockSteps || 0;
      if (steps >= threshold && !newThemes.includes(key)) newThemes.push(key);
    });
    if (newThemes.length > unlockedThemes.length) {
      setUnlockedThemes(newThemes);
      saveUnlockedThemes(newThemes);
    }
  }, [steps, loaded]);

  // ─── Auto-start tracking ──────────────────────────────────────
  useEffect(() => {
    const sub = AppState.addEventListener("change", (state) => {
      if (state === "active" && !stepTracker.isTracking) {
        stepTracker.startTracking();
      }
    });
    stepTracker.startTracking();
    return () => sub.remove();
  }, []);

  // ─── Handlers ──────────────────────────────────────────────────
  const handleAddSteps = useCallback((n) => setManualSteps((s) => s + n), []);

  const handleUpdateSettings = useCallback((next) => {
    setSettings(next);
    saveSettings(next);
  }, []);

  const handleSelectTheme = useCallback((key) => {
    setTheme(key);
    saveSettings({ ...settings, theme: key });
    if (settings.haptics) hapticImpact(Haptics?.ImpactFeedbackStyle?.Light);
  }, [settings]);

  const t = THEMES[theme];

  if (!loaded) {
    return (
      <View style={{ flex: 1, backgroundColor: "#0a0a0a", alignItems: "center", justifyContent: "center" }}>
        <Text style={{ color: "#4ade80", fontSize: 16, fontFamily: "Courier" }}>Loading...</Text>
      </View>
    );
  }

  return (
    <SafeAreaProvider>
      <StatusBar style="light" />
      <NavigationContainer theme={navTheme}>
        <Tab.Navigator
          screenOptions={{
            headerShown: false,
            tabBarStyle: {
              backgroundColor: "#0a0a0a",
              borderTopColor: "rgba(255,255,255,0.05)",
              borderTopWidth: 1,
              height: 80,
              paddingBottom: 24,
              paddingTop: 8,
            },
            tabBarActiveTintColor: t.accent,
            tabBarInactiveTintColor: "rgba(255,255,255,0.25)",
            tabBarLabelStyle: { fontSize: 10, fontWeight: "600" },
            tabBarIconStyle: { marginBottom: -2 },
          }}
        >
          <Tab.Screen
            name="Island"
            options={{ tabBarIcon: ({ color }) => <Text style={{ color, fontSize: 20 }}>⌂</Text> }}
          >
            {() => (
              <SafeAreaView style={{ flex: 1, backgroundColor: t.sky[0] }} edges={["top"]}>
                <HomeScreen
                  steps={steps} settings={settings} theme={theme} streak={streak}
                  weekData={liveWeekData} stepTracker={stepTracker}
                  onAddSteps={handleAddSteps} onOpenThemes={() => {}} onOpenSettings={() => {}}
                />
              </SafeAreaView>
            )}
          </Tab.Screen>

          <Tab.Screen
            name="Stats"
            options={{ tabBarIcon: ({ color }) => <Text style={{ color, fontSize: 18 }}>◆</Text> }}
          >
            {() => (
              <SafeAreaView style={{ flex: 1, backgroundColor: "#0a0a0a" }} edges={["top"]}>
                <StatsScreen
                  steps={steps} settings={settings} theme={theme} streak={streak}
                  weekData={liveWeekData} hourlySteps={hourlySteps} stepTracker={stepTracker}
                  bestStreak={bestStreak} unlockedCount={unlockedThemes.length}
                />
              </SafeAreaView>
            )}
          </Tab.Screen>

          <Tab.Screen
            name="Settings"
            options={{ tabBarIcon: ({ color }) => <Text style={{ color, fontSize: 18 }}>⚙</Text> }}
          >
            {() => (
              <SafeAreaView style={{ flex: 1, backgroundColor: "#0a0a0a" }} edges={["top"]}>
                <SettingsScreen
                  settings={settings} theme={theme} unlockedThemes={unlockedThemes}
                  onUpdateSettings={handleUpdateSettings} onSelectTheme={handleSelectTheme}
                />
              </SafeAreaView>
            )}
          </Tab.Screen>
        </Tab.Navigator>
      </NavigationContainer>
    </SafeAreaProvider>
  );
}
