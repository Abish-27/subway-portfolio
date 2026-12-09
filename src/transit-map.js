import './transit-map.css';

// The original portfolio's hub, sweeping branches, double rail and creative loop,
// redrawn for the four current lines. Coordinates follow station order in cities.js.
export const mapRoutes = {
  toronto:{points:[[610,390],[490,330],[365,330],[240,330],[120,265],[120,160],[280,130],[440,130],[600,130]],path:'M700 500 C675 455 650 415 610 390 S535 330 490 330 H240 Q120 330 120 265 V160 Q120 130 160 130 H600',labels:[[0,32],[0,32],[0,32],[0,32],[-22,0],[24,5],[0,-25],[0,-25],[0,-25]]},
  newyork:{points:[[590,560],[470,610],[350,650],[230,690],[110,750],[110,835],[260,870]],path:'M700 500 C665 520 630 540 590 560 S515 590 470 610 L230 690 Q110 725 110 750 V825 Q110 870 160 870 H260',labels:[[0,-23],[0,-23],[0,-23],[0,-23],[24,2],[24,2],[0,33]]},
  mumbai:{points:[[700,610],[700,705],[700,800],[700,895],[540,895],[380,895]],path:'M700 500 V855 Q700 895 660 895 H380',labels:[[24,5],[24,5],[24,5],[24,5],[0,33],[0,33]]},
  singapore:{points:[[900,520],[1120,340],[1340,520]],path:'M700 500 C785 500 820 520 900 520 A220 180 0 1 1 1340 520 A220 180 0 1 1 900 520',labels:[[0,35],[0,-26],[0,35]]},
};

