import './neuronorth-detail.css';
import { configureYouTubeEmbed } from './youtube-playback.js';

export function renderNeuroNorthDetail(container, project) {
  const make = (tag, className, text) => {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text) node.textContent = text;
    return node;
  };
  const hero = make('header', 'neuro-hero');
  hero.append(make('p', 'neuro-kicker', project.meta));
  const title = make('h1', '', project.title); title.id = 'station-title';
  hero.append(title, make('p', 'neuro-lead', project.tagline), make('p', 'neuro-overview', project.body));
  const links = make('div', 'detail-links');
  project.links.forEach(link => {
    const a = make('a', '', `${link.label} ↗`);
    a.href = link.url; a.target = '_blank'; a.rel = 'noopener noreferrer'; links.append(a);
  });
  hero.append(links); container.append(hero);

  if (project.video) {
    const demo = make('section', 'neuro-video');
    demo.append(make('p', 'neuro-kicker', 'Project video'), make('h2', '', 'NeuroNorth in action'));
    const player = make('iframe');
    configureYouTubeEmbed(player, project.video.embedUrl);
    player.title = 'NeuroNorth project video on YouTube';
    player.loading = 'lazy';
    player.allow = 'accelerometer; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share';
    player.allowFullscreen = true;
    player.referrerPolicy = 'strict-origin-when-cross-origin';
    const watch = make('a', '', 'Watch on YouTube ↗');
    watch.href = project.video.url; watch.target = '_blank'; watch.rel = 'noopener noreferrer';
    demo.append(player, watch); container.append(demo);
  }

  const makePhoto = image => {
    const figure = make('figure', 'neuro-detail-photo');
    const a = make('a', 'neuro-photo'); a.href = image.src; a.target = '_blank'; a.rel = 'noopener noreferrer';
    a.setAttribute('aria-label', `Open image: ${image.caption}`);
    const img = make('img'); img.src = image.src; img.alt = image.alt;
    img.loading = 'lazy'; img.decoding = 'async';
    a.append(img);
    const caption = make('figcaption'); caption.append(make('strong', '', image.caption), make('p', '', image.detail));
    figure.append(a, caption); return figure;
  };
  const pairedImages = new Set(project.technicalSections?.map(section => section.imageSrc));
  const otherImages = project.images.filter(image => !pairedImages.has(image.src));
  if (otherImages.length) {
    const media = make('section', 'neuro-media'); media.setAttribute('aria-label', 'NeuroNorth photographs');
    otherImages.forEach(image => media.append(makePhoto(image))); container.append(media);
  }

  const build = make('section', 'neuro-build');
  build.append(make('p', 'neuro-kicker', 'Inside the build'), make('h2', '', 'Visual focus → language → action'));
  const steps = make('div', 'neuro-steps');
  project.pipeline.forEach((step, index) => {
    const card = make('section', 'neuro-step');
    card.append(make('span', 'neuro-number', `0${index + 1}`), make('h3', '', step.title), make('p', '', step.detail), make('p', 'neuro-tools', step.tools));
    steps.append(card);
  });
  build.append(steps); container.append(build);

  if (project.technicalSections?.length) {
    const engineering = make('section', 'neuro-engineering');
    engineering.append(make('p', 'neuro-kicker', 'The engineering'), make('h2', '', 'From noisy signals to intended words'));
    const columns = make('div', 'neuro-engineering-columns');
    project.technicalSections.forEach((section, index) => {
      const column = make('section', `neuro-technical${index % 2 ? ' neuro-technical-reverse' : ''}`);
      const text = make('div', 'neuro-technical-copy');
      text.append(make('h3', '', section.title));
      const list = make('ul');
      section.items.forEach(item => {
        const li = make('li');
        li.append(make('h4', '', item.label), make('p', '', item.detail)); list.append(li);
      });
      text.append(list);
      if (section.example) {
        const example = make('aside', 'neuro-example');
        example.append(make('p', 'neuro-kicker', section.example.label), make('code', '', section.example.value), make('p', '', section.example.detail));
        text.append(example);
      }
      column.append(text);
      const image = project.images.find(image => image.src === section.imageSrc);
      if (image) column.append(makePhoto(image));
      columns.append(column);
    });
    engineering.append(columns); container.append(engineering);
  }

  const notes = make('section', 'neuro-notes');
  project.engineeringNotes.forEach(note => {
    const section = make('section');
    section.append(make('p', 'neuro-kicker', note.label), make('h2', '', note.title), make('p', '', note.detail));
    notes.append(section);
  });
  container.append(notes);
  const stack = make('ul', 'tags'); project.stack.forEach(tool => stack.append(make('li', '', tool))); container.append(stack);
}
