/*
 * Rollout clips. A clip plays while it is on screen and stops when it leaves, so the
 * page never decodes video nobody is watching. A press on the clip or its control is
 * the viewer's own choice and outranks that: a clip they paused stays paused.
 *
 * Nothing starts by itself when the system asks for reduced motion or for data saving;
 * the clips then wait on their first frame for a press.
 */
export function initRollouts(tiles) {
  if (!tiles.length) return;
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const autoplay = () => !reducedMotion.matches && navigator.connection?.saveData !== true;
  const items = new Map();

  const apply = item => {
    const wanted = item.visible && (item.choice === 'play' || (item.choice === null && autoplay()));
    if (wanted && item.video.paused) {
      // A refusal (a browser that blocks autoplay, say) leaves the clip on its first frame with Play showing.
      item.video.play().catch(() => {});
    } else if (!wanted && !item.video.paused) {
      item.video.pause();
    }
  };

  const reflect = item => {
    const playing = !item.video.paused;
    item.tile.toggleAttribute('data-playing', playing);
    item.toggle.setAttribute('aria-label', `${playing ? 'Pause' : 'Play'} video: ${item.toggle.dataset.name}`);
  };

  const playback = new IntersectionObserver(entries => {
    entries.forEach(entry => {
      const item = items.get(entry.target);
      item.visible = entry.isIntersecting && entry.intersectionRatio >= 0.35;
      apply(item);
    });
  }, { threshold: [0, 0.35, 0.7] });

  // Start fetching a little before a clip scrolls in, so it is moving by the time it is seen.
  const warm = new IntersectionObserver(entries => {
    entries.forEach(entry => {
      if (!entry.isIntersecting) return;
      warm.unobserve(entry.target);
      if (autoplay()) items.get(entry.target).video.preload = 'auto';
    });
  }, { rootMargin: '480px 0px' });

  tiles.forEach(tile => {
    const video = tile.querySelector('video');
    const toggle = tile.querySelector('.rollout-toggle');
    const item = { tile, video, toggle, visible: false, choice: null };
    items.set(tile, item);
    // The page's own control replaces the browser's.
    video.controls = false;
    video.muted = true;

    const press = () => {
      item.choice = video.paused ? 'play' : 'pause';
      // Something that can be pressed is on screen, whatever the observer last reported.
      item.visible = true;
      apply(item);
    };
    toggle.addEventListener('click', press);
    video.addEventListener('click', press);
    // The control mirrors the element itself, so it flips the moment playback is asked for.
    video.addEventListener('play', () => reflect(item));
    video.addEventListener('pause', () => reflect(item));

    playback.observe(tile);
    warm.observe(tile);
  });

  reducedMotion.addEventListener('change', () => items.forEach(apply));
}
