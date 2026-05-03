# 🎬 Frontend Integration Guide - Cinematic UI System

## ✅ What Was Created

### Component Library (`src/components/CinematicUI.tsx`)
- 15 Premium React components with TypeScript
- 500+ lines of production-grade code
- Full JSDoc documentation
- Flexible prop interfaces

### Styling System (`src/components/cinematic.css`)
- 600+ lines of comprehensive CSS
- Complete animation library
- Color system with gradients
- Responsive design system
- Dark mode support

### Dashboard Page (`src/pages/CinematicDashboard.tsx`)
- Full incident dashboard interface
- Real-time data fetching
- Status filtering
- Modal interactions
- 400+ lines of React code

### Dashboard Styling (`src/pages/CinematicDashboard.css`)
- Complete page layout styles
- Background effects and blobs
- Responsive grid system
- Animation transitions

### Incident Detail Page (`src/pages/CinematicIncidentDetail.tsx`)
- Detailed incident view with RCA form
- Signal timeline display
- Status management
- Multi-section layout
- Modal dialogs
- 350+ lines of React code

### Incident Detail Styling (`src/pages/CinematicIncidentDetail.css`)
- Responsive multi-column layout
- Card-based design
- Form styling
- Print-friendly styles

---

## 🚀 Integration Steps

### Step 1: Update App Router

Replace your `src/App.tsx` or update your router configuration:

```tsx
import React from 'react';
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import { ThemeProvider } from './contexts/ThemeContext';
import { NotificationProvider } from './contexts/NotificationContext';
import CinematicDashboard from './pages/CinematicDashboard';
import CinematicIncidentDetail from './pages/CinematicIncidentDetail';
import './index.css';

function App() {
  return (
    <Router>
      <ThemeProvider>
        <NotificationProvider>
          <Routes>
            <Route path="/" element={<CinematicDashboard />} />
            <Route path="/incident/:id" element={<CinematicIncidentDetail />} />
          </Routes>
        </NotificationProvider>
      </ThemeProvider>
    </Router>
  );
}

export default App;
```

### Step 2: Update Main Entry Point

Ensure `src/main.tsx` has global styles:

```tsx
import React from 'react'
import ReactDOM from 'react-dom/client'
import App from './App.tsx'
import './index.css'

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
)
```

### Step 3: Ensure Global Styles Include

Your `src/index.css` should include all design system variables:

```css
:root {
  /* Colors */
  --color-primary: #667eea;
  --color-primary-dark: #764ba2;
  --color-success: #10b981;
  --color-warning: #f59e0b;
  --color-error: #ef4444;
  --color-info: #3b82f6;

  /* Backgrounds */
  --bg-primary: #0f172a;
  --bg-secondary: #1e293b;
  --bg-tertiary: #334155;

  /* Text */
  --text-primary: #f1f5f9;
  --text-secondary: #cbd5e1;
  --text-tertiary: #94a3b8;

  /* Glass */
  --glass-bg: rgba(30, 41, 59, 0.8);
  --glass-border: rgba(148, 163, 184, 0.2);

  /* Gradients */
  --gradient-primary: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  --gradient-accent-blue: linear-gradient(135deg, #667eea 0%, #56ab2f 100%);

  /* Spacing */
  --spacing-xs: 4px;
  --spacing-sm: 8px;
  --spacing-md: 16px;
  --spacing-lg: 24px;
  --spacing-xl: 32px;
  --spacing-2xl: 48px;

  /* Border Radius */
  --radius-sm: 4px;
  --radius-md: 8px;
  --radius-lg: 12px;
  --radius-xl: 16px;
  --radius-2xl: 24px;
  --radius-full: 9999px;

  /* Transitions */
  --transition-fast: 0.15s ease;
  --transition-base: 0.3s ease;
  --transition-slow: 0.5s ease;
}

/* Light mode override */
html:not([data-theme="dark"]) {
  --bg-primary: #ffffff;
  --bg-secondary: #f8fafc;
  --bg-tertiary: #f1f5f9;
  --text-primary: #1e293b;
  --text-secondary: #475569;
  --text-tertiary: #94a3b8;
  --glass-bg: rgba(248, 250, 252, 0.8);
  --glass-border: rgba(71, 85, 105, 0.2);
}

/* Reduced motion support */
@media (prefers-reduced-motion: reduce) {
  * {
    animation-duration: 0.01ms !important;
    animation-iteration-count: 1 !important;
    transition-duration: 0.01ms !important;
  }
}
```

---

## 📦 File Structure After Integration

