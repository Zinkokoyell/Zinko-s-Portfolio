# PORTFOLIO_CONTEXT.md — Single Source of Truth

## 1. Identity & Positioning
- **Owner:** Zin Ko Ko Yell (`ZK // 23`)
- **Role:** Full-Stack Developer & AI Engineer
- **Aesthetic Direction:** Street-Designer / Industrial-Editorial Poster (Teenage Engineering & Off-White inspired metadata + Apple iOS Liquid Glass UI material).
- **Strict Anti-Slop Rule:** Zero generic AI copywriting, zero percentage skill bars, zero visual clutter.

## 2. Locked Tech Stack
- **Framework:** React 18+ with TypeScript (Vite / exported Figma Make base)
- **Styling:** Tailwind CSS + Custom Optical Liquid Glass CSS tokens (`src/styles/liquid-glass.css`)
- **3D Engine (Next Step):** Three.js (`three`, `@react-three/fiber`, `@react-three/drei`) for `.glb` avatar & rotating turntable stage
- **Icons:** Lucide React

## 3. Design Tokens & Visual Invariants (DO NOT ALTER)
- **Background:** Moody diagonal mesh/aurora gradient (`#060A12` obsidian, `#122036` midnight slate, `#24638A` cerulean-teal, `#8FA3B8` soft silver diffusion) + subtle 2% film grain.
- **iOS Liquid Glass Material:**
  - Fill: `linear-gradient(135deg, rgba(255,255,255,0.15) 0%, rgba(255,255,255,0.03) 100%)`
  - Blur: `backdrop-filter: blur(36px) saturate(190%)`
  - Rim Light: Directional 1px specular border (brighter top-left `rgba(255,255,255,0.5)` fading to `rgba(255,255,255,0.12)`) + `inset 0 1px 0.5px rgba(255,255,255,0.4)`.
- **Typography:** Tight-tracking neo-grotesque display (`Inter` / `SF Pro Display`) paired with uppercase technical monospace metadata (`JetBrains Mono` / `Space Mono`, `11px`).
- **Safe Clearance:** Center 3D figure must maintain at least `90px` clearance below the top floating Liquid Glass navigation dock.

## 4. Clean Architecture Folder Structure
```text
public/
  models/                 # Place user's .glb 3D character file here (e.g., avatar.glb)
src/
  types/                  # Strict TypeScript interfaces (navigation, projects, chat)
  data/                   # Structured portfolio content & mock/real project records
  styles/                 # Separated design tokens, mesh background, & Liquid Glass utilities
  components/
    ui/                   # Reusable iOS Liquid Glass primitives (GlassPill, GlassPanel, GlassInput)
    layout/               # TopGlassNav, AtmosphericBackground, CornerMetadata
    stage/                # Centerpiece 3D Turntable Stage & Avatar viewport wrapper
    sections/             # Index/Hero editorial overlay, Work, AI Lab, Info, Contact views
    chat/                 # AI Twin Liquid Glass drawer, message stream, & quick-query chips
  App.tsx                 # Thin composition root orchestrating layout, active route/tab, & chat state
  main.tsx                # Application entry point
  ## 5. Current Build State (Phase 4 Checkpoint)
- **Installed 3D Dependencies (`Frontend/package.json`):** `three`, `@types/three`, `@react-three/fiber` (^9), `@react-three/drei` (^10).
- **Active 3D Stage Architecture (`Frontend/src/components/stage/`):**
  - `TurntableStageViewport.tsx`: Transparent WebGL `<Canvas>` (`fov: 35`, `position: [0, 1.55, 5.25]`), studio `<Environment>` + `<Lightformer>` lighting rig, automatic `0.45 rad/s` 360° rotation (slows to `0.25 rad/s` on hover, respects `prefers-reduced-motion`), and click-to-open `AiTwinChatDrawer`.
  - `TurntablePlinth.tsx`: Multi-tiered anodized-aluminum (`#0F172A` / `#1E293B`) & smoked-glass circular plinth (`y = 0`) with recessed cerulean optical ring (`#38BDF8`) and `2048x2048` procedural radial calibration texture (`000°`–`315°`, `SYS // TURNTABLE-01`).
  - `AvatarModel.tsx`: Loads `/models/sample.glb` grounded flush at `y = 0` with subtle procedural idle breathing.
- **Next Pending Milestones:**
  1. Connect real LLM backend/API route + structured resume/project knowledge base for `AiTwinChatDrawer`.
  2. Populate real case studies (starting with *Transcript Request System with E-Token Security*) into `Work`, `AI Lab`, `Info`, and `Contact` views.
  3. Final responsive/SEO/security audit and production deployment.
  ## 5. Current Build State (Phase 4 Checkpoint)
- **Installed 3D Dependencies (`Frontend/package.json`):** `three`, `@types/three`, `@react-three/fiber` (^9), `@react-three/drei` (^10).
- **Active 3D Stage Architecture (`Frontend/src/components/stage/`):**
  - `TurntableStageViewport.tsx`: Transparent WebGL `<Canvas>` (`fov: 35`, `position: [0, 1.55, 5.25]`), studio `<Environment>` + `<Lightformer>` lighting rig, automatic `0.45 rad/s` 360° rotation (slows to `0.25 rad/s` on hover, respects `prefers-reduced-motion`), and click-to-open `AiTwinChatDrawer`.
  - `TurntablePlinth.tsx`: Multi-tiered anodized-aluminum (`#0F172A` / `#1E293B`) & smoked-glass circular plinth (`y = 0`) with recessed cerulean optical ring (`#38BDF8`) and `2048x2048` procedural radial calibration texture (`000°`–`315°`, `SYS // TURNTABLE-01`).
  - `AvatarModel.tsx`: Loads `/models/sample.glb` grounded flush at `y = 0` with subtle procedural idle breathing.
- **Next Pending Milestones:**
  1. Connect real LLM backend/API route + structured resume/project knowledge base for `AiTwinChatDrawer`.
  2. Populate real case studies (starting with *Transcript Request System with E-Token Security*) into `Work`, `AI Lab`, `Info`, and `Contact` views.
  3. Final responsive/SEO/security audit and production deployment.