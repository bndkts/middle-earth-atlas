// Deterministic art direction only: never move tree anchors or forest boundaries.
import {readFileSync,writeFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {grow} from './canopy.mjs';
import {mirkwood} from './mirkwood.mjs';
import * as fangorn from './forest-fangorn.mjs';
import * as lindon from './forest-lindon.mjs';
import * as erynVorn from './forest-eryn-vorn.mjs';
import * as lorien from './forest-lorien.mjs';
import * as groves from './forest-groves.mjs';
// Names for the groups of trees in the order of the sheet; the others stay as they are.
// Woods that touch stand from north to south, so that no bush hangs in front of a trunk further south.
const profiles=['mirkwood','lorien','celebrant','fangorn','old-forest','chetwood',,'trollshaws','grey-wood','druadan','firien','ithilien','bindbole','woody-end','lossarnach','carrock','eregion','harlindon','forlindon'];
const GROWN=[fangorn,lindon,erynVorn,lorien,groves];
export const FORESTS=GROWN.flatMap(f=>f.forests);
const SYMBOLS=GROWN.flatMap(f=>f.symbols).map(([id,art])=>` <g id="${id}">${art}</g>\n`).join('');

// Own symbols of a forest are called cn or mk plus a letter and a number, so Mirkwood's stay apart.
function closed(html){
  html=html.replace(/^ <g id="(?:cn|mk)[a-z]\d">.*\n/gm,'').replace(/^ <g id="ms0">/m,m=>SYMBOLS+m);
  return groves.copses(FORESTS.reduce(grow,html));
}

export function refine(before){
  let group=0;
  return closed(mirkwood(before.replace(/^<g(?: id="[^"]+")? class="trees[^\n]+/gm,line=>{
    const profile=profiles[group++];
    if(!profile)return line;
    const id=line.match(/^<g id="woodland-([^"]+)"/)?.[1];
    if(id&&id!==profile)throw new Error(`The woods on the sheet are in another order: ${id} instead of ${profile}`);
    return line.replace(/^<g(?: id="[^"]+")? /,`<g id="woodland-${profile}" `);
  })));
}

if(process.argv[1]===fileURLToPath(import.meta.url)){
  const file=fileURLToPath(new URL('../index.html',import.meta.url));
  const before=readFileSync(file,'utf8'),after=refine(before);
  if(process.argv.includes('--write'))writeFileSync(file,after);
  else if(after!==before){console.error('Woodland profiles need regeneration: bun scripts/refine-woodland.mjs --write');process.exitCode=1;}
  else console.log('Woodland profiles verified; anchors and boundaries unchanged.');
}
