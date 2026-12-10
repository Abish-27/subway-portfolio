import './tides-detail.css';
import { renderStationRole } from './station-role.js';
// Product story for the Tides station page.
export function renderTidesDetail(container, project) {
  const make = (tag, className, text) => {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text) node.textContent = text;
    return node;
  };
  const hero = make('header', 'tides-hero');
  hero.append(renderStationRole(project.category, project.meta, project.launchNote));
  const intro = make('div', 'tides-intro');
  const title = make('h1', '', project.title); title.id = 'station-title';
  intro.append(title, make('h2', 'tides-tagline', project.tagline), make('p', 'tides-intro-copy', project.body));
  const links = make('div', 'tides-links');
  project.links.forEach(link => {
    const a = make('a', '', `${link.label} ↗`);
    if (link.label === 'Explore Tides') {
      const logo = make('img', 'tides-link-logo');
      logo.src = '/station-content/tides/tides-logo.png';
      logo.alt = ''; logo.width = 26; logo.height = 26;
      logo.decoding = 'async';
      a.prepend(logo);
    }
    a.href = link.url; a.target = '_blank'; a.rel = 'noopener noreferrer'; links.append(a);
  });
  intro.append(links); hero.append(intro);
  const metrics = make('dl', 'tides-metrics');
  project.metrics.forEach(metric => {
    const pair = make('div'); pair.append(make('dt', '', metric.label), make('dd', '', metric.value)); metrics.append(pair);
  });
  hero.append(metrics); container.append(hero);

  const showcase = make('section', 'tides-showcase');
  showcase.setAttribute('aria-label', 'Explore the Tides product');
  const tabs = make('div', 'tides-tabs'); tabs.setAttribute('role', 'tablist'); tabs.setAttribute('aria-label', 'Product screens');
  const panels = make('div', 'tides-panels');
  const buttons = [], screens = [];
  function select(index, focus = false) {
    buttons.forEach((button, i) => {
      button.setAttribute('aria-selected', String(i === index)); button.tabIndex = i === index ? 0 : -1;
      screens[i].hidden = i !== index;
      const image = screens[i].querySelector('img');
      if (i === index && !image.hasAttribute('src')) image.src = project.images[i].src;
    });
    if (focus) buttons[index].focus();
  }
  project.images.forEach((image, index) => {
    const button = make('button', '', image.label); button.type = 'button'; button.id = `tides-tab-${index}`;
    button.setAttribute('role', 'tab'); button.setAttribute('aria-controls', `tides-screen-${index}`);
    button.addEventListener('click', () => select(index));
    button.addEventListener('keydown', event => {
      let next;
      if (event.key === 'ArrowRight') next = (index + 1) % project.images.length;
      if (event.key === 'ArrowLeft') next = (index + project.images.length - 1) % project.images.length;
      if (event.key === 'Home') next = 0;
      if (event.key === 'End') next = project.images.length - 1;
      if (next !== undefined) { event.preventDefault(); select(next, true); }
    });
    const panel = make('div', 'tides-screen'); panel.id = `tides-screen-${index}`;
    panel.setAttribute('role', 'tabpanel'); panel.setAttribute('aria-labelledby', button.id); panel.tabIndex = 0;
    const figure = make('figure');
    const link = make('a', 'tides-image-link'); link.href = image.src; link.target = '_blank'; link.rel = 'noopener';
    link.setAttribute('aria-label', `Open full-size screenshot: ${image.label}`);
    const img = make('img'); img.alt = image.alt; img.width = image.width; img.height = image.height; img.decoding = 'async';
    link.append(img);
    const caption = make('figcaption');
    const copy = make('div'); copy.append(make('h3', '', image.caption), make('p', '', image.detail));
    caption.append(copy, make('span', 'tides-screen-number', `${String(index + 1).padStart(2, '0')} / 05 · OPEN IMAGE ↗`));
    figure.append(link, caption); panel.append(figure); screens.push(panel); buttons.push(button); tabs.append(button); panels.append(panel);
  });
  select(0); showcase.append(tabs, panels); container.append(showcase);

  const story = make('section', 'tides-story');
  story.setAttribute('aria-label', 'About Tides and my contribution');
  project.story.forEach((item, index) => {
    const section = make('section', 'tides-story-section');
    if (index === 2) section.classList.add('tides-engineering');
    section.append(make('span', 'tides-kicker', ['The idea', 'My contribution', 'Under the hood'][index]), make('h2', '', item.title));
    if (index < 2) {
      const illustration = make('img', 'tides-story-illustration');
      illustration.src = `/station-content/tides/${index === 0 ? 'discovery' : 'build'}-illustration.svg`;
      illustration.alt = index === 0 ? 'People connected to local venues through experiences and deals' : 'Web, mobile, vendor and admin interfaces connected to a shared backend';
      illustration.width = 460; illustration.height = 166;
      illustration.loading = 'lazy'; illustration.decoding = 'async';
      section.append(illustration);
    }
    if (index === 2) {
      section.append(make('p', '', item.body));
      const guide = make('img', 'tides-pick-guide');
      guide.src = '/station-content/tides/pick-me-guide.png';
      guide.alt = 'How Pick Me works: tune your vibe, group size and budget; swipe on activities; learn your taste from swipes; explore a matched venue and its deals.';
      guide.width = 845; guide.height = 432;
      guide.loading = 'lazy'; guide.decoding = 'async';
      section.append(guide);
    }
    if (index !== 2) section.append(make('p', '', item.body));
    story.append(section);
  });
  container.append(story);

  const ownership = make('section', 'tides-ownership');
  ownership.setAttribute('aria-label', 'Engineering skills and technologies');
  ownership.append(make('p', 'tides-kicker', 'Engineering & ownership'));
  const grid = make('div', 'tides-capabilities');
  project.capabilities.forEach((capability, index) => {
    const card = make('section', 'tides-capability');
    card.append(make('span', 'tides-kicker', `0${index + 1}`), make('h3', '', capability.title), make('p', '', capability.detail));
    const tools = make('ul', 'tides-tools');
    capability.tools.forEach(tool => tools.append(make('li', '', tool)));
    card.append(tools); grid.append(card);
  });
  ownership.append(grid); container.append(ownership);

  const leadership = make('aside', 'tides-leadership');
  leadership.append(make('span', 'tides-kicker', 'Building → leading'), make('p', '', project.leadership)); container.append(leadership);
}
