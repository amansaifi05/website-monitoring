# WebSage — Technical Specification

## Component Inventory

### shadcn/ui Components
| Component | Purpose |
|-----------|---------|
| Button | CTAs, nav actions, footer form |
| Input | Email capture in footer |
| Accordion | FAQ section |
| Separator | Section dividers |

### Custom Components (Build from Scratch)
| Component | Purpose | Notes |
|-----------|---------|-------|
| GlassNavbar | Fixed liquid-glass navigation | Custom backdrop-filter + edge refraction |
| HeroSection | Main hero with 3D text cylinder | Composites Canvas + HTML content |
| VolumetricTextCylinder | Three.js 3D rotating text | Custom R3F component with instanced mesh |
| CardGallery | 3D horizontal scroll card flip | Pinned scroll section with R3F Canvas |
| FlipCard | Individual 3D card with dual faces | BoxGeometry + Text, physical material |
| LiquidGlassCard | Glassmorphism card variant | CSS-only, no shadcn |
| MetricsTable | Uptime data table | Custom styled HTML table |
| StatusIndicator | Animated green pulse dot | Pure CSS ping animation |
| ScrollReveal | Wrapper for fade-in-up animations | Framer Motion useInView |
| ThemeToggle | Dark/light mode switch | Custom toggle, context-driven |

### Hooks
| Hook | Purpose |
|------|---------|
| useLenis | Global smooth scroll initialization |
| useMousePosition | Mouse tracking for 3D tilt effects |
| useScrollProgress | Normalized scroll value (0-1) for sections |

---

## Animation Implementation Table

| Animation | Library | Implementation Approach | Complexity |
|-----------|---------|------------------------|------------|
| 3D Volumetric Text Cylinder | @react-three/fiber + Three.js | Custom InstancedMesh with MSDF font atlas. Custom ShaderMaterial with vertex/fragment shaders for chromatic aberration, infinite wrapping, and mouse interaction. Floor reflection via Reflector or custom shader. | 🔒 High |
| 3D Card Gallery (Zipper Flip) | @react-three/fiber + lenis | Pinned scroll section. Canvas with 6 BoxGeometry cards using MeshPhysicalMaterial (clearcoat). Scroll progress drives per-card rotation.y in animation frame. Odd cards flip opposite direction. Mouse position lerped to group rotation for tilt. | 🔒 High |
| Status Indicator Pulse | CSS | Tailwind `animate-ping` on absolute-positioned child element. Pure CSS, no JS. | Low |
| Scroll Reveal (Fade Up) | Framer Motion | `useInView` hook triggers `opacity: 0→1`, `y: 20→0` transition. Applied to H2s and body paragraphs in content sections. | Low |
| Glass Edge Refraction | CSS | Custom liquid-glass class with `backdrop-filter: blur(12px)`, semi-transparent bg, inset box-shadow for edge highlight, thin border for surface definition. | Medium |
| Smooth Scroll | lenis | Global Lenis instance wrapping app. `syncTouch: true` for mobile. Synced with R3F render loop via useFrame. | Medium |
| Nav Blur on Scroll | Framer Motion + lenis | Track scroll position. Toggle glass opacity/blur intensity based on scroll offset > threshold. | Low |
| Counter Animation | Framer Motion | `useInView` + `useMotionValue` + `useTransform` + `animate` for number counting from 0 to target. | Low |
| Card Hover Glow | CSS | `transition-all` on hover with `box-shadow` glow and subtle scale transform. | Low |
| Theme Transition | CSS | `transition-colors duration-300` on root element. Toggle class on `<html>` tag. | Low |

---

## State & Logic Plan

### 1. Theme Management (React Context)
- **State:** `theme: 'light' | 'dark'`
- **Storage:** `localStorage` persistence
- **Scope:** Global — affects CSS variables for bg-primary, text-primary, border-subtle
- **Toggle:** Click handler in GlassNavbar updates context + localStorage + html class
- **3D Canvas Adaptation:** The card gallery background switches between `#0a0a0a` (dark) and `#f6f6f6` (light) based on theme context passed to Canvas

### 2. Scroll Progress Tracking
- **Approach:** Lenis scroll events normalized to [0,1] per section
- **Card Gallery:** Scroll progress from 0→1 drives the staggered flip animation. Lenis `onScroll` callback updates a shared ref (not React state) for 60fps performance.
- **Hero:** Scroll velocity optionally feeds into the text cylinder rotation speed uniform

### 3. Mouse Position for 3D Effects
- **Global mouse ref:** `{ x: number, y: number }` normalized to [-1, 1]
- **Consumers:** 
  - VolumetricTextCylinder: Updates `uMouse` uniform for chromatic aberration
  - CardGallery: Lerped rotation tilt for the entire card group
- **Performance:** Use `useRef` + `mousemove` listener, NOT React state. Read in `useFrame`.

### 4. Canvas Lifecycle
- **Hero Canvas:** Runs continuously. Dispose on unmount.
- **Card Gallery Canvas:** Mounts when section enters viewport (IntersectionObserver). Can pause render loop when off-screen for performance.
- **Canvas-HTML Sync:** Both canvases are `position: absolute` within their section containers, layered behind HTML content.

---

## Key Technical Decisions

### MSDF Font Generation
The 3D text cylinder requires a Multi-channel Signed Distance Field font atlas. Since this cannot be generated at build time without additional tools, the implementation will:
1. Use a pre-generated MSDF atlas for Inter/Inter Tight (or fallback to Roboto MSDF)
2. Place `.png` atlas and `.json` font data in `/public/fonts/`
3. Load via `useLoader(TextureLoader)` and `fetch()` in a custom font hook

### Performance Strategy
- **Lazy mount CardGallery Canvas:** Only initialize WebGL context when section is near viewport
- **InstancedMesh for text:** Single draw call for all characters in the cylinder
- **Shared Canvas Contexts:** Avoid creating multiple WebGL contexts (limit to 2: hero + gallery)
- **Lenis + R3F Sync:** Use `useFrame` to call `lenis.raf()` ensuring smooth scroll and 3D rendering share the same animation loop

### Responsive Behavior
- **Hero cylinder:** Scales down on mobile (`w-full h-[400px]` vs `w-[600px] h-[800px]`). Reduce `zoom` on orthographic camera.
- **Card gallery:** On mobile (<768px), switch from horizontal scroll carousel to vertical stack with simpler flip animation (no scroll-lock).
- **Glass navbar:** Collapses to hamburger menu on mobile with full-screen glass overlay.

### Accessibility
- All 3D canvases have `aria-hidden="true"`
- Keyboard navigation works for all interactive elements (accordion, buttons, nav links)
- `prefers-reduced-motion`: Disable 3D animations, show static text instead
- Sufficient contrast maintained in both light and dark themes (WCAG AA)
