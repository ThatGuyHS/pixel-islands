import React from "react";
import { View, Text, StyleSheet } from "react-native";

export default function HourlyChart({ hourlySteps, accent, currentHour }) {
  const maxH = Math.max(...hourlySteps, 1);
  // Show 6am–10pm
  const start = 6;
  const end = 23;
  const visible = hourlySteps.slice(start, end);

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>HOURLY ACTIVITY</Text>
        <Text style={styles.peak}>Peak: {Math.max(...hourlySteps).toLocaleString()}</Text>
      </View>
      <View style={styles.bars}>
        {visible.map((val, i) => {
          const hour = start + i;
          const h = Math.max(2, (val / maxH) * 52);
          const isCurrent = hour === currentHour;
          return (
            <View key={i} style={styles.barCol}>
              <View
                style={[
                  styles.bar,
                  {
                    height: h,
                    backgroundColor: isCurrent ? accent : val > 0 ? `${accent}55` : "rgba(255,255,255,0.04)",
                  },
                ]}
              />
            </View>
          );
        })}
      </View>
      <View style={styles.labels}>
        <Text style={styles.label}>6am</Text>
        <Text style={styles.label}>12pm</Text>
        <Text style={styles.label}>6pm</Text>
        <Text style={styles.label}>10pm</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: "rgba(255,255,255,0.03)",
    borderRadius: 14,
    padding: 14,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.05)",
  },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 12,
  },
  title: {
    color: "rgba(255,255,255,0.5)",
    fontSize: 10,
    letterSpacing: 1.5,
    fontFamily: "Courier",
  },
  peak: {
    color: "rgba(255,255,255,0.25)",
    fontSize: 9,
    fontFamily: "Courier",
  },
  bars: {
    flexDirection: "row",
    alignItems: "flex-end",
    height: 56,
    gap: 2,
  },
  barCol: {
    flex: 1,
    alignItems: "center",
    justifyContent: "flex-end",
    height: "100%",
  },
  bar: {
    width: "100%",
    maxWidth: 14,
    borderRadius: 2,
  },
  labels: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginTop: 6,
  },
  label: {
    fontSize: 8,
    color: "rgba(255,255,255,0.2)",
    fontFamily: "Courier",
  },
});
