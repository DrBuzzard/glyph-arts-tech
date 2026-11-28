/* Live-code terminal blocks for the tutorial pages.
   Markup contract: a <div class="term-play" data-name="file.js"
   data-code="<script-id>"></div> plus a <script type="text/plain"> holding
   the starter code. This script builds the iTerm2-style window around it:
   traffic lights, a powerlevel10k-style prompt bar, an editable code area,
   RUN / RESET, the block's own output canvas, and a console strip.

   The code runs in a Function sandbox with a small toolkit:
     canvas, ctx      the block's own 2D canvas
     log(...)         prints to the block's console strip
     lib              { hsv2rgb, hex, TAU }
     anime            the real anime.js, wrapped so RUN cleans up old loops
   Errors print in red; the p10k status segment shows OK time or ERR error. */
(function () {
    var blocks = document.querySelectorAll('.term-play');
    if (!blocks.length) return;

    // same conversions the study pages teach
    function hsv2rgb(h, s, v) {
        h = ((h % 360) + 360) % 360;
        var c = v * s, x = c * (1 - Math.abs((h / 60) % 2 - 1)), m = v - c;
        var seq = [[c, x, 0], [x, c, 0], [0, c, x], [0, x, c], [x, 0, c], [c, 0, x]][Math.floor(h / 60)] || [c, x, 0];
        return seq.map(function (u) { return Math.round((u + m) * 255); });
    }
    function hex(rgb) {
        return '#' + rgb.map(function (v) { return ('0' + v.toString(16)).slice(-2).toUpperCase(); }).join('');
    }
    var lib = { hsv2rgb: hsv2rgb, hex: hex, TAU: Math.PI * 2 };

    blocks.forEach(function (host, bi) {
        var name = host.dataset.name || 'sketch.js';
        var srcEl = document.getElementById(host.dataset.code);
        var starter = srcEl ? srcEl.textContent.trim() : "log('no starter code');";

        host.innerHTML =
            '<div class="term-window">' +
            '<div class="term-titlebar">' +
            '<span class="term-dot r"></span><span class="term-dot y"></span><span class="term-dot g"></span>' +
            '<span class="term-title">' + name + ' — glyph-term — 80×24</span>' +
            '</div>' +
            '<div class="term-prompt">' +
            '<span class="term-seg dir">~/glyph/art</span><span class="term-caret-sep a" style="border-left-color:#2a6fb0"></span>' +
            '<span class="term-seg git">⎇ main</span><span class="term-caret-sep b"></span>' +
            '<span class="term-chevron">></span>' +
            '<span class="term-status" id="tp-status-' + bi + '"></span>' +
            '</div>' +
            '<div class="grid grid-cols-1 md:grid-cols-[1fr_auto]">' +
            '<textarea class="term-editor" spellcheck="false" aria-label="Editable JavaScript for this exercise"></textarea>' +
            '<div class="term-stage p-2"><canvas width="260" height="220"></canvas></div>' +
            '</div>' +
            '<div class="term-console" aria-live="polite"></div>' +
            '<div class="term-actions">' +
            '<button class="term-btn run">Run</button>' +
            '<button class="term-btn reset">Reset</button>' +
            '<span class="term-hint">⌘↩ / ctrl+enter runs</span>' +
            '</div>' +
            '</div>';

        var editor = host.querySelector('.term-editor');
        var canvas = host.querySelector('canvas');
        var ctx = canvas.getContext('2d');
        var consoleEl = host.querySelector('.term-console');
        var status = host.querySelector('.term-status');
        editor.value = starter;

        var liveAnims = [];
        function animeWrapped(opts) {
            var a = anime(opts);
            liveAnims.push(a);
            return a;
        }
        if (typeof anime !== 'undefined') {
            for (var k in anime) animeWrapped[k] = anime[k];
        }

        function print(msg, isErr) {
            var d = document.createElement('div');
            if (isErr) d.className = 'err';
            d.textContent = '» ' + msg;
            consoleEl.appendChild(d);
            consoleEl.scrollTop = consoleEl.scrollHeight;
        }
        function run() {
            liveAnims.forEach(function (a) { a.pause(); });
            liveAnims = [];
            consoleEl.innerHTML = '';
            ctx.setTransform(1, 0, 0, 1, 0, 0);
            ctx.clearRect(0, 0, canvas.width, canvas.height);
            var t0 = performance.now();
            try {
                var fn = new Function('canvas', 'ctx', 'log', 'lib', 'anime', editor.value);
                fn(canvas, ctx, function () {
                    print(Array.prototype.map.call(arguments, String).join(' '));
                }, lib, typeof anime !== 'undefined' ? animeWrapped : undefined);
                var ms = Math.max(1, Math.round(performance.now() - t0));
                status.textContent = 'OK ' + ms + 'ms';
                status.className = 'term-status ok';
            } catch (e) {
                print(e.message, true);
                status.textContent = 'ERR error';
                status.className = 'term-status err';
            }
        }
        host.querySelector('.term-btn.run').addEventListener('click', run);
        host.querySelector('.term-btn.reset').addEventListener('click', function () {
            editor.value = starter;
            run();
        });
        editor.addEventListener('keydown', function (ev) {
            if ((ev.metaKey || ev.ctrlKey) && ev.key === 'Enter') { ev.preventDefault(); run(); }
            if (ev.key === 'Tab') {
                ev.preventDefault();
                var s = editor.selectionStart;
                editor.value = editor.value.slice(0, s) + '  ' + editor.value.slice(editor.selectionEnd);
                editor.selectionStart = editor.selectionEnd = s + 2;
            }
        });

        // run the starter once, when the block first scrolls into view
        if ('IntersectionObserver' in window) {
            var ran = false;
            new IntersectionObserver(function (en, io) {
                if (en[0].isIntersecting && !ran) { ran = true; run(); io.disconnect(); }
            }, { threshold: 0.1 }).observe(host);
        } else { run(); }

        host.__run = run;      // test hook
    });

    window.__termplay = { count: blocks.length };
})();
