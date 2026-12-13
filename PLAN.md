# Development Plan: Interactive 3D iPhone Archive (iPhone X — 2026)

> **Status:** Implemented

## 1. Project Scope & Architecture

- **Tech Stack:** `React 19` + `TypeScript` + `Vite` + `Tailwind CSS` + `Three.js` (`@react-three/fiber`, `@react-three/drei`, `@react-three/postprocessing`).
- **Model Coverage:** All 38 official iPhone models released from **iPhone X (2017)** through **2026**, grouped by release year and filterable by lineup category.
- **Official Colorways:** Strictly accurate colors and PBR finishes per generation (polished surgical stainless steel, anodized aluminum, brushed Grade 5 titanium, glossy glass, textured matte glass, matte ceramic).
- **Interactive Flashlight with Studio Auto-Dimming:** Toggling the rear True Tone LED smoothly dims studio lighting and activates a volumetric light frustum, real `SpotLight`, soft radial LED glow, and `Bloom`.
- **Interactive Hover Inspector:** Hovering over rear/front camera lenses, LiDAR, flash, display, buttons, hinge, or charging port highlights the hardware component with a subtle white contour, displays an unclipped HUD inspector card, and syncs bi-directionally with the specifications panel.
- **Authentic Stock Wallpapers & Screen Power Control:** Procedural generation- and finish-accurate stock wallpapers with era-appropriate iOS Lock Screen typography plus smooth screen power-off to black glass.

---

## 2. Complete Lineup (38 Models)

| Year | Models | Key 3D Hardware Traits |
| :--- | :--- | :--- |
| **2017** | iPhone X | Rounded stainless steel frame, wide Notch, vertical dual-camera pill, Lightning |
| **2018** | iPhone XS, XS Max, XR | Steel (XS) / aluminum (XR), single (XR) or vertical dual-camera pill |
| **2019** | iPhone 11, 11 Pro, 11 Pro Max | First square camera plateau (dual & triple), textured matte glass on Pro |
| **2020** | iPhone SE (2nd gen), 12 mini, 12, 12 Pro, 12 Pro Max | Flat-edge return (12), LiDAR on 12 Pro; classic Touch ID Home chassis on SE |
| **2021** | iPhone 13 mini, 13, 13 Pro, 13 Pro Max | Narrower Notch, diagonal dual cameras (13 / mini), larger Pro lenses |
| **2022** | iPhone SE (3rd gen), 14, 14 Plus, 14 Pro, 14 Pro Max | Dynamic Island debut (14 Pro), 48MP Quad-Pixel camera array |
| **2023** | iPhone 15, 15 Plus, 15 Pro, 15 Pro Max | USB-C transition, Dynamic Island across lineup, Titanium & Action Button (Pro) |
| **2024** | iPhone 16, 16 Plus, 16 Pro, 16 Pro Max | Vertical pill camera module (16 / Plus), Camera Control sapphire button |
| **2025** | iPhone 16e, iPhone 17, iPhone Air, 17 Pro, 17 Pro Max | Entry 16e, ultra-thin 5.64 mm titanium iPhone Air, full-width Pro camera bar |
| **2026** | iPhone 17e, 18 Pro, 18 Pro Max, iPhone Duo | 17e; 18 Pro / Pro Max (compact Dynamic Island, variable aperture); foldable iPhone Duo |

---

## 3. Project Structure

```text
├── index.html
├── package.json
├── tsconfig.json
├── vite.config.ts
├── README.md
├── PLAN.md
├── .github/workflows/deploy.yml
└── src/
    ├── main.tsx
    ├── App.tsx
    ├── index.css
    ├── types/
    │   └── iphone.ts
    ├── data/
    │   ├── iphones.ts
    │   └── generations/
    ├── components/
    │   ├── scene/
    │   │   ├── PhoneScene.tsx
    │   │   ├── CameraRig.tsx
    │   │   ├── ProceduralPhone.tsx
    │   │   ├── FoldablePhone.tsx
    │   │   ├── CameraModule.tsx
    │   │   ├── FlashlightBeam.tsx
    │   │   ├── ScreenSurface.tsx
    │   │   ├── SideControls.tsx
    │   │   └── HoverTooltip3D.tsx
    │   └── ui/
    │       ├── SidebarCatalog.tsx
    │       ├── SpecsPanel.tsx
    │       └── ViewportControls.tsx
    └── utils/
        ├── geometry.ts
        ├── materials.ts
        ├── partInfo.ts
        └── wallpapers.ts
```

---

## 4. Performance & Rendering Strategy

- Parametric procedural 3D generation keeps the entire 38-model app bundle lightweight (~37 KB gzipped) instead of loading hundreds of megabytes of static `.glb` assets.
- Explicit `.dispose()` lifecycle cleanup prevents WebGL GPU memory leaks when switching models or finishes.
- Hardware 4× MSAA combined with `SMAA (High)` and a baked 1024px studio cubemap (`frames={1}`) delivers crisp, stair-step-free silhouettes and reflections at 60 FPS.
- All smooth animations (orbit damping, flashlight fade, studio auto-dimming, Duo hinge fold, OLED power toggle) run directly inside `useFrame` without triggering React re-renders.
