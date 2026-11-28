/* Live statics figure for the homepage (FIG.02): a king-post truss under an
   oscillating apex load, solved in real time by the method of joints.

   Physical model: span 4.0 m, rise 1.5 m, so the rafter angle has
   sin(th) = 0.6, cos(th) = 0.8. With the load W applied at the apex only:
     R_A = R_B = W/2                     (symmetry)
     F_rafter = -(W/2)/sin(th)          (compression)
     F_chord  = +(W/2)*cot(th)          (tension)
     F_post   = 0                       (zero-force member)
   anime.js draws the members in, then loops the load; arrow lengths and the
   readout track the solved forces. Pauses offscreen; static under
   prefers-reduced-motion or when anime.js is absent. */
(function () {
    var svg = document.getElementById('truss-fig');
    if (!svg) return;

    var INK = '#161b1e', ACCENT = '#c25132', HOT = '#c25132',
        MUTED = '#505b61', HAIR = '#c5cbcb', PAPER = '#fffefa';

    // Joints (SVG coords): A pin, B roller, D midspan, C apex
    var A = [52, 186], B = [268, 186], D = [160, 186], C = [160, 106];
    var SIN = 0.6, COS = 0.8;            // rafter angle from 4.0 m x 1.5 m
    var W0 = 3.5, WAMP = 1.5;            // kN: W(ph) = W0 + WAMP*sin(ph)

    function hatch(cx) {
        var s = '<line x1="' + (cx - 22) + '" y1="204" x2="' + (cx + 22) + '" y2="204" stroke="' + INK + '" stroke-width="1.5"/>';
        for (var i = -18; i <= 18; i += 9) {
            s += '<line x1="' + (cx + i) + '" y1="204" x2="' + (cx + i - 5) + '" y2="211" stroke="' + MUTED + '" stroke-width="1"/>';
        }
        return s;
    }
    function nodeSq(p) {
        return '<rect x="' + (p[0] - 3) + '" y="' + (p[1] - 3) + '" width="6" height="6" fill="' + PAPER + '" stroke="' + INK + '" stroke-width="1.5"/>';
    }

    svg.innerHTML =
        // --- members (line-drawn in) ---
        '<g id="tr-members" stroke-linecap="butt" fill="none">' +
        '<line class="tr-m" x1="' + A[0] + '" y1="' + A[1] + '" x2="' + C[0] + '" y2="' + C[1] + '" stroke="' + INK + '" stroke-width="5"/>' +
        '<line class="tr-m" x1="' + B[0] + '" y1="' + B[1] + '" x2="' + C[0] + '" y2="' + C[1] + '" stroke="' + INK + '" stroke-width="5"/>' +
        '<line class="tr-m" x1="' + A[0] + '" y1="' + A[1] + '" x2="' + D[0] + '" y2="' + D[1] + '" stroke="' + ACCENT + '" stroke-width="3.5"/>' +
        '<line class="tr-m" x1="' + D[0] + '" y1="' + D[1] + '" x2="' + B[0] + '" y2="' + B[1] + '" stroke="' + ACCENT + '" stroke-width="3.5"/>' +
        '</g>' +
        // --- everything else (fades in after the draw) ---
        '<g id="tr-static">' +
        '<line x1="' + C[0] + '" y1="' + C[1] + '" x2="' + D[0] + '" y2="' + D[1] + '" stroke="' + MUTED + '" stroke-width="2" stroke-dasharray="4 4"/>' +
        hatch(A[0]) + hatch(B[0]) +
        '<polygon points="' + A[0] + ',190 ' + (A[0] - 9) + ',203 ' + (A[0] + 9) + ',203" fill="' + PAPER + '" stroke="' + INK + '" stroke-width="1.5"/>' +
        '<polygon points="' + B[0] + ',190 ' + (B[0] - 9) + ',199 ' + (B[0] + 9) + ',199" fill="' + PAPER + '" stroke="' + INK + '" stroke-width="1.5"/>' +
        '<circle cx="' + (B[0] - 5) + '" cy="201.5" r="2.5" fill="none" stroke="' + INK + '" stroke-width="1.2"/>' +
        '<circle cx="' + (B[0] + 5) + '" cy="201.5" r="2.5" fill="none" stroke="' + INK + '" stroke-width="1.2"/>' +
        nodeSq(A) + nodeSq(B) + nodeSq(C) + nodeSq(D) +
        // load arrow (down onto apex); tail y1 driven by W
        '<line id="tr-load-line" x1="' + C[0] + '" y1="53" x2="' + C[0] + '" y2="91" stroke="' + HOT + '" stroke-width="2.5"/>' +
        '<polygon points="' + C[0] + ',100 ' + (C[0] - 4.5) + ',91 ' + (C[0] + 4.5) + ',91" fill="' + HOT + '"/>' +
        // reaction arrows (up into the supports); tail y2 driven by W/2
        '<polygon points="' + A[0] + ',215 ' + (A[0] - 4.5) + ',224 ' + (A[0] + 4.5) + ',224" fill="' + ACCENT + '"/>' +
        '<line id="tr-ra-line" x1="' + A[0] + '" y1="224" x2="' + A[0] + '" y2="238" stroke="' + ACCENT + '" stroke-width="2.5"/>' +
        '<polygon points="' + B[0] + ',215 ' + (B[0] - 4.5) + ',224 ' + (B[0] + 4.5) + ',224" fill="' + ACCENT + '"/>' +
        '<line id="tr-rb-line" x1="' + B[0] + '" y1="224" x2="' + B[0] + '" y2="238" stroke="' + ACCENT + '" stroke-width="2.5"/>' +
        // sparse labels
        '<g font-family="ui-monospace, Menlo, monospace" fill="' + MUTED + '" font-size="8">' +
        '<text x="' + (C[0] + 8) + '" y="62">W</text>' +
        '<text x="' + (A[0] - 26) + '" y="234">R_A</text>' +
        '<text x="' + (B[0] + 10) + '" y="234">R_B</text>' +
        '<text x="' + (A[0] - 14) + '" y="181">A</text>' +
        '<text x="' + (B[0] + 8) + '" y="181">B</text>' +
        '<text x="' + (C[0] - 16) + '" y="103">C</text>' +
        '</g>' +
        // readout panel (same voice as the FIG.01 arm HUD)
        '<g font-family="ui-monospace, Menlo, monospace" fill="' + INK + '">' +
        '<rect x="8" y="8" width="130" height="96" fill="' + PAPER + '" fill-opacity="0.88" stroke="' + INK + '" stroke-width="1"/>' +
        '<text x="14" y="22" font-size="9" font-weight="700" letter-spacing="0.5">King-post truss</text>' +
        '<text x="14" y="32" font-size="6.5" fill="' + MUTED + '">Method of joints</text>' +
        '<line x1="14" y1="37" x2="132" y2="37" stroke="' + HAIR + '" stroke-width="0.75"/>' +
        '<text x="14" y="49" font-size="8">W<tspan id="tr-w" x="76" fill="' + HOT + '" font-weight="700">3.50</tspan><tspan x="112" font-size="6.5" fill="' + MUTED + '">kN</tspan></text>' +
        '<text x="14" y="60" font-size="8">R<tspan baseline-shift="sub" font-size="6">A</tspan>=R<tspan baseline-shift="sub" font-size="6">B</tspan><tspan id="tr-r" x="76" font-weight="700">1.75</tspan><tspan x="112" font-size="6.5" fill="' + MUTED + '">kN</tspan></text>' +
        '<text x="14" y="71" font-size="8">Rafter<tspan id="tr-fr" x="76" font-weight="700">-2.92</tspan><tspan x="112" font-size="6.5" fill="' + MUTED + '">(C)</tspan></text>' +
        '<text x="14" y="82" font-size="8">Chord<tspan id="tr-fc" x="76" fill="' + ACCENT + '" font-weight="700">+2.33</tspan><tspan x="112" font-size="6.5" fill="' + MUTED + '">(T)</tspan></text>' +
        '<text x="14" y="93" font-size="8">Post<tspan x="76" font-weight="700">0.00</tspan><tspan x="98" font-size="5.5" fill="' + MUTED + '">zero force</tspan></text>' +
        '</g>' +
        '</g>';

    var loadLine = document.getElementById('tr-load-line'),
        raLine = document.getElementById('tr-ra-line'),
        rbLine = document.getElementById('tr-rb-line'),
        tW = document.getElementById('tr-w'),
        tR = document.getElementById('tr-r'),
        tFr = document.getElementById('tr-fr'),
        tFc = document.getElementById('tr-fc');

    function solve(ph) {
        var W = W0 + WAMP * Math.sin(ph), R = W / 2;
        return { W: W, R: R, fr: -R / SIN, fc: R * COS / SIN };
    }
    function apply(s) {
        loadLine.setAttribute('y1', (91 - (10 + s.W * 8)).toFixed(1));
        var tail = (224 + (4 + s.R * 8)).toFixed(1);
        raLine.setAttribute('y2', tail);
        rbLine.setAttribute('y2', tail);
        tW.textContent = s.W.toFixed(2);
        tR.textContent = s.R.toFixed(2);
        tFr.textContent = s.fr.toFixed(2);
        tFc.textContent = '+' + s.fc.toFixed(2);
    }

    var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduce || typeof anime === 'undefined') { apply(solve(0)); return; }

    // Hide for the intro, draw members in, fade the rest, then loop the load.
    var members = svg.querySelectorAll('.tr-m'),
        staticG = document.getElementById('tr-static');
    members.forEach(function (m) {
        var len = Math.hypot(m.x2.baseVal.value - m.x1.baseVal.value,
                             m.y2.baseVal.value - m.y1.baseVal.value);
        m.style.strokeDasharray = len;
        m.style.strokeDashoffset = len;
    });
    staticG.style.opacity = '0';
    apply(solve(0));

    var state = { ph: 0 }, loop = null, started = false;
    function start() {
        anime({
            targets: members, strokeDashoffset: 0,
            duration: 650, delay: anime.stagger(110), easing: 'easeOutQuart'
        });
        anime({
            targets: staticG, opacity: 1,
            duration: 500, delay: 550, easing: 'linear'
        });
        loop = anime({
            targets: state, ph: Math.PI * 2,
            duration: 7000, easing: 'linear', loop: true, delay: 900,
            update: function () { apply(solve(state.ph)); }
        });
    }
    new IntersectionObserver(function (entries) {
        entries.forEach(function (e) {
            if (e.isIntersecting && !started) { started = true; start(); }
            else if (loop) { e.isIntersecting ? loop.play() : loop.pause(); }
        });
    }, { threshold: 0.05 }).observe(svg);

    window.__truss = { solve: solve };   // test hook
})();
