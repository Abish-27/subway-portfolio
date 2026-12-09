import './style.css';
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { buildProjectBillboards } from './stations/project-billboards.js';
import projectRecords from './projects.json';
import otherRoutes from './route-content.json';
import { cities } from './stations/cities.js';
import { buildEnvironmentAsync } from './stations/build-environment.js';
import { renderingProfile,RouteCache,FrameQuality,yieldToBrowser } from './stations/performance.js';
import { buildTicketHall } from './stations/build-ticket-hall.js';
import { createStationReveal } from './stations/station-reveal.js';
import { createRailParticles } from './stations/rail-particles.js';
import { prepareStationClock,prepareStationBench } from './stations/station-props.js';
import { renderTidesDetail } from './tides-detail.js';
import { renderMindgateDetail } from './mindgate-detail.js';
import { renderNeuroNorthDetail } from './neuronorth-detail.js';
import { renderBangerDetail } from './banger-detail.js';
import { renderCoursework } from './coursework.js';
import { renderCommunityGroups } from './community-detail.js';
import { createTransitMap } from './transit-map.js';
import { TrainFleet } from './trains/train-fleet.js';
import { createTrainPicker } from './trains/train-picker.js';

const $ = id => document.getElementById(id);
let active = -1;
let transitMap = null;
const motionPreference=matchMedia('(prefers-reduced-motion: reduce)');
let reduced = motionPreference.matches;
let journey = 0;
let targetJourney = 0;
const spacing = 28;
const route = $('route');
const contentByCity={toronto:projectRecords,...otherRoutes};
const maximumStops=Math.max(...Object.values(contentByCity).map(records=>records.length));
let currentCity=cities[new URLSearchParams(location.search).get('city')]||cities.toronto;
let projects=contentByCity[currentCity.id];
let inHall=!cities[new URLSearchParams(location.search).get('city')];
let boarding=null,boardElapsed=0,arrivalElapsed=2,sceneReady=false;
let hoverHall=()=>{},boardHall=()=>{};
let selectedObject=null,leaveTimer;
const deskOrder=['mumbai','toronto','newyork','singapore'];
const deskNames=['Work satchel','Computer','Handheld console','Drumsticks & sketchbook'];
let showProjects=true;
let changeEnvironment=()=>{};
let resizeScene=()=>{};
let prepareDestination=async()=>null,navigationRequest=0;
let boardingRequested=false;

