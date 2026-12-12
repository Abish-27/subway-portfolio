import {architectureNames} from './stations/architecture.js';
import './style.css';
import { setupBackgroundMusic } from './background-music.js';
import { watchYouTubePlayback } from './youtube-playback.js';
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { buildProjectBillboards } from './stations/project-billboards.js';
import projectRecords from './projects.json';
import otherRoutes from './route-content.json';
import { cities } from './stations/cities.js';
import { buildEnvironmentAsync } from './stations/build-environment.js';
import { renderingProfile,prefersLightRendering,RouteCache,FrameQuality,yieldToBrowser } from './stations/performance.js';
import { buildTicketHall, ticketHallView } from './stations/build-ticket-hall.js';
import { createStationReveal } from './stations/station-reveal.js';
import { createRailParticles } from './stations/rail-particles.js';
import { prepareStationClock,prepareStationBench,shareStationAtlas } from './stations/station-props.js';
import { renderTidesDetail } from './tides-detail.js';
import { renderMindgateDetail } from './mindgate-detail.js';
import { renderNeuroNorthDetail } from './neuronorth-detail.js';
import { renderWatchtowerDetail } from './watchtower-detail.js';
import { renderBangerDetail } from './banger-detail.js';
import { renderFlockDetail } from './flock-detail.js';
import { renderGameDetail } from './game-detail.js';
import { renderSilverLiningsDetail } from './silver-linings-detail.js';
import { renderCoursework } from './coursework.js';
import { renderCommunityGroups } from './community-detail.js';
import { enableImagePreviews } from './image-viewer.js';
import { createTransitMap } from './transit-map.js';
import { TrainFleet } from './trains/train-fleet.js';
import { createTrainPicker } from './trains/train-picker.js';

const $ = id => document.getElementById(id);
const setVideoPlaying = setupBackgroundMusic($('background-music'));
let stopWatchingVideos = () => {};
let active = -1;
let transitMap = null;
const motionPreference=matchMedia('(prefers-reduced-motion: reduce)');
let reduced = motionPreference.matches;
let journey = 0;
let targetJourney = 0;
let stationToOpen = null;
const spacing = 28;
const route = $('route');
const params = new URLSearchParams(location.search);
const stationCatalog={toronto:projectRecords,...otherRoutes};
const contentByCity=Object.fromEntries(Object.entries(cities).map(([id, city])=>[
  id,
  stationCatalog[id].filter(project=>city.stops.includes(project.name)),
]));
const maximumStops=Math.max(...Object.values(contentByCity).map(records=>records.length));
const initialCity = params.get('city');
let inHall = !Object.hasOwn(cities, initialCity);
let currentCity = inHall ? cities.toronto : cities[initialCity];
let projects=contentByCity[currentCity.id];
let stationIndex = inHall ? -1 : projects.findIndex(project => project.id === params.get('station'));
let inStation = stationIndex >= 0;
let platformStartup;
let boarding=null,boardElapsed=0,arrivalElapsed=2,sceneReady=false;
let hoverHall=()=>{},boardHall=()=>{};
let selectedObject=null;
const deskOrder=['mumbai','toronto','newyork','singapore'];
const deskNames=['Work satchel','Computer','Handheld console','Drumsticks & sketchbook'];
const deskButtons = new Map();
const hallMapButton = element('button', 'hall-map-button', 'View map');
const destinationHint = element('span', 'hall-destination-hint', 'Choose destination');
destinationHint.hidden = true;
destinationHint.setAttribute('aria-hidden', 'true');
const destinationStatus = $('destination-status');
const trainTrigger = $('train-trigger');
let changeEnvironment=()=>{};
let resizeScene=()=>{};
let finishPlatformIntro=()=>{};
let prepareDestination=async()=>null,navigationRequest=0;
let boardingRequested=false;

function stationUrl(project, parameter = 'station') {
  return `?${new URLSearchParams({city: currentCity.id, [parameter]: project.id})}`;
}

function platformUrl(cityId, preview) {
  if (!cityId) return location.pathname;
  const query = new URLSearchParams({ city: cityId });
  if (preview) query.set('preview', preview);
  return `?${query}`;
}

function isPlainLinkClick(event) {
  return !event.defaultPrevented && event.button === 0 &&
    !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey;
}

function bindStationLink(link, project, index) {
  link.href = stationUrl(project);
  link.addEventListener('click', event => {
    if (!isPlainLinkClick(event)) return;
    event.preventDefault();
    openStation(index);
  });
}

function openStation(index, cityId = currentCity.id, push = true) {
  if (inStation && currentCity.id === cityId && stationIndex === index) return;
  closePageDialogs();
  navigationRequest++;
  stationToOpen = null;
  if (push && !inHall && !inStation) {
    history.replaceState({ ...history.state, platformStop: projects[active]?.id }, '');
  }
  inStation = true;
  stationIndex = index;
  inHall = false;
  currentCity = cities[cityId];
  projects = contentByCity[cityId];
  const project = projects[index];
  if (push) history.pushState(null, '', stationUrl(project));
  updateCityUI();
  renderStationPage(project);
  showStation(index);
  window.scrollTo({ top: 0, behavior: 'instant' });
  const title = $('station-title');
  title.tabIndex = -1;
  title.focus({ preventScroll: true });
}

function showPlatform(cityId) {
  if (inStation) closePageDialogs();
  inStation = false;
  stationIndex = -1;
  inHall = !cityId;
  if (cityId) currentCity = cities[cityId];
  projects = contentByCity[currentCity.id];
  $('station-page').hidden = true;
  clearStationContent();
  $('return-platform').hidden = true;
  $('platform').hidden = false;
}

function closePageDialogs() {
  document.querySelectorAll('dialog[open]').forEach(dialog => dialog.close());
}

