# Pixel Islands

A step tracker built with Expo and React Native. The more you walk, the more your pixel-art island grows.

![Forest, volcano and cherry blossom islands, and the stats screen](docs/screens.png)

*Screenshots are from the web build with sample data.*

## What it does

- Your island has five stages. It starts as a bare rock and is fully grown at 10,000 steps.
- There are ten islands. You start with the forest and unlock the rest by walking further in a day, up to 35,000 steps for the coral reef.
- The stats screen shows distance, calories, active minutes, steps per hour and your streak.
- You set your own goal, stride length and weight. Everything is stored on the phone.

## Run it

```sh
npm install
npx expo start
```

Scan the QR code with Expo Go to count real steps. The web version (`npx expo start --web`) has no step sensor, so use the +1k and +2k buttons there.

## How it counts steps

The app uses the phone's pedometer through `expo-sensors`. If there isn't one, it reads the accelerometer 50 times a second and counts the peaks: smooth the signal, look for a peak above 1.2 g, and ignore anything within 280 ms of the last step. It also works out your cadence over the last ten seconds, and 140 steps a minute or more counts as running.

The islands are drawn pixel by pixel as SVG in `src/components/PixelIsland.js`. Volcano, crystal, mushroom, cherry blossom, haunted and coral each have their own drawing code. The other four share one island shape with different colours.

## License

MIT
