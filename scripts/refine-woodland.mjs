// Deterministic art direction only: never move tree anchors or forest boundaries.
import {readFileSync,writeFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {mirkwood} from './mirkwood.mjs';
const profiles=['mirkwood','fangorn','lorien','old-forest'];

export function refine(before){
  let group=0;
  return mirkwood(before.replace(/^<g(?: id="[^"]+")? class="trees[^\n]+/gm,line=>{
    const profile=profiles[group++];
    if(!profile)return line;
    line=line.replace(/^<g(?: id="[^"]+")? /,`<g id="woodland-${profile}" `);
    if(profile==='mirkwood')return line; // planted by mirkwood.mjs
    return line.replace(/<use href="#[^"]+" transform="translate\(([\d.]+) ([\d.]+)\)([^"]*)"\/>/g,(tag,x,y,transform)=>{
      const seed=Math.round(+x*17+ +y*31);
      let symbol;
      if(profile==='fangorn')symbol=['tr4','tr4','tr0','tr1'][seed%4];
      if(profile==='lorien')symbol=seed%4?'mallorn':'tr3';
      if(profile==='old-forest')symbol=['tr4','tr4','tr2'][seed%3];
      return `<use href="#${symbol}" transform="translate(${x} ${y})${transform}"/>`;
    });
  }));
}

if(process.argv[1]===fileURLToPath(import.meta.url)){
  const file=fileURLToPath(new URL('../index.html',import.meta.url));
  const before=readFileSync(file,'utf8'),after=refine(before);
  if(process.argv.includes('--write'))writeFileSync(file,after);
  else if(after!==before){console.error('Woodland profiles need regeneration: bun scripts/refine-woodland.mjs --write');process.exitCode=1;}
  else console.log('Four woodland profiles verified; anchors and boundaries unchanged.');
}
