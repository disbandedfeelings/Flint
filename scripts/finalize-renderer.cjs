'use strict';
const fs = require('node:fs');
const path = require('node:path');

const htmlPath = path.resolve('dist/renderer/index.html');
const integrationSource = path.resolve('src/renderer/integration.js');
const integrationOutput = path.resolve('dist/renderer/integration.js');
let html = fs.readFileSync(htmlPath, 'utf8');
if (!html.includes('</body>')) throw new Error(`Renderer finalization failed: </body> marker is missing in ${htmlPath}`);

html = html.replace(/<script\s+src="(?:\.\/)?(?:desktop|integration)\.js"\s*><\/script>\s*/gi, '');
const moduleTag = '<script src="integration.js"></script>\n';
html = html.replace('</body>', `${moduleTag}</body>`);
fs.copyFileSync(integrationSource, integrationOutput);
fs.writeFileSync(htmlPath, html, 'utf8');

// Remove desktop-only prototype paths from the shipped HTML so the integration module is the single source of truth.
const seedPattern = /if\(!nativeFlint\)\{const seed=\{c:'k',demo:1,t:"I'll prepare that operation\.",conf:1,steps:\['Locate Spotify','Launch application','Identify playlist','Prepare playback'\]\.map\(x=>\(\{x,s:0\}\)\)\};arm\(seed,'Application','Launch requested: Spotify'\);S\.msgs\.push\(\{c:'u',demo:1,t:'Open Spotify and play my favorite playlist\.'\},seed\);\}/;
let final = fs.readFileSync(htmlPath, 'utf8');
final = final.replace(seedPattern, '');
final = final.replace("try{const old=JSON.parse(localStorage['flint.model.v1']||'{}');G={...G,...old};localStorage.removeItem(GKEY)}catch(e){}", "try{const old=JSON.parse(localStorage['flint.model.v1']||'{}');G={...G,...old}}catch(e){}");
fs.writeFileSync(htmlPath, final, 'utf8');
if (!final.includes('<script src="integration.js"></script>')) throw new Error('Renderer finalization lost the integration script tag');
if (seedPattern.test(final)) throw new Error('Renderer finalization did not remove the simulated startup path');
console.log('Finalized renderer:', htmlPath);
