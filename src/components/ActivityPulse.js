import React, { useEffect, useRef } from "react";
import { View, Text, Animated, StyleSheet } from "react-native";

const COLORS = { idle: "rgba(255,255,255,0.15)", walking: "#4ade80", running: "#f59e0b" };
const LABELS = { idle: "Idle", walking: "Walking", running: "Running" };

export default function ActivityPulse({ state, cadence }) {
  const pulseAnim = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    if (state === "idle") {
      pulseAnim.setValue(1);
      return;
    }
    const anim = Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, { toValue: 1.3, duration: 750, useNativeDriver: true }),
        Animated.timing(pulseAnim, { toValue: 1, duration: 750, useNativeDriver: true }),
      ])
    );
    anim.start();
    return () => anim.stop();
  }, [state, pulseAnim]);

  const color = COLORS[state] || COLORS.idle;

  return (
    <View style={styles.container}>
      <Animated.View
        style={[
          styles.dot,
          { backgroundColor: color, transform: [{ scale: state !== "idle" ? pulseAnim : 1 }] },
        ]}
      />
      <Text style={[styles.label, { color }]}>{LABELS[state]}</Text>
      {cadence > 0 && (
        <Text style={styles.cadence}>{cadence} spm</Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  label: {
    fontSize: 10,
    fontWeight: "600",
    fontFamily: "Courier",
  },
  cadence: {
    fontSize: 9,
    color: "rgba(255,255,255,0.3)",
    fontFamily: "Courier",
  },
});
