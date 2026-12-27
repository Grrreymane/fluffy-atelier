// every garment as goods (hung / on the shelf), for looking at: node test/wares_sheet.js out.html
const fs = require('fs'), C = require('../dist/core.js');
const k = .5;
const h = Object.keys(C.WARE_BOX).map(q => { const [s, id] = q.split(':'), r = C.wareSVG(s, { id }); return `<div style="width:${Math.max(70, r.w * k)}px"><div style="height:${r.h * k}px;width:${r.w * k}px">${r.svg.replace('<svg ', '<svg style="width:100%;height:100%;outline:1px dashed rgba(255,255,255,.25)" ')}</div>${C.ITEM_INDEX[s][id].name}</div>`; }).join('');
fs.writeFileSync(process.argv[2], `<!doctype html><meta charset=utf-8><style>body{margin:0;padding:16px;background:#744a32;color:#fff;font:12px "Noto Sans CJK SC";display:flex;flex-wrap:wrap;gap:12px;width:1660px}</style>${h}`);
