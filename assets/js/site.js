(() => {
  'use strict';

  const $ = (selector, root = document) => root.querySelector(selector);
  const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];
  const clamp = (value, min = 0, max = 1) => Math.max(min, Math.min(max, value));
  const smoothWindow = (p, start, end, fade = 0.025) => {
    const enter = clamp((p - start) / fade);
    const leave = 1 - clamp((p - end) / fade);
    return Math.min(enter, leave);
  };

  const story = $('#top');
  const stage = $('#story-stage');
  const video = $('#story-video');
  const hero = $('#hero-copy');
  const shade = $('#flow-shade');
  const panels = {
    signal: $('#beat-signal'),
    below: $('#beat-below'),
    source: $('#beat-source'),
    light: $('#beat-light'),
    world: $('#clank-world'),
    details: $('#launch-details'),
    ending: $('#ending-copy')
  };
  const chapterRail = $('#chapter-rail');
  const chapterButtons = $$('#chapter-rail button');
  const chapterLabel = $('#chapter-label');
  const timelineInput = $('#timeline-input');
  const timelineFill = $('#timeline-fill');
  const playButton = $('#play-story');
  const playLabel = $('#play-label');
  const soundButton = $('#sound-toggle');
  const soundLabel = $('#sound-label');
  const menu = $('#story-menu');
  const menuOpen = $('#menu-open');
  const menuClose = $('#menu-close');
  const readingStory = $('#reading-story');

  const chapters = [
    { at: 0, label: '01 / THE CHARGING SPOT' },
    { at: .12, label: '02 / THE WORLD' },
    { at: .30, label: '03 / THE TECH GRAVEYARD' },
    { at: .405, label: '04 / THE POWER RELAY' },
    { at: .78, label: '05 / TOKEN DETAILS' },
    { at: .96, label: '06 / BACK HOME' }
  ];

  let progress = 0;
  let autoPlaying = false;
  let autoFrame = 0;
  let autoStartedAt = 0;
  let autoStartProgress = 0;
  let menuWasOpen = false;
  let motionPaused = false;
  let lastProgress = -1;
  let audio = null;

  function getProgress() {
    const extent = Math.max(1, story.offsetHeight - window.innerHeight);
    return clamp((window.scrollY - story.offsetTop) / extent);
  }

  function scrollToProgress(next, behavior = 'smooth') {
    const extent = Math.max(1, story.offsetHeight - window.innerHeight);
    const top = story.offsetTop + clamp(next) * extent;
    window.scrollTo({ top, behavior });
  }

  function setPanel(element, opacity) {
    if (!element) return;
    const visible = opacity > .015;
    element.style.opacity = String(clamp(opacity));
    element.style.visibility = visible ? 'visible' : 'hidden';
    element.style.transform = visible ? `translateY(${(1 - opacity) * 16}px)` : 'translateY(16px)';
    element.classList.toggle('is-current', visible);
  }

  function updateScene(p) {
    progress = p;
    const heroOpacity = 1 - smoothWindow(p, .055, .17, .035);
    setPanel(hero, heroOpacity);
    setPanel(panels.world, smoothWindow(p, .065, .185, .028));
    setPanel(panels.signal, smoothWindow(p, .185, .235, .018));
    setPanel(panels.below, smoothWindow(p, .235, .37, .025));
    setPanel(panels.source, smoothWindow(p, .37, .67, .035));
    setPanel(panels.light, smoothWindow(p, .67, .78, .025));
    setPanel(panels.details, smoothWindow(p, .70, .89, .035));
    setPanel(panels.ending, smoothWindow(p, .89, 1.02, .035));

    const shadeOpacity = Math.max(
      smoothWindow(p, .055, .185, .035) * .78,
      smoothWindow(p, .70, .89, .04) * .86
    );
    shade.style.opacity = String(shadeOpacity);

    const chapter = chapters.reduce((active, item, index) => p >= item.at ? index : active, 0);
    chapterButtons.forEach((button, index) => {
      const current = index === chapter;
      button.classList.toggle('current', current);
      if (current) button.setAttribute('aria-current', 'step');
      else button.removeAttribute('aria-current');
    });
    chapterLabel.textContent = chapters[chapter].label;
    timelineInput.value = String(Math.round(p * 1000));
    timelineFill.style.transform = `scaleX(${p})`;
    if (audio && Math.abs(p - lastProgress) > .003) audio.setProgress(p);
    lastProgress = p;
  }

  let scrollFrame = 0;
  function onScroll() {
    if (scrollFrame) return;
    scrollFrame = requestAnimationFrame(() => {
      scrollFrame = 0;
      updateScene(getProgress());
      const dossierTop = $('.world-dossier').getBoundingClientRect().top;
      $('#site-header').classList.toggle('over-dossier', dossierTop < window.innerHeight * .75);
      const controlsOut = story.getBoundingClientRect().bottom < window.innerHeight * .45;
      $('#story-controls').classList.toggle('is-outside', controlsOut);
      chapterRail.style.opacity = controlsOut ? '0' : '1';
      chapterRail.style.pointerEvents = controlsOut ? 'none' : 'auto';
    });
  }

  function stopAutoPlay() {
    autoPlaying = false;
    if (autoFrame) cancelAnimationFrame(autoFrame);
    autoFrame = 0;
    playLabel.textContent = 'PLAY';
    playButton.setAttribute('aria-label', 'Play the story automatically');
    const icon = $('.pause-icon', playButton);
    if (icon) { icon.classList.remove('pause-icon'); icon.classList.add('play-icon'); }
  }

  function tickAutoPlay(now) {
    if (!autoPlaying) return;
    const duration = 47500;
    const p = clamp(autoStartProgress + (now - autoStartedAt) / duration * (1 - autoStartProgress));
    scrollToProgress(p, 'instant');
    updateScene(p);
    if (p >= .999) {
      stopAutoPlay();
      return;
    }
    autoFrame = requestAnimationFrame(tickAutoPlay);
  }

  function toggleAutoPlay() {
    if (autoPlaying) {
      stopAutoPlay();
      return;
    }
    if (progress >= .995) scrollToProgress(0, 'instant');
    autoStartProgress = progress >= .995 ? 0 : progress;
    autoStartedAt = performance.now();
    autoPlaying = true;
    playLabel.textContent = 'PAUSE';
    playButton.setAttribute('aria-label', 'Pause automatic story playback');
    $('.play-icon', playButton)?.classList.remove('play-icon');
    $('.play-icon', playButton)?.classList.add('pause-icon');
    autoFrame = requestAnimationFrame(tickAutoPlay);
  }

  function navigateChapter(p) {
    stopAutoPlay();
    if (menu && !menu.hidden) closeMenu();
    scrollToProgress(p, 'smooth');
  }

  function openMenu() {
    menu.hidden = false;
    menuOpen.setAttribute('aria-expanded', 'true');
    menuWasOpen = true;
    document.body.style.overflow = 'hidden';
    menuClose.focus();
  }

  function closeMenu() {
    menu.hidden = true;
    menuOpen.setAttribute('aria-expanded', 'false');
    document.body.style.overflow = '';
    if (menuWasOpen) menuOpen.focus();
    menuWasOpen = false;
  }

  class AmbientAudio {
    constructor() {
      const AudioContextClass = window.AudioContext || window.webkitAudioContext;
      if (!AudioContextClass) throw new Error('Web Audio is not supported in this browser.');
      this.context = new AudioContextClass();
      this.master = this.context.createGain();
      this.master.gain.value = 0;
      this.master.connect(this.context.destination);

      const bass = this.context.createGain();
      bass.gain.value = .055;
      bass.connect(this.master);
      [55, 110, 164.81].forEach((frequency, index) => {
        const oscillator = this.context.createOscillator();
        oscillator.type = 'sine';
        oscillator.frequency.value = frequency;
        oscillator.detune.value = index === 1 ? 3 : -2;
        oscillator.connect(bass);
        oscillator.start();
      });

      this.light = this.context.createGain();
      this.light.gain.value = .006;
      this.light.connect(this.master);
      [329.63, 493.88, 659.25].forEach((frequency) => {
        const oscillator = this.context.createOscillator();
        oscillator.type = 'sine';
        oscillator.frequency.value = frequency;
        oscillator.connect(this.light);
        oscillator.start();
      });

      const buffer = this.context.createBuffer(1, 6 * this.context.sampleRate, this.context.sampleRate);
      const noise = buffer.getChannelData(0);
      for (let i = 0; i < noise.length; i += 1) noise[i] = (Math.random() * 2 - 1) * .07;
      const source = this.context.createBufferSource();
      source.buffer = buffer;
      source.loop = true;
      this.filter = this.context.createBiquadFilter();
      this.filter.type = 'lowpass';
      this.filter.frequency.value = 350;
      source.connect(this.filter);
      this.filter.connect(this.master);
      source.start();
      this.enabled = false;
      this.suspendTimer = 0;
    }

    async setEnabled(enabled) {
      window.clearTimeout(this.suspendTimer);
      if (enabled) await this.context.resume();
      this.master.gain.setTargetAtTime(enabled ? .6 : 0, this.context.currentTime, .6);
      this.enabled = enabled;
      if (!enabled) this.suspendTimer = window.setTimeout(() => this.context.suspend(), 1800);
    }

    setProgress(p) {
      const restored = clamp((p - .58) / .2);
      this.light.gain.setTargetAtTime(.003 + .009 * restored, this.context.currentTime, .5);
      this.filter.frequency.setTargetAtTime(300 + 550 * restored, this.context.currentTime, .5);
    }

    async dispose() {
      window.clearTimeout(this.suspendTimer);
      await this.context.close();
    }
  }

  async function toggleSound() {
    try {
      if (!audio) audio = new AmbientAudio();
      await audio.setEnabled(!audio.enabled);
      const enabled = audio.enabled;
      soundButton.classList.toggle('sound-on', enabled);
      soundButton.setAttribute('aria-pressed', String(enabled));
      soundButton.setAttribute('aria-label', enabled ? 'Turn sound off' : 'Turn sound on');
      soundLabel.textContent = enabled ? 'SOUND ON' : 'SOUND OFF';
    } catch (error) {
      soundLabel.textContent = 'SOUND UNAVAILABLE';
      soundButton.setAttribute('aria-label', 'Sound is unavailable in this browser');
      console.warn('Ambient audio could not be started:', error);
    }
  }

  function setMotionPaused(paused) {
    motionPaused = paused;
    stage.classList.toggle('motion-paused', paused);
    if (paused) video.pause();
    else video.play().catch(() => {});
    $('#motion-toggle').setAttribute('aria-pressed', String(paused));
    $('#motion-toggle span:first-child').textContent = paused ? 'Resume background motion' : 'Pause background motion';
  }

  function showReadingMode() {
    closeMenu();
    stopAutoPlay();
    video.pause();
    if (audio && audio.enabled) audio.setEnabled(false).catch(() => {});
    story.hidden = true;
    chapterRail.hidden = true;
    $('#story-controls').hidden = true;
    readingStory.hidden = false;
    $('#site-header').classList.add('over-dossier');
    window.scrollTo({ top: 0, behavior: 'instant' });
  }

  function returnToAnimation() {
    readingStory.hidden = true;
    story.hidden = false;
    chapterRail.hidden = false;
    $('#story-controls').hidden = false;
    window.scrollTo({ top: 0, behavior: 'instant' });
    updateScene(0);
  }

  // Pick the best captured hero loop for the current viewport.
  const mobile = window.matchMedia('(max-width: 759px)').matches;
  video.src = mobile
    ? 'assets/media/clank-adaptive-v1/hero-480.mp4'
    : 'assets/media/clank-adaptive-v1/hero-1080.mp4';
  video.load();
  video.play().catch(() => { $('#buffer-note').classList.add('is-visible'); });
  video.addEventListener('canplay', () => $('#buffer-note').classList.remove('is-visible'));
  video.addEventListener('error', () => $('#buffer-note').classList.add('is-visible'));

  // Navigation and story controls.
  $('#brand-home').addEventListener('click', () => navigateChapter(0));
  $('#world-nav').addEventListener('click', (event) => { event.preventDefault(); navigateChapter(.12); });
  $('#token-nav').addEventListener('click', () => navigateChapter(.78));
  $('#follow-clank').addEventListener('click', () => navigateChapter(.105));
  $('#watch-again').addEventListener('click', () => navigateChapter(0));
  $('#play-story').addEventListener('click', toggleAutoPlay);
  soundButton.addEventListener('click', toggleSound);
  chapterButtons.forEach((button) => button.addEventListener('click', () => navigateChapter(Number(button.dataset.progress))));
  $$('#story-menu [data-progress]').forEach((button) => button.addEventListener('click', () => navigateChapter(Number(button.dataset.progress))));
  $('#timeline-input').addEventListener('input', (event) => {
    stopAutoPlay();
    const p = Number(event.currentTarget.value) / 1000;
    scrollToProgress(p, 'instant');
    updateScene(p);
  });
  menuOpen.addEventListener('click', openMenu);
  menuClose.addEventListener('click', closeMenu);
  menu.addEventListener('click', (event) => { if (event.target === menu) closeMenu(); });
  $('#menu-questions').addEventListener('click', closeMenu);
  $('#reading-toggle').addEventListener('click', showReadingMode);
  $('#read-story-link').addEventListener('click', showReadingMode);
  $('#return-animation').addEventListener('click', returnToAnimation);
  $('#motion-toggle').addEventListener('click', () => setMotionPaused(!motionPaused));
  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && !menu.hidden) closeMenu();
  });
  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', onScroll);

  // Honour reduced motion and provide a stable first frame.
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) setMotionPaused(true);
  updateScene(getProgress());
  onScroll();
})();
