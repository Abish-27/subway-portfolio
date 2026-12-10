import './watchtower-detail.css';

function element(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text) node.textContent = text;
  return node;
}

function screenshot(image, loading = 'lazy') {
  const figure = element('figure', 'watchtower-screenshot');
  const photo = element('img');
  photo.loading = loading;
  photo.decoding = 'async';
  photo.width = image.width;
  photo.height = image.height;
  photo.alt = image.alt;
  photo.src = image.src;
  const caption = element('figcaption');
  caption.append(element('strong', '', image.caption));
  figure.append(photo, caption);
  return figure;
}

export function renderWatchtowerDetail(container, project, links) {
  const hero = element('header', 'watchtower-hero');
  const intro = element('div', 'watchtower-intro');
  const title = element('h1', '', project.title);
  title.id = 'station-title';
  intro.append(
    element('p', 'watchtower-meta', project.meta),
    title,
    element('p', 'watchtower-tagline', project.tagline),
    element('p', 'watchtower-overview', project.body),
    element('p', 'watchtower-credit', `Built with ${project.collaborator}`),
    links,
  );
  const metrics = element('dl', 'watchtower-metrics');
  for (const { label, value } of project.metrics) {
    const group = element('div');
    group.append(element('dt', '', label), element('dd', '', value));
    metrics.append(group);
  }
  hero.append(intro, metrics);

  const dashboard = screenshot(project.images[0], 'eager');
  dashboard.classList.add('watchtower-dashboard');

  const architecture = element('section', 'watchtower-section');
  const processes = element('div', 'watchtower-processes');
  for (const { title, detail } of project.architecture) {
    const process = element('section');
    process.append(element('h3', '', title), element('p', '', detail));
    processes.append(process);
  }
  const stack = element('ul', 'tags');
  stack.setAttribute('aria-label', 'Technology stack');
  project.stack.forEach(tool => stack.append(element('li', '', tool)));
  architecture.append(element('h2', '', 'Two independent processes'), processes, stack);

  const response = element('section', 'watchtower-section');
  const sections = element('div', 'watchtower-sections');
  for (const section of project.featureSections) {
    const row = element('section', 'watchtower-row');
    const copy = element('div', 'watchtower-row-copy');
    const items = element('dl');
    for (const { label, detail } of section.items) {
      const item = element('div');
      item.append(element('dt', '', label), element('dd', '', detail));
      items.append(item);
    }
    copy.append(element('h3', '', section.title), items);
    const image = project.images.find(candidate => candidate.src === section.imageSrc);
    row.append(copy, screenshot(image));
    sections.append(row);
  }
  response.append(element('h2', '', 'Inside Watchtower'), sections);

  container.append(hero, dashboard, architecture, response);
}
