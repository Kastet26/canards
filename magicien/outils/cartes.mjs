// Le magicien de poche : fabrique les images des 52 cartes et du dos, à partir des dessins du domaine public de Byron Knoll
// (« Vector Playing Cards », https://github.com/notpeter/Vector-Playing-Cards : un fichier SVG par carte, AS.svg, 10H.svg, KD.svg…).
// Les index K, Q, J deviennent R, D, V, comme sur un jeu français. Le dos est dessiné ici.
// Usage : node magicien/outils/cartes.mjs <dossier des SVG> <dossier de sortie>   puis python3 magicien/outils/images.py
import { chromium } from 'playwright';
import fs from 'fs';
const [SRC, SORTIE] = [process.argv[2], process.argv[3] || '/tmp/cartes'];
if (!SRC) { console.error('usage : node cartes.mjs <dossier des SVG> <sortie>'); process.exit(1) }
fs.mkdirSync(SORTIE, { recursive: true });
const L = 167.087, H = 242.667, TAILLES = { p: [208, 302], g: [560, 813] };
const COULEURS = ['S', 'H', 'D', 'C'], VALEURS = ['A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'], FR = { K: 'R', Q: 'D', J: 'V' };

function dos() {
  const cx = L / 2, cy = H / 2; let etoile = '';
  for (let i = 0; i < 16; i++) { const a = i * Math.PI / 8, r = i % 2 ? 4.2 : (i % 4 ? 11 : 19); etoile += (i ? 'L' : 'M') + (cx + r * Math.sin(a)).toFixed(2) + ' ' + (cy - r * Math.cos(a)).toFixed(2) } etoile += 'Z';
  const coin = (x, y, sx, sy) => `<g transform="translate(${x} ${y}) scale(${sx} ${sy})"><path d="M0 14 Q0 0 14 0 M4 14 Q4 4 14 4" fill="none" stroke="#f3dfae" stroke-width="0.8"/><circle cx="7.5" cy="7.5" r="1.5" fill="#f3dfae"/></g>`;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${L} ${H}"><defs>
<pattern id="t" width="8.2" height="8.2" patternUnits="userSpaceOnUse" patternTransform="translate(${cx} ${cy}) rotate(45)">
<rect width="8.2" height="8.2" fill="#84131f"/><path d="M0 0H8.2M0 0V8.2" stroke="#b94a55" stroke-width="0.75"/><circle cx="4.1" cy="4.1" r="0.85" fill="#e3bd7c"/><circle cx="0" cy="0" r="1.1" fill="#6a0c16"/><circle cx="8.2" cy="0" r="1.1" fill="#6a0c16"/><circle cx="0" cy="8.2" r="1.1" fill="#6a0c16"/><circle cx="8.2" cy="8.2" r="1.1" fill="#6a0c16"/></pattern>
<radialGradient id="m" cx="50%" cy="50%" r="60%"><stop offset="0" stop-color="#9a1826"/><stop offset="1" stop-color="#5c0a13"/></radialGradient></defs>
<rect x="0.45" y="0.45" width="${L - 0.9}" height="${H - 0.9}" rx="8.6" fill="#fbf8f0" stroke="#26221e" stroke-width="0.55"/>
<rect x="8.5" y="8.5" width="${L - 17}" height="${H - 17}" rx="4.2" fill="url(#t)" stroke="#560a12" stroke-width="1"/>
<rect x="13" y="13" width="${L - 26}" height="${H - 26}" rx="2.6" fill="none" stroke="#f3dfae" stroke-width="1"/>
${coin(16.5, 16.5, 1, 1)}${coin(L - 16.5, 16.5, -1, 1)}${coin(16.5, H - 16.5, 1, -1)}${coin(L - 16.5, H - 16.5, -1, -1)}
<ellipse cx="${cx}" cy="${cy}" rx="31" ry="42" fill="url(#m)" stroke="#f3dfae" stroke-width="1.3"/>
<ellipse cx="${cx}" cy="${cy}" rx="26.5" ry="37.5" fill="none" stroke="#f3dfae" stroke-width="0.55" stroke-dasharray="1.2 2.2"/>
<path d="${etoile}" fill="#f3dfae"/><circle cx="${cx}" cy="${cy}" r="2.3" fill="#84131f"/>
<circle cx="${cx}" cy="${cy - 29}" r="1.7" fill="#f3dfae"/><circle cx="${cx}" cy="${cy + 29}" r="1.7" fill="#f3dfae"/></svg>`;
}

const nav = await chromium.launch();
for (const [t, [l, h]] of Object.entries(TAILLES)) {
  const p = await nav.newPage({ viewport: { width: l, height: h }, deviceScaleFactor: 1 });
  const pose = async (svg, nom, lettre) => {
    svg = svg.replace(/<\?xml[^>]*\?>/, '').replace(/<!--[\s\S]*?-->/, '').replace(/width="[\d.]+pt"/, `width="${l}"`).replace(/height="[\d.]+pt"/, `height="${h}"`);
    if (!/width="\d+" *\n? *height="\d+"/.test(svg) && !svg.includes(`width="${l}"`)) svg = svg.replace('<svg ', `<svg width="${l}" height="${h}" `);
    await p.setContent(`<body style="margin:0;background:transparent">${svg}</body>`);
    if (lettre) await p.evaluate(([de, vers]) => {        // l'index anglais devient l'index français, centré au même endroit
      for (const t of document.querySelectorAll('svg > text')) {
        if (t.textContent.trim() !== de) continue; const b = t.getBBox(), s = t.querySelector('tspan') || t;
        s.textContent = vers; t.setAttribute('text-anchor', 'middle'); t.style.textAnchor = 'middle';
        const cx = b.x + b.width / 2; t.setAttribute('x', cx); if (s !== t) s.setAttribute('x', cx);
      }
    }, [lettre, FR[lettre]]);
    await p.waitForTimeout(lettre ? 250 : 60);
    await p.screenshot({ path: `${SORTIE}/${t}-${nom}.png`, omitBackground: true, clip: { x: 0, y: 0, width: l, height: h } });
  };
  for (let k = 0; k < 4; k++) for (let v = 0; v < 13; v++)
    await pose(fs.readFileSync(`${SRC}/${VALEURS[v]}${COULEURS[k]}.svg`, 'utf8'), String(k * 13 + v), FR[VALEURS[v]] ? VALEURS[v] : '');
  await pose(dos().replace('<svg ', `<svg width="${l}" height="${h}" `), 'dos', '');
  await p.close(); console.log('cartes', t, l + '×' + h);
}
await nav.close();
