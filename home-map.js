(function () {
  'use strict';

  var section = document.querySelector('.map-story');
  if (!section) return;

  var pin = section.querySelector('.map-pin');
  var svg = section.querySelector('.map-svg');
  var heroLinks = section.querySelectorAll('.hero-copy a');
  var captions = Array.prototype.slice.call(section.querySelectorAll('.map-captions li'));
  var stages = captions.map(function (caption) {
    return {
      caption: caption,
      depth: caption.getAttribute('data-depth'),
      box: caption.getAttribute('data-box').split(/\s+/).map(Number),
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
      stage.caption.classList.toggle('is-current', stageIndex === index);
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
    var clamped = Math.min(Math.max(progress, 0), 1);
    var box;
    var depthIndex;
    if (motionQuery.matches) {
      depthIndex = Math.round(clamped * last);
      box = stages[depthIndex].box;
    } else {
      var scaled = clamped * last;
      var index = scaled >= last ? last - 1 : Math.floor(scaled);
      var amount = scaled >= last ? 1 : smooth(scaled - index);
      box = scaled >= last ? stages[last].box : mix(stages[index].box, stages[index + 1].box, amount);
      depthIndex = scaled >= last ? last : amount > 0.58 ? index + 1 : index;
    }
    applyBox(box);
    setStage(depthIndex);
    var zooming = clamped > 0.05;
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

  var listening = false;

  function listen() {
    if (!listening) {
      window.addEventListener('scroll', onScroll, { passive: true });
      listening = true;
    }
    onScroll();
  }

  syncHeader();
  window.addEventListener('resize', function () {
    syncHeader();
    onScroll();
  });
  if (typeof motionQuery.addEventListener === 'function') {
    motionQuery.addEventListener('change', listen);
  }
  listen();
})();
