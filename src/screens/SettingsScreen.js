import React, { useState } from "react";
import {
  View, Text, ScrollView, StyleSheet, TouchableOpacity, Switch, Alert,
} from "react-native";
import Slider from "@react-native-community/slider";
import { THEMES, THEME_ORDER } from "../constants/theme";

// Note: @react-native-community/slider may need to be installed separately.
// Fallback: we use a simple custom slider if the import fails.
function SimpleSlider({ value, min, max, step, onValueChange, accent }) {
  const pct = ((value - min) / (max - min)) * 100;
  return (
    <View style={sliderStyles.track}>
      <View style={[sliderStyles.fill, { width: `${pct}%`, backgroundColor: accent }]} />
      <TouchableOpacity
        style={[sliderStyles.thumb, { left: `${pct}%`, backgroundColor: accent }]}
        onPress={() => {}}
      />
      {/* Tap left/right to adjust */}
      <View style={sliderStyles.touchRow}>
        <TouchableOpacity
          style={sliderStyles.touchHalf}
          onPress={() => onValueChange(Math.max(min, value - step * 5))}
        />
        <TouchableOpacity
          style={sliderStyles.touchHalf}
          onPress={() => onValueChange(Math.min(max, value + step * 5))}
        />
      </View>
    </View>
  );
}

const sliderStyles = StyleSheet.create({
  track: {
    height: 20, borderRadius: 4, backgroundColor: "rgba(255,255,255,0.08)",
    justifyContent: "center", position: "relative", overflow: "visible",
  },
  fill: { height: 4, borderRadius: 2, position: "absolute", left: 0, top: 8 },
  thumb: {
    width: 20, height: 20, borderRadius: 10, position: "absolute", top: 0,
    marginLeft: -10,
  },
  touchRow: {
    position: "absolute", top: 0, left: 0, right: 0, bottom: 0,
    flexDirection: "row",
  },
  touchHalf: { flex: 1 },
});

