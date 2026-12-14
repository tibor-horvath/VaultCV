// `moduleDetection: force` makes every file a module, so these have to be declared global.
declare global {
  /** Mock data instead of the API: dev mock mode or the demo build. Replaced at build time (vite.config.ts). */
  const __MOCK_MODE__: boolean
  /** The public demo build (`vite build --mode demo`). Replaced at build time (vite.config.ts). */
  const __DEMO_MODE__: boolean
}

export {}