function goToStation(index,instant=false) {
  const distance = document.documentElement.scrollHeight - innerHeight;
  window.scrollTo({ top: index / Math.max(1,currentCity.stops.length - 1) * distance, behavior: reduced||instant ? 'instant' : 'smooth' });
}
let routeSignature='';
function renderRouteControls(){
  const signature=currentCity.id+currentCity.stops.join('|');
  if(signature===routeSignature)return;
  routeSignature=signature;route.replaceChildren();
  currentCity.stops.forEach((name,index)=>{
    const stop=element('button','',name);stop.setAttribute('aria-label',`Travel to ${name}`);
    stop.addEventListener('click',()=>goToStation(index));route.append(stop);
  });
  document.querySelector('.scroll-space').style.height=`${Math.max(440,currentCity.stops.length*140)}vh`;
  active=-1;showStation(0);
}
function updateCityUI(){
  renderRouteControls();
  document.body.dataset.view=inHall?'hall':'line';
  $('landing').hidden=!inHall;
  document.querySelector('.skip').href=inHall?'#object-targets':'#route';
  document.querySelector('.skip').textContent=inHall?'Skip to counter objects':'Skip to station controls';
  document.documentElement.style.setProperty('--line-accent',currentCity.color);
  document.body.dataset.city=currentCity.id;
  $('line-code').textContent=currentCity.code;
  $('line-title').textContent=currentCity.line.toUpperCase();
  $('line-city').textContent=currentCity.city.toUpperCase();
  $('city-caption').textContent=currentCity.city.toUpperCase();
  $('city-character').textContent=currentCity.character;
  $('city-description').textContent=currentCity.character;
  $('scene').setAttribute('aria-label',inHall?'Abish Central ticket hall with four route gates, a ticket counter and warm overhead lighting':`${currentCity.city} station environment with a train on the right and platforms on the left`);
  $('station-displays').hidden=inHall||!showProjects;
  $('exhibit-toggle').disabled=false;
  $('exhibit-toggle').hidden=false;
  $('exhibit-toggle').setAttribute('aria-pressed',String(showProjects));
  $('exhibit-toggle').textContent=showProjects?'Hide station displays':'Show station displays';
  document.querySelectorAll('[data-city-choice]').forEach(button=>button.setAttribute('aria-pressed',String(button.dataset.cityChoice===currentCity.id)));
  [...route.children].forEach((button,index)=>{button.textContent=currentCity.stops[index];button.setAttribute('aria-label',`Travel to ${currentCity.stops[index]}`);});
  document.title=inHall?'Abish Central — Choose your line':`Abish Central — ${currentCity.city}`;
  transitMap?.setCurrent(inHall?null:currentCity.id,Math.max(0,active));
}
async function setDestination(id,push=true){
  if(!sceneReady)return false;
  const request=++navigationRequest;
  $('loading').hidden=false;
  let prepared;
  try{prepared=await prepareDestination(cities[id]?id:null);}catch(error){console.error('Unable to prepare destination:',error);if(request===navigationRequest){$('loading').hidden=true;$('scene-error').hidden=false;}return;}
  if(request!==navigationRequest)return;
  inHall=!cities[id];if(!inHall)currentCity=cities[id];
  projects=contentByCity[currentCity.id];buildAccessibleDisplays();
  boarding=null;revealTicket(null);boardElapsed=0;arrivalElapsed=2;$('landing').classList.remove('is-travelling');showProjects=!inHall;journey=targetJourney=0;
  document.querySelectorAll('[data-ticket-city], [data-object-city]').forEach(button=>{button.disabled=!sceneReady;button.classList.remove('is-boarding');});
  $('ticket-options').removeAttribute('aria-busy');$('ticket-status').textContent='Hover or select an object to reveal your ticket.';
  if(push)history.pushState(null,'',inHall?location.pathname:`?city=${currentCity.id}`);
  updateCityUI();changeEnvironment(prepared);resizeScene();window.scrollTo(0,0);$('loading').hidden=true;$('scene-error').hidden=true;
  return true;
}
window.addEventListener('popstate',()=>setDestination(new URLSearchParams(location.search).get('city'),false));
document.querySelector('.identity').addEventListener('click',event=>{event.preventDefault();setDestination(null);});
document.querySelectorAll('[data-city-choice]').forEach(button=>button.addEventListener('click',()=>setDestination(button.dataset.cityChoice)));
function revealTicket(id){
  if(boarding)return;
  clearTimeout(leaveTimer);selectedObject=id;hoverHall(id);
  $('dismiss-ticket').hidden=!id;
  $('landing').classList.toggle('ticket-revealed',Boolean(id));
  document.querySelectorAll('[data-object-city]').forEach(button=>button.setAttribute('aria-expanded',String(button.dataset.objectCity===id)));
  document.querySelectorAll('[data-ticket-city]').forEach(ticket=>{ticket.hidden=ticket.dataset.ticketCity!==id;ticket.inert=ticket.hidden;});
}
function leaveObject(event){
  if(event.pointerType==='touch')return;
  leaveTimer=setTimeout(()=>{if(!document.querySelector('[data-object-city]:focus-visible, [data-ticket-city]:focus-visible'))revealTicket(null);},220);
}
deskOrder.forEach((id,index)=>{
  const button=element('button','desk-object-target');button.dataset.objectCity=id;button.disabled=true;
  button.style.setProperty('--object-color',cities[id].color);
  button.setAttribute('aria-label',`${deskNames[index]}: travel to ${cities[id].line} in ${cities[id].city}`);
  button.setAttribute('aria-expanded','false');button.setAttribute('aria-controls',`ticket-${id}`);
  const label=element('span','object-label');label.append(element('strong','',cities[id].line),element('small','',`${cities[id].city} / ${cities[id].code}`));button.append(label);
  button.addEventListener('pointerenter',event=>{if(event.pointerType!=='touch')revealTicket(id);});
  button.addEventListener('pointerleave',leaveObject);
  button.addEventListener('focus',()=>revealTicket(id));
  button.addEventListener('click',()=>startBoarding(id));
  $('object-targets').append(button);
});
$('object-targets').tabIndex=-1;
$('dismiss-ticket').addEventListener('click',()=>{const id=selectedObject;revealTicket(null);const trigger=document.querySelector(`[data-object-city="${id}"]`);trigger?.focus({preventScroll:true});revealTicket(null);});
document.addEventListener('keydown',event=>{if(event.key==='Escape'&&selectedObject){$('dismiss-ticket').click();}});
document.querySelectorAll('[data-ticket-city]').forEach(button=>{
  button.id=`ticket-${button.dataset.ticketCity}`;button.hidden=true;button.inert=true;
  button.addEventListener('pointerenter',()=>revealTicket(button.dataset.ticketCity));
  button.addEventListener('pointerleave',leaveObject);
  button.addEventListener('focus',()=>revealTicket(button.dataset.ticketCity));
  button.addEventListener('click',()=>startBoarding(button.dataset.ticketCity));
});
function startBoarding(id){
  if(boarding||!sceneReady)return;
  if(reduced){setDestination(id).then(()=>document.querySelector(`[data-city-choice="${id}"]`).focus({preventScroll:true}));return;}
  revealTicket(id);clearTimeout(leaveTimer);boarding=id;boardingRequested=false;boardElapsed=0;boardHall(id);
  prepareDestination(id).catch(error=>console.error('Unable to prepare boarding destination:',error));
  document.querySelector(`[data-ticket-city="${id}"]`).classList.add('is-boarding');
  $('landing').classList.add('is-travelling');
  document.querySelectorAll('[data-ticket-city], [data-object-city]').forEach(ticket=>ticket.disabled=true);
  $('ticket-options').setAttribute('aria-busy','true');$('ticket-status').textContent=`Ticket issued — boarding ${cities[id].line}…`;
}
$('exhibit-toggle').addEventListener('click',()=>{showProjects=!showProjects;updateCityUI();resizeScene();});
updateCityUI();

function showStation(index) {
  if (index === active) return;
  active = index;
  transitMap?.setCurrent(inHall ? null : currentCity.id,index);
  [...route.children].forEach((button, i) => {
    if (i === index){button.setAttribute('aria-current', 'step');route.scrollTo({left:Math.max(0,button.offsetLeft-route.clientWidth/2+button.clientWidth/2),behavior:reduced?'instant':'smooth'});}
    else button.removeAttribute('aria-current');
  });
}
showStation(0);

