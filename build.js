// Build: concatenate sources into dist/core.js (node-testable) and dist/game.html (single file)
const fs = require('fs');
const CORE = ['util', 'ink', 'defs', 'body', 'species', 'toon', 'face', 'hair_data', 'hair', 'render', 'wear_parts', 'wear_base', 'wear_tops', 'wear_bottoms', 'wear_outer', 'wear_feet', 'wear_head', 'wear_acc', 'scene_kit', 'scenes', 'scenes_park', 'scenes_night', 'scenes_home', 'scenes_dream', 'shop_scene', 'alley_scene', 'gift_art', 'ware_boxes', 'wares', 'crate_art'];
const exist = f => fs.existsSync(`src/${f}.js`);
const core = CORE.filter(exist).map(f => `/* ---- ${f}.js ---- */\n` + fs.readFileSync(`src/${f}.js`, 'utf8')).join('\n') + '\nindexItems();\n';
fs.writeFileSync('dist/core.js', core + '\nif (typeof module !== "undefined") module.exports = { renderCharacter, ITEMS, ITEM_INDEX, HAIRS, BACK_HAIRS, SPECIES, SPECIES_ORDER, EYE_STYLES, EXPRESSIONS, POSES, BODIES, PATTERNS, SCENES, renderScene, makeCtx, shopScene, woodTile, SHOP_DAY, SHOP_NIGHT, wareSVG, bareHanger, giftArt, GIFT_BOX, GIFT_AT, woolTag, kidSheet, parcelArt, PARCEL_BOX, crateArt, CRATE_LAY, alleyScene, WARE_BOX: typeof WARE_BOX === "undefined" ? {} : WARE_BOX };\n');
if (fs.existsSync('src/template.html')) {
  let html = fs.readFileSync('src/template.html', 'utf8');
  const css = ['font', 'style', 'shop'].filter(f => fs.existsSync(`src/${f}.css`)).map(f => fs.readFileSync(`src/${f}.css`, 'utf8')).join('\n');
  const ui = ['music', 'lang', 'i18n', 'guests', 'crates', 'gifts', 'pics', 'shop', 'ui'].filter(exist).map(f => `/* ---- ${f}.js ---- */\n` + fs.readFileSync(`src/${f}.js`, 'utf8')).join('\n');
  html = html.replace('/*__CSS__*/', () => css).replace('/*__JS__*/', () => core + '\n' + ui);
  fs.writeFileSync('dist/game.html', html);
  fs.writeFileSync('dist/绒绒时装屋.html', html);
  fs.writeFileSync('index.html', html); // GitHub Pages
  console.log('game.html', (html.length / 1024).toFixed(1) + 'KB');
}
console.log('core.js', (core.length / 1024).toFixed(1) + 'KB');
