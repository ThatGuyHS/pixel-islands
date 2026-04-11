# 🏝️ Pixel Islands

A step tracker that turns your daily activity into growing floating islands in a pixel-art world.

Instead of focusing only on numbers, Pixel Islands makes step tracking feel rewarding and relaxing. Walk more, grow your island, and keep the streak going.

## Features

- **Real step tracking** — Hybrid pedometer using native CMPedometer/Google Fit + accelerometer fallback with peak-detection algorithm
- **10 unique island themes** — Each with completely different shapes, animations, and progression:
  - 🌲 **Forest** — Classic trees and wildlife
  - 🌴 **Tropical** — Sun-drenched palm paradise
  - ❄️ **Arctic** — Frozen tundra under aurora skies
  - 🏜️ **Desert** — Sunbaked dunes at sunset
  - 🌋 **Volcano** — Erupting cone with flowing lava streams
  - 💎 **Crystal** — Magical crystal formations with glowing arches
  - 🍄 **Mushroom** — Giant mushrooms with fairy ring and floating spores
  - 🌸 **Sakura** — Japanese garden with falling cherry blossoms and torii gate
  - 👻 **Haunted** — Spooky island with ghosts, bats, and fog
  - 🐠 **Coral Reef** — Underwater paradise with swimming fish and treasure
- **5-stage island evolution** — Islands grow from a bare rock to a full paradise as you walk
- **Activity detection** — Real-time walking/running detection with cadence tracking
- **Metrics dashboard** — Distance, calories, active minutes, hourly activity chart
- **Streak tracking** — Daily streaks with best-streak records
- **Home screen widgets** — Small, medium, and large widget previews
- **Haptic feedback** — Tactile response on interactions
- **Persistent storage** — All data saved locally via AsyncStorage

## Tech Stack

- **Expo SDK 54** / React Native
- **expo-sensors** — Pedometer + Accelerometer APIs
- **expo-haptics** — Tactile feedback
- **react-native-svg** — Pixel-art island renderer
- **@react-navigation/bottom-tabs** — Tab navigation
- **@react-native-async-storage** — Local data persistence

## Getting Started

```bash
# Install dependencies
npm install

# Start Expo dev server
npx expo start

# Run on device
npx expo start --ios     # iOS simulator
npx expo start --android # Android emulator
```

Scan the QR code with Expo Go on your phone to test on a real device with actual step tracking.

## Project Structure

```
PixelIslands/
├── App.js                          # Root: navigation, state, persistence
├── src/
│   ├── constants/
│   │   └── theme.js                # 10 themes, island stages, settings
│   ├── hooks/
│   │   ├── useStepTracker.js       # Hybrid pedometer + accelerometer engine
│   │   └── useMetrics.js           # Distance, calories, active minutes
│   ├── components/
│   │   ├── PixelIsland.js          # SVG pixel renderer (7 island types)
│   │   ├── CircularProgress.js     # Step progress ring
│   │   ├── HourlyChart.js          # 24-hour activity bar chart
│   │   └── ActivityPulse.js        # Live walking/running indicator
│   ├── screens/
│   │   ├── HomeScreen.js           # Island view + step counter
│   │   ├── StatsScreen.js          # Metrics, streaks, hourly chart
│   │   └── SettingsScreen.js       # Goal, stride, weight, themes
│   └── utils/
│       └── storage.js              # AsyncStorage persistence layer
├── app.json                        # Expo config with permissions
└── package.json
```

## How Step Tracking Works

Pixel Islands uses a hybrid approach:

1. **Primary: Native Pedometer** — `expo-sensors` Pedometer reads CMPedometer (iOS) or Google Fit (Android) for hardware-accurate step counts including background steps
2. **Fallback: Accelerometer** — Raw 50Hz accelerometer data processed through a peak-detection algorithm (8-sample low-pass filter, 1.2g peak threshold, 280ms minimum interval) for devices without pedometer access
3. **Activity Detection** — Cadence calculated from a 10-second sliding window of step timestamps. <140 spm = walking, ≥140 spm = running

## License

MIT
