/** V42 complete illustrated art mapping. Keys are stable semantic IDs.
 * UI-only variants are separate from Phaser textures with fixed body-frame rectangles.
 * Any caller resolving these via uiAsset(id) may safely use the complete cutout. */
export const V42_VOYAGE_ART=Object.freeze(Object.fromEntries(
 ['market','event','forge','seed','wind','bounty'].map(id=>['voyage-'+id,'ui-v42-voyage-'+id])
));
export const V42_BRANCH_ART=Object.freeze(Object.fromEntries(
 ['pinball','shock','seek','burst','freeze','blizzard','focus','fan','orbit','orbit-fast','rain','rain-big','trail','trail-fast'].map(id=>['branch-'+id,'ui-v42-branch-'+id])
));
export const V42_UI_ONLY_ART=Object.freeze(Object.fromEntries(
 ['angry-mint','angry-charger','angry-plum','angry-spitter','angry-elite','mush-witch'].map(id=>[id,'ui-v42-safe-'+id])
));
export const V42_SAFE_ART=Object.freeze(Object.fromEntries(
 ['angry-boss','angry-boss-candy','angry-boss-star','mush-monarch','ice-dragon','boss',
  'heart','frost','quick','awaken-pinball','awaken-bloom','awaken-snow','weapon-evo-star',
  'fusion-pinball','fusion-bloom','weapon-ice','weapon-rainbow','cat','magnet','wide',
  'pierce','shield','orbit','rainstorm','awaken-party','awaken-prism','awaken-glacier',
  'weapon-evo-ice','weapon-evo-rainbow','fusion-snow','fusion-party','fusion-prism','fusion-glacier'
 ].map(id=>[id,'ui-v42-safe-'+id])
));
export const V42_ASSET_ALIASES=Object.freeze({...V42_VOYAGE_ART,...V42_BRANCH_ART,...V42_SAFE_ART});