function clearStationContent() {
  stopWatchingVideos();
  stopWatchingVideos = () => {};
  $('station-content').replaceChildren();
}

function positionPlatform(preview) {
  const index = inHall || !preview ? -1 : projects.findIndex(project => project.id === preview);
  journey = targetJourney = Math.max(index, 0) * spacing;
  if (index >= 0) {
    goToStation(index);
    showStation(index);
  } else {
    window.scrollTo({ top: 0, behavior: 'instant' });
  }
}

function goToStation(index, behavior = 'instant') {
  if ($('station-displays').classList.contains('display-fallback')) {
    displays[index].element.scrollIntoView({behavior, block:'start'});
    showStation(index);
    return;
  }
  const distance = document.documentElement.scrollHeight - innerHeight;
  window.scrollTo({ top: index / Math.max(1,currentCity.stops.length - 1) * distance, behavior });
}

function visitStation(index) {
  const hasRailway = sceneReady && !$('station-displays').classList.contains('display-fallback');
  goToStation(index, hasRailway && !reduced ? 'smooth' : 'instant');
  if (!hasRailway) {
    openStation(index);
    return;
  }
  stationToOpen = index;
}

let routeSignature='';
function renderRouteControls(){
  const signature=currentCity.id+(inStation?'station':'platform')+currentCity.stops.join('|');
  if(signature===routeSignature)return;
  routeSignature=signature;route.replaceChildren();
  currentCity.stops.forEach((name,index)=>{
    const stop = element(inStation ? 'a' : 'button');
    stop.append(element('span', 'route-label', name));
    if (inStation) bindStationLink(stop, projects[index], index);
    else {
      stop.type = 'button';
      stop.setAttribute('aria-label', `Travel to ${name}`);
      stop.setAttribute('aria-description', 'Opens the exhibit after arrival');
      stop.addEventListener('click', () => visitStation(index));
    }
    route.append(stop);
  });
  document.querySelector('.scroll-space').style.height=`${Math.max(440,currentCity.stops.length*140)}vh`;
  active = -1;
  showStation(inStation ? stationIndex : 0);
}
function updateCityUI(){
  document.body.dataset.view = inStation ? 'station' : inHall ? 'hall' : 'line';
  document.body.dataset.city = currentCity.id;
  document.documentElement.style.setProperty('--line-accent',currentCity.color);
  renderRouteControls();
  document.querySelector('.masthead').hidden = inHall || inStation;
  $('landing').hidden=!inHall;
  document.querySelector('.skip').href=inHall?'#object-targets':'#route';
  document.querySelector('.skip').textContent=inHall?'Skip to counter objects':'Skip to station controls';
  $('city-caption').textContent=currentCity.systemName.toUpperCase();
  $('city-character').textContent=currentCity.character;
  $('scene').setAttribute('aria-label',inHall?'Abish Kulkarni Station ticket hall with route gates, a ticket counter and warm overhead lighting':`${currentCity.systemName} station environment with a train on the right and platforms on the left`);
  $('station-displays').hidden = inHall;
  document.querySelectorAll('[data-city-choice]').forEach(button=>button.setAttribute('aria-pressed',String(button.dataset.cityChoice===currentCity.id)));
  document.title=inHall?'Abish Kulkarni':`Abish Central — ${currentCity.systemName}`;
  transitMap?.setCurrent(inHall?null:currentCity.id,Math.max(0,active));
}
async function setDestination(id,push=true,preview=null){
  if(!sceneReady)return false;
  stationToOpen = null;
  const request=++navigationRequest;
  $('loading').hidden=false;
  let prepared;
  try{prepared=await prepareDestination(id);}catch(error){console.error('Unable to prepare destination:',error);if(request===navigationRequest){$('loading').hidden=true;$('scene-error').hidden=false;}return;}
  if(request!==navigationRequest)return;
  showPlatform(id);buildAccessibleDisplays();
  boarding=null;highlightDestination(null);boardElapsed=0;arrivalElapsed=2;$('landing').classList.remove('is-travelling');
  setHallControlsEnabled(sceneReady);
  destinationStatus.textContent = '';
  if(push)history.pushState(null,'',platformUrl(id,preview));
  updateCityUI();positionPlatform(preview);changeEnvironment(prepared);resizeScene();$('loading').hidden=true;$('scene-error').hidden=true;
  return true;
}

async function openPlatform(cityId, preview, push = true) {
  if (!platformStartup) {
    if (push) history.pushState(null, '', platformUrl(cityId, preview));
    showPlatform(cityId);
    updateCityUI();
    platformStartup = initializePlatform(preview);
    await platformStartup;
    return !inStation && currentCity.id === cityId;
  }

  const request = ++navigationRequest;
  await platformStartup;
  if (request !== navigationRequest) return false;
  finishPlatformIntro();
  if (sceneReady) return setDestination(cityId, push, preview);

  if (!$('station-displays').classList.contains('display-fallback')) return false;
  if (push) history.pushState(null, '', platformUrl(cityId, preview));
  showPlatform(cityId || currentCity.id);
  buildAccessibleDisplays();
  setDisplayFallback();
  updateCityUI();
  positionPlatform(preview);
  return true;
}

