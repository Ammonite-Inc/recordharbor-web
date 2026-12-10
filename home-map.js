(function () {
  'use strict';

  var section = document.querySelector('.map-story');
  if (!section) return;

  var pin = section.querySelector('.map-pin');
  var svg = section.querySelector('.map-svg');
  var heroLinks = section.querySelectorAll('.hero-copy a');
  var buttons = Array.prototype.slice.call(section.querySelectorAll('.map-controls button'));
  var captions = Array.prototype.slice.call(section.querySelectorAll('.map-captions li'));
  var stages = buttons.map(function (button, index) {
    return {
      button: button,
      caption: captions[index],
      depth: button.getAttribute('data-depth'),
      box: button.getAttribute('data-box').split(/\s+/).map(Number),
    };
  });
  var motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
  var frame = 0;

  function syncHeader() {
    var header = document.querySelector('.site-header');
    if (!header) return;
    document.documentElement.style.setProperty('--header-h', header.offsetHeight + 'px');
  }

  function setStage(index) {
    stages.forEach(function (stage, stageIndex) {
      var selected = stageIndex === index;
      stage.button.setAttribute('aria-pressed', selected ? 'true' : 'false');
      if (stage.caption) stage.caption.classList.toggle('is-current', selected);
    });
    pin.setAttribute('data-depth', stages[index].depth);
    svg.setAttribute('data-depth', stages[index].depth);
  }

  function applyBox(box) {
    svg.setAttribute('viewBox', box[0] + ' ' + box[1] + ' ' + box[2] + ' ' + box[3]);
  }

  function mix(start, end, amount) {
    return start.map(function (value, index) {
      return value + (end[index] - value) * amount;
    });
  }

  function smooth(amount) {
    return amount * amount * (3 - 2 * amount);
  }

  function renderProgress(progress) {
    var last = stages.length - 1;
    var scaled = Math.min(Math.max(progress, 0), 1) * last;
    var index = scaled >= last ? last - 1 : Math.floor(scaled);
    var amount = scaled >= last ? 1 : smooth(scaled - index);
    var box = scaled >= last ? stages[last].box : mix(stages[index].box, stages[index + 1].box, amount);
    var depthIndex = scaled >= last ? last : amount > 0.58 ? index + 1 : index;
    applyBox(box);
    setStage(depthIndex);
    var zooming = progress > 0.05;
    pin.classList.toggle('is-zooming', zooming);
    Array.prototype.forEach.call(heroLinks, function (link) {
      if (zooming) link.setAttribute('tabindex', '-1');
      else link.removeAttribute('tabindex');
    });
  }

  function readProgress() {
    var scrollable = section.offsetHeight - window.innerHeight;
    if (scrollable <= 0) return 0;
    var scrolled = -section.getBoundingClientRect().top;
    return Math.min(Math.max(scrolled, 0), scrollable) / scrollable;
  }

  function onScroll() {
    if (frame) return;
    frame = window.requestAnimationFrame(function () {
      frame = 0;
      renderProgress(readProgress());
    });
  }

  function showStep(index) {
    applyBox(stages[index].box);
    setStage(index);
    pin.classList.remove('is-zooming');
    Array.prototype.forEach.call(heroLinks, function (link) {
      link.removeAttribute('tabindex');
    });
  }

  function jumpTo(index) {
    if (motionQuery.matches) {
      showStep(index);
      return;
    }
    var scrollable = section.offsetHeight - window.innerHeight;
    var top = window.scrollY + section.getBoundingClientRect().top + scrollable * (index / (stages.length - 1));
    window.scrollTo({ top: top, behavior: 'auto' });
    renderProgress(index / (stages.length - 1));
  }

  function listen() {
    if (motionQuery.matches) {
      window.removeEventListener('scroll', onScroll);
      showStep(0);
      return;
    }
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
  }

  buttons.forEach(function (button, index) {
    button.addEventListener('click', function () {
      jumpTo(index);
    });
  });

  syncHeader();
  window.addEventListener('resize', syncHeader);
  if (typeof motionQuery.addEventListener === 'function') {
    motionQuery.addEventListener('change', listen);
  }
  listen();
})();
