#!/usr/bin/env node
const fs = require('fs');
const src = fs.readFileSync('vizup-pitch.html', 'utf8');

// --- CSS: keep style block, drop deck + product-tour-only sections ---
const styleMatch = src.match(/<style>([\s\S]*?)<\/style>/);
let css = styleMatch[1];
// Remove deck-specific CSS block
css = css.replace(/\/\* ---------- Deck ---------- \*\/[\s\S]*?\/\* deck nav \*\/[\s\S]*?\.scount\{[^}]+\}\n\n/, '');
// Remove product tour block
css = css.replace(/\/\* ============ PRODUCT TOUR ============ \*\/[\s\S]*?@media\(max-width:1080px\)\{\.screens[^}]+\}\n/, '');

// --- Extract dashboard view HTML blocks ---
function extractView(id) {
  const re = new RegExp(`<div class="view" id="view-${id}"[\\s\\S]*?</div>\\s*</div>\\s*(?=<!--|$)`, 'm');
  // Simpler: find start marker and end at next major section comment or script
  const start = src.indexOf(`<div class="view" id="view-${id}"`);
  if (start === -1) throw new Error('view not found: ' + id);
  let depth = 0, i = start;
  while (i < src.length) {
    if (src.slice(i, i + 4) === '<div') depth++;
    if (src.slice(i, i + 6) === '</div>') {
      depth--;
      if (depth === 0) { i += 6; break; }
    }
    i++;
  }
  let html = src.slice(start, i);
  if (id === 'dash') html = html.replace('class="view"', 'class="view active"');
  else html = html.replace('class="view"', 'class="view"');
  return html;
}

const viewIds = ['dash', 'customer', 'gtm', 'monetize', 'compete', 'moat', 'validate', 'leadnet'];
const views = viewIds.map(id => extractView(id)).join('\n\n').replace(/ Toggle to the Pitch Deck for the narrative\./, '');

// --- Extract script: data + helpers + dashboard renders only ---
const scriptStart = src.indexOf('<script>') + 8;
const scriptEnd = src.lastIndexOf('</script>');
let js = src.slice(scriptStart, scriptEnd);

// Remove pitch deck block (slides array through deck keyboard listener)
js = js.replace(/\/\* =================================================================\s*\n   PITCH DECK[\s\S]*?document\.addEventListener\('keydown'[\s\S]*?\}\);\n\n/, '');

// Remove renderProduct function
js = js.replace(/\/\* ---- product tour visuals ---- \*\/[\s\S]*?^}\n\n/m, '');

// Replace tab switching block
const tabSwitchOld = /\/\* ---- tab switching ---- \*\/[\s\S]*?window\.scrollTo\(\{top:0\}\);\n\}\);/;
const tabSwitchNew = `/* ---- tab switching ---- */
document.getElementById('tabs').addEventListener('click',e=>{
  const b=e.target.closest('.tab'); if(!b)return;
  document.querySelectorAll('.tab').forEach(t=>t.classList.toggle('active',t===b));
  const v=b.dataset.view;
  document.getElementById('view-dash').classList.toggle('active',v==='dash');
  document.getElementById('view-customer').classList.toggle('active',v==='customer');
  document.getElementById('view-gtm').classList.toggle('active',v==='gtm');
  document.getElementById('view-monetize').classList.toggle('active',v==='monetize');
  document.getElementById('view-compete').classList.toggle('active',v==='compete');
  document.getElementById('view-moat').classList.toggle('active',v==='moat');
  document.getElementById('view-validate').classList.toggle('active',v==='validate');
  document.getElementById('view-leadnet').classList.toggle('active',v==='leadnet');
  const ctx={dash:'Data universe · FY2025–26 · sourced',customer:'Customer insights · who pays &amp; why',gtm:'Go-to-market · acquire · engage · retain',monetize:'Monetization · three revenue engines',compete:'Competition · global proof · BLR wallet',moat:'Bangalore moat &amp; wedge · why we win',validate:'Market validation · search demand &amp; SERP leaders',leadnet:'Lead gen network · metro ad surfaces'};
  document.getElementById('ctx').innerHTML = ctx[v];
  window.scrollTo({top:0});
});`;
js = js.replace(tabSwitchOld, tabSwitchNew);

// Fix init block
js = js.replace(/renderProduct\(\);\n/, '');
js = js.replace(/showSlide\(0\);\n/, '');

const tabsHtml = `<div class="tabs" id="tabs">
    <button class="tab active" data-view="dash">Market Dashboard</button>
    <button class="tab" data-view="customer">Customer Insights</button>
    <button class="tab" data-view="gtm">Go-to-Market</button>
    <button class="tab" data-view="monetize">Monetization</button>
    <button class="tab" data-view="compete">Competition</button>
    <button class="tab" data-view="moat">Moat &amp; Wedge</button>
    <button class="tab" data-view="validate">Market Validation</button>
    <button class="tab" data-view="leadnet">Lead Gen Network</button>
  </div>`;

const out = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=device-width, initial-scale=1.0" />
<title>Vizup — Data Dashboards · Intelligence Hub</title>
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800;900&family=Sora:wght@600;700;800&display=swap" rel="stylesheet">
<style>${css}</style>
</head>
<body>

<div class="topbar">
  <div class="brand">
    <span class="logo"></span>
    <div>Vizup<small>Data Dashboards</small></div>
  </div>
  ${tabsHtml}
  <span class="tag" id="ctx">Data universe · FY2025–26 · sourced</span>
</div>

${views}

<script>
${js}
</script>
</body>
</html>
`;

fs.writeFileSync('vizup-dashboards.html', out);
console.log('Wrote vizup-dashboards.html (' + (out.length / 1024).toFixed(0) + ' KB)');
