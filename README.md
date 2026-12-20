# 🖐️ HandMusic

> **Play music with your hands — no controller needed.**

HandMusic is a real-time, browser-based musical instrument that uses your webcam and hand gestures to control pitch, volume, reverb, filter, and vibrato. It runs entirely in the browser using **MediaPipe Hands** for gesture tracking and the **Web Audio API** for sound synthesis.

---

## 🎬 Demo

Open `index.html` in any modern browser (Chrome recommended), grant camera access, and start playing!

---

## 📁 File Structure

```
handmusic/
├── index.html          # App shell — HTML markup only
├── README.md           # This file
├── css/
│   └── style.css       # All styling (dark theme, layout, animations)
├── js/
│   ├── scales.js       # Musical scales, note names, MIDI helpers
│   ├── audio.js        # Web Audio API engine (oscillator, reverb, filter, vibrato)
│   ├── background.js   # Animated particle background
│   ├── gestures.js     # Hand gesture math (spread, pinch, fist detection)
│   ├── ui.js           # DOM updates (parameter bars, pitch ruler, badges)
│   ├── visualizer.js   # Real-time waveform canvas
│   └── main.js         # Entry point — MediaPipe wiring & event listeners
└── assets/             # Folder for future icons, sounds, or images
```

---

## 🎵 How to Play

| Gesture | Hand | Effect |
|---|---|---|
| **Raise / lower wrist** | Left ✋ | Controls **pitch** (note selection) |
| **Raise / lower wrist** | Right ✋ | Controls **volume** |
| **Spread fingers wide** | Left 🖐️ | Opens the **filter** (brighter tone) |
| **Spread fingers wide** | Right 🖐️ | Increases **reverb** (wet mix) |
| **Pinch index + thumb** | Left 🤏 | Adds **vibrato** intensity |
| **Close a fist** | Right ✊ | **Mutes** all sound |

---

## 🎛️ Controls (Sidebar)

- **Scale / Key** — Switch between Major, Minor, Pentatonic, Blues, Dorian, or Chromatic scales
- **Oscillator** — Choose the synth waveform: Sine, Triangle, Sawtooth, or Square
- **Live Parameters** — Real-time readout of Pitch, Volume, Filter, Reverb, and Vibrato
- **Waveform** — Live oscilloscope of the audio output

---

## 🛠️ Technology

| Library / API | Purpose |
|---|---|
| [MediaPipe Hands](https://google.github.io/mediapipe/solutions/hands) | Real-time hand landmark detection via webcam |
| [Web Audio API](https://developer.mozilla.org/en-US/docs/Web/API/Web_Audio_API) | Oscillator, filter, convolver reverb, LFO vibrato |
| Vanilla HTML / CSS / JS | UI, layout, animations — zero frameworks |
| [Google Fonts — Outfit](https://fonts.google.com/specimen/Outfit) | Typography |

---

## 🚀 Getting Started

No build step or npm install required.

1. **Clone or download** this folder.
2. Open `index.html` directly in **Google Chrome** (or any Chromium-based browser).
3. Allow camera access — the app requests permission automatically on load. (If your browser requires a tap first, click **🎬 Start Camera** and the prompt appears right away.)
4. Move your hands in front of the camera to make music!

> **Note:** The app must be served over `http://localhost` or `https://` for camera access in some browsers. You can use any simple static server, e.g.:
> ```bash
> npx serve .
> # or
> python -m http.server
> ```

---

## 🌐 Browser Compatibility

| Browser | Status |
|---|---|
| Chrome / Edge (latest) | ✅ Full support |
| Firefox | ⚠️ Partial (MediaPipe may vary) |
| Safari | ⚠️ Limited Web Audio support |

---

## 📜 License

MIT — free to use, modify, and share.
