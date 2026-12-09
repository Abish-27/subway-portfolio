import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
const context={window:{}};
vm.runInNewContext(fs.readFileSync('reference/subway-portfolio/data.js','utf8'),context,{timeout:1000});
const stations=context.window.MAP_DATA.STATIONS;
const overrides=JSON.parse(fs.readFileSync('src/project-overrides.json','utf8'));
const order=[['neuronorth','NeuroNorth'],['shade','SHADE'],['banger-generator','Banger Generator'],['green-slot-1','Watchtower'],['glacier','Glacier'],['timetable-builder','Timetable Builder'],['stock-trader','Stock Trader'],['ghostnote','Ghostnote'],['scrat','SCRAT']];
const sourceRoot=path.resolve('reference/subway-portfolio');
function imagesFor(id,images=[]){return images.map(image=>{
  const clean=image.src.split('?')[0].replace(/^\.\//,'');
  const source=path.resolve(sourceRoot,clean);
  if(!source.startsWith(sourceRoot+path.sep)||!fs.existsSync(source))throw new Error(`Missing source image: ${clean}`);
  const dir=path.join('public/projects',id);fs.mkdirSync(dir,{recursive:true});
  const name=path.basename(clean);fs.copyFileSync(source,path.join(dir,name));
  return {...image,src:`/projects/${id}/${name}`,caption:image.caption||image.alt||id};
});}
const projects=order.map(([sourceId,name])=>{
  const id=sourceId==='green-slot-1'?'watchtower':sourceId;
  if(overrides[id])return overrides[id];
  let station=stations[sourceId],content=station?.content;
  if(id==='scrat'){
    content=stations['prototype-lab'].content.projects.find(item=>item.title.toLowerCase()==='scrat');
    station={city:content.kicker,ticketBlurb:content.tagline,galleryImages:content.images};
    content={...content,featureSections:[{title:'Features',items:content.features}]};
  }
  if(!content)return {id,name,title:name,category:'Content pending',summary:'Description and images are still to be added.',body:'This stop is reserved in the agreed route. The project description, screenshots and links have not been supplied yet.',stack:[],images:[],links:[],pending:true};
  const links=content.links?[...content.links]:[];
  if(content.url&&!links.some(link=>link.url===content.url))links.push({label:content.url.includes('github.com')?'GitHub':'Open project',url:content.url});
  return {...content,id,name,title:name,category:station.city||content.kicker||'Project',summary:station.ticketBlurb||content.tagline,stack:content.stack||[],links,previewImage:fs.existsSync(`public/projects/${id}/billboard-preview.webp`)?`/projects/${id}/billboard-preview.webp`:undefined,images:imagesFor(id,station.galleryImages||content.images||[]),pending:false};
});
fs.writeFileSync('src/projects.json',JSON.stringify(projects,null,2)+'\n');
console.log(`Imported ${projects.filter(p=>!p.pending).length} populated projects; ${projects.filter(p=>p.pending).map(p=>p.name).join(', ')} awaiting content.`);
