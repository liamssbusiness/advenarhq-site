/* Advenar, the simple page. Three small things, nothing else: the load motion is switched off once it has played,
   the form pop-up closes on a tap outside it, and on a phone the button follows once the first one is out of sight. Loaded after app.js. Sends nothing, stores nothing. */
(function () {
  'use strict';
  var mq = function (q) { return window.matchMedia ? window.matchMedia(q) : { matches: false }; };
  var reduce = mq('(prefers-reduced-motion: reduce)').matches;
  var isPhone = function () { return mq('(max-width: 759px)').matches; };

  /* the load has played (rings drawn, drops hanging): take the motion off for good */
  window.setTimeout(function () { document.documentElement.classList.add('settled'); }, reduce ? 0 : 1700);

  /* the form pop-up closes on a tap outside it */
  var fdlg = document.getElementById('fdlg');
  if (fdlg) fdlg.addEventListener('click', function (ev) { if (ev.target === fdlg) fdlg.close(); });

  /* phone: the dock shows once the first button has scrolled away, and steps back while another button is in view */
  var dock = document.getElementById('dock');
  var hero = document.querySelector('[data-cta="hero"]');
  if (!dock || !hero || !('IntersectionObserver' in window)) return;
  var others = Array.prototype.slice.call(document.querySelectorAll('[data-cta]')).filter(function (b) {
    return b !== hero && !dock.contains(b);
  });
  var heroIn = true, inView = {};
  function sync() {
    var anyOther = others.some(function (b, i) { return inView[i]; });
    var on = !heroIn && !anyOther && isPhone();
    if (on && dock.hidden) { dock.hidden = false; void dock.offsetHeight; }
    dock.classList.toggle('is-on', on);
    if (!on && reduce) dock.hidden = true;
  }
  dock.addEventListener('transitionend', function () { if (!dock.classList.contains('is-on')) dock.hidden = true; });
  var io = new IntersectionObserver(function (es) {
    es.forEach(function (e) {
      if (e.target === hero) heroIn = e.isIntersecting || e.boundingClientRect.top > 0;
      else inView[others.indexOf(e.target)] = e.isIntersecting;
    });
    sync();
  });
  io.observe(hero);
  others.forEach(function (b) { io.observe(b); });
  window.addEventListener('resize', sync);
})();
