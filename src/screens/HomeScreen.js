import React, { useState, useEffect, useRef, useCallback } from "react";
import {
  View, Text, TouchableOpacity, StyleSheet, Dimensions, ScrollView, Alert,
} from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { THEMES, ISLAND_STAGES, WEEK_DAYS } from "../constants/theme";

// Safe haptics wrapper — expo-haptics can be unavailable on web/simulator
let Haptics = null;
try { Haptics = require("expo-haptics"); } catch {}
const hapticImpact = (style) => {
  try { Haptics?.impactAsync?.(style); } catch {}
};
import PixelIsland from "../components/PixelIsland";
import CircularProgress from "../components/CircularProgress";
import ActivityPulse from "../components/ActivityPulse";
import { useMetrics } from "../hooks/useMetrics";

const { width: SCREEN_W } = Dimensions.get("window");

export default function HomeScreen({
  steps, settings, theme, streak, weekData,
  stepTracker, onAddSteps, onOpenThemes, onOpenSettings,
}) {
  const [tick, setTick] = useState(0);
  const animRef = useRef(null);
  const t = THEMES[theme];
  const goal = settings.goal;
  const metrics = useMetrics(steps, settings);

  const stageIndex = ISLAND_STAGES.reduce((acc, s, i) => (steps >= s.minSteps ? i : acc), 0);
  const currentStage = ISLAND_STAGES[stageIndex];
  const nextStage = ISLAND_STAGES[stageIndex + 1];
  const progress = nextStage ? (steps - currentStage.minSteps) / (nextStage.minSteps - currentStage.minSteps) : 1;
  const floatOffset = Math.sin(tick * 0.002) * 2;

  // Animation loop
  useEffect(() => {
    let running = true;
    const loop = () => {
      if (!running) return;
      setTick((t) => t + 16);
      animRef.current = requestAnimationFrame(loop);
    };
    animRef.current = requestAnimationFrame(loop);
    return () => { running = false; cancelAnimationFrame(animRef.current); };
  }, []);

  const handleAddSteps = useCallback((n) => {
    if (settings.haptics) hapticImpact(Haptics?.ImpactFeedbackStyle?.Light);
    onAddSteps(n);
  }, [onAddSteps, settings.haptics]);

  const handleToggleTracking = useCallback(async () => {
    if (settings.haptics) hapticImpact(Haptics?.ImpactFeedbackStyle?.Medium);
    if (stepTracker.isTracking) {
      stepTracker.stopTracking();
    } else {
      await stepTracker.startTracking();
    }
  }, [stepTracker, settings.haptics]);

  return (
    <LinearGradient colors={t.sky} style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <View>
          <View style={styles.headerRow}>
            <Text style={styles.streakLabel}>DAY {streak} STREAK</Text>
            <ActivityPulse
              state={stepTracker.isTracking ? stepTracker.activityState : "idle"}
              cadence={stepTracker.cadence}
            />
          </View>
          <Text style={styles.title}>Pixel Islands</Text>
        </View>
        <View style={styles.headerButtons}>
          <TouchableOpacity style={styles.iconBtn} onPress={onOpenSettings}>
            <Text style={styles.iconBtnText}>⚙</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.iconBtn} onPress={onOpenThemes}>
            <Text style={styles.iconBtnEmoji}>{t.emoji}</Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* Island */}
      <View style={styles.islandContainer}>
        <View style={styles.islandInner}>
          <PixelIsland theme={theme} stage={stageIndex} floatOffset={floatOffset} tick={tick} />
        </View>
        <View style={styles.stageBadge}>
          <Text style={[styles.stageIcon, { color: t.accent }]}>✦</Text>
          <Text style={styles.stageName}>{currentStage.name}</Text>
          <Text style={styles.stageDot}>·</Text>
          <Text style={styles.stageDesc}>{currentStage.description}</Text>
        </View>
      </View>

      {/* Steps Card */}
      <View style={styles.stepsCard}>
        <View style={styles.stepsRow}>
          <View style={{ flex: 1 }}>
            <Text style={styles.stepsLabel}>TODAY'S STEPS</Text>
            <View style={styles.stepsCountRow}>
              <Text style={styles.stepsCount}>{steps.toLocaleString()}</Text>
              <Text style={styles.stepsGoal}>/ {goal.toLocaleString()}</Text>
            </View>
            {/* Metrics row */}
            <View style={styles.metricsRow}>
              <Text style={styles.metric}>
                <Text style={{ color: t.accent }}>↗ </Text>
                {settings.unit === "km" ? `${metrics.distanceKm} km` : `${metrics.distanceMi} mi`}
              </Text>
              <Text style={styles.metric}>
                <Text style={{ color: t.accent }}>♨ </Text>
                {metrics.calories} cal
              </Text>
              <Text style={styles.metric}>
                <Text style={{ color: t.accent }}>◷ </Text>
                {metrics.activeMinutes}m
              </Text>
            </View>
          </View>
          <CircularProgress progress={steps / goal} color={t.accent}>
            <Text style={styles.progressText}>{Math.round(Math.min(steps / goal, 1) * 100)}%</Text>
          </CircularProgress>
        </View>

        {/* Next stage progress */}
        {nextStage && (
          <View style={styles.nextStage}>
            <View style={styles.nextStageRow}>
              <Text style={styles.nextLabel}>Next: {nextStage.name}</Text>
              <Text style={styles.nextLabel}>{nextStage.minSteps.toLocaleString()}</Text>
            </View>
            <View style={styles.progressBar}>
              <View style={[styles.progressFill, { width: `${Math.min(progress, 1) * 100}%`, backgroundColor: t.accent }]} />
            </View>
          </View>
        )}

        {/* Action buttons */}
        <View style={styles.actions}>
          <TouchableOpacity
            style={[
              styles.trackBtn,
              stepTracker.isTracking
                ? { backgroundColor: "rgba(74,222,128,0.12)", borderColor: "rgba(74,222,128,0.3)" }
                : { backgroundColor: `${t.accent}22`, borderColor: `${t.accent}44` },
            ]}
            onPress={handleToggleTracking}
          >
            <Text style={[
              styles.trackBtnText,
              { color: stepTracker.isTracking ? "#4ade80" : t.accent },
            ]}>
              {stepTracker.isTracking
                ? `⏸ Tracking · +${stepTracker.sensorSteps}`
                : "◉ Start Tracking"}
            </Text>
          </TouchableOpacity>
          {[1000, 2000].map((n) => (
            <TouchableOpacity
              key={n}
              style={styles.addBtn}
              onPress={() => handleAddSteps(n)}
              activeOpacity={0.7}
            >
              <Text style={[styles.addBtnText, { color: t.accent }]}>
                +{n >= 1000 ? `${n / 1000}k` : n}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
      </View>

      {/* Week Bar Chart */}
      <View style={styles.weekCard}>
        {weekData.map((d, i) => {
          const h = Math.max(6, (d / goal) * 40);
          const isToday = i === 6;
          return (
            <View key={i} style={styles.weekCol}>
              <View style={styles.weekBarContainer}>
                <View
                  style={[
                    styles.weekBar,
                    {
                      height: h,
                      backgroundColor: isToday ? t.accent : d >= goal ? "rgba(255,255,255,0.2)" : "rgba(255,255,255,0.08)",
                    },
                  ]}
                />
              </View>
              <Text
                style={[
                  styles.weekDay,
                  { color: isToday ? t.accent : "rgba(255,255,255,0.3)", fontWeight: isToday ? "700" : "500" },
                ]}
              >
                {WEEK_DAYS[(new Date().getDay() + i) % 7]}
              </Text>
            </View>
          );
        })}
      </View>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: {
    flexDirection: "row", justifyContent: "space-between", alignItems: "center",
    paddingHorizontal: 24, paddingTop: 8,
  },
  headerRow: { flexDirection: "row", alignItems: "center", gap: 8 },
  streakLabel: { color: "rgba(255,255,255,0.5)", fontSize: 10, letterSpacing: 2, fontFamily: "Courier" },
  title: { color: "#fff", fontSize: 20, fontWeight: "700", marginTop: 2, fontFamily: "Courier" },
  headerButtons: { flexDirection: "row", gap: 8 },
  iconBtn: {
    width: 36, height: 36, borderRadius: 10, backgroundColor: "rgba(255,255,255,0.1)",
    borderWidth: 1, borderColor: "rgba(255,255,255,0.15)",
    alignItems: "center", justifyContent: "center",
  },
  iconBtnText: { fontSize: 14, color: "rgba(255,255,255,0.6)" },
  iconBtnEmoji: { fontSize: 18 },

  islandContainer: { flex: 1, alignItems: "center", justifyContent: "center", position: "relative" },
  islandInner: { alignItems: "center" },
  stageBadge: {
    position: "absolute", bottom: 16, flexDirection: "row", alignItems: "center", gap: 4,
    backgroundColor: "rgba(0,0,0,0.6)", paddingHorizontal: 16, paddingVertical: 6,
    borderRadius: 20, borderWidth: 1, borderColor: "rgba(255,255,255,0.1)",
  },
  stageIcon: { fontSize: 13 },
  stageName: { color: "#fff", fontSize: 11, fontWeight: "500", fontFamily: "Courier" },
  stageDot: { color: "rgba(255,255,255,0.4)", fontSize: 11 },
  stageDesc: { color: "rgba(255,255,255,0.5)", fontSize: 11, fontFamily: "Courier" },

  stepsCard: {
    marginHorizontal: 16, marginBottom: 8, backgroundColor: "rgba(0,0,0,0.45)",
    borderRadius: 20, borderWidth: 1, borderColor: "rgba(255,255,255,0.08)",
    padding: 20,
  },
  stepsRow: { flexDirection: "row", alignItems: "flex-end", justifyContent: "space-between" },
  stepsLabel: {
    color: "rgba(255,255,255,0.4)", fontSize: 10, letterSpacing: 2, marginBottom: 4, fontFamily: "Courier",
  },
  stepsCountRow: { flexDirection: "row", alignItems: "baseline", gap: 8 },
  stepsCount: { color: "#fff", fontSize: 40, fontWeight: "800", fontFamily: "Courier", letterSpacing: -2 },
  stepsGoal: { color: "rgba(255,255,255,0.3)", fontSize: 14, fontFamily: "Courier" },
  metricsRow: { flexDirection: "row", gap: 14, marginTop: 6 },
  metric: { color: "rgba(255,255,255,0.35)", fontSize: 10, fontFamily: "Courier" },
  progressText: { color: "#fff", fontSize: 13, fontWeight: "700", fontFamily: "Courier" },

  nextStage: { marginTop: 14 },
  nextStageRow: { flexDirection: "row", justifyContent: "space-between", marginBottom: 6 },
  nextLabel: { color: "rgba(255,255,255,0.4)", fontSize: 10, fontFamily: "Courier" },
  progressBar: { height: 4, borderRadius: 2, backgroundColor: "rgba(255,255,255,0.08)", overflow: "hidden" },
  progressFill: { height: "100%", borderRadius: 2 },

  actions: { flexDirection: "row", gap: 8, marginTop: 14 },
  trackBtn: {
    flex: 2, paddingVertical: 10, borderRadius: 10, borderWidth: 1,
    alignItems: "center", justifyContent: "center",
  },
  trackBtnText: { fontSize: 11, fontWeight: "700", fontFamily: "Courier" },
  addBtn: {
    flex: 1, paddingVertical: 10, borderRadius: 10, backgroundColor: "rgba(255,255,255,0.06)",
    borderWidth: 1, borderColor: "rgba(255,255,255,0.1)", alignItems: "center",
  },
  addBtnText: { fontSize: 12, fontWeight: "600", fontFamily: "Courier" },

  weekCard: {
    flexDirection: "row", justifyContent: "space-between", alignItems: "flex-end",
    marginHorizontal: 16, marginBottom: 8, backgroundColor: "rgba(0,0,0,0.35)",
    borderRadius: 16, borderWidth: 1, borderColor: "rgba(255,255,255,0.06)",
    paddingHorizontal: 20, paddingVertical: 14,
  },
  weekCol: { alignItems: "center", gap: 6 },
  weekBarContainer: { height: 40, justifyContent: "flex-end" },
  weekBar: { width: 24, borderRadius: 4 },
  weekDay: { fontSize: 10, fontFamily: "Courier" },
});