```
frontend/
├── src/
│   ├── components/
│   │   ├── CinematicUI.tsx              ✅ NEW
│   │   ├── cinematic.css                ✅ NEW
│   │   ├── Advanced.tsx                 (existing)
│   │   ├── Badges.tsx                   (existing)
│   │   └── ...
│   ├── pages/
│   │   ├── CinematicDashboard.tsx       ✅ NEW
│   │   ├── CinematicDashboard.css       ✅ NEW
│   │   ├── CinematicIncidentDetail.tsx  ✅ NEW
│   │   ├── CinematicIncidentDetail.css  ✅ NEW
│   │   ├── Dashboard.tsx                (existing - keep or replace)
│   │   ├── IncidentDetail.tsx           (existing - keep or replace)
│   │   └── ...
│   ├── contexts/
│   │   ├── ThemeContext.tsx             ✅ (already created)
│   │   ├── NotificationContext.tsx      ✅ (already created)
│   │   └── ...
│   ├── hooks/
│   │   ├── useWebSocket.ts              (existing)
│   │   ├── useCustomHooks.ts            ✅ (already created)
│   │   ├── useAdvancedFilter.ts         ✅ (already created)
│   │   └── ...
│   ├── api/
│   │   └── client.ts                    (existing)
│   ├── App.tsx                          (update)
│   ├── main.tsx                         (update)
│   └── index.css                        (update)
├── CINEMATIC_UI_GUIDE.md                ✅ NEW
└── ...
```

---

## 🎯 Usage Examples

### Example 1: Using CinematicDashboard

```tsx
import CinematicDashboard from './pages/CinematicDashboard';

// In your router:
<Route path="/dashboard" element={<CinematicDashboard />} />
```

### Example 2: Using CinematicIncidentDetail

```tsx
import CinematicIncidentDetail from './pages/CinematicIncidentDetail';

// In your router:
<Route path="/incident/:id" element={<CinematicIncidentDetail />} />

// Navigate to:
navigate(`/incident/${incidentId}`);
```

### Example 3: Custom Component Usage

```tsx
import {
  CinematicButton,
  CinematicBadge,
  GlassmorphCard,
  AnimatedCounter
} from './components/CinematicUI';

export function MyCustomPage() {
  return (
    <GlassmorphCard gradient hoverable>
      <h2>Custom Incident Widget</h2>
      
      <div style={{ marginBottom: '20px' }}>
        <p>Total Incidents:</p>
        <AnimatedCounter from={0} to={42} />
      </div>

      <div style={{ display: 'flex', gap: '10px' }}>
        <CinematicBadge label="Critical" variant="error" size="md" />
        <CinematicBadge label="Active" variant="warning" size="md" />
      </div>

      <CinematicButton
        variant="gradient"
        fullWidth
        onClick={() => console.log('View all')}
      >
        View All Incidents
      </CinematicButton>
    </GlassmorphCard>
  );
}
```

### Example 4: With Notifications

```tsx
import { useNotification } from './contexts/NotificationContext';

function MyComponent() {
  const { success, error, warning } = useNotification();

  return (
    <CinematicButton
      onClick={() => {
        try {
          // Do something
          success('Operation completed successfully!');
        } catch (err) {
          error('Something went wrong');
        }
      }}
    >
      Try Action
    </CinematicButton>
  );
}
```

### Example 5: Theme Toggling

```tsx
import { useTheme } from './contexts/ThemeContext';

function ThemeToggle() {
  const { theme, toggleTheme } = useTheme();

  return (
    <CinematicButton
      variant="outline"
      onClick={toggleTheme}
    >
      {theme === 'dark' ? '☀️ Light' : '🌙 Dark'}
    </CinematicButton>
  );
}
```

---

## 🔧 Environment Configuration

Create `.env.local`:

```env
VITE_BACKEND_URL=http://localhost:4000
VITE_API_TIMEOUT=10000
```

Or update for production:

```env
VITE_BACKEND_URL=https://api.yourdomain.com
VITE_API_TIMEOUT=30000
```

---

## 📊 Component Reference Quick Lookup

| Component | Purpose | Key Props |
|-----------|---------|-----------|
| **CinematicBadge** | Status labels | label, variant, size, animated |
| **GlassmorphCard** | Container | hoverable, gradient, onClick |
| **StatusIndicator** | Status dot | status, label, size |
| **CinematicButton** | Actions | variant, size, loading, onClick |
| **AnimatedCounter** | Numbers | from, to, duration, suffix |
| **AnimatedProgress** | Progress bar | value, max, variant, showLabel |
| **PremiumInput** | Text input | placeholder, value, icon, error |
| **CinematicModal** | Dialog | isOpen, onClose, title, size |
| **NotificationToast** | Messages | message, type, duration |
| **SkeletonLoader** | Placeholder | count, height, circle |
| **Tooltip** | Hover info | content, position, children |
| **FloatingActionButton** | Sticky btn | icon, variant, position |
| **AnimatedChartBar** | Bar chart | label, value, max, color |
| **CircularStat** | Circular progress | value, max, label, size |
| **GradientDivider** | Separator | variant |

