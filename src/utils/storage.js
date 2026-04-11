import AsyncStorage from "@react-native-async-storage/async-storage";

const KEYS = {
  SETTINGS: "@pixel_islands_settings",
  TODAY_STEPS: "@pixel_islands_today_steps",
  HOURLY: "@pixel_islands_hourly",
  HISTORY: "@pixel_islands_history",
  STREAK: "@pixel_islands_streak",
  LAST_DATE: "@pixel_islands_last_date",
  UNLOCKED_THEMES: "@pixel_islands_unlocked_themes",
};

// ─── Helpers ───────────────────────────────────────────────────────
function todayKey() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

// ─── Settings ──────────────────────────────────────────────────────
export async function loadSettings() {
  try {
    const raw = await AsyncStorage.getItem(KEYS.SETTINGS);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export async function saveSettings(settings) {
  try {
    await AsyncStorage.setItem(KEYS.SETTINGS, JSON.stringify(settings));
  } catch {}
}

// ─── Daily Steps ───────────────────────────────────────────────────
export async function loadTodaySteps() {
  try {
    const raw = await AsyncStorage.getItem(KEYS.TODAY_STEPS);
    if (!raw) return { steps: 0, date: todayKey() };
    const data = JSON.parse(raw);
    // Reset if it's a new day
    if (data.date !== todayKey()) {
      return { steps: 0, date: todayKey() };
    }
    return data;
  } catch {
    return { steps: 0, date: todayKey() };
  }
}

export async function saveTodaySteps(steps) {
  try {
    await AsyncStorage.setItem(
      KEYS.TODAY_STEPS,
      JSON.stringify({ steps, date: todayKey() })
    );
  } catch {}
}

// ─── Hourly Breakdown ──────────────────────────────────────────────
export async function loadHourlySteps() {
  try {
    const raw = await AsyncStorage.getItem(KEYS.HOURLY);
    if (!raw) return new Array(24).fill(0);
    const data = JSON.parse(raw);
    if (data.date !== todayKey()) return new Array(24).fill(0);
    return data.hours;
  } catch {
    return new Array(24).fill(0);
  }
}

export async function saveHourlySteps(hours) {
  try {
    await AsyncStorage.setItem(
      KEYS.HOURLY,
      JSON.stringify({ hours, date: todayKey() })
    );
  } catch {}
}

// ─── Step History (last 30 days) ───────────────────────────────────
export async function loadHistory() {
  try {
    const raw = await AsyncStorage.getItem(KEYS.HISTORY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

export async function saveToHistory(date, steps) {
  try {
    const history = await loadHistory();
    const existing = history.findIndex((h) => h.date === date);
    if (existing >= 0) {
      history[existing].steps = steps;
    } else {
      history.push({ date, steps });
    }
    // Keep last 30 days
    const trimmed = history.slice(-30);
    await AsyncStorage.setItem(KEYS.HISTORY, JSON.stringify(trimmed));
  } catch {}
}

// ─── Streak ────────────────────────────────────────────────────────
export async function loadStreak() {
  try {
    const raw = await AsyncStorage.getItem(KEYS.STREAK);
    return raw ? JSON.parse(raw) : { current: 0, best: 0, lastDate: null };
  } catch {
    return { current: 0, best: 0, lastDate: null };
  }
}

export async function saveStreak(streakData) {
  try {
    await AsyncStorage.setItem(KEYS.STREAK, JSON.stringify(streakData));
  } catch {}
}

export function calculateStreak(streakData, todaySteps, goal) {
  const today = todayKey();
  const yesterday = (() => {
    const d = new Date();
    d.setDate(d.getDate() - 1);
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  })();

  let { current, best, lastDate } = streakData;

  if (todaySteps >= goal) {
    if (lastDate === yesterday || lastDate === today) {
      // Continue or maintain streak
      if (lastDate !== today) {
        current += 1;
      }
    } else if (!lastDate) {
      current = 1;
    } else {
      // Streak broken, start fresh
      current = 1;
    }
    lastDate = today;
    best = Math.max(best, current);
  } else if (lastDate && lastDate !== today && lastDate !== yesterday) {
    // Streak broken
    current = 0;
  }

  return { current, best, lastDate };
}

// ─── Unlocked Themes ───────────────────────────────────────────────
export async function loadUnlockedThemes() {
  try {
    const raw = await AsyncStorage.getItem(KEYS.UNLOCKED_THEMES);
    return raw ? JSON.parse(raw) : ["forest"];
  } catch {
    return ["forest"];
  }
}

export async function saveUnlockedThemes(themes) {
  try {
    await AsyncStorage.setItem(KEYS.UNLOCKED_THEMES, JSON.stringify(themes));
  } catch {}
}
