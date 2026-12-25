<div align="center">

<img src="icons/icon128.png" alt="Tab Pet Icon" width="92" />

# 🐾 Tab Pet — Lifelike Browser Companion

**A quiet, lifelike cat companion that walks, naps, and plays along the bottom of your browser.**

[![Manifest V3](https://img.shields.io/badge/Chrome_Extension-Manifest_V3-1F5A5B?style=for-the-badge&logo=googlechrome&logoColor=white)](manifest.json)
[![Version](https://img.shields.io/badge/Version-1.0.0-2B3139?style=for-the-badge)](manifest.json)
[![Zero Network](https://img.shields.io/badge/Network_Requests-Zero-1F5A5B?style=for-the-badge)](background.js)
[![Local Only](https://img.shields.io/badge/Storage-100%25_Local-2B3139?style=for-the-badge)](background.js)

[Features](#-features) • [Interactions](#-interactions) • [Customization](#-customization) • [Installation](#-installation) • [Privacy](#-privacy--architecture)

</div>

---

## ✨ Overview

**Tab Pet** is a lightweight Chrome Extension (Manifest V3) that adds a calm, canvas-rendered cat companion to the bottom edge of your web tabs. Designed to feel cozy without ever getting in your way, it runs inside an isolated Shadow DOM overlay, pauses automatically on hidden tabs, and stores everything strictly on your device.

---

## 🌟 Features

- **🐱 Autonomous Lifelike Behavior** — Walks across the bottom of your screen, sits, curls into a loaf, blinks naturally, sways a 6-segment tail, greets you based on the time of day, and drifts off to sleep when you step away.
- **🎾 Interactive Physics & Fetch** — Tap your cat to make it jump, press and hold to pick up a bouncing ball and toss it for a game of fetch, or drop a ball anytime from the popup.
- **🎉 Task Cheer Celebrations** — Finished a task? Click **Cheer task** in the popup for a happy leap, confetti burst, and quick encouragement.
- **💧 Gentle Wellness Reminders** — Optional `chrome.alarms` reminders prompt you to drink water (every 45 minutes) and rest your eyes (every 60 minutes).
- **🪶 Non-Intrusive & Accessible** — Mounted inside an isolated Shadow DOM canvas strip (`pointer-events: none` outside the cat hitbox) so webpages stay 100% clickable, host CSS never leaks in, and `prefers-reduced-motion` automatically softens animations.

---

## 🎮 Interactions

| Action | How to Trigger | What Happens |
| :--- | :--- | :--- |
| **Jump** | Quick click / tap on the cat | Squash-and-stretch hop into the air |
| **Play Fetch** | Click & hold on the cat (`≥ 0.24s`), drag, then release | Holds a ball, follows your cursor, and chases the throw |
| **Wake Up** | Move your cursor near the sleeping cat | Gently wakes up from its nap and sits |
| **Drop Ball** | Popup → **Drop ball** | Drops a bouncing ball onto the floor to chase |
| **Cheer Task** | Popup → **Cheer task** | Celebratory jump with confetti and a message |
| **Show / Hide** | Popup header → **Hide** / **Show** | Instantly toggles visibility across tabs |

---

## 🎨 Customization

Open the **Tab Pet** popup from your Chrome toolbar to personalize your companion in real time:

- **Pet Name** — Name your companion (up to 20 characters; defaults to `Milo`).
- **Quiet Mode** — Slows movement speed and softens jump height for distraction-free focus.
- **Wellness Reminders** — Toggle water and eye-break whisper bubbles on or off.
- **4 Accessories** — `None`, `Bowler Hat`, `Glasses`, or `Hat & Glasses`.

### Fur Coats

| Coat ID | Display Name | Look & Palette |
| :--- | :--- | :--- |
| `ginger-tabby` | **Ginger Tabby** | Warm ginger coat with striped tail & golden-green eyes |
| `charcoal-smoke` | **Charcoal Smoke** | Deep slate charcoal coat with soft golden-green eyes |
| `cream-siamese` | **Cream Siamese** | Warm cream coat, dark chocolate ear points & sky-blue eyes |
| `tuxedo` | **Tuxedo** | Sleek charcoal-black coat with bright lime-gold eyes |
| `russian-blue` | **Russian Blue** | Cool blue-grey coat with emerald-green eyes |
| `calico` | **Calico** | Soft ivory coat with warm rose-peach nose & golden eyes |

---

## 🚀 Installation

Install Tab Pet locally in 4 quick steps:

1. **Clone or download** this repository:
   ```bash
   git clone https://github.com/SanjuHardy04/Tab-cat-pet.git
   ```
   *(Or click **Code → Download ZIP** and extract the folder.)*
2. Open Chrome and go to `chrome://extensions`.
3. Toggle **Developer mode** **ON** in the top-right corner.
4. Click **Load unpacked** and select the downloaded project folder.

---

## 🔒 Privacy & Architecture

Tab Pet is built to be completely offline and privacy-first:

- **Zero network requests** — No telemetry, analytics, external APIs, or remote assets.
- **No camera, mic, or page reading** — Never inspects or reads webpage content.
- **Minimal permissions** — Requests only what is needed in [`manifest.json`](manifest.json):
  - `storage`: Saves your pet name, coat, accessory, visibility, quiet mode, and reminder preferences locally under `chrome.storage.local` (`tab-pet:settings:v1`).
  - `alarms`: Schedules local water (`45 min`) and eye-break (`60 min`) reminder chimes in [`background.js`](background.js).
- **Browser boundaries** — Runs on `http://*/*` and `https://*/*` pages; Chrome restricts all extensions from drawing on internal browser pages (`chrome://*`, `chrome://settings`), and Tab Pet intentionally skips PDFs and embedded iframes.

<details>
<summary><strong>📁 Project Structure</strong></summary>

```text
Tab-cat-pet/
├── manifest.json     # Extension configuration (Manifest V3)
├── background.js     # Service worker for defaults & wellness reminder alarms
├── content.js        # Shadow DOM canvas renderer, physics & cat behaviors
├── popup.html        # Toolbar popup markup
├── popup.css         # Minimalist popup styling
├── popup.js          # Local storage sync & popup actions
├── icons/            # Extension icons (16px, 48px, 128px)
└── README.md         # Documentation
```

</details>
