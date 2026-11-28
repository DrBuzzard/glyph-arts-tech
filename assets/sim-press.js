/* Die press simulation (sim-die-press.html), the machine of notes Ch.4.4.
   2D animated technical drawing, own physics:
     - slider-crank ram:  y = r cos(th) + sqrt(l^2 - r^2 sin^2(th))
     - punch force:       F = pi * d * t * tau          (shear area x strength)
     - flywheel:          I dw/dt = Tm - F*|dy/dth|      while the punch shears
     - governor motor:    Tm = clamp(kp*(w_set - w), 0, Tmax)
   The flywheel visibly slows at each punch and the motor pulls it back; the
   HUD tracks RPM, force, work per stroke, and the speed dip. The strip
   advances one feed pitch per stroke and keeps its punched holes.
   EXPLODE slider separates the parts patent-drawing style with numbered
   callouts while everything keeps moving. Reduced motion: static frame.
   Test hook: window.__press. */
(function () {
    var cv = document.getElementById('press-cv');
    if (!cv) return;
    var g = cv.getContext('2d');
    var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    var haveAnime = typeof anime !== 'undefined';

    var INK = '#161b1e', SOFT = '#505b61', HAIR = '#c5cbcb',
        ACCENT = '#c25132', HOT = '#c25132', PAPER = '#fffefa';

    // ---- Real physical parameters (SI) --------------------------------------
    var R = 0.055, L = 0.165;            // crank radius, pitman length (m)
    var HOLE_D = 0.025, TAU = 350e6;     // punch diameter (m), shear strength (Pa)
    var I_FW = 6.0;                      // flywheel inertia (kg m^2)
    var phys = { rpmSet: 170, tStock: 0.006 };
    var st = { th: Math.PI, om: phys.rpmSet * Math.PI / 30, t: 0 };   // t = explode
    var TMAX = 260, KP = 60;             // governor
    var stats = { F: 0, W: 0, dip: 0, wTop: 0, strokes: 0 };
    var omHist = [];

    // ---- Drawing layout (design units; world scaled to canvas) --------------
    // Crank center at origin; y grows DOWN (screen sense). Scale: 1 m = 900 u.
    var S = 900;
    var CY = -95;                        // crank center height in design units
    var RAM_W = 78, RAM_H = 66, PUNCH_W = 15, PUNCH_LEN = 40;
    var pinYbdc = (R + L) * S;           // pin at bottom dead center (from crank ctr)
    var STOCK_TOP = CY + pinYbdc + RAM_H + PUNCH_LEN - phys.tStock * S - 4;

    function ramPinY(th) { return (R * Math.cos(th) + Math.sqrt(L * L - R * R * Math.sin(th) * Math.sin(th))) * S; }
    function dydth(th) { return R * Math.abs(Math.sin(th) + (R / (2 * L)) * Math.sin(2 * th)); }   // meters/rad

    // strip + holes
    var holes = [], stripOff = 0, FEED = 46, punchedThisCycle = false;

    // exploded offsets per part [dx, dy] at t = 1
    var EXP = {
        frame:  [0, 0],
        fly:    [-245, 30],
        crank:  [185, -95],
        rod:    [185, 40],
        ram:    [-185, 45],
        die:    [130, 105],
        strip:  [-45, 85]
    };
    var CALL = [
        ['01', 'FLYWHEEL', 'fly'], ['02', 'CRANKSHAFT', 'crank'],
        ['03', 'PITMAN', 'rod'], ['04', 'RAM + PUNCH', 'ram'],
        ['05', 'STOCK_STRIP', 'strip'], ['06', 'DIE + BOLSTER', 'die'],
        ['07', 'C-FRAME', 'frame']
    ];
    function off(part) { return [EXP[part][0] * st.t, EXP[part][1] * st.t]; }

    // ---- HUD elements --------------------------------------------------------
    var hud = {
        rpm: document.getElementById('pr-rpm'), F: document.getElementById('pr-f'),
        W: document.getElementById('pr-w'), dip: document.getElementById('pr-dip'),
        spm: document.getElementById('pr-spm')
    };
    var spark = document.getElementById('pr-spark');

    // ---- Physics step --------------------------------------------------------
    function stepPhysics(dt) {
        var punching = false;
        // punch tip position relative to stock top (design units)
        var tip = CY + ramPinY(st.th) + RAM_H + PUNCH_LEN;
        var depth = tip - STOCK_TOP;
        var thick = phys.tStock * S;
        // BDC is th = 0; the ram descends while sin(th) < 0 (th in pi..2pi)
        if (depth > 0 && depth < thick + 2 && Math.sin(st.th) < 0) punching = true;

        var F = Math.PI * HOLE_D * phys.tStock * TAU;
        // shear force falls linearly as the slug lets go, so the punch work
        // integrates to (1/2) F t, the model in notes Ch.4.4
        var frac = punching ? Math.max(0, 1 - depth / thick) : 0;
        var Tload = F * frac * dydth(st.th);
        var Tm = Math.max(0, Math.min(TMAX, KP * (phys.rpmSet * Math.PI / 30 - st.om)));
        st.om += (Tm - Tload) / I_FW * dt;
        if (st.om < 0.5) st.om = 0.5;
        st.th += st.om * dt;

        // once per cycle: register the hole as the tip breaks through
        if (depth >= thick && !punchedThisCycle && punching) {
            punchedThisCycle = true;
            holes.push(-stripOff);
            stats.strokes++;
            stats.F = F;
            stats.W = 0.5 * F * phys.tStock;
            var w1 = stats.wTop || st.om;
            stats.dip = Math.max(0, (1 - st.om / w1) * 100);
            stats.wTop = 0;                      // start a fresh cycle max
        }
        if (st.th % (2 * Math.PI) < Math.PI && punchedThisCycle && depth < -8) {
            punchedThisCycle = false;
            stripOff += FEED;                    // feed on the upstroke
        }
        stats.wTop = Math.max(stats.wTop || 0, st.om);   // max speed since last punch

        omHist.push(st.om);
        if (omHist.length > 90) omHist.shift();
    }

    // ---- Drawing helpers -----------------------------------------------------
    var cw = 0, ch = 0, scale = 1, ox = 0, oy = 0;
    function P(x, y) { return [ox + x * scale, oy + y * scale]; }
    function rect(x, y, w, h, fill, stroke, lw) {
        var a = P(x, y);
        if (fill) { g.fillStyle = fill; g.fillRect(a[0], a[1], w * scale, h * scale); }
        if (stroke) { g.strokeStyle = stroke; g.lineWidth = lw || 1.6; g.strokeRect(a[0], a[1], w * scale, h * scale); }
    }
    function line(x1, y1, x2, y2, stroke, lw, dash) {
        var a = P(x1, y1), b = P(x2, y2);
        g.strokeStyle = stroke; g.lineWidth = lw || 1.6;
        g.setLineDash(dash || []);
        g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo(b[0], b[1]); g.stroke();
        g.setLineDash([]);
    }
    function circle(x, y, r, fill, stroke, lw) {
        var a = P(x, y);
        g.beginPath(); g.arc(a[0], a[1], r * scale, 0, 7);
        if (fill) { g.fillStyle = fill; g.fill(); }
        if (stroke) { g.strokeStyle = stroke; g.lineWidth = lw || 1.6; g.stroke(); }
    }

    function draw() {
        var W2 = cv.clientWidth || 800, H2 = cv.clientHeight || 450;
        var dpr = Math.min(window.devicePixelRatio || 1, 2);
        if (cv.width !== Math.floor(W2 * dpr)) { cv.width = W2 * dpr; cv.height = H2 * dpr; }
        g.setTransform(dpr, 0, 0, dpr, 0, 0);
        g.clearRect(0, 0, W2, H2);
        cw = W2; ch = H2;
        scale = Math.min(W2 / (860 + 340 * st.t), H2 / (560 + 260 * st.t));
        ox = W2 / 2; oy = H2 / 2 - (30 - 20 * st.t) * scale;

        var pinY = CY + ramPinY(st.th);
        var crankPin = [R * S * Math.sin(st.th), CY + R * S * Math.cos(st.th)];

        // 07 C-frame (stays put)
        var o = off('frame');
        g.lineWidth = 2;
        line(-130 + o[0], CY - 170 + o[1], -130 + o[0], 235 + o[1], INK, 3);
        line(-130 + o[0], CY - 170 + o[1], 95 + o[0], CY - 170 + o[1], INK, 3);
        line(95 + o[0], CY - 170 + o[1], 95 + o[0], CY - 58 + o[1], INK, 3);
        line(-130 + o[0], 235 + o[1], 190 + o[0], 235 + o[1], INK, 3);
        // ram guides
        line(-52 + o[0], CY + 120 + o[1], -52 + o[0], CY + 235 + o[1], SOFT, 2);
        line(52 + o[0], CY + 120 + o[1], 52 + o[0], CY + 235 + o[1], SOFT, 2);

        // 01 flywheel (concentric with crank, drawn behind)
        o = off('fly');
        circle(o[0], CY + o[1], 108, PAPER, INK, 3);
        circle(o[0], CY + o[1], 96, null, SOFT, 1.2);
        for (var k = 0; k < 6; k++) {
            var a = st.th + k * Math.PI / 3;
            line(o[0] + 18 * Math.sin(a), CY + o[1] + 18 * Math.cos(a),
                 o[0] + 100 * Math.sin(a), CY + o[1] + 100 * Math.cos(a), INK, 2.4);
        }
        circle(o[0], CY + o[1], 18, PAPER, INK, 2);

        // 02 crank disc + pin
        o = off('crank');
        circle(o[0], CY + o[1], 56, PAPER, INK, 2.2);
        circle(o[0], CY + o[1], 7, ACCENT, INK, 1.4);
        line(o[0], CY + o[1], crankPin[0] + o[0], crankPin[1] + o[1], INK, 6);
        circle(crankPin[0] + o[0], crankPin[1] + o[1], 8, HOT, INK, 1.6);

        // 03 pitman (connecting rod)
        o = off('rod');
        line(crankPin[0] + o[0], crankPin[1] + o[1], o[0], pinY + o[1], INK, 7);
        circle(crankPin[0] + o[0], crankPin[1] + o[1], 5, PAPER, INK, 1.4);
        circle(o[0], pinY + o[1], 5, PAPER, INK, 1.4);

        // 04 ram + punch
        o = off('ram');
        rect(-RAM_W / 2 + o[0], pinY + o[1], RAM_W, RAM_H, PAPER, INK, 2.2);
        circle(o[0], pinY + o[1] + 2, 7, HOT, INK, 1.6);
        rect(-PUNCH_W / 2 + o[0], pinY + RAM_H + o[1], PUNCH_W, PUNCH_LEN, INK, INK, 1);

        // 05 stock strip with punched holes
        o = off('strip');
        var thickU = phys.tStock * S;
        var y0 = STOCK_TOP + o[1];
        g.save();
        var clipA = P(-360 + o[0], y0 - 30), clipB = P(360 + o[0], y0 + thickU + 30);
        g.beginPath(); g.rect(clipA[0], clipA[1], clipB[0] - clipA[0], clipB[1] - clipA[1]); g.clip();
        rect(-360 + o[0], y0, 720, thickU, '#e2ddd6', INK, 1.6);
        holes.forEach(function (hx) {
            var x = hx + stripOff + o[0];
            if (x > -365 && x < 365) rect(x - 11, y0 - 1, 22, thickU + 2, PAPER, null);
        });
        g.restore();
        line(-360 + o[0], y0, 360 + o[0], y0, INK, 1.6);
        line(-360 + o[0], y0 + thickU, 360 + o[0], y0 + thickU, INK, 1.6);

        // 06 die + bolster
        o = off('die');
        var dieY = STOCK_TOP + thickU + 2;
        rect(-95 + o[0], dieY + o[1], 78, 34, PAPER, INK, 2);
        rect(17 + o[0], dieY + o[1], 78, 34, PAPER, INK, 2);
        rect(-130 + o[0], dieY + 34 + o[1], 260, 26, '#e8e4de', INK, 2);

        // callouts when exploded
        if (st.t > 0.25) {
            g.font = '700 11px ui-monospace, Menlo, monospace';
            CALL.forEach(function (c, i) {
                var eo = EXP[c[2]], side = eo[0] >= 0 ? 1 : -1;
                var ax = eo[0] * st.t + (c[2] === 'fly' ? -60 : c[2] === 'frame' ? -130 : 0),
                    ay = (c[2] === 'frame' ? 235 : c[2] === 'die' ? STOCK_TOP + 40 : c[2] === 'strip' ? STOCK_TOP : c[2] === 'ram' ? CY + pinYbdc : CY) + eo[1] * st.t;
                var bx = ax + side * 85, by = ay - 24;
                line(ax, ay, bx, by, SOFT, 1, [4, 4]);
                var b = P(bx, by);
                g.fillStyle = PAPER; g.fillRect(b[0] - 13, b[1] - 22, 26, 20);
                g.strokeStyle = INK; g.lineWidth = 1.5; g.strokeRect(b[0] - 13, b[1] - 22, 26, 20);
                g.fillStyle = INK; g.textAlign = 'center';
                g.fillText(c[0], b[0], b[1] - 8);
                g.textAlign = side > 0 ? 'left' : 'right';
                g.fillStyle = SOFT; g.font = '10px ui-monospace, Menlo, monospace';
                g.fillText(c[1], b[0] + side * 18, b[1] - 8);
                g.font = '700 11px ui-monospace, Menlo, monospace';
            });
            g.textAlign = 'left';
        }

        // HUD text + sparkline
        if (hud.rpm) {
            hud.rpm.textContent = Math.round(st.om * 30 / Math.PI);
            hud.F.textContent = (stats.F / 1000).toFixed(0) + ' kN (' + (stats.F / 8896).toFixed(1) + ' tons)';
            hud.W.textContent = stats.W.toFixed(0) + ' J';
            hud.dip.textContent = stats.dip.toFixed(1) + '%';
            hud.spm.textContent = Math.round(st.om * 30 / Math.PI);
        }
        if (spark && omHist.length > 1) {
            var mx = Math.max.apply(null, omHist), mn = Math.min.apply(null, omHist);
            var span = Math.max(mx - mn, 1e-3), d = '';
            for (var s2 = 0; s2 < omHist.length; s2++) {
                d += (s2 ? 'L' : 'M') + (s2 * 1.3).toFixed(1) + ' ' + (12 - (omHist[s2] - mn) / span * 10).toFixed(1);
            }
            spark.setAttribute('d', d);
        }
    }

    // ---- Controls ------------------------------------------------------------
    var rpmSlider = document.getElementById('pr-rpm-s'),
        tSlider = document.getElementById('pr-t-s'),
        exSlider = document.getElementById('pr-ex-s');
    if (rpmSlider) rpmSlider.addEventListener('input', function () {
        phys.rpmSet = +rpmSlider.value;
        document.getElementById('pr-rpm-out').textContent = rpmSlider.value;
    });
    if (tSlider) tSlider.addEventListener('input', function () {
        phys.tStock = tSlider.value / 1000;
        stats.wTop = 0;
        document.getElementById('pr-t-out').textContent = tSlider.value;
        STOCK_TOP = CY + pinYbdc + RAM_H + PUNCH_LEN - phys.tStock * S - 4;
    });
    function setExplode(v, animate) {
        if (haveAnime) anime.remove(st);
        if (animate && haveAnime && !reduce) {
            anime({ targets: st, t: v, duration: 1400, easing: 'easeInOutQuart',
                    update: function () { exSlider.value = Math.round(st.t * 100); } });
        } else { st.t = v; exSlider.value = Math.round(v * 100); }
    }
    if (exSlider) exSlider.addEventListener('input', function () {
        if (haveAnime) anime.remove(st);
        st.t = exSlider.value / 100;
    });
    var exBtn = document.getElementById('pr-ex-btn');
    if (exBtn) exBtn.addEventListener('click', function () { setExplode(st.t > 0.5 ? 0 : 1, true); });

    // ---- Loop ----------------------------------------------------------------
    var running = true;
    if ('IntersectionObserver' in window) {
        new IntersectionObserver(function (en) { running = en[0].isIntersecting; }, { threshold: 0.05 })
            .observe(cv);
    }
    if (reduce) { stepPhysics(0.001); draw(); }
    else {
        var last = performance.now();
        (function loop(now) {
            requestAnimationFrame(loop);
            if (!running) { last = now; return; }
            var dt = Math.min((now - last) / 1000, 0.05); last = now;
            var sub = 4;
            for (var i = 0; i < sub; i++) stepPhysics(dt / sub);
            draw();
        })(last);
    }

    window.__press = {
        state: function () { return { rpm: st.om * 30 / Math.PI, th: st.th, t: st.t, stats: stats, holes: holes.length }; },
        setExplode: setExplode,
        force: function () { return Math.PI * HOLE_D * phys.tStock * TAU; }
    };
})();
