import './silver-linings-detail.css';
import { photographers, shows } from './silver-linings-gallery.json';

const assetBase = 'https://silverliningsband.com/assets/';
const localAssetBase = '/station-content/silver-linings/';
const formatDate = new Intl.DateTimeFormat('en-CA', { dateStyle: 'medium', timeZone: 'UTC' });

function element(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text) node.textContent = text;
  return node;
}

function externalLink(url, text) {
  const link = element('a', '', text);
  link.href = url;
  link.target = '_blank';
  link.rel = 'noopener noreferrer';
  return link;
}

function photographerLink(id) {
  const { name, instagram } = photographers[id];
  return externalLink(`https://www.instagram.com/${instagram}/`, name);
}

function renderPhotos(show, photos, creditEachPhoto) {
  const grid = element('div', 'band-photo-grid');
  for (const photo of photos) {
    const base = photo.local ? localAssetBase : assetBase;
    const url = `${base}${show.assetFolder}/${photo.file}`;
    const figure = element('figure', 'band-photo');
    const fullSize = externalLink(`${url}.webp`);
    const image = element('img');
    image.src = `${url}-thumb.webp`;
    image.alt = photo.alt;
    image.width = photo.width;
    image.height = photo.height;
    image.loading = 'lazy';
    image.decoding = 'async';
    fullSize.append(image);
    figure.append(fullSize);

    const credit = Object.hasOwn(photo, 'credit') ? photo.credit : show.credit;
    if (creditEachPhoto && credit) {
      const caption = element('figcaption', 'band-photo-credit', 'Photo by ');
      caption.append(photographerLink(credit));
      figure.append(caption);
    }
    grid.append(figure);
  }
  return grid;
}

function renderShow(show) {
  const section = element('section', 'band-show');
  section.id = show.id;
  const heading = element('header', 'band-show-heading');
  const title = element('h2', '', show.name);
  title.id = `${show.id}-title`;
  section.setAttribute('aria-labelledby', title.id);
  const date = element('time', '', formatDate.format(new Date(show.date)));
  date.dateTime = show.date;
  const meta = element('p', 'band-show-meta');
  meta.append(date, ` · ${show.location}`);
  heading.append(title, meta);

  const photos = show.selectedFiles
    ? show.selectedFiles.map(file => show.photos.find(photo => photo.file === file)).filter(Boolean)
    : show.photos;
  const creditEachPhoto = photos.some(photo => Object.hasOwn(photo, 'credit'));
  if (show.credit && !creditEachPhoto) {
    const credit = element('p', 'band-photo-credit', 'Photos by ');
    credit.append(photographerLink(show.credit));
    heading.append(credit);
  }

  section.append(heading, renderPhotos(show, photos.slice(0, show.previewCount), creditEachPhoto));
  const extraPhotos = photos.slice(show.previewCount);
  if (extraPhotos.length) {
    const details = element('details', 'band-more-photos');
    const summary = element('summary');
    summary.append(element('span', 'band-more-label', `Show ${extraPhotos.length} more photos`),
      element('span', 'band-fewer-label', 'Show fewer photos'));
    details.append(summary, renderPhotos(show, extraPhotos, creditEachPhoto));
    section.append(details);
  }

  return section;
}

export function renderSilverLiningsDetail(container, project) {
  const heading = element('header', 'modal-heading band-intro');
  const title = element('h1', '', project.title);
  title.id = 'station-title';
  const links = element('div', 'detail-links');
  for (const link of project.links) links.append(externalLink(link.url, `${link.label} ↗`));
  heading.append(element('div', 'eyebrow', project.category), title, element('p', 'modal-tagline', project.body), links);
  container.append(heading, ...shows.map(renderShow));
}
