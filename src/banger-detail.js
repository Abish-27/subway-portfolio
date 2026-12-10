import './banger-detail.css';

export function renderBangerDetail(container, project) {
  const make=(tag,className,text)=>{const node=document.createElement(tag);if(className)node.className=className;if(text)node.textContent=text;return node;};
  const hero=make('header','banger-hero');
  const intro=make('div');
  intro.append(make('p','banger-kicker','Procedural composition / Systems programming'));
  const title=make('h1','',project.title);title.id='station-title';
  intro.append(title,make('p','banger-lead',project.tagline),make('p','banger-intro',project.body));
  const links=make('div','detail-links');
  project.links.forEach(link=>{const a=make('a','',`${link.label} ↗`);a.href=link.url;a.target='_blank';a.rel='noopener noreferrer';links.append(a);});intro.append(links);
  const terminal=make('aside','banger-terminal');terminal.setAttribute('aria-label','Illustrative command-line session');
  terminal.append(make('p','banger-terminal-bar','EXAMPLE CLI SESSION'));
  const command=make('pre');command.append(make('code','','$ make\n$ ./midi_gen'));
  const settings=make('dl','banger-settings');
  project.exampleSettings.forEach(item=>{const row=make('div');row.append(make('dt','',item.label),make('dd','',item.value));settings.append(row);});
  terminal.append(command,settings,make('p','banger-terminal-output','→ output.mid\n→ TiMidity++ playback'));
  hero.append(intro,terminal);container.append(hero);

  const facts=make('dl','banger-facts');
  project.buildFacts.forEach(item=>{const fact=make('div');fact.append(make('dt','',item.label),make('dd','',item.value));facts.append(fact);});container.append(facts);

  const architecture=make('section','banger-architecture');
  const visual=make('figure','banger-flow');
  const img=make('img');img.src=project.images[0].src;img.alt=project.images[0].alt;img.width=1200;img.height=760;img.loading='lazy';img.decoding='async';
  visual.append(img,make('figcaption','','Shared song settings go out; complete MIDI track chunks come back.'));
  const explanation=make('div','banger-architecture-copy');
  explanation.append(make('p','banger-kicker','The process architecture'),make('h2','','Three parts, composed concurrently.'));
  const list=make('ol','banger-pipeline');project.processSteps.forEach(step=>{const li=make('li');li.append(make('h3','',step.title),make('p','',step.detail));list.append(li);});explanation.append(list);
  architecture.append(visual,explanation);container.append(architecture);

  const music=make('section','banger-music');music.append(make('p','banger-kicker','The composition engine'),make('h2','','Musical rules give the randomness structure.'),make('p','banger-music-intro',project.compositionIntro));
  const genres=make('div','banger-genres');
  project.genres.forEach(genre=>{const card=make('section','banger-genre');card.append(make('span','banger-kicker',genre.count),make('h3','',genre.title),make('p','',genre.detail));genres.append(card);});music.append(genres);container.append(music);

  const engineering=make('section','banger-engineering');
  project.engineeringDetails.forEach(item=>{const section=make('section');section.append(make('p','banger-kicker',item.label),make('h2','',item.title),make('p','',item.detail));engineering.append(section);});container.append(engineering);
  const tags=make('ul','tags');project.stack.forEach(tool=>tags.append(make('li','',tool)));container.append(tags);
}
