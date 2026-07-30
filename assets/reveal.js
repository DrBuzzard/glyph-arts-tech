/* Shared reveal choreography for every page.
   Progressive enhancement: content is fully visible without JS. This script
   hides .bento-card + [data-reveal] elements just before first paint, then
   staggers them in — on load for above-the-fold, IntersectionObserver for the
   rest. No scroll listeners. Honors prefers-reduced-motion (does nothing). */
(function () {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    if (!('IntersectionObserver' in window)) return;

    var els = Array.prototype.slice.call(
        document.querySelectorAll('.bento-card, [data-reveal]')
    );
    if (!els.length) return;

    els.forEach(function (el) { el.classList.add('reveal-pending'); });

    var io = new IntersectionObserver(function (entries) {
        entries
            .filter(function (e) { return e.isIntersecting; })
            .sort(function (a, b) {
                return a.boundingClientRect.top - b.boundingClientRect.top ||
                       a.boundingClientRect.left - b.boundingClientRect.left;
            })
            .forEach(function (entry, i) {
                var el = entry.target;
                io.unobserve(el);
                el.style.transitionDelay = (i * 70) + 'ms';
                el.classList.add('reveal-in');
                /* Once landed, strip the reveal classes so the card's own
                   hover transition (0.1s transform) takes back over. */
                el.addEventListener('transitionend', function done(ev) {
                    if (ev.propertyName !== 'opacity') return;
                    el.removeEventListener('transitionend', done);
                    el.style.transitionDelay = '';
                    el.classList.remove('reveal-pending', 'reveal-in');
                });
            });
    }, { threshold: 0.12 });

    els.forEach(function (el) { io.observe(el); });
})();