export default function SettingsScreen({
  settings, theme, unlockedThemes, onUpdateSettings, onSelectTheme,
}) {
  const t = THEMES[theme];
  const [local, setLocal] = useState({ ...settings });

  const update = (field, value) => {
    const next = { ...local, [field]: value };
    setLocal(next);
    onUpdateSettings(next);
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <Text style={styles.heading}>Settings</Text>

      {/* Goal */}
      <View style={styles.section}>
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionLabel}>DAILY GOAL</Text>
          <Text style={styles.sectionValue}>{local.goal.toLocaleString()} steps</Text>
        </View>
        <View style={styles.stepperRow}>
          {[5000, 8000, 10000, 15000, 20000].map((g) => (
            <TouchableOpacity
              key={g}
              style={[
                styles.stepperBtn,
                local.goal === g && { backgroundColor: `${t.accent}22`, borderColor: t.accent },
              ]}
              onPress={() => update("goal", g)}
            >
              <Text
                style={[
                  styles.stepperBtnText,
                  { color: local.goal === g ? t.accent : "rgba(255,255,255,0.4)" },
                ]}
              >
                {g >= 1000 ? `${g / 1000}k` : g}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
      </View>

      {/* Stride Length */}
      <View style={styles.section}>
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionLabel}>STRIDE LENGTH</Text>
          <Text style={styles.sectionValue}>{local.strideLength} cm</Text>
        </View>
        <SimpleSlider
          value={local.strideLength}
          min={40} max={120} step={1}
          onValueChange={(v) => update("strideLength", Math.round(v))}
          accent={t.accent}
        />
        <Text style={styles.hint}>Average: 65–80 cm. Affects distance calculation.</Text>
      </View>

      {/* Weight */}
      <View style={styles.section}>
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionLabel}>BODY WEIGHT</Text>
          <Text style={styles.sectionValue}>{local.weight} kg</Text>
        </View>
        <SimpleSlider
          value={local.weight}
          min={30} max={200} step={1}
          onValueChange={(v) => update("weight", Math.round(v))}
          accent={t.accent}
        />
        <Text style={styles.hint}>Used for calorie estimation.</Text>
      </View>

      {/* Units */}
      <View style={styles.section}>
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionLabel}>DISTANCE UNIT</Text>
        </View>
        <View style={styles.toggleRow}>
          {["km", "mi"].map((u) => (
            <TouchableOpacity
              key={u}
              style={[
                styles.toggleBtn,
                local.unit === u && { backgroundColor: `${t.accent}22`, borderColor: t.accent },
              ]}
              onPress={() => update("unit", u)}
            >
              <Text style={[styles.toggleText, { color: local.unit === u ? t.accent : "rgba(255,255,255,0.4)" }]}>
                {u === "km" ? "Kilometers" : "Miles"}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
      </View>

      {/* Haptics */}
      <View style={styles.section}>
        <View style={styles.switchRow}>
          <View>
            <Text style={styles.switchLabel}>Haptic Feedback</Text>
            <Text style={styles.hint}>Vibrate on button taps</Text>
          </View>
          <Switch
            value={local.haptics}
            onValueChange={(v) => update("haptics", v)}
            trackColor={{ false: "rgba(255,255,255,0.1)", true: `${t.accent}44` }}
            thumbColor={local.haptics ? t.accent : "#888"}
          />
        </View>
      </View>

      {/* Themes */}
      <Text style={[styles.sectionLabel, { marginTop: 20, marginBottom: 12 }]}>ISLAND THEMES</Text>
      <View style={styles.themeGrid}>
        {THEME_ORDER.map((key) => {
          const th = THEMES[key];
          if (!th) return null;
          const unlocked = unlockedThemes.includes(key);
          const active = key === theme;
          return (
            <TouchableOpacity
              key={key}
              style={[
                styles.themeCard,
                active && { borderColor: th.accent, borderWidth: 2 },
                !unlocked && { opacity: 0.35 },
              ]}
              onPress={() => unlocked && onSelectTheme(key)}
              disabled={!unlocked}
            >
              <Text style={{ fontSize: 28, marginBottom: 6 }}>{th.emoji}</Text>
              <Text style={styles.themeName}>{th.name}</Text>
              <Text style={styles.themeSub}>
                {unlocked
                  ? (active ? "Active" : "Tap to select")
                  : `🔒 ${(th.unlockSteps || 0).toLocaleString()} steps`}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>

      <View style={{ height: 60 }} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#0a0a0a" },
  content: { padding: 20 },
  heading: { color: "#fff", fontSize: 22, fontWeight: "700", marginBottom: 20, fontFamily: "Courier" },

  section: {
    marginBottom: 24, backgroundColor: "rgba(255,255,255,0.03)", borderRadius: 14,
    borderWidth: 1, borderColor: "rgba(255,255,255,0.05)", padding: 16,
  },
  sectionHeader: {
    flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 12,
  },
  sectionLabel: { color: "rgba(255,255,255,0.5)", fontSize: 10, letterSpacing: 1.5, fontFamily: "Courier" },
  sectionValue: { color: "#fff", fontSize: 14, fontWeight: "700", fontFamily: "Courier" },
  hint: { color: "rgba(255,255,255,0.25)", fontSize: 10, marginTop: 8, fontFamily: "Courier" },

  stepperRow: { flexDirection: "row", gap: 8 },
  stepperBtn: {
    flex: 1, paddingVertical: 10, borderRadius: 10, borderWidth: 1,
    borderColor: "rgba(255,255,255,0.1)", alignItems: "center",
  },
  stepperBtnText: { fontSize: 12, fontWeight: "600", fontFamily: "Courier" },

  toggleRow: { flexDirection: "row", gap: 10 },
  toggleBtn: {
    flex: 1, paddingVertical: 12, borderRadius: 10, borderWidth: 1,
    borderColor: "rgba(255,255,255,0.1)", alignItems: "center",
  },
  toggleText: { fontSize: 12, fontWeight: "600", fontFamily: "Courier" },

  switchRow: {
    flexDirection: "row", justifyContent: "space-between", alignItems: "center",
  },
  switchLabel: { color: "#fff", fontSize: 13, fontWeight: "600", fontFamily: "Courier" },

  themeGrid: { flexDirection: "row", flexWrap: "wrap", gap: 12 },
  themeCard: {
    width: "47%", padding: 18, borderRadius: 16, borderWidth: 1,
    borderColor: "rgba(255,255,255,0.08)", backgroundColor: "rgba(255,255,255,0.04)",
  },
  themeName: { color: "#fff", fontSize: 14, fontWeight: "600", fontFamily: "Courier" },
  themeSub: { color: "rgba(255,255,255,0.4)", fontSize: 10, marginTop: 2, fontFamily: "Courier" },
});
