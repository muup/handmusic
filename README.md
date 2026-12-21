<div align="center">

# 🖐️ HandMusic

**Play music with your hands — no controller needed.**

![MediaPipe](https://img.shields.io/badge/MediaPipe-Hands-0097A7?style=flat-square)
![Web Audio API](https://img.shields.io/badge/Web_Audio_API-Synth-FF6B6B?style=flat-square)
![Electron](https://img.shields.io/badge/Electron-31-47848F?style=flat-square&logo=electron&logoColor=white)
![License: MIT](https://img.shields.io/badge/License-MIT-yellow?style=flat-square)

</div>

HandMusic is a real-time musical instrument that turns webcam hand gestures into expressive synthesis — controlling pitch, volume, filter cutoff, reverb, and vibrato directly in the browser or as a standalone Windows desktop app via **Electron**.

---

## 🎵 How to Play

| Gesture | Hand | Effect |
| :--- | :--- | :--- |
| **Raise / lower wrist** | Left ✋ | Controls **pitch** (note selection) |
| **Raise / lower wrist** | Right ✋ | Controls **volume** |
| **Spread fingers wide** | Left 🖐️ | Opens the **filter** (brighter tone) |
| **Spread fingers wide** | Right 🖐️ | Increases **reverb** (wet mix) |
| **Pinch index + thumb** | Left 🤏 | Adds **vibrato** intensity |
| **Close a fist** | Right ✊ | **Mutes** all sound |

## 🎛️ Controls

- **Scale / Key** — Major, Minor, Pentatonic, Blues, Dorian, or Chromatic
- **Oscillator** — Sine, Triangle, Sawtooth, or Square
- **Live Parameters** — Real-time readout of Pitch, Volume, Filter, Reverb, and Vibrato
- **Waveform** — Live oscilloscope canvas

## 📁 Project Structure

```text
handmusic/
├── index.html          # App shell
├── electron-main.js    # Electron desktop wrapper
├── package.json        # Electron & electron-builder config
├── css/
│   └── style.css       # Dark theme, layout & animations
├── js/
│   ├── scales.js       # Musical scales, note names & MIDI helpers
│   ├── audio.js        # Web Audio API engine (oscillator, reverb, filter, vibrato)
│   ├── background.js   # Animated particle background
│   ├── gestures.js     # Hand gesture math (spread, pinch, fist)
│   ├── ui.js           # DOM updates (bars, pitch ruler, badges)
│   ├── visualizer.js   # Real-time waveform canvas
│   └── main.js         # Entry point — MediaPipe wiring & event listeners
└── assets/             # Local MediaPipe models & Outfit font
```

## 🚀 Getting Started

### Browser Mode
Serve locally (required for webcam permissions in most browsers):

```bash
npx serve .
# or
python -m http.server
```

Open the local URL in Chrome/Edge, click **Start Camera**, grant webcam access, and move your hands to play!

### Desktop App (Electron)
```bash
npm install
npm start

# Package portable Windows build
npm run build
```

## 🌐 Browser Compatibility

| Browser | Status |
| :--- | :--- |
| Chrome / Edge (latest) | ✅ Full support |
| Firefox | ⚠️ Partial (MediaPipe may vary) |
| Safari | ⚠️ Limited Web Audio support |

## 📜 License

MIT — free to use, modify, and share.
