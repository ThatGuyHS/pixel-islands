import { useState, useEffect, useRef, useCallback } from "react";
import { Platform } from "react-native";
import { Pedometer, Accelerometer } from "expo-sensors";

/**
 * Hybrid step tracker:
 * 1. Primary: expo-sensors Pedometer (uses CMPedometer on iOS / Google Fit on Android)
 * 2. Fallback: Raw accelerometer with peak-detection algorithm
 *
 * Returns combined step count, activity state, and cadence.
 */
export function useStepTracker() {
  const [pedometerAvailable, setPedometerAvailable] = useState(null);
  const [pedometerSteps, setPedometerSteps] = useState(0);
  const [accelSteps, setAccelSteps] = useState(0);
  const [isTracking, setIsTracking] = useState(false);
  const [activityState, setActivityState] = useState("idle"); // idle | walking | running
  const [cadence, setCadence] = useState(0);

  const subscriptionsRef = useRef([]);
  const accelStateRef = useRef({
    buffer: [],
    bufferSize: 8,
    lastPeakTime: 0,
    lastValleyValue: Infinity,
    lastPeakValue: -Infinity,
    isRising: false,
    recentStepTimes: [],
    // Tuned thresholds
    peakThreshold: 1.2,
    valleyThreshold: 0.8,
    minInterval: 280,
    maxInterval: 2000,
  });

  // ─── Check Pedometer availability ────────────────────────────────
  useEffect(() => {
    let mounted = true;
    Pedometer.isAvailableAsync().then((available) => {
      if (mounted) setPedometerAvailable(available);
    });
    return () => { mounted = false; };
  }, []);

  // ─── Start native pedometer ──────────────────────────────────────
  const startPedometer = useCallback(() => {
    // Subscribe to live step updates
    const sub = Pedometer.watchStepCount((result) => {
      setPedometerSteps(result.steps);
    });
    subscriptionsRef.current.push(sub);

    // Also get today's historical steps (backfill from HealthKit/Google Fit)
    const start = new Date();
    start.setHours(0, 0, 0, 0);
    Pedometer.getStepCountAsync(start, new Date()).then((result) => {
      if (result?.steps) {
        setPedometerSteps((prev) => Math.max(prev, result.steps));
      }
    }).catch(() => {});
  }, []);

  // ─── Start accelerometer fallback ────────────────────────────────
  const startAccelerometer = useCallback(() => {
    Accelerometer.setUpdateInterval(20); // 50Hz sampling

    const sub = Accelerometer.addListener(({ x, y, z }) => {
      const state = accelStateRef.current;
      const now = Date.now();

      // expo-sensors accelerometer returns values in g (1g = 9.8m/s²)
      // At rest, total magnitude ≈ 1g
      const mag = Math.sqrt(x * x + y * y + z * z);

      // Low-pass filter
      state.buffer.push(mag);
      if (state.buffer.length > state.bufferSize) state.buffer.shift();
      const smoothed = state.buffer.reduce((a, b) => a + b, 0) / state.buffer.length;

      // Track peak
      if (smoothed > state.lastPeakValue) {
        state.lastPeakValue = smoothed;
        state.isRising = true;
      }
      if (smoothed < state.lastValleyValue) {
        state.lastValleyValue = smoothed;
      }

      // Detect step: rising→falling, peak above threshold, valley below threshold
      if (
        state.isRising &&
        smoothed < state.lastPeakValue - 0.1 &&
        state.lastPeakValue > state.peakThreshold &&
        state.lastValleyValue < state.valleyThreshold &&
        now - state.lastPeakTime > state.minInterval
      ) {
        const elapsed = now - state.lastPeakTime;
        if (elapsed < state.maxInterval || state.lastPeakTime === 0) {
          setAccelSteps((s) => s + 1);

          // Cadence tracking
          state.recentStepTimes.push(now);
          state.recentStepTimes = state.recentStepTimes.filter((t) => now - t < 10000);

          if (state.recentStepTimes.length >= 2) {
            const span =
              state.recentStepTimes[state.recentStepTimes.length - 1] -
              state.recentStepTimes[0];
            if (span > 0) {
              const spm = Math.round(((state.recentStepTimes.length - 1) / span) * 60000);
              setCadence(spm);
              setActivityState(spm >= 140 ? "running" : "walking");
            }
          }
        }

        state.lastPeakTime = now;
        state.lastPeakValue = -Infinity;
        state.lastValleyValue = Infinity;
        state.isRising = false;
      }

      // Idle detection: no step for 3 seconds
      if (now - state.lastPeakTime > 3000 && state.lastPeakTime > 0) {
        setActivityState("idle");
        setCadence(0);
      }
    });

    subscriptionsRef.current.push(sub);
  }, []);

  // ─── Public API ──────────────────────────────────────────────────
  const startTracking = useCallback(async () => {
    if (isTracking) return;

    // Request permissions
    const { status } = await Pedometer.requestPermissionsAsync().catch(() => ({ status: "denied" }));

    if (status === "granted" && pedometerAvailable) {
      startPedometer();
    }

    // Always start accelerometer as supplement (for cadence/activity detection)
    // and as fallback if pedometer not available
    const accelPerm = await Accelerometer.requestPermissionsAsync().catch(() => ({ status: "denied" }));
    if (accelPerm.status === "granted") {
      startAccelerometer();
    }

    setIsTracking(true);
  }, [isTracking, pedometerAvailable, startPedometer, startAccelerometer]);

  const stopTracking = useCallback(() => {
    subscriptionsRef.current.forEach((sub) => {
      if (sub && sub.remove) sub.remove();
    });
    subscriptionsRef.current = [];
    setIsTracking(false);
    setActivityState("idle");
    setCadence(0);
  }, []);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      subscriptionsRef.current.forEach((sub) => {
        if (sub && sub.remove) sub.remove();
      });
    };
  }, []);

  // Return the best step count available
  // Pedometer is authoritative when available; accel is fallback
  const sensorSteps = pedometerAvailable ? Math.max(pedometerSteps, accelSteps) : accelSteps;

  return {
    sensorSteps,
    pedometerSteps,
    accelSteps,
    isTracking,
    pedometerAvailable,
    activityState,
    cadence,
    startTracking,
    stopTracking,
  };
}
