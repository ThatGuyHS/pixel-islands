import { useState, useEffect, useRef, useCallback } from "react";
import { Platform } from "react-native";

// Sensors are native-only — guard the import for web
let Pedometer = null;
let Accelerometer = null;
const isWeb = Platform.OS === "web";
if (!isWeb) {
  try {
    const sensors = require("expo-sensors");
    Pedometer = sensors.Pedometer;
    Accelerometer = sensors.Accelerometer;
  } catch {}
}

/**
 * Hybrid step tracker:
 * 1. Primary: expo-sensors Pedometer (CMPedometer on iOS / Google Fit on Android)
 * 2. Fallback: Raw accelerometer with peak-detection algorithm
 * 3. On web: sensors unavailable — returns a no-op tracker
 */
export function useStepTracker() {
  const [pedometerAvailable, setPedometerAvailable] = useState(isWeb ? false : null);
  const [pedometerSteps, setPedometerSteps] = useState(0);
  const [accelSteps, setAccelSteps] = useState(0);
  const [isTracking, setIsTracking] = useState(false);
  const [activityState, setActivityState] = useState("idle");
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
    peakThreshold: 1.2,
    valleyThreshold: 0.8,
    minInterval: 280,
    maxInterval: 2000,
  });

  // ─── Check Pedometer availability ────────────────────────────────
  useEffect(() => {
    if (!Pedometer) return;
    let mounted = true;
    Pedometer.isAvailableAsync()
      .then((available) => { if (mounted) setPedometerAvailable(available); })
      .catch(() => { if (mounted) setPedometerAvailable(false); });
    return () => { mounted = false; };
  }, []);

  // ─── Start native pedometer ──────────────────────────────────────
  const startPedometer = useCallback(() => {
    if (!Pedometer) return;
    try {
      const sub = Pedometer.watchStepCount((result) => {
        setPedometerSteps(result.steps);
      });
      subscriptionsRef.current.push(sub);
    } catch {}

    const start = new Date();
    start.setHours(0, 0, 0, 0);
    Pedometer.getStepCountAsync(start, new Date())
      .then((result) => {
        if (result?.steps) setPedometerSteps((prev) => Math.max(prev, result.steps));
      })
      .catch(() => {});
  }, []);

  // ─── Start accelerometer fallback ────────────────────────────────
  const startAccelerometer = useCallback(() => {
    if (!Accelerometer) return;
    try {
      Accelerometer.setUpdateInterval(20);

      const sub = Accelerometer.addListener(({ x, y, z }) => {
        const state = accelStateRef.current;
        const now = Date.now();
        const mag = Math.sqrt(x * x + y * y + z * z);

        state.buffer.push(mag);
        if (state.buffer.length > state.bufferSize) state.buffer.shift();
        const smoothed = state.buffer.reduce((a, b) => a + b, 0) / state.buffer.length;

        if (smoothed > state.lastPeakValue) { state.lastPeakValue = smoothed; state.isRising = true; }
        if (smoothed < state.lastValleyValue) { state.lastValleyValue = smoothed; }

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
            state.recentStepTimes.push(now);
            state.recentStepTimes = state.recentStepTimes.filter((t) => now - t < 10000);
            if (state.recentStepTimes.length >= 2) {
              const span = state.recentStepTimes[state.recentStepTimes.length - 1] - state.recentStepTimes[0];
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

        if (now - state.lastPeakTime > 3000 && state.lastPeakTime > 0) {
          setActivityState("idle");
          setCadence(0);
        }
      });

      subscriptionsRef.current.push(sub);
    } catch {}
  }, []);

  // ─── Public API ──────────────────────────────────────────────────
  const startTracking = useCallback(async () => {
    if (isTracking) return;

    // On web, sensors don't exist — just mark as "tracking" (manual-only mode)
    if (isWeb) {
      setIsTracking(true);
      return;
    }

    // Request pedometer permissions
    if (Pedometer) {
      try {
        const { status } = await Pedometer.requestPermissionsAsync();
        if (status === "granted" && pedometerAvailable) startPedometer();
      } catch {}
    }

    // Request accelerometer permissions
    if (Accelerometer) {
      try {
        const { status } = await Accelerometer.requestPermissionsAsync();
        if (status === "granted") startAccelerometer();
      } catch {}
    }

    setIsTracking(true);
  }, [isTracking, pedometerAvailable, startPedometer, startAccelerometer]);

  const stopTracking = useCallback(() => {
    subscriptionsRef.current.forEach((sub) => {
      try { if (sub && sub.remove) sub.remove(); } catch {}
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
        try { if (sub && sub.remove) sub.remove(); } catch {}
      });
    };
  }, []);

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
