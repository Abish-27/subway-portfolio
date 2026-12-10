import './mindgate-detail.css';
import { renderStationRole } from './station-role.js';

export function renderMindgateDetail(container, project) {
  const make = (tag, className, text) => {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text) node.textContent = text;
    return node;
  };
  const hero = make('header', 'mindgate-hero');
  hero.append(renderStationRole(project.role, project.meta));
  const intro = make('div');
  const title = make('h1', '', 'Mindgate Solutions'); title.id = 'station-title';
  intro.append(title, make('p', 'mindgate-intro', project.body));
  hero.append(intro); container.append(hero);

  const build = make('section', 'mindgate-build');
  build.append(make('p', 'mindgate-kicker', 'The project'), make('h2', '', 'A banking portal, across the stack.'), make('p', 'mindgate-project-intro', project.portalPurpose));
  const layers = make('div', 'mindgate-layers');
  project.layers.forEach((layer, i) => {
    const card = make('section', 'mindgate-layer');
    const top = make('div', 'mindgate-layer-top'); top.append(make('span', '', `0${i + 1}`), make('span', '', layer.tools));
    card.append(top, make('h3', '', layer.title), make('p', '', layer.detail)); layers.append(card);
  });
  build.append(layers); container.append(build);

  const gallery = make('section', 'mindgate-gallery'); gallery.setAttribute('aria-label', 'Banking portal photographs');
  project.images.forEach(image => {
    const figure = make('figure');
    const link = make('a', 'mindgate-photo'); link.href = image.src; link.target = '_blank'; link.rel = 'noopener noreferrer';
    link.setAttribute('aria-label', `Open portal photo: ${image.caption}`);
    const img = make('img'); img.src = image.src; img.alt = image.alt; img.width = 1600; img.height = 1200; img.loading = 'lazy'; img.decoding = 'async'; link.append(img);
    const caption = make('figcaption'); caption.append(make('h3', '', image.caption), make('p', '', image.detail));
    figure.append(link, caption); gallery.append(figure);
  });
  container.append(gallery);

  const practice = make('section', 'mindgate-practice'); practice.setAttribute('aria-label', 'Professional experience');
  project.practice.forEach(item => {
    const section = make('section'); section.append(make('p', 'mindgate-kicker', item.label), make('h2', '', item.title), make('p', '', item.detail)); practice.append(section);
  });
  container.append(practice);
}
