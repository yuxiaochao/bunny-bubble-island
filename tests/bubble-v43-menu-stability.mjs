import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';import {captureMenuScroll,restoreMenuScroll} from '../web/bubble-menu-stability.mjs';
test('Same-panel redraw preserves the visible scroll position, navigation can start fresh',()=>{
 const old={scrollTop:76,querySelector:k=>k==='.gear-scroll'?{scrollTop:178}:null};const saved=captureMenuScroll(old),inner={scrollTop:0},fresh={scrollTop:0,querySelector:k=>k==='.gear-scroll'?inner:null};
 restoreMenuScroll(fresh,saved);assert.equal(fresh.scrollTop,76);assert.equal(inner.scrollTop,178);
 restoreMenuScroll(fresh,null);assert.equal(fresh.scrollTop,76);
});
test('Menus never restart a whole-panel opacity animation; deliberate card and result animations remain',()=>{
 const css=fs.readFileSync(new URL('../web/bubble.css',import.meta.url),'utf8'),src=fs.readFileSync(new URL('../web/bubble.mjs',import.meta.url),'utf8');
 assert.doesNotMatch(css,/animation:ui-panel-in/);assert.match(css,/weapon-panel\)\{animation:none;opacity:1\}/);
 assert.match(src,/v===view\?captureMenuScroll/);assert.match(src,/if\(keepScroll\)restoreMenuScroll/);assert.match(src,/const scroll=captureMenuScroll\(overlay\)/);
 assert.match(css,/card\.reveal-card/);
});
