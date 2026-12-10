import './image-viewer.css';

let openImage;

function createImageViewer() {
  const dialog = document.createElement('dialog');
  dialog.className = 'image-viewer';
  dialog.setAttribute('aria-labelledby', 'image-viewer-title');
  dialog.innerHTML = `
    <header>
      <h2 id="image-viewer-title"></h2>
      <button type="button" aria-label="Close image" autofocus>×</button>
    </header>
    <div class="image-viewer-frame"></div>
    <p class="image-viewer-status" role="status" hidden></p>
    <a class="image-viewer-original" target="_blank" rel="noopener noreferrer">Open original ↗</a>
  `;
  document.body.append(dialog);
  const closeButton = dialog.querySelector('button');
  const title = dialog.querySelector('h2');
  const frame = dialog.querySelector('.image-viewer-frame');
  const status = dialog.querySelector('.image-viewer-status');
  const original = dialog.querySelector('.image-viewer-original');
  let opener;

  closeButton.addEventListener('click', () => dialog.close());
  dialog.addEventListener('click', event => {
    if (event.target !== dialog) return;
    const { left, right, top, bottom } = dialog.getBoundingClientRect();
    if (event.clientX < left || event.clientX > right || event.clientY < top || event.clientY > bottom) {
      dialog.close();
    }
  });
  dialog.addEventListener('close', () => {
    if (dialog.open) return;
    frame.replaceChildren();
    opener?.focus({ preventScroll: true });
    opener = null;
  });

  return (trigger, thumbnail, source) => {
    opener = trigger;
    const caption = thumbnail.closest('figure')?.querySelector('figcaption :is(strong,h2,h3)');
    title.textContent = caption?.textContent || thumbnail.alt;
    original.href = source;
    status.textContent = 'Loading image…';
    status.hidden = false;

    const preview = document.createElement('img');
    preview.alt = thumbnail.alt;
    preview.hidden = true;
    preview.addEventListener('load', () => {
      if (!preview.isConnected) return;
      preview.hidden = false;
      status.hidden = true;
    }, { once: true });
    preview.addEventListener('error', () => {
      if (preview.isConnected) status.textContent = 'The image could not be loaded.';
    }, { once: true });
    frame.replaceChildren(preview);
    dialog.showModal();
    preview.src = source;
  };
}

export function enableImagePreviews(container) {
  for (const image of container.querySelectorAll('img')) {
    if (!image.alt.trim()) continue;

    // Keep responsive sources together and preserve image-only links.
    const media = image.closest('picture') || image;
    const link = media.closest('a');
    if (link && (link.children.length !== 1 || link.firstElementChild !== media || link.textContent.trim())) continue;

    const trigger = link || document.createElement('button');
    if (!link) {
      trigger.type = 'button';
      trigger.className = 'image-preview-button';
      media.replaceWith(trigger);
      trigger.append(media);
    }
    trigger.classList.add('image-preview-trigger');
    trigger.setAttribute('aria-haspopup', 'dialog');
    trigger.addEventListener('click', event => {
      if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      const source = link?.href || image.dataset.fullImage || image.currentSrc || image.src;
      if (!source) return;
      event.preventDefault();
      openImage ??= createImageViewer();
      openImage(trigger, image, source);
    });
  }
}
