# WebSage Implementation Guide

## Table of Contents
1. [Project Overview](#project-overview)
2. [Architecture](#architecture)
3. [Technology Stack](#technology-stack)
4. [Project Structure](#project-structure)
5. [Installation & Setup](#installation--setup)
6. [Component Guide](#component-guide)
7. [Theming System](#theming-system)
8. [3D Background System](#3d-background-system)
9. [Animation System](#animation-system)
10. [Performance Optimization](#performance-optimization)
11. [Future Backend Integration](#future-backend-integration)
12. [Deployment](#deployment)

---

## 1. Project Overview

WebSage is a premium SaaS landing page for website uptime monitoring. It features:

- **Three.js animated background** with floating particles, neural network connections, glass spheres, and aurora effects
- **Liquid glass UI** throughout the interface
- **Dark/Light theme toggle** with system preference detection
- **Smooth scroll animations** powered by Framer Motion
- **Responsive design** for all screen sizes
- **Clean MVC architecture** ready for Go backend integration

---

## 2. Architecture

The project follows a **Model-View-Controller (MVC)** pattern adapted for a React frontend:

```
WebSage/
├── public/                 # Static assets (images, fonts)
├── src/
│   ├── components/        # Reusable UI components (View layer)
│   │   ├── ui/            # shadcn/ui components
│   │   ├── GlassNavbar.tsx
│   │   ├── ThreeBackground.tsx
│   │   └── ...
│   ├── sections/          # Page sections (View layer)
│   │   ├── HeroSection.tsx
│   │   ├── FeaturesSection.tsx
│   │   └── ...
│   ├── context/           # React Context (State layer)
│   │   └── ThemeContext.tsx
│   ├── hooks/             # Custom React hooks (Controller layer)
│   │   ├── useLenis.ts
│   │   ├── useMousePosition.ts
│   │   └── useScrollProgress.ts
│   ├── App.tsx            # Root component
│   ├── main.tsx           # Entry point
│   └── index.css          # Global styles + Tailwind
├── index.html
├── package.json
├── tailwind.config.js
├── vite.config.ts
└── tsconfig.json
```

### Future Backend Structure (Go)

```
websage/
├── frontend/              # React app (current)
├── backend/
│   ├── cmd/
│   │   └── api/         # Main application entry
│   ├── internal/
│   │   ├── config/    # Configuration management
│   │   ├── handlers/  # HTTP handlers (Controllers)
│   │   ├── models/    # Data models
│   │   ├── services/  # Business logic
│   │   ├── repository/# Data access layer
│   │   ├── middleware/# Auth, CORS, logging
│   │   └── pkg/       # Shared utilities
│   ├── migrations/    # Database migrations
│   └── go.mod
└── docker-compose.yml
```

---

## 3. Technology Stack

| Layer | Technology | Purpose |
|-------|-----------|---------|
| Framework | React 19 + Vite | UI framework and build tool |
| Language | TypeScript | Type safety |
| Styling | Tailwind CSS 3.4 | Utility-first CSS |
| UI Components | shadcn/ui | Pre-built accessible components |
| 3D Graphics | Three.js + @react-three/fiber | Animated background |
| 3D Helpers | @react-three/drei | R3F utilities |
| Animations | Framer Motion | Component animations |
| Smooth Scroll | Lenis | Smooth scrolling experience |
| Icons | Lucide React | Icon library |
| Routing | React Router DOM | Client-side routing |

---

## 4. Project Structure

### Components (`src/components/`)

| Component | Description |
|-----------|-------------|
| `GlassNavbar.tsx` | Fixed liquid-glass navigation bar with theme toggle, responsive mobile menu |
| `ThreeBackground.tsx` | Full Three.js scene with particles, floating objects, and aurora shader |

### Sections (`src/sections/`)

| Section | Description |
|---------|-------------|
| `HeroSection.tsx` | Hero with headline, CTAs, and floating dashboard preview card |
| `FeaturesSection.tsx` | 6 feature cards in a responsive grid with hover animations |
| `HowItWorksSection.tsx` | 3-step process with animated arrows |
| `DashboardPreviewSection.tsx` | Interactive dashboard mockup with data table |
| `StatisticsSection.tsx` | Animated counter statistics |
| `PricingSection.tsx` | 3-tier pricing cards |
| `TestimonialsSection.tsx` | Customer testimonial cards |
| `FAQSection.tsx` | Accordion FAQ with liquid glass styling |
| `CTASection.tsx` | Call-to-action with glowing effect |
| `Footer.tsx` | Multi-column footer with newsletter signup |

### Hooks (`src/hooks/`)

| Hook | Description |
|------|-------------|
| `useLenis.ts` | Initializes Lenis smooth scroll |
| `useMousePosition.ts` | Tracks mouse position for 3D effects |
| `useScrollProgress.ts` | Calculates scroll progress for a section |

### Context (`src/context/`)

| Context | Description |
|---------|-------------|
| `ThemeContext.tsx` | Manages dark/light theme with localStorage persistence |

---

## 5. Installation & Setup

### Prerequisites
- Node.js 20+
- npm or yarn

### Steps

```bash
# Clone or create project
cd websage/frontend

# Install dependencies
npm install

# Start development server
npm run dev

# Build for production
npm run build

# Preview production build
npm run preview
```

### Environment Variables
Create `.env` file in the project root:

```env
# API URL (for future backend integration)
VITE_API_URL=http://localhost:8080/api/v1

# Feature flags
VITE_ENABLE_ANALYTICS=false
VITE_ENABLE_SSO=false
```

---

## 6. Component Guide

### Liquid Glass System

The liquid glass effect is implemented via CSS classes in `index.css`:

```css
.liquid-glass {
  background: rgba(255, 255, 255, 0.35);
  backdrop-filter: blur(12px) saturate(140%);
  border: 1px solid rgba(255, 255, 255, 0.4);
  box-shadow: inset 0 1px 1px rgba(255,255,255,0.4), 
              0 8px 32px rgba(0, 0, 0, 0.08);
}
```

**Usage:**
```tsx
<div className="liquid-glass rounded-2xl p-6">
  {/* Content */}
</div>
```

**Key features:**
- High transparency with backdrop blur
- Edge refraction via `::before` pseudo-element
- Specular highlight via `::after` pseudo-element
- Automatic dark mode adaptation

### Status Indicator

```tsx
<div className="status-dot">
  <span className="status-dot-ping" />
  <span className="status-dot-solid" />
</div>
```

Creates a pulsing green dot animation using pure CSS.

---

## 7. Theming System

### How It Works

The theme system uses:
1. **CSS Custom Properties** (via Tailwind's `darkMode: "class"`)
2. **React Context** for global state
3. **localStorage** for persistence
4. **System preference detection** as default

### Theme Toggle

```tsx
import { useTheme } from '@/context/ThemeContext';

function MyComponent() {
  const { theme, toggleTheme } = useTheme();
  
  return (
    <button onClick={toggleTheme}>
      {theme === 'light' ? 'Dark' : 'Light'}
    </button>
  );
}
```

### CSS Variables

The theme automatically switches CSS variables:

| Variable | Light | Dark |
|----------|-------|------|
| `--background` | `#f6f6f6` | `#0a0a0a` |
| `--foreground` | `#000000` | `#ffffff` |
| `--card` | `#ffffff` | `#111111` |
| `--border` | `rgba(0,0,0,0.08)` | `rgba(255,255,255,0.08)` |

---

## 8. 3D Background System

### Architecture

The Three.js background is implemented in `ThreeBackground.tsx` using React Three Fiber:

```
ThreeBackground
├── Canvas (R3F)
│   ├── Particles (120 instanced points + connection lines)
│   ├── FloatingObjects (glass spheres + wireframe icosahedron)
│   └── AuroraEffect (custom shader material)
```

### Particles System

- **120 particles** with random positions and velocities
- **Neural network connections** drawn between particles within distance threshold
- **Mouse interaction** — particles gently repel from cursor
- **Infinite wrapping** — particles wrap around viewport edges
- **Additive blending** for glowing effect

### Floating Objects

- 2 glass spheres with `MeshPhysicalMaterial` (transmission, clearcoat)
- 1 wireframe icosahedron
- Gentle floating animation via sine/cosine waves
- Group rotation influenced by mouse position

### Aurora Effect

- Custom shader material with flowing color bands
- Additive blending for soft glow
- Very low opacity (0.06) for subtlety

### Performance Notes

- Canvas uses `dpr={[1, 1.5]}` for device pixel ratio clamping
- `powerPreference: 'high-performance'` for GPU selection
- `alpha: true` for transparent background compositing
- Particles updated in a single `useFrame` loop
- Connection lines use single BufferGeometry update

---

## 9. Animation System

### Framer Motion Patterns

**Scroll-triggered reveal:**
```tsx
const ref = useRef(null);
const isInView = useInView(ref, { once: true, margin: '-100px' });

<motion.div
  initial={{ opacity: 0, y: 30 }}
  animate={isInView ? { opacity: 1, y: 0 } : {}}
  transition={{ duration: 0.6, delay: index * 0.1 }}
>
```

**Hover effects:**
```tsx
<motion.div whileHover={{ y: -4, transition: { duration: 0.2 } }}>
```

**Staggered children:**
```tsx
{items.map((item, i) => (
  <motion.div
    key={item.id}
    initial={{ opacity: 0, y: 30 }}
    animate={isInView ? { opacity: 1, y: 0 } : {}}
    transition={{ duration: 0.5, delay: i * 0.1 }}
  />
))}
```

### Lenis Smooth Scroll

Initialized globally in `useLenis.ts`:
```ts
const lenis = new Lenis({
  duration: 1.2,
  easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
  syncTouch: true,
});
```

---

## 10. Performance Optimization

### Current Optimizations

1. **Tree shaking** — Vite removes unused code
2. **Asset compression** — CSS and JS are minified
3. **Cache busting** — Hashed filenames in production
4. **DPR clamping** — `dpr={[1, 1.5]}` prevents excessive pixel rendering
5. ** RAF-based updates** — Particle updates use `useFrame`, not React state
6. **`once: true` on `useInView`** — Animations only trigger once

### Recommended Future Optimizations

1. **Code splitting** — Lazy load Three.js for below-fold sections
   ```tsx
   const ThreeBackground = lazy(() => import('./ThreeBackground'));
   ```

2. **Manual chunks** — Split vendor code in `vite.config.ts`:
   ```ts
   build: {
     rollupOptions: {
       output: {
         manualChunks: {
           three: ['three', '@react-three/fiber', '@react-three/drei'],
           motion: ['framer-motion'],
         }
       }
     }
   }
   ```

3. **IntersectionObserver for Canvas** — Only render Three.js when hero is visible

4. **Image optimization** — Use WebP/AVIF formats, implement lazy loading

---

## 11. Future Backend Integration

### API Design (Go + Echo/Gin)

```go
// internal/handlers/website.go
package handlers

type WebsiteHandler struct {
    service *services.WebsiteService
}

func (h *WebsiteHandler) Create(c echo.Context) error {
    var req models.CreateWebsiteRequest
    if err := c.Bind(&req); err != nil {
        return c.JSON(400, map[string]string{"error": "invalid request"})
    }
    
    website, err := h.service.Create(c.Request().Context(), req)
    if err != nil {
        return c.JSON(500, map[string]string{"error": err.Error()})
    }
    
    return c.JSON(201, website)
}

func (h *WebsiteHandler) List(c echo.Context) error {
    userID := c.Get("userID").(string)
    websites, err := h.service.ListByUser(c.Request().Context(), userID)
    if err != nil {
        return c.JSON(500, map[string]string{"error": err.Error()})
    }
    return c.JSON(200, websites)
}
```

### Frontend API Client

Create `src/lib/api.ts`:

```ts
const API_BASE = import.meta.env.VITE_API_URL;

class ApiClient {
  private async request<T>(path: string, options?: RequestInit): Promise<T> {
    const response = await fetch(`${API_BASE}${path}`, {
      ...options,
      headers: {
        'Content-Type': 'application/json',
        ...options?.headers,
      },
    });
    
    if (!response.ok) {
      throw new Error(`API error: ${response.status}`);
    }
    
    return response.json();
  }
  
  async getWebsites() {
    return this.request<Website[]>('/websites');
  }
  
  async createWebsite(data: CreateWebsiteDTO) {
    return this.request<Website>('/websites', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }
}

export const api = new ApiClient();
```

### Authentication Flow

```
1. User clicks "Get Started" → Frontend redirects to /register
2. User submits form → POST /api/v1/auth/register
3. Backend returns JWT token → Stored in httpOnly cookie
4. Frontend includes token in Authorization header
5. Protected routes check auth state via React Context
```

### WebSocket for Real-time Updates

```ts
// src/hooks/useWebSocket.ts
export function useWebSocket() {
  const wsRef = useRef<WebSocket | null>(null);
  
  useEffect(() => {
    const ws = new WebSocket('wss://api.websage.io/ws');
    wsRef.current = ws;
    
    ws.onmessage = (event) => {
      const update = JSON.parse(event.data);
      // Dispatch to global state
    };
    
    return () => ws.close();
  }, []);
  
  return wsRef;
}
```

---

## 12. Deployment

### Static Hosting (Current)

The frontend is a static site that can be deployed to:

- **Vercel** — `vercel --prod`
- **Netlify** — Drag `dist/` folder or use CLI
- **Cloudflare Pages** — Connect Git repo
- **AWS S3 + CloudFront** — Upload dist contents
- **GitHub Pages** — Use GitHub Actions

### Docker Deployment

```dockerfile
# Dockerfile
FROM node:20-alpine AS builder
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY . .
RUN npm run build

FROM nginx:alpine
COPY --from=builder /app/dist /usr/share/nginx/html
COPY nginx.conf /etc/nginx/conf.d/default.conf
EXPOSE 80
```

```nginx
# nginx.conf
server {
    listen 80;
    server_name localhost;
    root /usr/share/nginx/html;
    index index.html;
    
    location / {
        try_files $uri $uri/ /index.html;
    }
    
    location /assets {
        expires 1y;
        add_header Cache-Control "public, immutable";
    }
}
```

### Full-Stack Deployment (Future)

```yaml
# docker-compose.yml
version: '3.8'
services:
  frontend:
    build: ./frontend
    ports:
      - "3000:80"
  
  backend:
    build: ./backend
    ports:
      - "8080:8080"
    environment:
      - DATABASE_URL=postgres://user:pass@db:5432/websage
      - REDIS_URL=redis://redis:6379
  
  db:
    image: postgres:16-alpine
    volumes:
      - postgres_data:/var/lib/postgresql/data
  
  redis:
    image: redis:7-alpine
  
  nginx:
    image: nginx:alpine
    ports:
      - "80:80"
      - "443:443"
    volumes:
      - ./nginx/nginx.conf:/etc/nginx/nginx.conf

volumes:
  postgres_data:
```

---

## Quick Reference

### Adding a New Section

1. Create `src/sections/NewSection.tsx`
2. Import in `App.tsx`
3. Add to the main content flow

### Adding a New Component

1. Create `src/components/MyComponent.tsx`
2. Export and import where needed

### Customizing Colors

Edit `tailwind.config.js`:

```js
colors: {
  websage: {
    accent: {
      green: '#22c55e',  // Change as needed
    }
  }
}
```

### Changing Animations

Edit `tailwind.config.js`:

```js
keyframes: {
  float: {
    '0%, 100%': { transform: 'translateY(0px)' },
    '50%': { transform: 'translateY(-10px)' },
  }
},
animation: {
  float: 'float 3s ease-in-out infinite',
}
```

---

*This guide is a living document. Update it as the project evolves.*
