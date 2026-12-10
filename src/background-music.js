const storageKey = 'portfolio-background-music';

function readPosition() {
  try {
    const position = JSON.parse(sessionStorage.getItem(storageKey))?.position;
    return Number.isFinite(position) ? Math.max(0, position) : 0;
  } catch {
    return 0;
  }
}

export function setupBackgroundMusic(audio) {
  audio.volume = 0.24;
  let videoPlaying = false;

  function rememberPosition() {
    if (!audio.readyState) return;
    try {
      sessionStorage.setItem(storageKey, JSON.stringify({ position: audio.currentTime }));
    } catch {
      // Playback can continue without saved progress.
    }
  }

  function restorePosition() {
    if (Number.isFinite(audio.duration) && audio.duration > 0) {
      audio.currentTime = readPosition() % audio.duration;
    }
  }

  function play() {
    if (!videoPlaying && !document.hidden && audio.paused && !audio.error) {
      audio.play().catch(() => {
        // Browsers that block autoplay can start playback on a later interaction.
      });
    }
  }

  function playAfterInteraction(event) {
    if (event.isTrusted) play();
  }

  audio.addEventListener('loadedmetadata', restorePosition);
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) audio.pause();
    else play();
  });

  document.addEventListener('click', playAfterInteraction, true);
  document.addEventListener('keydown', playAfterInteraction, true);

  window.addEventListener('pagehide', () => {
    rememberPosition();
    audio.pause();
  });
  window.addEventListener('pageshow', event => {
    if (!event.persisted) return;
    restorePosition();
    play();
  });

  play();

  return playing => {
    videoPlaying = playing;
    if (playing) audio.pause();
    else play();
  };
}
