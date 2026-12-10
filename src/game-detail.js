import './game-detail.css';
import exhibits from './game-exhibits.json';

function element(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text) node.textContent = text;
  return node;
}

function screenshot(image, description, loading = 'lazy') {
  const figure = element('figure', 'game-screenshot');
  const photo = element('img');
  const caption = description?.caption || image.caption;
  photo.alt = description?.alt || image.alt || caption;
  photo.loading = loading;
  photo.decoding = 'async';
  photo.src = image.src;
  if (description?.width && description?.height) {
    photo.width = description.width;
    photo.height = description.height;
  }
  const label = element('figcaption');
  label.append(element('strong', '', caption));
  figure.append(photo, label);
  return figure;
}

export function renderGameDetail(container, project, links, renderFeatures) {
  const exhibit = exhibits[project.id];
  const [cover, ...screenshots] = project.images;
  const title = element('h1', '', project.title || project.name);
  title.id = 'station-title';
  const intro = element('div', 'game-intro');
  intro.append(
    element('p', 'game-meta', project.meta || project.category),
    title,
    element('p', 'game-overview', project.body || project.summary),
  );
  if (links.childElementCount) intro.append(links);
  if (project.stack.length) {
    const tags = element('ul', 'tags');
    tags.setAttribute('aria-label', 'Technology stack');
    project.stack.forEach(tool => tags.append(element('li', '', tool)));
    intro.append(tags);
  }
  const hero = element('header', 'game-hero');
  hero.append(intro);
  if (cover) hero.append(screenshot(cover, exhibit?.cover, 'eager'));
  container.append(hero);

  const features = project.featureSections || [];
  const sections = exhibit?.sections ?? features.map(section => ({
    title: section.title,
    features: [section.title],
  }));
  const remaining = new Map(screenshots.map(image => [image.src.split('/').at(-1), image]));
  const rows = element('div', 'game-rows');

  for (const section of sections) {
    const row = element('section', 'game-row');
    const copy = element('div', 'game-row-copy');
    copy.append(element('h2', '', section.title));
    if (section.summary) copy.append(element('p', '', section.summary));

    const items = features.filter(group => section.features?.includes(group.title)).flatMap(group => group.items);
    if (items.length && section.summary) {
      const details = element('details', 'modal-feature-more game-more');
      const toggle = element('summary');
      toggle.append(
        element('span', 'modal-feature-more-label', 'View more'),
        element('span', 'modal-feature-less-label', 'View less'),
      );
      details.append(toggle, renderFeatures(items));
      copy.append(details);
    } else if (items.length) {
      copy.append(renderFeatures(items));
    }

    row.append(copy);
    const image = remaining.get(section.image);
    if (image) {
      row.append(screenshot(image, section));
      remaining.delete(section.image);
    }
    rows.append(row);
  }

  if (rows.childElementCount) container.append(rows);
  if (remaining.size) {
    const gallery = element('section', 'game-gallery');
    gallery.setAttribute('aria-label', `${project.name} screenshots`);
    for (const image of remaining.values()) gallery.append(screenshot(image));
    container.append(gallery);
  }
}
