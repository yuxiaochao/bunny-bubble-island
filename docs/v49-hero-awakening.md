# V49 · 伙伴觉醒
This is **character awakening**, not career specialization or weapon evolution.
- Lv.10 opens the third equipment-room destination, 伙伴觉醒. Each acquired hero requires completion of 3-3 and three distinct registered stage victories with that specific hero. Completing the milestone enables a single free claim (the full form remains owned permanently). Other forms remain separately attainable.
- Claiming activates the form; a character can switch its own form off/on without spending currency or touching gear/job assignments. Changing the selected hero does not equip a different character's form.
- 月辉兔: 12 collected star points charge a star burst (up to three nearby valid enemies); 1.5s cooldown and no damage when no target.
- 曜盾熊: when a shield actually blocks a hit, it emits a short shove/slow and damages at most two nearby targets. After 20 seconds a dash can return a spent shield. A new block resets the cooldown. Bosses and elites never get shoved.
- 疾风喵: each valid dash hits at most three enemies within its forward path, slowing ordinary targets. Existing dash cooldown is respected.
- All three draw a new illustrated enchanted mantle behind their original frame-by-frame running/casting sprites, orbiting motes and independent effects during real procs. New full-body artwork appears in the collection and on the home portrait, with a short one-time claim reveal. The HUD displays actual skill charge/cooldown (not a fake timer).
- Standardized star trials and boss arenas opt out before a run begins. Practice supports form testing but has no progression reward. A carried expedition kit freezes the active form after the first fight; old carry records default to ordinary form.
- heroAwakening:{version:1,owned:[],active:[]} is normalized independently and saved alongside the existing profile. No server migration required (guest storage treats profile as a bounded object).

Art: generated original isolated higher-form companion portrait sheet from the game's existing hero/bear/cat reference art, plus an independent original relic mantle sheet. Cropped each third, cleaned low-opacity extraneous matte, preserved antialiasing and transparent margin, optimized to 320px/240px WebP; total roughly 150KB. No SVG stand-ins. All six images checked visually.

Integration: additive module bubble-hero-awakening.mjs and CSS; model hooks at create/dash/guard/star collection, distinct skill effects/appearance rendering, hero UI and storage normalization, and voyage snapshot boolean. Keep all hooks when merging other V45–V50 branches. If equipment hit hook or new island logic changes shared lines, manually retain both changes. If home portrait selection expands to additional equipment sets, prioritize the active hero form and otherwise fall back to selected gear portrait.

Checks: build then node --test tests/bubble-v49-hero-awakening.mjs; full existing regression test suite updated solely to distinguish newly gated features from legacy Lv6 features. UI fixture test requires a real browser (cloud /usr/bin/chromium launcher may be present without its binary).
