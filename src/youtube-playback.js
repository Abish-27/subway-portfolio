let apiRequest;

function loadYouTubeAPI() {
  if (window.YT?.Player) return Promise.resolve(window.YT);
  apiRequest ??= new Promise((resolve, reject) => {
    window.onYouTubeIframeAPIReady = () => resolve(window.YT);
    const script = document.createElement('script');
    script.src = 'https://www.youtube.com/iframe_api';
    script.async = true;
    script.addEventListener('error', () => {
      script.remove();
      apiRequest = undefined;
      reject(new Error('Unable to load the YouTube player API.'));
    }, { once: true });
    document.head.append(script);
  });
  return apiRequest;
}

export function configureYouTubeEmbed(iframe, embedUrl) {
  const url = new URL(embedUrl);
  url.searchParams.set('enablejsapi', '1');
  url.searchParams.set('origin', location.origin);
  iframe.dataset.youtubePlayer = '';
  iframe.src = url.href;
}

export function watchYouTubePlayback(container, setVideoPlaying) {
  const embeds = container.querySelectorAll('iframe[data-youtube-player]');
  if (!embeds.length) return () => {};

  const players = [];
  const activeEmbeds = new Set();
  let disposed = false;

  function update(iframe, active) {
    if (disposed) return;
    const wasPlaying = activeEmbeds.size > 0;
    if (active) activeEmbeds.add(iframe);
    else activeEmbeds.delete(iframe);
    const playing = activeEmbeds.size > 0;
    if (wasPlaying !== playing) setVideoPlaying(playing);
  }

  loadYouTubeAPI().then(({Player, PlayerState}) => {
    if (disposed) return;
    const isActive = state => state === PlayerState.PLAYING || state === PlayerState.BUFFERING;
    for (const iframe of embeds) {
      players.push(new Player(iframe, {
        events: {
          onReady: ({target}) => update(iframe, isActive(target.getPlayerState())),
          onStateChange: ({data}) => update(iframe, isActive(data)),
          onError: () => update(iframe, false),
        },
      }));
    }
  }).catch(() => {
    // Standard embeds can still play when the optional player API is unavailable.
  });

  return () => {
    disposed = true;
    players.forEach(player => player.destroy());
    if (activeEmbeds.size) setVideoPlaying(false);
  };
}
