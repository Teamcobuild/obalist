# ObaList

ObaList helps you plan, track, and stay on budget across every market run.

The app is mobile-only for now. From the `md` breakpoint up, it shows a "switch to your phone" screen instead.

## Getting started

```bash
npm install
npm run dev        # http://localhost:3000
```

| Script              | What it does                     |
| ------------------- | -------------------------------- |
| `npm run dev`       | Start the dev server             |
| `npm run build`     | Production build                 |
| `npm run lint`      | ESLint                           |
| `npm run typecheck` | TypeScript, no emit              |
| `npm test`          | Unit tests (Vitest)              |

The first time it loads, the app seeds about three months of demo trips and prices so every screen has data. **Profile → Reset demo data** restores the seed.

## Stack

Next.js 16 (App Router, Cache Components), React 19, Tailwind CSS v4, TypeScript (strict), Phosphor icons, Vitest.

## Project structure

```
src/
  app/                    Routes only: thin server components that render a feature screen
    (tabs)/               Screens with the bottom nav: /, /trip, /analytics, /profile
    (focus)/              Full-screen flows without the nav: /trip/new, /trip/edit, /compare
    error.tsx, not-found.tsx
  components/
    ui/                   Design-system primitives (Button, Field, Sheet, Chip/Badge, Switch, …)
    layout/               App chrome (BottomNav, PageHeader, MobileOnly, ScreenSkeleton)
    charts/               Dependency-free SVG charts (LineChart, ColumnChart, DonutChart)
  features/<feature>/
    lib.ts                Pure domain logic for the feature (unit tested)
    *Screen.tsx           The screen, composed from ui/ components
    components/           Pieces used only by this feature
  store/
    store.ts              External store with localStorage persistence (useSyncExternalStore)
    actions.ts            Every write goes through these functions
    hooks.tsx             <StoreGate> + useAppState()
    selectors.ts          Derived hooks: lookups, active trip, money formatter
    seed.ts               Deterministic demo data
  lib/                    Types, formatting, small utilities
```

## Conventions

- **Routes stay thin.** `page.tsx` exports metadata and renders one feature screen. Logic lives in `features/`.
- **Business logic is pure.** Totals, analytics and price comparisons are plain functions in `features/*/lib.ts`, with tests next to them. Components only render what those functions return.
- **One way to write data.** Components call functions in `store/actions.ts` and never change state directly. When a backend arrives, only `store/` changes. Screens, components and domain logic stay the same.
- **Hydration-safe client data.** On the server, the store snapshot is `null`. `<StoreGate fallback={…}>` renders a skeleton during SSR and hydration, then the real screen. Every route still prerenders as a static shell.
- **Styling uses tokens only.** Colors, fonts and animations are defined in `@theme` in `src/app/globals.css`. Use `bg-surface`, `text-muted`, `bg-primary` and so on, never raw hex values.
- **Flat surfaces.** Cards are white on the light-grey canvas. There are no shadows, and no borders except focus outlines.
- **Accessible by default.** Native `<dialog>` bottom sheets handle focus trapping and Escape. Inputs have labels with error text wired up. Toggles use `role="switch"` and segmented controls use radio semantics. Every chart includes a screen-reader table.

## Domain model (`src/lib/types.ts`)

- **Trip**: a market run with a budget and items. Status goes `planned → shopping → completed`. Only one trip can be active at a time.
- **TripItem**: a product with a quantity and an expected unit price. While shopping, it also gets an actual price. `planned: false` marks an impulse buy.
- **PriceEntry**: written for every item bought when a trip completes. Price suggestions, comparisons and trends all come from these entries.
- **TripDraft**: items picked before a trip exists (quick-add staples, "Add to active trip"). It's saved, so a half-planned trip survives a reload.

## Not built yet

- Authentication. The routes are ready for a `(auth)` group and a proxy redirect.
- Backend/API. Replace `store/store.ts` and `store/actions.ts`.
- Push notifications. The reminder and budget-alert preferences are saved. Budget alerts show in the app while you're shopping.