function element(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text) node.textContent = text;
  return node;
}
const projectModal = $('project-modal');
function openProject(project, index, trigger) {
  const content = $('project-modal-content');
  content.replaceChildren();
  projectModal.classList.toggle('tides-modal', project.id === 'tides');
  projectModal.classList.toggle('mindgate-modal', project.id === 'mindgate');
  projectModal.classList.toggle('neuronorth-modal', project.id === 'neuronorth');
  projectModal.classList.toggle('banger-modal', project.id === 'banger-generator');
  $('modal-station').textContent = `${currentCity.line.toUpperCase()} / STOP ${String(index+1).padStart(2,'0')}`;
  if (project.id === 'tides') {
    renderTidesDetail(content, project);
  } else if (project.id === 'mindgate') {
    renderMindgateDetail(content, project);
  } else if (project.id === 'neuronorth') {
    renderNeuroNorthDetail(content, project);
  } else if (project.id === 'banger-generator') {
    renderBangerDetail(content, project);
  } else {
  const heading = element('header', 'modal-heading');
  if (project.location) heading.append(element('span', 'modal-location', project.location));
  const title = element('h1', '', project.title || project.name); title.id = 'modal-title';
  heading.append(element('div', 'eyebrow', project.category), title, element('p', 'modal-tagline', project.tagline || project.summary));
  if (project.meta) heading.append(element('p', 'modal-meta', project.meta));
  if (project.metrics?.length) {
    heading.classList.add('modal-heading-with-stats');
    const stats = element('dl', 'modal-stats');
    stats.setAttribute('aria-label', `${project.name} in numbers`);
    project.metrics.forEach(metric => {
      const pair = element('div');
      pair.append(element('dt', '', metric.label), element('dd', '', metric.value));
      stats.append(pair);
    });
    heading.append(stats);
  }
  const tags = element('ul', 'tags');
  project.stack.forEach(tag => tags.append(element('li', '', tag)));
  heading.append(tags);
  if (project.links?.length) {
    const links = element('div', 'detail-links');
    project.links.forEach(link => { const a = element('a', '', `${link.label} ↗`); a.href = link.url; a.target = '_blank'; a.rel = 'noopener noreferrer'; links.append(a); });
    heading.append(links);
  }
  content.append(heading);
  const overview = element('section', 'modal-overview');
  overview.append(element('h2', '', 'Overview'));
  if (project.overviewItems?.length) {
    const list = element('ul', 'modal-overview-list');
    project.overviewItems.forEach(item => list.append(element('li', '', item)));
    overview.append(list);
  } else overview.append(element('p', '', project.body||(project.pending?'Content has not been added yet.':'')));
  content.append(overview);
  if (project.communityGroups?.length) {
    renderCommunityGroups(content,project.communityGroups);
  } else {
  const gallery = element('section', 'modal-gallery');
  if(project.galleryLayout === 'compact')gallery.classList.add('modal-gallery-compact');
  if(project.galleryLayout === 'collage')gallery.classList.add('modal-gallery-collage');
  gallery.setAttribute('aria-label', `${project.name} screenshots`);
  project.images.forEach((image,index) => {
    const figure = element('figure');
    const img = element('img'); img.src = image.src; img.alt = image.alt || image.caption; img.loading = index ? 'lazy' : 'eager';img.decoding='async';
    if(project.galleryLayout === 'collage'){
      const photo = element('a','collage-photo');photo.href=image.src;photo.target='_blank';photo.rel='noopener noreferrer';photo.setAttribute('aria-label',`Open full-size photo: ${image.caption}`);photo.append(img);
      const caption=element('figcaption');caption.append(element('strong','',image.caption));
      if(image.detail)caption.append(element('p','',image.detail));
      figure.append(photo,caption);
    }else figure.append(img,element('figcaption', '', `${String(index+1).padStart(2,'0')} / ${image.caption}`));
    gallery.append(figure);
  });
  if(project.images.length)content.append(gallery);
  if (project.coursework?.length) {
    renderCoursework(content,project);
  } else if (project.featureSections?.length) {
    const breakdown = element('section', 'modal-breakdown');
    breakdown.append(element('h2', '', project.featuresTitle || (currentCity.id==='mumbai'?'Experience details':'Inside the build')));
    project.featureSections.forEach(section => {
      const block = element('section', 'modal-feature');
      block.append(element('h3', '', section.title));
      const list = element('ul');
      section.items.forEach(item => { const li = element('li'); li.append(element('strong','',item.detail ? `${item.label}. ` : item.label)); if(item.detail)li.append(item.detail); list.append(li); });
      block.append(list);breakdown.append(block);
    });
    content.append(breakdown);
  }
  }
  }
  const returnButton = element('button', 'modal-return', '← RETURN TO PLATFORM');
  returnButton.addEventListener('click', () => projectModal.close());
  content.append(returnButton);
  projectModal.returnFocus = trigger;
  document.body.classList.add('project-modal-open');
  projectModal.showModal();
  projectModal.scrollTop = 0;
  if (!reduced) projectModal.animate([{opacity:0,transform:'translateY(18px) scale(.98)'},{opacity:1,transform:'translateY(0) scale(1)'}],{duration:260,easing:'ease-out'});
}
$('modal-close').addEventListener('click', () => projectModal.close());
projectModal.addEventListener('close', () => {
  projectModal.querySelectorAll('.neuro-video iframe').forEach(player=>player.remove());
  document.body.classList.remove('project-modal-open');
  projectModal.returnFocus?.focus({preventScroll:true});
});
projectModal.addEventListener('click', event => {
  if (event.target !== projectModal) return;
  const rect = projectModal.getBoundingClientRect();
  if(event.clientX<rect.left || event.clientX>rect.right || event.clientY<rect.top || event.clientY>rect.bottom) projectModal.close();
});
// Accessible HTML equivalents of the physical project boards and popup triggers.
let displays=[];
function buildAccessibleDisplays(){
  $('station-displays').replaceChildren();
  displays=projects.map((project, index) => {
  const board = element('section', 'platform-display');
  board.id = `station-${project.id}`;
  board.tabIndex = -1;
  board.setAttribute('aria-labelledby', `title-${project.id}`);
  const top = element('div', 'display-top');
  top.append(element('span', '', `${String(index+1).padStart(2,'0')} / ${currentCity.line.toUpperCase()}`), element('span', '', 'STATION EXHIBIT'));
  const body = element('div', 'display-body');
  const title = element('h2', '', project.name); title.id = `title-${project.id}`;
  body.append(element('div', 'project-category', project.category), title, element('p', '', project.summary));
  const viewMore = element('button', 'display-view-more', 'VIEW MORE  ↗');
  viewMore.setAttribute('aria-label', `View more about ${project.name}`);
  viewMore.setAttribute('aria-haspopup', 'dialog');
  viewMore.addEventListener('click', () => openProject(project,index,viewMore));
  body.append(viewMore);
  const tags = element('ul', 'tags');
  project.stack.slice(0, 5).forEach(tag => tags.append(element('li', '', tag)));
  body.append(tags);
  let imageIndex = 0;
  const gallery = element('div', 'display-gallery');
  const image = element('img');image.loading='lazy';if(project.images.length){image.src=project.previewImage||project.images[0].src;image.alt=project.images[0].caption;}else image.hidden=true;
  const controls = element('div', 'display-gallery-controls');
  const caption = element('span', '', `01 / 0${project.images.length}`);
  controls.append(caption);
  if (project.images.length > 1) {
    for (const direction of [-1, 1]) {
      const button = element('button', '', direction < 0 ? '←' : '→');
      button.setAttribute('aria-label', `${direction < 0 ? 'Previous' : 'Next'} ${project.name} screenshot`);
      button.addEventListener('click', () => {
        imageIndex = (imageIndex + direction + project.images.length) % project.images.length;
        image.src = project.images[imageIndex].src; image.alt = project.images[imageIndex].caption;
        caption.textContent = `0${imageIndex + 1} / 0${project.images.length}`;
      });
      controls.append(button);
    }
  }
  gallery.append(image, controls);body.append(gallery);
  board.append(top,body);
  $('station-displays').append(board);
  return {element:board,index};
  });
}
buildAccessibleDisplays();
transitMap = createTransitMap({
  cities, records:contentByCity, trigger:$('index-toggle'),
  isReduced:()=>reduced,
  onTravel:async(cityId,index)=>{
    if(!sceneReady)throw new Error('The station is still loading. Please try again in a moment.');
    if(cityId===null){if(await setDestination(null)!==true)throw new Error('Unable to return to Central.');return ()=>document.querySelector('.identity').focus({preventScroll:true});}
    if(inHall||cityId!==currentCity.id){
      if(await setDestination(cityId) !== true)throw new Error('Unable to prepare this line. Please try again.');
    }
    goToStation(index,true);
    return ()=>document.querySelector(`#route button:nth-child(${index+1})`)?.focus({preventScroll:true});
  },
});
transitMap.setCurrent(inHall?null:currentCity.id,active);
syncHallMotion();
$('motion-toggle').setAttribute('aria-pressed', String(reduced));
$('motion-toggle').textContent=reduced?'MOTION REDUCED':'REDUCE MOTION';
function syncHallMotion(){ $('hall-motion-toggle').setAttribute('aria-pressed',String(reduced));$('hall-motion-toggle').textContent=reduced?'MOTION REDUCED':'REDUCE MOTION'; }
$('hall-motion-toggle').addEventListener('click',()=>$('motion-toggle').click());
motionPreference.addEventListener('change',event=>{
  reduced=event.matches;syncHallMotion();
  $('motion-toggle').setAttribute('aria-pressed',String(reduced));
  $('motion-toggle').textContent=reduced?'MOTION REDUCED':'REDUCE MOTION';
  onScroll();
});
$('motion-toggle').addEventListener('click', () => {
  reduced = !reduced;
  syncHallMotion();
$('motion-toggle').setAttribute('aria-pressed', String(reduced));
  $('motion-toggle').textContent = reduced ? 'MOTION REDUCED' : 'REDUCE MOTION';
  onScroll();
});
function onScroll() {
  if(inHall){targetJourney=0;return;}
  const range = document.documentElement.scrollHeight - innerHeight;
  const progress = THREE.MathUtils.clamp(scrollY / Math.max(1,range), 0, 1) * (currentCity.stops.length - 1);
  const segment = Math.min(Math.floor(progress), currentCity.stops.length - 2);
  const fraction = progress - segment;
  // Gentle acceleration out of a stop and deceleration into the next one.
  const eased = fraction * fraction * (3 - 2 * fraction);
  targetJourney = (segment + eased) * spacing;
  if (reduced) { journey = Math.round(progress) * spacing; showStation(Math.round(progress)); }
}
window.addEventListener('scroll', onScroll, { passive: true });
onScroll();

