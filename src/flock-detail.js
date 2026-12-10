import './flock-detail.css';
import { configureYouTubeEmbed } from './youtube-playback.js';

function element(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text) node.textContent = text;
  return node;
}

function externalLink(label, url) {
  const link = element('a', 'flock-text-link', `${label} ↗`);
  link.href = url;
  link.target = '_blank';
  link.rel = 'noopener noreferrer';
  return link;
}

function photo(image, loading = 'lazy') {
  const figure = element('figure', 'flock-photo');
  const still = element('img');
  still.loading = loading;
  still.alt = image.alt;
  still.width = image.width;
  still.height = image.height;
  still.decoding = 'async';
  still.src = image.stillSrc || image.src;
  if (image.stillSrc) {
    const picture = element('picture');
    const animation = element('source');
    animation.media = '(prefers-reduced-motion: no-preference)';
    animation.srcset = image.src;
    picture.append(animation, still);
    figure.append(picture);
  } else {
    figure.append(still);
  }
  if (image.caption) {
    const caption = element('figcaption');
    const title = element('strong');
    if (image.captionPrefix) {
      title.append(element('b', '', image.captionPrefix), ' · ');
    }
    title.append(image.caption);
    caption.append(title);
    figure.append(caption);
  }
  return figure;
}

export function renderFlockDetail(container, project, links) {
  const hero = element('header', 'flock-hero');
  const intro = element('div', 'flock-intro');
  const title = element('h1', '', project.title);
  title.id = 'station-title';
  const trailerLink = element('a', '', 'Watch trailer ↓');
  trailerLink.href = '#flock-trailer';
  links.append(trailerLink);
  intro.append(
    element('p', 'flock-meta', project.meta),
    title,
    element('p', 'flock-lead', project.body),
    links,
  );
  const [heroImage, ...screenshots] = project.images;
  hero.append(intro, photo(heroImage, 'eager'));

  const facts = element('dl', 'flock-facts');
  for (const [label, value] of [['Team', project.team], ['Release', project.release]]) {
    const fact = element('div');
    fact.append(element('dt', '', label), element('dd', '', value));
    facts.append(fact);
  }

  const overview = element('div', 'flock-section flock-overview');
  const trailer = element('section', 'flock-trailer');
  trailer.id = 'flock-trailer';
  const player = element('iframe');
  configureYouTubeEmbed(player, project.video.embedUrl);
  player.title = 'Flock trailer on YouTube';
  player.loading = 'lazy';
  player.allow = 'encrypted-media; picture-in-picture; fullscreen';
  player.allowFullscreen = true;
  player.referrerPolicy = 'strict-origin-when-cross-origin';
  trailer.append(
    element('h2', '', 'Flock trailer'),
    player,
    element('p', '', project.video.credit),
    externalLink('Watch on YouTube', project.video.url),
  );
  overview.append(facts, trailer);

  const work = element('section', 'flock-section');
  const workGrid = element('div', 'flock-work');
  project.contributions.forEach(({ title, summary, details, image, link }) => {
    const item = element('section', 'flock-work-brief');
    const description = element('div', 'flock-work-description');
    description.append(element('h3', '', title), element('p', '', summary));

    const more = element('details', 'modal-feature-more flock-work-details');
    const toggle = element('summary');
    toggle.append(
      element('span', 'modal-feature-more-label', 'View details'),
      element('span', 'modal-feature-less-label', 'Hide details'),
    );
    const copy = element('div', 'flock-work-copy');
    for (const paragraph of details) copy.append(element('p', '', paragraph));
    if (link) copy.append(externalLink(link.label, link.url));
    more.append(toggle, copy);

    description.append(more);
    item.append(description, photo(image));
    workGrid.append(item);
  });
  work.append(element('h2', '', 'How we built Flock'), workGrid);

  const documents = element('section', 'flock-section');
  documents.append(element('h2', '', 'Design & playtesting'));
  const gallery = element('div', 'flock-gallery');
  screenshots.forEach(image => gallery.append(photo(image)));
  const notes = element('div', 'flock-documents');
  for (const resource of project.documents) {
    const panel = element('details');
    const summary = element('summary');
    summary.append(element('strong', '', resource.title), element('span', '', resource.summary));
    panel.append(summary);
    const copy = element('div', 'flock-document-copy');
    for (const { heading, detail } of resource.sections) {
      copy.append(element('h3', '', heading), element('p', '', detail));
    }
    panel.append(copy);
    notes.append(panel);
  }
  documents.append(gallery, notes);

  container.append(hero, overview, work, documents);
}
