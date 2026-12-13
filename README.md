# iPhone 3D Archive (iPhone X — 2026)

An interactive browser-based 3D encyclopedia showcasing every official iPhone model from **iPhone X (2017)** through **iPhone 18 Pro Max** and the foldable **iPhone Duo (2026)**.

**Live Demo:** https://nomerol.github.io/iphone-3d-archive/

## Features

- **38 Models in Real Physical Scale (mm):** True-to-life millimeter proportions across the entire lineup — from the compact `iPhone 13 mini` and ultra-thin `iPhone Air (5.64 mm)` to `iPhone 18 Pro Max` and the foldable `iPhone Duo`.
- **Official Lineup Finishes:** Switch exclusively between the official colors and surface materials (stainless steel, aluminum, titanium, glossy/matte glass, matte ceramic) released for each specific model.
- **True Tone Flashlight with Auto-Dimming Studio:** Activate the rear LED flash for a realistic volumetric light cone, real-time `SpotLight`, `Bloom` glow, and smooth automatic studio dimming.
- **Display Power Toggle & Authentic Stock Wallpapers:** Every generation ships with its signature out-of-the-box colorway-matched wallpaper and era-accurate iOS Lock Screen clock, with smooth OLED/LCD power-off to reflective black glass.
- **Foldable iPhone Duo Mechanism:** Smooth 3D open/close hinge animation with independent camera positioning.
- **Interactive Hardware Inspector:** Hover over individual camera lenses (sensor, megapixels, aperture, focal length, zoom, stabilization), LiDAR, flash, display, buttons, or charging port for subtle white 3D highlights and bi-directional sync with the right-hand specs panel.
- **Anti-Aliasing & Performance:** Hardware 4× MSAA + SMAA High post-processing, baked 1024px studio environment cubemap (zero external HDRI downloads), and proper WebGL resource disposal (~37 KB gzipped app bundle).

## Tech Stack

- **React 19 + TypeScript + Vite 6 + Tailwind CSS 4**
- **Three.js + React Three Fiber + Drei + Postprocessing**

## Local Development

```bash
npm install
npm run dev
```

## Production Build

```bash
npm run build
```