async function startScene() {
  const quality=renderingProfile({mobile:matchMedia('(pointer: coarse)').matches||innerWidth<761});
  document.body.classList.toggle('mobile-rendering',quality.mobile);
  const adaptiveQuality=new FrameQuality(quality,devicePixelRatio);
  // Canvas station signs must be drawn after the supplied web fonts are ready.
  const landingFonts=Promise.allSettled([
    document.fonts.load('600 80px Nippo'),document.fonts.load('600 32px Sentient'),
  ]);
  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#090d0f');
  scene.fog = new THREE.FogExp2('#090d0f', .037);
  const renderer = new THREE.WebGLRenderer({ antialias: !quality.mobile, alpha: false, powerPreference: 'high-performance' });
  /* Canvas-textured project billboards share the station depth buffer. */
  const raycaster=new THREE.Raycaster();
  const pointer=new THREE.Vector2();
  let pressPosition=null;
  let pendingPointer=null;
  const pickProject=event=>{
    if(inHall||!showProjects||!sceneReady)return null;
    const rect=renderer.domElement.getBoundingClientRect();
    pointer.set((event.clientX-rect.left)/rect.width*2-1,-(event.clientY-rect.top)/rect.height*2+1);
    raycaster.setFromCamera(pointer,camera);
    const candidates=[];
    scene.traverseVisible(node=>{if(node.isMesh && !(node.material.transparent&&node.material.opacity<.5))candidates.push(node);});
    const hit=raycaster.intersectObjects(candidates,false)[0];
    return hit?.object.userData.projectIndex??null;
  };
  renderer.domElement.addEventListener('pointerdown',event=>{pressPosition={x:event.clientX,y:event.clientY};});
  renderer.domElement.addEventListener('pointerup',event=>{
    if(!pressPosition)return;
    const moved=Math.hypot(event.clientX-pressPosition.x,event.clientY-pressPosition.y)>8;
    if(moved){pressPosition=null;return;}
    pressPosition=null;const index=pickProject(event);
    if(index!==null)openProject(projects[index],index,$('exhibit-toggle'));
  });
  renderer.domElement.addEventListener('pointermove',event=>{if(event.pointerType!=='touch')pendingPointer={clientX:event.clientX,clientY:event.clientY};});
  renderer.domElement.addEventListener('pointercancel',()=>{pressPosition=null;pendingPointer=null;});
  $('station-displays').classList.add('physical-display-access');
  renderer.setPixelRatio(adaptiveQuality.ratio);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.autoUpdate = false;
  renderer.shadowMap.needsUpdate = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  $('scene').append(renderer.domElement);
  renderer.domElement.setAttribute('aria-hidden', 'true');
  renderer.domElement.addEventListener('webglcontextlost', event => { event.preventDefault(); $('scene-error').hidden = false; });
  const camera = new THREE.PerspectiveCamera(49, innerWidth / innerHeight, .1, 180);
  const skylight=new THREE.HemisphereLight('#8d9caa', '#24201c', .45);
  scene.add(skylight);
  const sun = new THREE.DirectionalLight('#ffd3a0', .85);
  sun.position.set(-12, 28, 14);
  sun.castShadow = true;
  sun.shadow.mapSize.set(quality.shadowSize, quality.shadowSize);
  Object.assign(sun.shadow.camera, { left: -36, right: 36, top: 36, bottom: -36, near: 1, far: 100 });
  sun.shadow.normalBias = .045;
  sun.shadow.bias = -.0003;
  scene.add(sun, sun.target);
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(260, (maximumStops-1)*spacing+160), new THREE.MeshStandardMaterial({color:'#171b1d',roughness:.85}));
  ground.rotation.x = -Math.PI / 2; ground.position.set(0,-.2,-(maximumStops-1)*spacing/2); ground.receiveShadow = true; scene.add(ground);
  const loader = new GLTFLoader();
  const [trainPalette,railGLTF] = await Promise.all([
    new THREE.TextureLoader().loadAsync('/models/Textures/colormap.png'),
    loader.loadAsync('/models/railroad-straight.glb'),
  ]);
  let gateClips=[];
  const subwayNames=['bench_metro','bin_metro','ticket_machine','fare_gate'];
  const subwayModels=Object.fromEntries(await Promise.all(subwayNames.map(async name=>{
    const gltf=await loader.loadAsync(`/models/subway/glb/${name}.glb`);
    if(name==='fare_gate')gateClips=gltf.animations;
    gltf.scene.traverse(mesh=>{
      if(!mesh.isMesh)return;
      mesh.castShadow=!['floor_platform','wall_metro','ceiling_metro'].includes(name);
      mesh.receiveShadow=true;
      mesh.material=mesh.material.clone();
      mesh.material.roughness=.88;
      mesh.material.emissiveIntensity=.6;
    });
    return [name,name==='bench_metro'?prepareStationBench(gltf.scene):gltf.scene];
  })));
  const furniture=Object.fromEntries(await Promise.all(['pottedPlant','benchCushion','desk','computerScreen','computerKeyboard'].map(async name=>[name,(await loader.loadAsync(`/models/furniture/${name}.glb`)).scene])));
  const consoleTemplate=(await loader.loadAsync('/models/desk-props/game-child.glb')).scene;
  const stationBin=(await loader.loadAsync('/models/props/trash-bin-creativetrio.glb')).scene;
  subwayModels.station_clock=prepareStationClock((await loader.loadAsync('/models/props/analog-clock-google.glb')).scene);
  subwayModels.vending_machine=(await loader.loadAsync('/models/props/vending-machine-jtoastie.glb')).scene;
  // The source GLB uses nested centimetre scaling. Normalize its world bounds
  // to a 95 cm bin with a ground-level pivot before placing it on the platform.
  let binBounds=new THREE.Box3().setFromObject(stationBin);
  stationBin.scale.multiplyScalar(.95/binBounds.getSize(new THREE.Vector3()).y);
  binBounds=new THREE.Box3().setFromObject(stationBin);
  const binCenter=binBounds.getCenter(new THREE.Vector3());
  stationBin.position.set(-binCenter.x,-binBounds.min.y,-binCenter.z);
  const binTemplate=new THREE.Group();binTemplate.name='creativetrio-trash-bin';binTemplate.add(stationBin);
  const railway=new THREE.Group();scene.add(railway);
  function normalize(original, length, isRail = false) {
    const model = original.clone(true);
    let bounds = new THREE.Box3().setFromObject(model);
    let size = bounds.getSize(new THREE.Vector3());
    if (size.x > size.z * 1.1) model.rotation.y = Math.PI / 2;
    bounds = new THREE.Box3().setFromObject(model);size=bounds.getSize(new THREE.Vector3());
    const scale = length / (isRail ? size.x : size.z);
    model.scale.multiplyScalar(scale);
    bounds = new THREE.Box3().setFromObject(model);
    const center = bounds.getCenter(new THREE.Vector3());
    model.position.set(-center.x,-bounds.min.y,-center.z);
    const wrapper = new THREE.Group(); wrapper.add(model);
    wrapper.traverse(child => { if (child.isMesh) { child.castShadow=!isRail;child.receiveShadow=true; } });
    return wrapper;
  }
  const rail = normalize(railGLTF.scene, 2.6, true);
  const railLength = new THREE.Box3().setFromObject(rail).getSize(new THREE.Vector3()).z;
  for(let z=24;z>-(maximumStops-1)*spacing-60;z-=railLength) { const segment=rail.clone(true);segment.position.set(3.6,.22,z);railway.add(segment); }
  const train=new THREE.Group();train.name='selected-train';train.position.set(3.6,.4,0);railway.add(train);
  trainPalette.colorSpace=THREE.SRGBColorSpace;trainPalette.flipY=false;
  trainPalette.magFilter=THREE.NearestFilter;trainPalette.minFilter=THREE.NearestMipmapLinearFilter;
  const sparkAtlas=await new THREE.TextureLoader().loadAsync('/textures/rail-brake-sparks-sheet.png');
  const railParticles=createRailParticles({...quality,atlas:sparkAtlas});railway.add(railParticles.root);
  const trainFleet=new TrainFleet({
    loadModel:async name=>(await loader.loadAsync(`/models/${name}.glb`)).scene,
    sharedTexture:trainPalette,cacheLimit:quality.mobile?1:2,
    prepare:async bundle=>{
      const staging=new THREE.Scene();staging.add(bundle.root);
      try{await renderer.compileAsync(staging,camera,scene);}finally{bundle.root.removeFromParent();}
    },
  });
  const trainPicker=createTrainPicker({
    canOpen:()=>sceneReady&&!boarding,
    onCancel:()=>trainFleet.cancel(),
    onChoose:async id=>{
      const bundle=await trainFleet.select(id);if(!bundle)return false;
      train.clear();train.add(bundle.root);train.userData.railContacts=bundle.railContacts;
      railParticles.reset();renderer.shadowMap.needsUpdate=true;return true;
    },
  });
  await trainPicker.initialize();
  await landingFonts;
  let billboards,billboardsReadyCity;
  let activeBundle=null;
  const routeCache=new RouteCache(quality.cacheSize),pendingDestinations=new Map();
  prepareDestination=id=>{
    const key=id||'hall';
    if(activeBundle?.key===key)return Promise.resolve(activeBundle);
    const cached=routeCache.get(key);if(cached)return Promise.resolve(cached);
    if(pendingDestinations.has(key))return pendingDestinations.get(key);
    const task=(async()=>{
      const start=performance.now();
      await yieldToBrowser();
      const env=id?await buildEnvironmentAsync(cities[id],{...subwayModels,trashcan:binTemplate},spacing,{quality}):buildTicketHall(subwayModels,furniture,gateClips,consoleTemplate,{quality});
      let boards;
      try{
        boards=await buildProjectBillboards(id?contentByCity[id]:[],spacing,id?cities[id]:currentCity,{quality});
        const staging=new THREE.Scene();
        const ambient=skylight.clone(),keyLight=sun.clone();
        ambient.intensity=id?cities[id].ambient:.9;
        keyLight.color.set(id?cities[id].key:'#ffdda9');keyLight.intensity=id?cities[id].keyIntensity:1.2;
        staging.add(env.root,boards.root,ambient,keyLight,keyLight.target);
        await renderer.compileAsync(staging,camera);
        const textures=new Set();env.root.traverseVisible(node=>{for(const material of [node.material].flat()){if(material?.map)textures.add(material.map);}});
        let uploaded=0;for(const texture of textures){renderer.initTexture(texture);if(++uploaded%3===0)await yieldToBrowser();}
        env.root.removeFromParent();boards.root.removeFromParent();
        const bundle={key,environment:env,billboards:boards,prepareMs:performance.now()-start,dispose(){env.dispose();boards.dispose();}};
        routeCache.put(key,bundle);return bundle;
      }catch(error){env.dispose();boards?.dispose();throw error;}
    })();
    pendingDestinations.set(key,task);
    task.then(()=>pendingDestinations.delete(key),()=>pendingDestinations.delete(key));return task;
  };
  let reveal=inHall?createStationReveal(renderer):null;
  let revealElapsed=0;
  if(reveal)document.body.classList.add('intro-revealing');
  function renderScene(dt){
    if(!reveal){renderer.render(scene,camera);return;}
    revealElapsed+=dt;
    const duration=reduced?.3:1.65;
    const progress=Math.min(1,revealElapsed/duration);
    reveal.render(scene,camera,progress,revealElapsed,reduced);
    if(progress===1){
      reveal.dispose();reveal=null;sceneReady=true;
      document.body.classList.remove('intro-revealing');
      document.querySelectorAll('[data-ticket-city], [data-object-city]').forEach(button=>button.disabled=false);
      $('ticket-status').textContent='Hover or select an object to reveal your ticket.';
    }
  }
  let environment;
  changeEnvironment=bundle=>{
    routeCache.entries.delete(bundle.key);
    if(activeBundle&&activeBundle!==bundle){
      activeBundle.environment.root.removeFromParent();activeBundle.billboards.root.removeFromParent();routeCache.put(activeBundle.key,activeBundle);
    }
    activeBundle=bundle;environment=bundle.environment;billboards=bundle.billboards;billboardsReadyCity=bundle.key;
    environment.reset?.();
    railParticles.reset();
    scene.add(billboards.root);
    railway.visible=!inHall;
    billboards.root.visible=!inHall&&showProjects&&billboardsReadyCity===currentCity.id;
    hoverHall=id=>environment.hover?.(id);boardHall=id=>environment.board?.(id);
    scene.add(environment.root);
    renderer.shadowMap.needsUpdate=true;
    displays.forEach((display,index)=>{display.mount=environment.stations[index]?.mount;});
    scene.background.set(inHall?'#101c1b':currentCity.background);
    scene.fog.color.copy(scene.background);scene.fog.density=inHall?.019:currentCity.fog;
    skylight.intensity=inHall?.9:currentCity.ambient;
    sun.color.set(inHall?'#ffdda9':currentCity.key);sun.intensity=inHall?1.2:currentCity.keyIntensity;sun.position.set(-12,28,14);sun.target.position.set(0,0,0);
  };
  changeEnvironment(await prepareDestination(inHall?null:currentCity.id));
  const clock=new THREE.Clock();
  let sceneTime=0;
  let running=true;
  let viewportWidth=0,viewportHeight=0,resizePending=false,hallProjectionDirty=true;
  let lastFrame=0,lastMotionFrame=0,previousHover=null;
  const hallTargets=new Map(deskOrder.map(id=>[id,{target:document.querySelector(`[data-object-city="${id}"]`),ticket:document.querySelector(`[data-ticket-city="${id}"]`)}]));
  const projected=new THREE.Vector3(),basePosition=new THREE.Vector3(),corner=new THREE.Vector3();
  const hallBounds=new WeakMap();
  const diagnostics=new URLSearchParams(location.search).has('perf')?document.body.appendChild(element('output','performance-readout')):null;
  let diagnosticAt=0;const frameTimes=[];
  function recordFrame(milliseconds){
    if(!diagnostics)return;
    frameTimes.push(milliseconds);if(frameTimes.length>180)frameTimes.shift();
    if(performance.now()-diagnosticAt<750)return;diagnosticAt=performance.now();
    const sorted=[...frameTimes].sort((a,b)=>a-b),p95=sorted[Math.floor(sorted.length*.95)]||0;
    let visibleMeshes=0;environment.root.traverseVisible(node=>{if(node.isMesh)visibleMeshes++;});
    diagnostics.textContent=JSON.stringify({city:inHall?'hall':currentCity.id,mobile:quality.mobile,pixelRatio:+adaptiveQuality.ratio.toFixed(2),p95FrameMs:+p95.toFixed(1),calls:renderer.info.render.calls,triangles:renderer.info.render.triangles,textures:renderer.info.memory.textures,visibleMeshes,environmentMiB:+((environment.stats.textureBytes||0)/1048576).toFixed(1),prepareMs:+activeBundle.prepareMs.toFixed(0),cachedRoutes:routeCache.entries.size,railParticles:railParticles.stats.active,particleCapacity:railParticles.stats.capacity,sparks:railParticles.stats.sparks,smoke:railParticles.stats.smoke,fragments:railParticles.stats.fragments,splitEvents:railParticles.stats.splitEvents,train:trainFleet.current?.id,cachedTrains:trainFleet.cache.size});
  }
  function resize(){
    if(viewportWidth!==innerWidth||viewportHeight!==innerHeight){viewportWidth=innerWidth;viewportHeight=innerHeight;renderer.setSize(viewportWidth,viewportHeight);reveal?.resize();}
    hallProjectionDirty=true;renderer.shadowMap.needsUpdate=true;

    camera.aspect=innerWidth/innerHeight;camera.fov=inHall?(innerWidth<761?66:56):56;camera.updateProjectionMatrix();
    const mobile=innerWidth<761;
    environment.layout?.(mobile);
    if(inHall)for(const entry of environment.deskObjects.entries.values())hallBounds.delete(entry.group);
    billboards.entries.forEach(entry=>{
      entry.group.position.x=mobile?-2.8:-3.65;
      entry.group.position.y=mobile?.85*(1-.75):0;
      entry.group.scale.setScalar(mobile?.75:1);
    });
    displays.forEach(display=>{if(display.mount)display.mount.visible=false;});
    onScroll();
  }
  resizeScene=resize;
  window.addEventListener('resize',()=>{resizePending=true;});resize();
  document.addEventListener('visibilitychange',()=>{running=!document.hidden;lastFrame=lastMotionFrame=0;clock.getDelta();});
  function frame(now=performance.now()){
    requestAnimationFrame(frame);
    if(!running || projectModal.open || trainPicker.dialog.open)return;
    if(resizePending){resizePending=false;resize();}
    const moving=Boolean(boarding)||!inHall&&(Math.abs(journey-targetJourney)>.002||arrivalElapsed<1.1);
    if(!moving&&!reveal&&now-lastFrame<1000/30-1)return;
    const elapsed=lastFrame?now-lastFrame:16.7;lastFrame=now;
    if(moving&&lastMotionFrame&&adaptiveQuality.sample(now-lastMotionFrame,now)){
      renderer.setPixelRatio(adaptiveQuality.ratio);reveal?.resize();renderer.shadowMap.needsUpdate=true;
    }
    lastMotionFrame=moving?now:0;
    const dt=Math.min(clock.getDelta(),.05);
    sceneTime+=dt;
    if(moving)renderer.shadowMap.needsUpdate=true;
    environment.update(sceneTime,reduced,dt,journey);
    if(inHall){
      if(previousHover!==selectedObject){previousHover=selectedObject;renderer.shadowMap.needsUpdate=true;}
      if(boarding)boardElapsed+=dt;
      const compact=innerWidth<761;
      const home=new THREE.Vector3(0,compact?8:4.6,compact?17:18);
      const homeTarget=new THREE.Vector3(0,compact?2.1:2.8,compact?2:-7);
      if(boarding){
        const object=environment.deskObjects.entries.get(boarding).group.getWorldPosition(new THREE.Vector3());
        const close=new THREE.Vector3(object.x*.92,object.y+2.1,object.z+5.8);
        const objectTarget=object.clone().add(new THREE.Vector3(0,.8,0));
        const gateX=environment.gateX(boarding);
        const entrance=new THREE.Vector3(gateX,2.7,-5.8);
        const entranceTarget=new THREE.Vector3(gateX,2.7,-15);
        const phase=boardElapsed<.85?boardElapsed/.85:Math.min(1,(boardElapsed-.85)/1.3);
        const eased=phase*phase*(3-2*phase);
        camera.position.lerpVectors(boardElapsed<.85?home:close,boardElapsed<.85?close:entrance,eased);
        camera.lookAt(new THREE.Vector3().lerpVectors(boardElapsed<.85?homeTarget:objectTarget,boardElapsed<.85?objectTarget:entranceTarget,eased));
        if(boardElapsed>=.85)$('ticket-status').textContent=`Entering ${cities[boarding].city} — ${cities[boarding].line}…`;
      }else{camera.position.copy(home);camera.lookAt(homeTarget);}
      camera.updateMatrixWorld();
      // Only camera/layout changes affect these hit targets. The props lift
      // inside stable groups, so one conservative bound covers their hover.
      if(hallProjectionDirty||boarding)environment.deskObjects.entries.forEach((entry,id)=>{
        const {target,ticket}=hallTargets.get(id);
        const anchor=entry.anchor.getWorldPosition(projected).project(camera);
        const base=entry.group.getWorldPosition(basePosition).project(camera);
        const x=(anchor.x*.5+.5)*innerWidth,y=(-anchor.y*.5+.5)*innerHeight;
        const baseY=(-base.y*.5+.5)*innerHeight;
        const width=compact?Math.min(160,innerWidth*.43):Math.min(245,innerWidth*.2);
        const height=compact?120:155;
        Object.assign(target.style,{left:`${x-width/2}px`,top:`${baseY-height+30}px`,width:`${width}px`,height:`${height}px`});
        // Keep the paper beneath the full projected prop, including its hover lift.
        if(!hallBounds.has(entry.group)){const bounds=new THREE.Box3().setFromObject(entry.group);bounds.max.y+=.15;hallBounds.set(entry.group,bounds);}
        const bounds=hallBounds.get(entry.group);
        let bottom=-Infinity;
        for(const bx of [bounds.min.x,bounds.max.x])for(const by of [bounds.min.y,bounds.max.y])for(const bz of [bounds.min.z,bounds.max.z]){
          corner.set(bx,by,bz).project(camera);
          bottom=Math.max(bottom,(-corner.y*.5+.5)*innerHeight);
        }
        const ticketWidth=240,ticketHeight=200;
        const top=bottom+16;
        const fit=Math.min(1,Math.max(0,innerHeight-top-16)/ticketHeight);
        ticket.style.setProperty('--ticket-fit',String(fit));
        ticket.style.maxHeight='';
        ticket.style.left=`${THREE.MathUtils.clamp(x-ticketWidth/2,12,innerWidth-ticketWidth-12)}px`;
        ticket.style.top=`${top}px`;
      });
      hallProjectionDirty=false;
      for(const [id,entry] of environment.deskObjects.entries)if(Math.abs(entry.object.position.y-(selectedObject===id?.13:0))>.0002)renderer.shadowMap.needsUpdate=true;
      renderScene(dt);
      recordFrame(elapsed);
      if(boarding&&boardElapsed>=2.15&&!boardingRequested){boardingRequested=true;const id=boarding;setDestination(id).then(()=>{arrivalElapsed=0;document.querySelector(`[data-city-choice="${id}"]`).focus({preventScroll:true});});}return;
    }
    if(!reduced)journey=THREE.MathUtils.damp(journey,targetJourney,6,dt);
    train.position.z=-journey;
    railParticles.update(dt,train.position.z,{enabled:!reduced,x:train.position.x,contacts:train.userData.railContacts,viewportHeight:innerHeight,pixelRatio:adaptiveQuality.ratio});
    const mobile=innerWidth<761;
    // Ride alongside the platform: the train occupies the right foreground,
    // with almost parallel rails converging toward the center of the page.
    // Keep the ride to the right of the Toronto and New York column rows.
    const cameraX=['toronto','newyork'].includes(currentCity.id)?(mobile?.35:.25):(mobile?1.1:-1.5);
    const cameraHeight=currentCity.id==='mumbai'?2.7:(mobile?2.5:2.35);
    arrivalElapsed+=dt;
    const arrival=reduced?1:THREE.MathUtils.smoothstep(arrivalElapsed,0,1.1);
    camera.position.set(cameraX,cameraHeight,-journey+(showProjects?(mobile?21:17):17)+(1-arrival)*9);
    const fov=56+(1-arrival)*8;
    if(camera.fov!==fov){camera.fov=fov;camera.updateProjectionMatrix();}
    const viewX=['toronto','newyork'].includes(currentCity.id)?(mobile&&showProjects?-3.2:-.6):cameraX;
    camera.lookAt(viewX,2.1,-journey-22);
    sun.position.z=-journey+14;sun.target.position.z=-journey;
    const stationIndex=Math.min(currentCity.stops.length-1,Math.max(0,Math.round(journey/spacing)));
    showStation(stationIndex);
    billboards.root.visible=showProjects&&billboardsReadyCity===currentCity.id;
    billboards.update(journey);
    displays.forEach(display=>{
      const ahead=display.index*spacing-journey;
      const visible=showProjects && ahead>-4 && ahead<spacing+8;
      const inert=display.index!==stationIndex||!visible;
      if(display.element.inert!==inert)display.element.inert=inert;
    });
    if(pendingPointer){renderer.domElement.style.cursor=pickProject(pendingPointer)!==null?'pointer':'';pendingPointer=null;}
    renderer.render(scene,camera);
    recordFrame(elapsed);

  }
  document.body.classList.remove('booting');
  $('loading').hidden=true;sceneReady=!reveal;
  document.querySelectorAll('[data-ticket-city], [data-object-city]').forEach(button=>button.disabled=!sceneReady);
  $('ticket-status').textContent=reveal?'ABISH CENTRAL / FINDING SIGNAL…':'Hover or select an object to reveal your ticket.';
  const previewId=new URLSearchParams(location.search).get('preview');
  if(!inHall&&previewId&&projects.some(project=>project.id===previewId)){
    const index=projects.findIndex(project=>project.id===previewId);
    window.scrollTo({top:index/(projects.length-1)*(document.documentElement.scrollHeight-innerHeight),behavior:'instant'});
    onScroll();journey=targetJourney;
  }
  frame();
}
startScene().catch(error=>{
  document.body.classList.remove('booting','intro-revealing');
  console.error('Unable to load railway scene:',error);$('loading').hidden=true;$('scene-error').hidden=false;
  inHall=false;currentCity=cities.toronto;projects=contentByCity.toronto;buildAccessibleDisplays();showProjects=true;updateCityUI();
  document.querySelectorAll('[data-city-choice]').forEach(button=>{button.disabled=true;});
  $('exhibit-toggle').hidden=true;
  $('station-displays').classList.add('display-fallback');
  $('station-displays').replaceChildren(...displays.map(display=>{display.element.removeAttribute('style');display.element.inert=false;return display.element;}));
  window.addEventListener('scroll',()=>{const range=document.documentElement.scrollHeight-innerHeight;showStation(Math.min(projects.length-1,Math.round(scrollY/Math.max(1,range)*(projects.length-1))));},{passive:true});
});
