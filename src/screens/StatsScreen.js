import React from "react";
import { View, Text, ScrollView, StyleSheet } from "react-native";
import { THEMES, ISLAND_STAGES } from "../constants/theme";
import HourlyChart from "../components/HourlyChart";
import { useMetrics } from "../hooks/useMetrics";

export default function StatsScreen({
  steps, settings, theme, streak, bestStreak, unlockedCount, weekData, hourlySteps, stepTracker,
}) {
  const t = THEMES[theme];
  const goal = settings.goal;
  const metrics = useMetrics(steps, settings);
  const stageIndex = ISLAND_STAGES.reduce((acc, s, i) => (steps >= s.minSteps ? i : acc), 0);
  const currentHour = new Date().getHours();

  const weekTotal = weekData.reduce((a, b) => a + b, 0);
  const weekAvg = Math.round(weekTotal / 7);
  const bestDay = Math.max(...weekData);

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <Text style={styles.heading}>Your Journey</Text>

      {/* Streak */}
      <View style={styles.streakCard}>
        <View style={styles.streakIcon}>
          <Text style={{ fontSize: 22 }}>🔥</Text>
        </View>
        <View>
          <Text style={styles.streakValue}>{streak} {streak === 1 ? "day" : "days"}</Text>
          <Text style={styles.streakSub}>Current streak · Best: {bestStreak}</Text>
        </View>
      </View>

      {/* Hourly Chart */}
      <HourlyChart hourlySteps={hourlySteps} accent={t.accent} currentHour={currentHour} />

      {/* Today's Metrics */}
      <View style={styles.metricsGrid3}>
        {[
          { label: "Distance", value: settings.unit === "km" ? `${metrics.distanceKm}` : `${metrics.distanceMi}`, unit: settings.unit, color: t.accent },
          { label: "Calories", value: `${metrics.calories}`, unit: "kcal", color: "#f472b6" },
          { label: "Active", value: `${metrics.activeMinutes}`, unit: "min", color: "#38bdf8" },
        ].map((m) => (
          <View key={m.label} style={styles.metricCard}>
            <Text style={styles.metricLabel}>{m.label.toUpperCase()}</Text>
            <Text style={[styles.metricValue, { color: m.color }]}>{m.value}</Text>
            <Text style={styles.metricUnit}>{m.unit}</Text>
          </View>
        ))}
      </View>

      {/* Weekly Stats */}
      <View style={styles.statsGrid}>
        {[
          { label: "This Week", value: weekTotal.toLocaleString(), sub: "steps", color: t.accent },
          { label: "Daily Avg", value: weekAvg.toLocaleString(), sub: "steps", color: "#38bdf8" },
          { label: "Unlocked", value: `${unlockedCount}`, sub: `of ${Object.keys(THEMES).length} islands`, color: "#a78bfa" },
          { label: "Best Day", value: bestDay.toLocaleString(), sub: "steps", color: "#f472b6" },
        ].map((stat) => (
          <View key={stat.label} style={styles.statCard}>
            <Text style={styles.statLabel}>{stat.label.toUpperCase()}</Text>
            <Text style={[styles.statValue, { color: stat.color }]}>{stat.value}</Text>
            <Text style={styles.statSub}>{stat.sub}</Text>
          </View>
        ))}
      </View>

      {/* Sensor Status */}
      <View
        style={[
          styles.sensorCard,
          stepTracker.isTracking && { borderColor: "rgba(74,222,128,0.15)" },
        ]}
      >
        <View style={{ flex: 1 }}>
          <Text style={styles.sensorTitle}>Motion Sensor</Text>
          <Text style={styles.sensorSub}>
            {stepTracker.isTracking
              ? `Active · Pedometer: ${stepTracker.pedometerSteps} · Accel: ${stepTracker.accelSteps}`
              : stepTracker.pedometerAvailable === false
                ? "Pedometer not available — using accelerometer fallback"
                : "Start tracking from the home screen"}
          </Text>
        </View>
        <View
          style={[
            styles.sensorDot,
            stepTracker.isTracking && { backgroundColor: "#4ade80", shadowColor: "#4ade80", shadowOpacity: 0.5, shadowRadius: 4 },
          ]}
        />
      </View>

      {/* Island Collection */}
      <Text style={styles.sectionTitle}>Island Collection</Text>
      {ISLAND_STAGES.map((s, i) => (
        <View
          key={i}
          style={[
            styles.stageRow,
            i > stageIndex && { opacity: 0.4 },
          ]}
        >
          <View
            style={[
              styles.stageIcon,
              { backgroundColor: i <= stageIndex ? `${t.accent}22` : "rgba(255,255,255,0.04)" },
            ]}
          >
            <Text style={{ fontSize: 13, color: i <= stageIndex ? t.accent : "#555" }}>
              {i <= stageIndex ? "✦" : "?"}
            </Text>
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.stageRowName}>{i <= stageIndex ? s.name : "???"}</Text>
            <Text style={styles.stageRowSteps}>{s.minSteps.toLocaleString()} steps</Text>
          </View>
          {i <= stageIndex && <Text style={{ color: t.accent, fontSize: 11, fontWeight: "600" }}>✓</Text>}
        </View>
      ))}

      <View style={{ height: 40 }} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#0a0a0a" },
  content: { padding: 20 },
  heading: { color: "#fff", fontSize: 22, fontWeight: "700", marginBottom: 16, fontFamily: "Courier" },

  streakCard: {
    flexDirection: "row", alignItems: "center", gap: 12, padding: 18, borderRadius: 16,
    backgroundColor: "rgba(251,146,60,0.1)", borderWidth: 1, borderColor: "rgba(251,146,60,0.2)",
    marginBottom: 14,
  },
  streakIcon: {
    width: 44, height: 44, borderRadius: 12, backgroundColor: "rgba(251,146,60,0.2)",
    alignItems: "center", justifyContent: "center",
  },
  streakValue: { color: "#fb923c", fontSize: 26, fontWeight: "800", fontFamily: "Courier" },
  streakSub: { color: "rgba(255,255,255,0.4)", fontSize: 10, fontFamily: "Courier" },

  metricsGrid3: { flexDirection: "row", gap: 10, marginVertical: 14 },
  metricCard: {
    flex: 1, backgroundColor: "rgba(255,255,255,0.03)", borderWidth: 1,
    borderColor: "rgba(255,255,255,0.05)", borderRadius: 12, padding: 14, alignItems: "center",
  },
  metricLabel: { color: "rgba(255,255,255,0.35)", fontSize: 9, letterSpacing: 1, marginBottom: 6, fontFamily: "Courier" },
  metricValue: { fontSize: 22, fontWeight: "800", fontFamily: "Courier" },
  metricUnit: { color: "rgba(255,255,255,0.2)", fontSize: 9, marginTop: 2, fontFamily: "Courier" },

  statsGrid: {
    flexDirection: "row", flexWrap: "wrap", gap: 10, marginBottom: 14,
  },
  statCard: {
    width: "48%", backgroundColor: "rgba(255,255,255,0.04)", borderWidth: 1,
    borderColor: "rgba(255,255,255,0.06)", borderRadius: 14, padding: 14,
  },
  statLabel: { color: "rgba(255,255,255,0.4)", fontSize: 9, letterSpacing: 1.5, marginBottom: 6, fontFamily: "Courier" },
  statValue: { fontSize: 22, fontWeight: "800", fontFamily: "Courier" },
  statSub: { color: "rgba(255,255,255,0.25)", fontSize: 9, marginTop: 2, fontFamily: "Courier" },

  sensorCard: {
    flexDirection: "row", alignItems: "center", gap: 12, padding: 14, borderRadius: 14,
    backgroundColor: "rgba(255,255,255,0.03)", borderWidth: 1, borderColor: "rgba(255,255,255,0.05)",
    marginBottom: 14,
  },
  sensorTitle: { color: "#fff", fontSize: 13, fontWeight: "600", fontFamily: "Courier" },
  sensorSub: { color: "rgba(255,255,255,0.35)", fontSize: 10, marginTop: 2, fontFamily: "Courier" },
  sensorDot: {
    width: 10, height: 10, borderRadius: 5, backgroundColor: "rgba(255,255,255,0.15)",
  },

  sectionTitle: { color: "#fff", fontSize: 14, fontWeight: "600", marginVertical: 12, fontFamily: "Courier" },
  stageRow: {
    flexDirection: "row", alignItems: "center", gap: 14, padding: 10, borderRadius: 12,
    backgroundColor: "rgba(255,255,255,0.03)", borderWidth: 1, borderColor: "rgba(255,255,255,0.05)",
    marginBottom: 8,
  },
  stageIcon: {
    width: 32, height: 32, borderRadius: 8, alignItems: "center", justifyContent: "center",
  },
  stageRowName: { color: "#fff", fontSize: 12, fontWeight: "600", fontFamily: "Courier" },
  stageRowSteps: { color: "rgba(255,255,255,0.3)", fontSize: 9, fontFamily: "Courier" },
});