export function createTransitMap({cities,records,trigger,onTravel,isReduced=()=>matchMedia('(prefers-reduced-motion: reduce)').matches}) {
  const make=(tag,className,text)=>{const el=document.createElement(tag);if(className)el.className=className;if(text)el.textContent=text;return el;};
  const svgNode=(tag,attrs={})=>{const el=document.createElementNS('http://www.w3.org/2000/svg',tag);Object.entries(attrs).forEach(([key,value])=>el.setAttribute(key,String(value)));return el;};
  const dialog=make('dialog','transit-map');dialog.id='station-index';dialog.setAttribute('aria-labelledby','transit-map-title');
  document.getElementById('station-index').replaceWith(dialog);
  trigger.textContent='';
  const icon=svgNode('svg',{viewBox:'0 0 32 24','aria-hidden':true});
  icon.append(svgNode('path',{d:'M2 19H11L20 5H30 M2 5H11L20 19H30',fill:'none',stroke:'currentColor','stroke-width':2}));
  [[6,5],[16,12],[26,19]].forEach(([cx,cy])=>icon.append(svgNode('circle',{cx,cy,r:3,fill:'#101719',stroke:'currentColor','stroke-width':2})));
  trigger.append(icon,make('span','','SUBWAY MAP'));trigger.setAttribute('aria-haspopup','dialog');
  const head=make('header','transit-map-head');
  const titleWrap=make('div');titleWrap.append(make('p','map-eyebrow','PORTFOLIO TRANSIT AUTHORITY / NETWORK GUIDE'));
  const title=make('h1','','All lines. Every stop.');title.id='transit-map-title';titleWrap.append(title,make('p','map-instruction','Choose a station to travel directly to its platform.'));
  const close=make('button','map-close','CLOSE MAP ×');close.type='button';close.addEventListener('click',()=>dialog.close());head.append(titleWrap,close);dialog.append(head);
  const legend=make('div','map-legend');
  ['mumbai','toronto','newyork','singapore'].forEach(id=>{const city=cities[id];const item=make('span','map-legend-line');item.style.setProperty('--route-color',city.color);item.append(make('b','',city.code),make('span','',city.line),make('small','',city.city));legend.append(item);});
  dialog.append(legend);
  const controls=make('div','map-controls');const hint=make('p','','Drag the scrollbar or swipe to explore · Enter to travel');
  const zoomControls=make('div');let scale=1;
  const viewport=make('div','map-viewport');viewport.tabIndex=0;viewport.setAttribute('aria-label','Subway map. Scroll to explore all four lines.');
  const canvas=make('div','map-canvas');
  const zoom=(value)=>{scale=Math.max(.2,Math.min(1.8,value));canvas.style.width=`${1440*scale}px`;canvas.style.minWidth='0';};
  const fit=()=>zoom(Math.min(viewport.clientWidth/1440,viewport.clientHeight/1000));
  [['−','Zoom out',()=>zoom(scale-.15)],['FIT','Fit entire map',fit],['+','Zoom in',()=>zoom(scale+.15)]].forEach(([label,name,fn])=>{const button=make('button','',label);button.type='button';button.setAttribute('aria-label',name);button.addEventListener('click',fn);zoomControls.append(button);});
  controls.append(hint,zoomControls);dialog.append(controls);
  const svg=svgNode('svg',{viewBox:'0 0 1440 1000','aria-label':'Portfolio subway network'});
  const defs=svgNode('defs');const pattern=svgNode('pattern',{id:'map-grid',width:40,height:40,patternUnits:'userSpaceOnUse'});pattern.append(svgNode('path',{d:'M40 0H0V40',fill:'none',stroke:'#b7a685','stroke-opacity':'.055','stroke-width':1}));defs.append(pattern);svg.append(defs,svgNode('rect',{width:1440,height:1000,fill:'url(#map-grid)'}));
  const stations=[];
  const status=make('p','map-status','Four lines · 25 stations · One central interchange');status.setAttribute('role','status');
  let busy=false;
  const travel=async(id,index)=>{if(busy)return;busy=true;travelling=true;dialog.setAttribute('aria-busy','true');status.textContent=id===null?'Returning to Abish Central…':`Preparing ${cities[id].stops[index]} · ${cities[id].city}…`;
    try{const focusArrival=await onTravel(id,index);dialog.close();focusArrival?.();}catch(error){travelling=false;status.textContent=error.message;}finally{busy=false;dialog.removeAttribute('aria-busy');}};
  const label=(text,x,y,className,anchor='start')=>{const el=svgNode('text',{x,y,class:className,'text-anchor':anchor});el.textContent=text;svg.append(el);return el;};
  Object.entries(mapRoutes).forEach(([id,layout])=>{
    const city=cities[id];
    if(layout.points.length!==city.stops.length)throw new Error(`Map station count does not match ${city.line}`);
    svg.append(svgNode('path',{d:layout.path,class:'map-rail-halo',stroke:city.color}),svgNode('path',{d:layout.path,class:'map-rail',stroke:city.color}));
    if(id==='mumbai')svg.append(svgNode('path',{d:layout.path,class:'map-rail-gutter'}));
  });
  label('P / PROJECTS & BUILDS',70,65,'map-line-name');label('TORONTO',70,86,'map-city-name');
  const rails=[...svg.querySelectorAll('.map-rail')].map((path,index)=>({id:Object.keys(mapRoutes)[index],path,family:[...svg.querySelectorAll('path')].filter(p=>p.getAttribute('d')===path.getAttribute('d'))}));
  label('G / GAMES',70,510,'map-line-name');label('NEW YORK',70,531,'map-city-name');
  label('E / EXPERIENCE',860,830,'map-line-name');label('MUMBAI',860,851,'map-city-name');
  label('C / MUSIC & CREATIVE',1120,235,'map-line-name','middle');label('SINGAPORE CIRCLE',1120,256,'map-city-name','middle');
  Object.entries(mapRoutes).forEach(([id,layout])=>layout.points.forEach(([x,y],index)=>{
    const city=cities[id];const [dx,dy]=layout.labels[index];
    const a=svgNode('a',{href:`?city=${id}&preview=${records[id][index].id}`,class:'map-stop','aria-label':`Travel to ${city.stops[index]}, ${city.line}, ${city.city}`});a.style.setProperty('--route-color',city.color);
    a.append(svgNode('circle',{cx:x,cy:y,r:23,class:'map-stop-hit'}),svgNode('circle',{cx:x,cy:y,r:9,class:'map-stop-dot'}),svgNode('circle',{cx:x,cy:y,r:16,class:'map-current-ring'}));
    const text=svgNode('text',{x:x+dx,y:y+dy,'text-anchor':dx<0?'end':dx>0?'start':'middle',class:'map-stop-label'});
    const words=city.stops[index].split(' ');
    if(city.stops[index].length>14&&words.length>1){
      const split=Math.ceil(words.length/2);
      [words.slice(0,split).join(' '),words.slice(split).join(' ')].forEach((line,row)=>{const span=svgNode('tspan',{x:x+dx,y:y+dy+(dy<0?row-1:row)*23});span.textContent=line;text.append(span);});
    }else text.textContent=city.stops[index];
    a.append(text);
    if(records[id][index].pending){const note=svgNode('title');note.textContent='Station reserved · Content coming soon';a.append(note);a.classList.add('map-stop-pending');}
    a.addEventListener('click',event=>{event.preventDefault();travel(id,index);});
    a.addEventListener('focus',()=>finishDrawing());
    a.addEventListener('keydown',event=>{if(event.key===' '){event.preventDefault();travel(id,index);}});
    svg.append(a);stations.push({node:a,id,index,x,y});
  }));
  const central=svgNode('a',{href:'/',class:'map-central','aria-label':'Travel to Abish Central ticket hall'});
  central.append(svgNode('circle',{cx:700,cy:500,r:25,class:'map-central-outer'}),svgNode('circle',{cx:700,cy:500,r:15,class:'map-central-inner'}));
  const centralLabel=svgNode('text',{x:736,y:467,class:'map-central-label'});centralLabel.textContent='ABISH CENTRAL';central.append(centralLabel);
  const centralSub=svgNode('text',{x:736,y:485,class:'map-city-name'});centralSub.textContent='ALL LINES / TICKET HALL';central.append(centralSub);central.addEventListener('click',event=>{event.preventDefault();travel(null,0);});svg.append(central);
  canvas.append(svg);viewport.append(canvas);dialog.append(viewport);
  const foot=make('footer','map-footer');foot.append(status);const credits=make('a','','3D asset credits ↗');credits.href='/credits.html';credits.target='_blank';credits.rel='noopener noreferrer';foot.append(credits);dialog.append(foot);
  let travelling=false;
  let animationFrame=0,opened=false;
  const nibs=[];
  const skip=make('button','map-skip','SKIP DRAWING →');skip.type='button';skip.hidden=true;zoomControls.prepend(skip);
  const finishDrawing=()=>{
    cancelAnimationFrame(animationFrame);animationFrame=0;
    rails.forEach(rail=>rail.family.forEach(path=>{path.style.strokeDasharray='';path.style.strokeDashoffset='';}));
    stations.forEach(stop=>{stop.node.style.opacity='';});
    nibs.splice(0).forEach(nib=>nib.remove());skip.hidden=true;
  };
  skip.addEventListener('click',()=>{finishDrawing();close.focus();});
  function drawNetwork(){
    finishDrawing();if(isReduced())return;
    const duration=opened?1000:1900,stagger=opened?75:150;opened=true;
    rails.forEach(rail=>{
      rail.length=rail.path.getTotalLength();
      rail.family.forEach(path=>{path.style.strokeDasharray=`${rail.length}`;path.style.strokeDashoffset=`${rail.length}`;});
      const nib=svgNode('circle',{r:7,fill:cities[rail.id].color,class:'map-ink-tip','aria-hidden':true});nib.style.color=cities[rail.id].color;svg.append(nib);nibs.push(nib);
      stations.filter(stop=>stop.id===rail.id).forEach(stop=>{
        let best=Infinity,position=0;
        for(let sample=0;sample<=180;sample++){const length=rail.length*sample/180;const point=rail.path.getPointAtLength(length);const distance=(point.x-stop.x)**2+(point.y-stop.y)**2;if(distance<best){best=distance;position=length;}}
        stop.at=position/rail.length;stop.node.style.opacity='0';
      });
    });
    skip.hidden=false;
    const started=performance.now();
    const tick=now=>{
      if(!dialog.open||isReduced()){finishDrawing();return;}
      rails.forEach((rail,index)=>{
        const progress=Math.max(0,Math.min(1,(now-started-index*stagger)/duration));
        rail.family.forEach(path=>{path.style.strokeDashoffset=`${rail.length*(1-progress)}`;});
        const point=rail.path.getPointAtLength(rail.length*progress);nibs[index].setAttribute('cx',point.x);nibs[index].setAttribute('cy',point.y);nibs[index].style.opacity=progress>0&&progress<1?'1':'0';
        stations.filter(stop=>stop.id===rail.id).forEach(stop=>{stop.node.style.opacity=progress>=stop.at?'1':'0';});
      });
      if(now-started>=duration+stagger*(rails.length-1))finishDrawing();else animationFrame=requestAnimationFrame(tick);
    };
    animationFrame=requestAnimationFrame(tick);
  }
  trigger.addEventListener('click',()=>{status.textContent='Four lines · 25 stations · One central interchange';dialog.showModal();document.body.classList.add('transit-map-open');trigger.setAttribute('aria-expanded','true');if(innerWidth>760)fit();else zoom(.78);close.focus();drawNetwork();});
  dialog.addEventListener('close',()=>{finishDrawing();document.body.classList.remove('transit-map-open');trigger.setAttribute('aria-expanded','false');if(!travelling)trigger.focus({preventScroll:true});travelling=false;});
  dialog.addEventListener('click',event=>{if(event.target===dialog){const r=dialog.getBoundingClientRect();if(event.clientX<r.left||event.clientX>r.right||event.clientY<r.top||event.clientY>r.bottom)dialog.close();}});
  return {setCurrent(id,index){stations.forEach(stop=>{const current=stop.id===id&&stop.index===index;stop.node.classList.toggle('is-current',current);if(current)stop.node.setAttribute('aria-current','location');else stop.node.removeAttribute('aria-current');});central.classList.toggle('is-current',id===null);}};
}
