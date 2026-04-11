import { useMemo } from "react";

/**
 * Derives distance, calories, and active minutes from step count + user settings.
 *
 * - Distance: steps × stride length
 * - Calories: MET-based estimate scaled by body weight
 *   Walking ≈ 3.5 METs → ~0.04 cal/step/kg at moderate pace
 * - Active minutes: steps / average cadence
 */
export function useMetrics(steps, settings) {
  return useMemo(() => {
    const strideM = (settings.strideLength || 75) / 100;
    const distanceKm = (steps * strideM) / 1000;
    const distanceMi = distanceKm * 0.621371;
    const weight = settings.weight || 70;
    const calories = Math.round(steps * 0.04 * (weight / 70));
    const activeMinutes = Math.round(steps / 110);

    return {
      distanceKm: Math.round(distanceKm * 100) / 100,
      distanceMi: Math.round(distanceMi * 100) / 100,
      calories,
      activeMinutes,
    };
  }, [steps, settings.strideLength, settings.weight]);
}