window.addEventListener('popstate', event => {
  const query = new URLSearchParams(location.search);
  const cityId = Object.hasOwn(cities, query.get('city')) ? query.get('city') : null;
  const index = cityId ? contentByCity[cityId].findIndex(project => project.id === query.get('station')) : -1;
  if (index >= 0) {
    openStation(index, cityId, false);
    return;
  }
  const preview = query.get('preview') || event.state?.platformStop;
  if (inStation || cityId !== (inHall ? null : currentCity.id) || preview) {
    openPlatform(cityId, preview, false);
  }
});
$('return-platform').addEventListener('click', async event => {
  if (!isPlainLinkClick(event)) return;
  event.preventDefault();
  if (await openPlatform(currentCity.id, projects[stationIndex].id)) {
    route.children[active]?.focus({ preventScroll: true });
  }
});
document.querySelector('.identity').addEventListener('click', async event => {
  event.preventDefault();
  if (await setDestination(null)) $('object-targets').focus({preventScroll:true});
});
document.querySelectorAll('[data-city-choice]').forEach(button => {
  const id = button.dataset.cityChoice;
  button.querySelector('small').textContent = cities[id].systemName;
  button.addEventListener('click', () => setDestination(id));
});
function highlightDestination(id) {
  if (boarding || selectedObject === id) return;
  deskButtons.get(selectedObject)?.classList.remove('is-highlighted');
  selectedObject = id;
  deskButtons.get(id)?.classList.add('is-highlighted');
  hoverHall(id);
}
deskOrder.forEach((id,index)=>{
  const button=element('button','desk-object-target');button.dataset.objectCity=id;button.disabled=true;
  button.type = 'button';
  button.style.setProperty('--object-color',cities[id].color);
  button.setAttribute('aria-label',`${deskNames[index]}: travel on the ${cities[id].line} line via ${cities[id].systemName}`);
  button.append(element('span','desk-prop-hit'));
  button.addEventListener('pointerenter', event => {
    if (event.pointerType === 'touch') return;
    highlightDestination(id);
    destinationHint.hidden = false;
    positionHallHint(destinationHint, event);
  });
  button.addEventListener('pointermove', event => {
    if (event.pointerType !== 'touch' && !destinationHint.hidden) positionHallHint(destinationHint, event);
  });
  button.addEventListener('pointerleave', event => {
    if (event.pointerType === 'touch') return;
    destinationHint.hidden = true;
    if (selectedObject !== id) return;
    const focusedObject = document.querySelector('.desk-object-target:focus-visible');
    highlightDestination(focusedObject?.dataset.objectCity ?? null);
  });
  button.addEventListener('focus', () => highlightDestination(id));
  button.addEventListener('blur', () => {
    if (selectedObject === id && !button.matches(':hover')) highlightDestination(null);
  });
  button.addEventListener('click',()=>startBoarding(id));
  deskButtons.set(id, button);
  $('object-targets').append(button);
});
$('object-targets').tabIndex=-1;

hallMapButton.type = 'button';
hallMapButton.disabled = true;
hallMapButton.setAttribute('aria-label', 'View subway map');
const hallMapHint = element('span', 'hall-map-hint', '[View map]');
hallMapHint.setAttribute('aria-hidden', 'true');
function positionHallHint(hint, event) {
  const width=hint.offsetWidth,height=hint.offsetHeight;
  const {clientX:x,clientY:y}=event;
  const left=x+12+width<=innerWidth-8 ? x+12 : x-12-width;
  const top=y+14+height<=innerHeight-8 ? y+14 : y-14-height;
  hint.style.left=`${Math.max(8,left)}px`;
  hint.style.top=`${Math.max(8,top)}px`;
}
hallMapButton.addEventListener('pointerenter', event => positionHallHint(hallMapHint, event));
hallMapButton.addEventListener('pointermove', event => positionHallHint(hallMapHint, event));
$('object-targets').append(hallMapButton, hallMapHint, destinationHint);
window.addEventListener('blur', () => { destinationHint.hidden = true; });

function setHallControlsEnabled(enabled) {
  deskButtons.forEach(button => { button.disabled = !enabled; });
  hallMapButton.disabled = !enabled;
  if (!enabled) destinationHint.hidden = true;
}

function startBoarding(id){
  if(boarding||!sceneReady)return;
  destinationHint.hidden = true;
  if(reduced){setDestination(id).then(()=>document.querySelector(`[data-city-choice="${id}"]`).focus({preventScroll:true}));return;}
  highlightDestination(id);boarding=id;boardingRequested=false;boardElapsed=0;boardHall(id);
  prepareDestination(id).catch(error=>console.error('Unable to prepare boarding destination:',error));
  $('landing').classList.add('is-travelling');
  setHallControlsEnabled(false);
  destinationStatus.textContent = `Boarding ${cities[id].line}…`;
}
updateCityUI();

function showStation(index) {
  if (index === active) return;
  active = index;
  transitMap?.setCurrent(inHall ? null : currentCity.id,index);
  [...route.children].forEach((stop, i) => {
    if (i === index){stop.setAttribute('aria-current', inStation ? 'page' : 'step');route.scrollTo({left:Math.max(0,stop.offsetLeft-route.clientWidth/2+stop.clientWidth/2),behavior:inStation||reduced?'instant':'smooth'});}
    else stop.removeAttribute('aria-current');
  });
}

function element(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text) node.textContent = text;
  return node;
}

function detailLinks(links) {
  const group = element('div', 'detail-links');
  for (const link of links) {
    const anchor = element('a', '', `${link.label} ↗`);
    anchor.href = link.url;
    anchor.target = '_blank';
    anchor.rel = 'noopener noreferrer';
    group.append(anchor);
  }
  return group;
}

function featureList(items) {
  const list = element('ul');
  for (const item of items) {
    const row = element('li');
    row.append(element('strong', '', item.detail ? `${item.label}. ` : item.label));
    if (item.detail) row.append(item.detail);
    if (item.resources) {
      const { title, items: resourceItems, links } = item.resources;
      const more = element('details', 'modal-feature-more');
      const summary = element('summary');
      summary.append(element('span', 'modal-feature-more-label', 'View more'),
        element('span', 'modal-feature-less-label', 'View less'));
      const resources = element('section', 'modal-feature-resources');
      resources.append(element('h4', '', title), featureList(resourceItems));
      if (links?.length) resources.append(detailLinks(links));
      more.append(summary, resources);
      row.append(more);
    }
    list.append(row);
  }
  return list;
}