---

## 🎨 Customization Guide

### Change Primary Color

Edit `src/index.css`:

```css
:root {
  --color-primary: #your-color;
  --gradient-primary: linear-gradient(135deg, #color1, #color2);
}
```

### Adjust Spacing

```css
:root {
  --spacing-md: 20px; /* increase from 16px */
}
```

### Modify Animation Speed

```css
:root {
  --transition-base: 0.5s ease; /* slower from 0.3s */
}
```

### Override Component Style

```tsx
import { CinematicButton } from './components/CinematicUI';

<CinematicButton
  variant="gradient"
  style={{
    borderRadius: '20px',
    fontSize: '18px'
  }}
>
  Custom Button
</CinematicButton>
```

---

## 🚀 Performance Tips

1. **Lazy Load Pages**
```tsx
import { lazy } from 'react';
const CinematicDashboard = lazy(() => import('./pages/CinematicDashboard'));
```

2. **Memoize Components**
```tsx
import { memo } from 'react';
export const MyCard = memo(CinematicCard);
```

3. **Use useCallback**
```tsx
const handleClick = useCallback(() => { /* action */ }, []);
```

4. **Optimize Animations**
- Use CSS animations (GPU accelerated)
- Avoid animating too many elements simultaneously
- Use `will-change` for frequently animated elements

---

## 🐛 Troubleshooting

### Issue: Styles Not Applied

**Solution:** Ensure `cinematic.css` is imported:
```tsx
import '../components/cinematic.css';
import '../pages/CinematicDashboard.css';
```

### Issue: WebSocket Not Connecting

**Solution:** Check backend URL:
```tsx
// Check in useWebSocket.ts
const backendHost = new URL(import.meta.env.VITE_BACKEND_URL).host;
console.log('Backend:', backendHost);
```

### Issue: Modal Not Closing

**Solution:** Ensure onClose callback is set:
```tsx
<CinematicModal
  isOpen={open}
  onClose={() => setOpen(false)}
/>
```

### Issue: Animations Not Playing

**Solution:** Check for `prefers-reduced-motion`:
```css
@media (prefers-reduced-motion: reduce) {
  /* animations disabled */
}
```

---

## 📱 Testing on Mobile

```tsx
// Add viewport meta tag to index.html:
<meta name="viewport" content="width=device-width, initial-scale=1.0" />

// Test responsive breakpoints:
// Desktop: 1024px+
// Tablet: 768px - 1023px
// Mobile: < 768px
```

---

## 🎬 Animation Showcase

View all animations by creating a showcase page:

```tsx
import {
  CinematicButton,
  CinematicBadge,
  AnimatedCounter,
  SkeletonLoader,
  AnimatedProgress,
  CircularStat
} from './components/CinematicUI';

export function AnimationShowcase() {
  return (
    <div style={{ padding: '40px', display: 'grid', gap: '40px' }}>
      <CinematicButton variant="gradient">Ripple Effect</CinematicButton>
      <CinematicBadge label="Pulse" animated variant="error" />
      <AnimatedCounter from={0} to={1000} duration={3} />
      <SkeletonLoader count={3} />
      <AnimatedProgress value={65} max={100} animated />
      <CircularStat value={75} max={100} label="Complete" />
    </div>
  );
}
```

---

## ✨ Next Steps

1. ✅ Install components (already created)
2. ✅ Update App router with new pages
3. ✅ Import global styles in main.tsx
4. ✅ Wrap app with ThemeProvider and NotificationProvider
5. ✅ Test dashboard page at `/`
6. ✅ Test incident detail at `/incident/{id}`
7. ✅ Customize colors and spacing as needed
8. ✅ Deploy with confidence!

---

## 📚 Resources

- [CinematicUI Component Library](./src/components/CinematicUI.tsx)
- [Cinematic CSS System](./src/components/cinematic.css)
- [Dashboard Page](./src/pages/CinematicDashboard.tsx)
- [Incident Detail Page](./src/pages/CinematicIncidentDetail.tsx)
- [Complete UI Guide](./CINEMATIC_UI_GUIDE.md)

---

**Your frontend is now transformed into a visually stunning, production-grade interface! 🎉**
