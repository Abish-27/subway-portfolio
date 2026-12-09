import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
const ctx={window:{}},old={window:{}};
vm.runInNewContext(fs.readFileSync('reference/subway-portfolio/data.js','utf8'),ctx,{timeout:1000});
vm.runInNewContext(fs.readFileSync('reference/subway-portfolio/portfolio-content/updated-files/data.js','utf8'),old,{timeout:1000});
const source=ctx.window.MAP_DATA.STATIONS,older=old.window.MAP_DATA.STATIONS;
const overrides=JSON.parse(fs.readFileSync('src/route-overrides.json','utf8'));
const plain=value=>(value||'').replace(/<[^>]*>/g,' ').replace(/&amp;/g,'&').replace(/\s+/g,' ').trim();
function images(id,list=[]){return list.map(image=>{
  const relative=image.src.split('?')[0].replace(/^\.\//,'');
  const input=path.resolve('reference/subway-portfolio',relative);
  if(!input.startsWith(path.resolve('reference/subway-portfolio')+path.sep)||!fs.existsSync(input))throw Error(`Missing ${relative}`);
  const folder=`public/station-content/${id}`;fs.mkdirSync(folder,{recursive:true});
  fs.copyFileSync(input,path.join(folder,path.basename(relative)));
  return {src:`/station-content/${id}/${path.basename(relative)}`,caption:image.caption||id};
});}
function normalize(id,name,station,{category,items}={}){
  const c=station.content||{};
  const selected=items||c.items||[];
  const itemSections=selected.map(item=>({title:item.title,items:[{label:[item.subtitle,item.meta,item.extra].filter(Boolean).join(' · ')||'Overview',detail:plain(item.body)}]}));
  const coursework=(c.coursework||[]).map(group=>({title:group.group,items:group.sections.flatMap(section=>section.items.map(([code,title])=>({label:code,detail:`${title} (${section.status})`})))}));
  const media=station.galleryImages||c.images||selected.flatMap(item=>item.images||[]);
  const links=[...(c.links||[])];if(c.url)links.push({label:'Play game',url:c.url});
  const itemBody=selected.map(item=>plain(item.body)).filter(Boolean).join(' ');
  return {...c,id,name,title:c.title||name,category:category||station.city||'Portfolio',summary:station.ticketBlurb||c.tagline||itemBody.slice(0,180),body:plain(c.body)||itemBody,stack:c.stack||[],images:images(id,media),links,featureSections:[...(c.featureSections||[]),...itemSections,...coursework],previewImage:fs.existsSync(`public/station-content/${id}/billboard-preview.webp`)?`/station-content/${id}/billboard-preview.webp`:undefined,pending:false};
}
const games=[
 normalize('graviton','Graviton',source.graviton),
 {id:'flock',name:'Flock',title:'Flock',category:'Sheep-herding game',meta:'Team project · In development',summary:'A sheep-herding game with a playable dog, flock behaviour, and a bark mechanic that scatters nearby sheep.',body:'Flock is a team sheep-herding game. My published prototype focuses on the dog’s bark and the sheep scatter response: nearby sheep choose randomized directions away from the dog and accelerate. I tuned the scatter duration, angle, speed, and weight through playtesting, balancing the ability to move a larger flock against the unpredictability of each bark.',stack:[],images:[],links:[{label:'Flock prototype',url:'https://abush27.itch.io/flock-build'},{label:'Team project',url:'https://sevoi.itch.io/flock'}],featureSections:[],pending:false},
 normalize('lunch-brake','Lunch Brake',source['lunch-brake']),
 normalize('hunters-hollow',"Hunter’s Hollow",source['hunters-hollow']),
 normalize('trial-in-error','Trial in Error',source['trial-in-error']),
 normalize('midnight-assassin','Midnight Assassin',{...older['midnight-assassin'],ticketBlurb:'A stealth-action game with guard detection, dagger combat, multiple levels, and sound design.',content:{...older['midnight-assassin'].content,body:'A published stealth jam game about taking out guards while staying out of the light. The game includes enemy detection AI, dagger combat, multiple levels, and sound design.',links:[{label:'GitHub',url:'https://github.com/Abish-27/Midnight-Assassin'}]}}),
 {id:'missiles',name:'Missiles',title:'Miss-iles',category:'Grid-based game',summary:'A grid-based game about liberating zombie-infested island cities.',body:'Miss-iles is a grid-based game in which the player commands an effort to liberate zombie-infested cities on Pacific islands.',stack:[],images:[],links:[{label:'GitHub',url:'https://github.com/Abish-27/Miss-iles'}],featureSections:[],pending:false},
];
const uwcItems=source['shree-mangal'].content.items.filter(item=>/United World|Extracurricular/.test(item.title));
const experience=[
 overrides.tides||normalize('tides','Tides',source.tides,{category:'Co-Founder & CTO'}),
 overrides.bacsa||normalize('bacsa','BACSA',source.bacsa,{category:'Student leadership'}),
 normalize('mindgate','Mindgate Internship',source.mindgate,{category:'Software development internship'}),
 normalize('uoft','UofT',source.qifa,{category:'University education'}),
 normalize('volunteering','Volunteering',source.education,{category:'Community service'}),
 normalize('uwc','UWC High School',source['shree-mangal'],{category:'IB Diploma',items:uwcItems}),
];
experience[5].summary='IB Diploma at UWCSEA in Singapore, with higher-level Mathematics, Computer Science, and Physics.';
experience[5].meta='2022–2024 · IB Diploma: 41/45';
const music=[['bands','Bands'],['drumming-history','Drumming History'],['performances','Performances']].map(([id,name])=>({id,name,title:name,category:'Music & Creative',summary:'',body:'',stack:[],images:[],links:[],featureSections:[],pending:true}));
const applyOverrides=entries=>entries.map(entry=>overrides[entry.id]||entry);
fs.writeFileSync('src/route-content.json',JSON.stringify({newyork:applyOverrides(games),mumbai:applyOverrides(experience),singapore:applyOverrides(music)},null,2)+'\n');
console.log(`Prepared ${games.length} games, ${experience.length} experience stops and ${music.length} creative placeholders.`);