function renderStationPage(project) {
  const page = $('station-page');
  const content = $('station-content');
  page.className = 'station-page';
  clearStationContent();
  document.title = `${project.name} - Abish Kulkarni`;
  $('platform').hidden = true;
  page.hidden = false;
  const returnLink = $('return-platform');
  returnLink.href = stationUrl(project, 'preview');
  returnLink.hidden = false;

  if (project.pending) {
    const heading = element('header', 'modal-heading');
    const title = element('h1', '', project.title || project.name);
    title.id = 'station-title';
    heading.append(
      element('div', 'eyebrow', project.category),
      title,
      element('p', 'modal-tagline', 'Station under construction'),
    );
    content.append(heading);
  } else if (project.id === 'tides') {
    page.classList.add('tides-page');
    renderTidesDetail(content, project);
  } else if (project.id === 'mindgate') {
    page.classList.add('mindgate-page');
    renderMindgateDetail(content, project);
  } else if (project.id === 'neuronorth') {
    page.classList.add('neuronorth-page');
    renderNeuroNorthDetail(content, project);
  } else if (project.id === 'watchtower') {
    page.classList.add('watchtower-page');
    renderWatchtowerDetail(content, project, detailLinks(project.links));
  } else if (project.id === 'banger-generator') {
    page.classList.add('banger-page');
    renderBangerDetail(content, project);
  } else if (project.id === 'flock') {
    page.classList.add('flock-page');
    renderFlockDetail(content, project, detailLinks(project.links));
  } else if (currentCity.id === 'newyork') {
    page.classList.add('game-page');
    renderGameDetail(content, project, detailLinks(project.links), featureList);
  } else if (project.id === 'bands') {
    page.classList.add('silver-linings-page');
    renderSilverLiningsDetail(content, project);
  } else {
  const heading = element('header', 'modal-heading');
  if (project.location) heading.append(element('span', 'modal-location', project.location));
  const title = element('h1', '', project.title || project.name); title.id = 'station-title';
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
  if (project.links?.length) heading.append(detailLinks(project.links));
  content.append(heading);
  const overview = element('section', 'modal-overview');
  overview.append(element('h2', '', 'Overview'));
  if (project.overviewItems?.length) {
    const list = element('ul', 'modal-overview-list');
    project.overviewItems.forEach(item => list.append(element('li', '', item)));
    overview.append(list);
  } else overview.append(element('p', '', project.body));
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
      const heading = element('h3', '', section.title);
      if (section.period) {
        const header = element('header', 'modal-feature-heading');
        header.append(heading, element('span', 'modal-feature-period', section.period));
        block.append(header);
      } else block.append(heading);
      block.append(featureList(section.items));
      breakdown.append(block);
    });
    content.append(breakdown);
  }
  }
  }
  enableImagePreviews(content);
  stopWatchingVideos = watchYouTubePlayback(content, setVideoPlaying);
  document.body.classList.remove('booting', 'intro-revealing');
}
// Accessible HTML equivalents of the physical project boards.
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
  body.append(element('div', 'project-category', project.category), title,
    element('p', '', project.pending ? 'Station under construction' : project.summary));
  const viewMore = element('a', 'display-view-more', 'VIEW MORE  ↗');
  bindStationLink(viewMore, project, index);
  viewMore.setAttribute('aria-label', `View more about ${project.name}`);
  body.append(viewMore);
  const tags = element('ul', 'tags');
  project.stack.slice(0, 5).forEach(tag => tags.append(element('li', '', tag)));
  body.append(tags);
  let imageIndex = 0;
  const gallery = element('div', 'display-gallery');
  const image = element('img');image.loading='lazy';if(project.images.length){image.src=project.previewImage||project.images[0].src;image.alt=project.images[0].caption;image.dataset.fullImage=project.images[0].src;}else image.hidden=true;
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
        image.dataset.fullImage = project.images[imageIndex].src;
        caption.textContent = `0${imageIndex + 1} / 0${project.images.length}`;
      });
      controls.append(button);
    }
  }
  gallery.append(image, controls);
  if (project.images.length) body.append(gallery);
  board.append(top,body);
  $('station-displays').append(board);
  return {element:board,index};
  });
  enableImagePreviews($('station-displays'));
}
function onScroll() {
  if (inStation) return;
  if(inHall){targetJourney=0;return;}
  if ($('station-displays').classList.contains('display-fallback')) {
    const visibleStop = displays.findLast(({element}) => element.getBoundingClientRect().top <= innerHeight / 3);
    showStation(visibleStop?.index ?? 0);
    return;
  }
  const range = document.documentElement.scrollHeight - innerHeight;
  const progress = THREE.MathUtils.clamp(scrollY / Math.max(1,range), 0, 1) * (currentCity.stops.length - 1);
  const segment = Math.min(Math.floor(progress), currentCity.stops.length - 2);
  const fraction = progress - segment;
  // Gentle acceleration out of a stop and deceleration into the next one.
  const eased = fraction * fraction * (3 - 2 * fraction);
  targetJourney = (segment + eased) * spacing;
  if (reduced) { journey = Math.round(progress) * spacing; showStation(Math.round(progress)); }
}
async function startScene(preview) {
  const quality=renderingProfile({mobile:matchMedia('(pointer: coarse)').matches||innerWidth<761,lowPower:prefersLightRendering({mode:new URLSearchParams(location.search).get('quality'),deviceMemory:navigator.deviceMemory,hardwareConcurrency:navigator.hardwareConcurrency})});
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
  /* Pick the nearest visible surface so props cannot be selected through each other. */
  const raycaster=new THREE.Raycaster();
  const pointer=new THREE.Vector2();
  let pressPosition=null;
  let scenePointer = null;
  let needsScenePick = false;
  let lastScenePick = -Infinity;
  let trainHovered = false;

  function setTrainHover(hovered) {
    if (trainHovered === hovered) return;
    trainHovered = hovered;
    trainTrigger.classList.toggle('is-hovered', hovered);
    trainFleet.current?.setHighlighted(hovered);
  }

  function clearScenePointer() {
    scenePointer = null;
    needsScenePick = false;
    renderer.domElement.style.cursor = '';
    setTrainHover(false);
  }

  const pickSceneObject=event=>{
    if(inStation||inHall||!sceneReady)return null;
    const rect=renderer.domElement.getBoundingClientRect();
    pointer.set((event.clientX-rect.left)/rect.width*2-1,-(event.clientY-rect.top)/rect.height*2+1);
    raycaster.setFromCamera(pointer,camera);
    const candidates=[];
    scene.traverseVisible(node=>{if(node.isMesh && !(node.material.transparent&&node.material.opacity<.5))candidates.push(node);});
    const hit=raycaster.intersectObjects(candidates,false)[0];
    return hit?.object ?? null;
  };
  renderer.domElement.addEventListener('pointerdown', event => {
    pressPosition = event.isPrimary && event.button === 0
      ? {id:event.pointerId, x:event.clientX, y:event.clientY, lastY:event.clientY, dragged:false}
      : null;
  });
  renderer.domElement.addEventListener('pointerup',event=>{
    if (pressPosition?.id !== event.pointerId) return;
    const moved = pressPosition.dragged || Math.hypot(event.clientX-pressPosition.x,event.clientY-pressPosition.y)>8;
    pressPosition = null;
    if (moved) return;
    const hit = pickSceneObject(event);
    if (hit?.userData.train) trainTrigger.click();
    else if (hit?.userData.projectIndex !== undefined) openStation(hit.userData.projectIndex);
  });
  renderer.domElement.addEventListener('pointermove', event => {
    if (event.pointerType !== 'touch') {
      scenePointer = {clientX:event.clientX, clientY:event.clientY};
      needsScenePick = true;
      return;
    }
    if (inHall || !sceneReady || pressPosition?.id !== event.pointerId) return;
    if (!pressPosition.dragged && Math.abs(event.clientY - pressPosition.y) <= 8) return;
    pressPosition.dragged = true;
    window.scrollBy({top:event.clientY - pressPosition.lastY, behavior:'instant'});
    pressPosition.lastY = event.clientY;
  });
  renderer.domElement.addEventListener('pointerleave', clearScenePointer);
  renderer.domElement.addEventListener('pointercancel', () => {
    pressPosition = null;
    clearScenePointer();
  });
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
  const subwayNames=['bench_metro','bin_metro','ticket_machine','fare_gate','lamp_trough_metro','wall_metro','ceiling_metro','floor_platform'];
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
  shareStationAtlas(Object.values(subwayModels));
  Object.assign(subwayModels,Object.fromEntries(await Promise.all(architectureNames.map(async name=>[`architecture-${name}`,(await loader.loadAsync(`/models/architecture/${name}.glb`)).scene]))));
  const furniture=Object.fromEntries(await Promise.all(['pottedPlant','benchCushion','desk','computerScreen','computerKeyboard'].map(async name=>[name,(await loader.loadAsync(`/models/furniture/${name}.glb`)).scene])));
  const [consoleModel,signModel]=await Promise.all([
    loader.loadAsync('/models/desk-props/game-child.glb'),
    loader.loadAsync('/models/desk-props/route-placard.glb'),
  ]);
  const consoleTemplate=consoleModel.scene;
  subwayModels.route_sign=signModel.scene;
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
  trainTrigger.addEventListener('click', clearScenePointer);
  const trainPicker=createTrainPicker({
    canOpen:()=>sceneReady&&!inHall&&!inStation&&!boarding,
    onCancel:()=>trainFleet.cancel(),
    onChoose:async id=>{
      const bundle=await trainFleet.select(id);if(!bundle)return false;
      train.clear();train.add(bundle.root);train.userData.railContacts=bundle.railContacts;
      railParticles.reset();renderer.shadowMap.needsUpdate=true;return true;
    },
  });
  window.addEventListener('pointerdown', () => { stationToOpen = null; }, {passive:true});
  const travelKeys = new Set(['ArrowUp', 'ArrowDown', 'PageUp', 'PageDown', 'Home', 'End', 'Escape', 'Enter', ' ']);
  window.addEventListener('keydown', event => {
    if (travelKeys.has(event.key)) stationToOpen = null;
  });
  window.addEventListener('wheel', event => {
    if (inStation || inHall || !sceneReady || trainPicker.dialog.open || $('station-index').open ||
        !event.cancelable || event.ctrlKey || event.metaKey || event.shiftKey ||
        Math.abs(event.deltaY) <= Math.abs(event.deltaX)) return;

    // Natural scrolling reports a negative wheel delta for a downward gesture.
    const unit = event.deltaMode === WheelEvent.DOM_DELTA_LINE ? 16
      : event.deltaMode === WheelEvent.DOM_DELTA_PAGE ? innerHeight : 1;
    event.preventDefault();
    stationToOpen = null;
    window.scrollBy({top:-event.deltaY * unit, behavior:'instant'});
  }, {passive:false});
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
  finishPlatformIntro=()=>{
    if(!reveal)return;
    reveal.dispose();reveal=null;sceneReady=true;
    document.body.classList.remove('intro-revealing');
    setHallControlsEnabled(true);
    destinationStatus.textContent = '';
  };
  function renderScene(dt){
    if(!reveal){renderer.render(scene,camera);return;}
    revealElapsed+=dt;
    const duration=reduced?.3:1.65;
    const progress=Math.min(1,revealElapsed/duration);
    reveal.render(scene,camera,progress,reduced);
    if(progress===1)finishPlatformIntro();
  }
  let environment;
  let cameraYaw = 0;
  let targetCameraYaw = 0;
  let cameraJourney = journey;
  const maxCameraLag = 4;
  changeEnvironment=bundle=>{
    routeCache.entries.delete(bundle.key);
    if(activeBundle&&activeBundle!==bundle){
      activeBundle.environment.root.removeFromParent();activeBundle.billboards.root.removeFromParent();routeCache.put(activeBundle.key,activeBundle);
    }
    activeBundle=bundle;environment=bundle.environment;billboards=bundle.billboards;billboardsReadyCity=bundle.key;
    cameraJourney = journey;
    cameraYaw = targetCameraYaw = 0;
    clearScenePointer();
    environment.reset?.();
    railParticles.reset();
    scene.add(billboards.root);
    railway.visible=!inHall;
    billboards.root.visible=!inHall&&billboardsReadyCity===currentCity.id;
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
  const projected=new THREE.Vector3();
  const hallHome=new THREE.Vector3(),hallHomeTarget=new THREE.Vector3();
  const mapCorners = [[-.5, .5], [.5, .5], [.5, -.5], [-.5, -.5]];
  const mapDialog = $('station-index');
  const yawAxis = new THREE.Vector3(0, 1, 0);
  const maxCameraYaw = THREE.MathUtils.degToRad(1.25);
  window.addEventListener('pointermove', event => {
    if (!sceneReady || inStation || boarding || reduced || mapDialog.open || trainPicker.dialog.open || event.pointerType !== 'mouse') return;
    const horizontal = 1 - (2 * event.clientX) / innerWidth;
    targetCameraYaw = THREE.MathUtils.clamp(horizontal, -1, 1) * maxCameraYaw;
  }, { passive: true });
  document.documentElement.addEventListener('pointerleave', () => { targetCameraYaw = 0; });
  window.addEventListener('blur', () => { targetCameraYaw = 0; });

  function projectDeskBounds(object,bounds,padding) {
    object.updateWorldMatrix(true,false);
    let left=Infinity,right=-Infinity,top=Infinity,bottom=-Infinity;
    for(const x of [bounds.min.x,bounds.max.x])for(const y of [bounds.min.y,bounds.max.y])for(const z of [bounds.min.z,bounds.max.z]){
      projected.set(x,y,z).applyMatrix4(object.matrixWorld).project(camera);
      const px=(projected.x*.5+.5)*innerWidth,py=(.5-projected.y*.5)*innerHeight;
      left=Math.min(left,px);right=Math.max(right,px);top=Math.min(top,py);bottom=Math.max(bottom,py);
    }
    return {left:left-padding,top:top-padding,width:right-left+2*padding,height:bottom-top+2*padding};
  }
  function positionDeskTarget(target,bounds,left=0,top=0) {
    Object.assign(target.style,{
      left:`${bounds.left-left}px`,top:`${bounds.top-top}px`,width:`${bounds.width}px`,height:`${bounds.height}px`,
    });
  }

  function positionHallMap(wallMap, layoutChanged) {
    if (!layoutChanged && !hallMapButton.classList.contains('is-on-wall')) return;
    wallMap.updateWorldMatrix(true, false);
    const corners = mapCorners.map(([x, y]) => {
      projected.set(x, y, 0).applyMatrix4(wallMap.matrixWorld).project(camera);
      return [(projected.x * .5 + .5) * innerWidth, (-projected.y * .5 + .5) * innerHeight];
    });
    const left = Math.max(0, Math.min(...corners.map(([x]) => x)));
    const right = Math.min(innerWidth, Math.max(...corners.map(([x]) => x)));
    const top = Math.max(0, Math.min(...corners.map(([, y]) => y)));
    const bottom = Math.min(innerHeight, Math.max(...corners.map(([, y]) => y)));
    if (layoutChanged) {
      const onWall = right - left >= 44 && bottom - top >= 44;
      hallMapButton.classList.toggle('is-on-wall', onWall);
      if (!onWall) {
        hallMapButton.removeAttribute('style');
        return;
      }
    }
    Object.assign(hallMapButton.style, {
      left: `${left}px`,
      top: `${top}px`,
      width: `${right - left}px`,
      height: `${bottom - top}px`,
      clipPath: `polygon(${corners.map(([x, y]) => `${x - left}px ${y - top}px`).join(', ')})`,
    });
  }
  const diagnostics=new URLSearchParams(location.search).has('perf')?document.body.appendChild(element('output','performance-readout')):null;
  let diagnosticAt=0;const frameTimes=[];
  function recordFrame(milliseconds){
    if(!diagnostics)return;
    frameTimes.push(milliseconds);if(frameTimes.length>180)frameTimes.shift();
    if(performance.now()-diagnosticAt<750)return;diagnosticAt=performance.now();
    const sorted=[...frameTimes].sort((a,b)=>a-b),p95=sorted[Math.floor(sorted.length*.95)]||0;
    let visibleMeshes=0;environment.root.traverseVisible(node=>{if(node.isMesh)visibleMeshes++;});
    diagnostics.textContent=JSON.stringify({city:inHall?'hall':currentCity.id,mobile:quality.mobile,lowPower:quality.lowPower,pixelRatio:+adaptiveQuality.ratio.toFixed(2),p95FrameMs:+p95.toFixed(1),calls:renderer.info.render.calls,triangles:renderer.info.render.triangles,textures:renderer.info.memory.textures,visibleMeshes,environmentMiB:+((environment.stats.textureBytes||0)/1048576).toFixed(1),prepareMs:+activeBundle.prepareMs.toFixed(0),cachedRoutes:routeCache.entries.size,railParticles:railParticles.stats.active,particleCapacity:railParticles.stats.capacity,sparks:railParticles.stats.sparks,smoke:railParticles.stats.smoke,fragments:railParticles.stats.fragments,splitEvents:railParticles.stats.splitEvents,train:trainFleet.current?.id,cachedTrains:trainFleet.cache.size});
  }
  function resize(){
    if(viewportWidth!==innerWidth||viewportHeight!==innerHeight){viewportWidth=innerWidth;viewportHeight=innerHeight;renderer.setSize(viewportWidth,viewportHeight);reveal?.resize();}
    hallProjectionDirty=true;renderer.shadowMap.needsUpdate=true;

    const mobile=innerWidth<761;
    const hallView=ticketHallView(innerWidth,innerHeight);
    hallHome.fromArray(hallView.position);hallHomeTarget.fromArray(hallView.target);
    camera.aspect=innerWidth/innerHeight;camera.fov=inHall?hallView.fov:56;camera.updateProjectionMatrix();
    environment.layout?.(inHall?hallView.compact:mobile);
    billboards.entries.forEach(entry=>{
      entry.group.position.x=mobile?-2.8:-3.65;
      entry.group.position.y=mobile?.85*(1-.75):0;
      entry.group.scale.setScalar(mobile?.75:1);
    });
    displays.forEach(display=>{if(display.mount)display.mount.visible=false;});
    if (stationToOpen !== null) goToStation(stationToOpen);
    onScroll();
  }
  resizeScene=resize;
  window.addEventListener('resize',()=>{resizePending=true;});resize();
  document.addEventListener('visibilitychange',()=>{running=!document.hidden;lastFrame=lastMotionFrame=0;clock.getDelta();});
  function frame(now=performance.now()){
    requestAnimationFrame(frame);
    if(inStation || !running || trainPicker.dialog.open)return;
    if(resizePending){resizePending=false;resize();}
    const moving=Boolean(boarding)||!inHall&&(Math.abs(journey-targetJourney)>.002||Math.abs(cameraJourney-journey)>.002||arrivalElapsed<1.1);
    if(!moving&&!reveal&&now-lastFrame<1000/30-1)return;
    const elapsed=lastFrame?now-lastFrame:16.7;lastFrame=now;
    if(moving&&lastMotionFrame&&adaptiveQuality.sample(now-lastMotionFrame,now)){
      renderer.setPixelRatio(adaptiveQuality.ratio);reveal?.resize();renderer.shadowMap.needsUpdate=true;
    }
    lastMotionFrame=moving?now:0;
    const dt=Math.min(clock.getDelta(),.05);
    const previousCameraYaw = cameraYaw;
    if (reduced) {
      cameraYaw = targetCameraYaw = 0;
    } else if (!boarding && !mapDialog.open) {
      cameraYaw = THREE.MathUtils.damp(cameraYaw, targetCameraYaw, 6, dt);
      if (Math.abs(cameraYaw - targetCameraYaw) < .00001) cameraYaw = targetCameraYaw;
    }
    sceneTime+=dt;
    if(moving)renderer.shadowMap.needsUpdate=true;
    environment.update(sceneTime,reduced,dt,journey);
    if(inHall){
      if(previousHover!==selectedObject){previousHover=selectedObject;renderer.shadowMap.needsUpdate=true;}
      if(boarding)boardElapsed+=dt;
      if(boarding){
        const object=environment.deskObjects.entries.get(boarding).group.getWorldPosition(new THREE.Vector3());
        const close=new THREE.Vector3(object.x*.92,object.y+2.1,object.z+5.8);
        const objectTarget=object.clone().add(new THREE.Vector3(0,.8,0));
        const gateX=environment.gateX(boarding);
        const entrance=new THREE.Vector3(gateX,2.7,-5.8);
        const entranceTarget=new THREE.Vector3(gateX,2.7,-15);
        const phase=boardElapsed<.85?boardElapsed/.85:Math.min(1,(boardElapsed-.85)/1.3);
        const eased=phase*phase*(3-2*phase);
        camera.position.lerpVectors(boardElapsed<.85?hallHome:close,boardElapsed<.85?close:entrance,eased);
        camera.lookAt(new THREE.Vector3().lerpVectors(boardElapsed<.85?hallHomeTarget:objectTarget,boardElapsed<.85?objectTarget:entranceTarget,eased));
        if (boardElapsed < .85) camera.rotateOnWorldAxis(yawAxis, cameraYaw * (1 - eased));
        if (boardElapsed >= .85 && boardElapsed - dt < .85) {
          destinationStatus.textContent = `Entering ${cities[boarding].systemName} — ${cities[boarding].line}…`;
        }
      } else {
        camera.position.copy(hallHome);
        camera.lookAt(hallHomeTarget);
        camera.rotateOnWorldAxis(yawAxis, cameraYaw);
      }
      camera.updateMatrixWorld();
      // Only camera/layout changes affect these hit targets. The props lift
      // inside stable groups, so one conservative bound covers their hover.
      const updateHallTargets = !boarding && (hallProjectionDirty || cameraYaw !== previousCameraYaw);
      if(updateHallTargets)environment.deskObjects.entries.forEach((entry,id)=>{
        const target=deskButtons.get(id);
        const {surface}=entry.sign;
        const sign=projectDeskBounds(surface,surface.geometry.boundingBox,3);
        const prop=projectDeskBounds(entry.group,entry.propBounds,4);
        positionDeskTarget(target,sign);
        positionDeskTarget(target.firstElementChild,prop,sign.left,sign.top);
      });
      if (updateHallTargets) positionHallMap(environment.wallMap, hallProjectionDirty);
      hallProjectionDirty=false;
      const mapHighlighted = !mapDialog.open && hallMapButton.matches('.is-on-wall:enabled:is(:hover, :focus-visible)');
      environment.wallMap.material.color.setScalar(mapHighlighted ? 1.85 : 1);
      for(const [id,entry] of environment.deskObjects.entries)if(Math.abs(entry.object.position.y-(selectedObject===id?.13:0))>.0002)renderer.shadowMap.needsUpdate=true;
      renderScene(dt);
      recordFrame(elapsed);
      if(boarding&&boardElapsed>=2.15&&!boardingRequested){boardingRequested=true;const id=boarding;setDestination(id).then(()=>{arrivalElapsed=0;document.querySelector(`[data-city-choice="${id}"]`).focus({preventScroll:true});});}return;
    }
    if(!reduced)journey=THREE.MathUtils.damp(journey,targetJourney,6,dt);
    // Let the train pull ahead before the camera catches up. Keep it in frame
    // even when a single scroll covers several stops.
    cameraJourney = reduced ? journey : THREE.MathUtils.clamp(
      THREE.MathUtils.damp(cameraJourney, journey, 4, dt),
      journey - maxCameraLag,
      journey + maxCameraLag,
    );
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
    camera.position.set(cameraX,cameraHeight,-cameraJourney+(mobile?21:17)+(1-arrival)*9);
    const fov=56+(1-arrival)*8;
    if(camera.fov!==fov){camera.fov=fov;camera.updateProjectionMatrix();}
    const viewX=['toronto','newyork'].includes(currentCity.id)?(mobile?-3.2:-.6):cameraX;
    camera.lookAt(viewX,2.1,-cameraJourney-22);
    camera.rotateOnWorldAxis(yawAxis, cameraYaw);
    camera.updateMatrixWorld();
    sun.position.z=-journey+14;sun.target.position.z=-journey;
    const stationIndex=Math.min(currentCity.stops.length-1,Math.max(0,Math.round(journey/spacing)));
    showStation(stationIndex);
    billboards.root.visible=billboardsReadyCity===currentCity.id;
    billboards.update(journey);
    displays.forEach(display=>{
      const ahead=display.index*spacing-journey;
      const visible=ahead>-4 && ahead<spacing+8;
      const inert=display.index!==stationIndex||!visible;
      if(display.element.inert!==inert)display.element.inert=inert;
    });
    if (scenePointer && !mapDialog.open) {
      needsScenePick ||= moving || cameraYaw !== previousCameraYaw;
      if (needsScenePick && now - lastScenePick >= 1000 / 30 - 1) {
        lastScenePick = now;
        needsScenePick = false;
        train.updateMatrixWorld();
        const hit = pickSceneObject(scenePointer);
        const overTrain = hit?.userData.train === true;
        if (overTrain) {
          trainTrigger.style.setProperty('--train-hint-x', `${Math.min(scenePointer.clientX + 12, innerWidth - 110)}px`);
          trainTrigger.style.setProperty('--train-hint-y', `${Math.min(scenePointer.clientY + 14, innerHeight - 36)}px`);
        }
        setTrainHover(overTrain);
        renderer.domElement.style.cursor = overTrain || hit?.userData.projectIndex !== undefined ? 'pointer' : '';
      }
    }
    renderer.render(scene,camera);
    recordFrame(elapsed);

    if (stationToOpen !== null) {
      const destination = stationToOpen * spacing;
      const remaining = Math.max(Math.abs(targetJourney - destination), Math.abs(journey - destination), Math.abs(cameraJourney - destination));
      if (remaining < .3) {
        openStation(stationToOpen);
      }
    }
  }
  document.body.classList.remove('booting');
  $('loading').hidden=true;sceneReady=!reveal;
  setHallControlsEnabled(sceneReady);
  destinationStatus.textContent = reveal ? 'Finding the station signal…' : '';
  if (inStation) finishPlatformIntro();
  if (!inStation && preview) {
    positionPlatform(preview);
    cameraJourney = journey;
  }
  frame();
}

function setDisplayFallback() {
  trainTrigger.disabled = true;
  $('station-displays').classList.add('display-fallback');
  $('scene-error').hidden = false;
  document.querySelector('.scroll-space').hidden = true;
  document.querySelectorAll('[data-city-choice]').forEach(button=>{button.disabled=true;});
  displays.forEach(({element}) => { element.removeAttribute('style'); element.inert = false; });
}

function initializePlatform(preview) {
  buildAccessibleDisplays();
  transitMap = createTransitMap({
    cities, records:contentByCity, triggers:[$('index-toggle'), hallMapButton],
    isReduced:()=>reduced,
    onTravel:async(cityId,index)=>{
      if(!sceneReady)throw new Error('The station is still loading. Please try again in a moment.');
      stationToOpen = null;
      if(cityId===null){if(await setDestination(null)!==true)throw new Error('Unable to return to Central.');return ()=>$('object-targets').focus({preventScroll:true});}
      if(inHall||cityId!==currentCity.id){
        if(await setDestination(cityId) !== true)throw new Error('Unable to prepare this line. Please try again.');
      }
      goToStation(index);
      return ()=>route.children[index]?.focus({preventScroll:true});
    },
  });
  transitMap.setCurrent(inHall?null:currentCity.id,active);
  motionPreference.addEventListener('change',event=>{
    reduced = event.matches;
    onScroll();
  });
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  return startScene(preview).catch(error=>{
    document.body.classList.remove('booting','intro-revealing');
    console.error('Unable to load railway scene:',error);$('loading').hidden=true;
    setDisplayFallback();
    if (inStation) return;
    inHall = false;
    updateCityUI();
    positionPlatform(preview);
  });
}

if (inStation) renderStationPage(projects[stationIndex]);
else platformStartup = initializePlatform(params.get('preview'));
