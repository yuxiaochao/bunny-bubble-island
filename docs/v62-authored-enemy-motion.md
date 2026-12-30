# V62 — Authored enemy motion

The six new atlases contain 24 independently rendered poses, not transforms of the same image:

- Coral hermit crab: two opposing walking poses, claws gathered in charge, claws extended in attack.
- Pearl Crab King: four poses for its base form and four separate paintings for its armored second phase.
- Frost Owl: wings down/up, wings folded to wind up, wings spread to attack, independently painted for each of its two phases.
- Coral jelly caster: tentacle curl left/right, tense face and gathered tentacles, extended tentacles and open-mouth release.

The built-in image generator used the existing in-game artwork as identity/style references. Source sheets are `crabs.png` and `owls-jelly.png`; each is a 3×4 transparent sheet with full-body, isolated poses. The extraction tool `tools/pack-v62-enemy-motion.py` measures face anchors, preserves antialiasing, removes detached transparent speckles and aligns each four-pose row to fixed-size cells. The source master sheets are separately preserved. The six production WebP atlases sum to 496,344 bytes; only 3-1 gets the two owl atlases (130,856 bytes), 4-1 gets the four relevant coral atlases (365,488 bytes), and 4-2/4-3 get the two common coral atlases (178,678 bytes). Stage 1 and 2/practice request none of them.

The sprite sheet is an optional rendering layer loaded at background priority behind essential battle assets. If missing, malformed or temporarily slow, the existing base/phase sprite remains in the actual renderer. Transformation and shield states always show their original discrete true-phase art; the new animation follows the actual state, phase and attack clock. Enemy hitboxes, timing and damage are unchanged. No new input or gameplay mechanic.

For small-screen visual clarity, the dash button is higher contrast in ready/cooldown states without moving its touch target; the boss bar uses a matching illustrated crown and marks the real phase thresholds. Ice/coral enemies have restrained contrasting ground shadows. A previously migrated save with cleared stages no longer shows the first-battle movement tutorial.

Validation: `npm run build`, all 318 JavaScript tests, 11 backend tests and a seeded 12-stage fresh-save journey passed. The two portrait sizes 390×760 and 320×568 exercised live model movement/charge/attack and real stage transitions in 3-1 and 4-1 (four local controlled browser battles), plus a 320×568 case aborting all new atlas requests to confirm old sprite fallback and successful battle start. Inspect actual screenshots as well as state logs. These are mobile-browser emulation tests, not physical-phone benchmarks.

QA: `tools/qa/v62-enemy-browser.cjs` creates only synthetic profiles and local HTTP fixture hooks; no production debug interface or actual user data changes. Environment accepts `PLAYWRIGHT_PATH` / `CHROMIUM_PATH` overrides.
