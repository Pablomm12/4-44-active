// Video de portada y su botón de pausa.
(() => {
  const { reducedMotion } = A444.utils;
  const video = document.querySelector('.hero-video');
  const toggle = document.querySelector('.video-toggle');

  function syncControl() {
    toggle.innerHTML = video.paused
      ? 'Reproducir video <span aria-hidden="true">▷</span>'
      : 'Pausar video <span aria-hidden="true">Ⅱ</span>';
    toggle.setAttribute(
      'aria-label',
      video.paused ? 'Reproducir video de portada' : 'Pausar video de portada',
    );
  }

  video.addEventListener('play', syncControl);
  video.addEventListener('pause', syncControl);
  toggle.addEventListener('click', () => {
    if (video.paused) video.play().catch(syncControl);
    else video.pause();
  });

  if (reducedMotion.matches) {
    video.autoplay = false;
    video.pause();
  }
  reducedMotion.addEventListener('change', (event) => {
    if (event.matches) video.pause();
  });

  syncControl();
})();
