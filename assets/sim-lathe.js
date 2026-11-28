/* Lathe thread-cutting simulation (sim-lathe.html), the machine of notes
   Ch.4.1. 2D animated technical drawing, real kinematics:
     w_screw / w_spindle = Ns / Nc = driver teeth / driven teeth
   The change gears turn at the true ratio, the lead screw hatch crawls at
   its true speed, and the carriage advances 1/Nc inch per spindle rev,
   leaving thread ticks at the true pitch. TPI buttons swap the gear set
   the way the South Bend change-gear chart does. EXPLODE separates the
   parts with numbered callouts while everything keeps moving.
   Reduced motion: static frame. Test hook: window.__lathe. */
(function () {
    var cv = document.getElementById('lathe-cv');
    if (!cv) return;
    var g = cv.getContext('2d');
    var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    var haveAnime = typeof anime !== 'undefined';

    var INK = '#161b1e', SOFT = '#505b61', HAIR = '#c5cbcb',
        ACCENT = '#c25132', HOT = '#c25132', PAPER = '#fffefa', METAL = '#e8e4de';

    // ---- Machine parameters --------------------------------------------------
    var NS = 8;                                  // lead screw TPI (South Bend)
    var GEARS = { 8: [32, 32], 12: [32, 48], 16: [24, 48], 24: [24, 72] };
    var PXIN = 56;                               // pixels per inch
    var st = { tpi: 12, rpm: 180, phi: 0, carX: 80, pass: 1, t: 0 };
    var WORK_L = -210, WORK_R = 80;              // carriage travel over the work
    var CUT_EDGE = 80;                           // rightmost threaded x this pass

    // exploded offsets at t = 1
    var EXP = {
        head: [-30, -165], gears: [-165, 55], chuck: [30, -135], work: [70, -80],
        tail: [150, -35], screw: [45, 115], car: [175, 30], bed: [0, 180]
    };
    var CALL = [
        ['01', 'HEADSTOCK', 'head'], ['02', 'CHANGE_GEARS', 'gears'],
        ['03', 'CHUCK', 'chuck'], ['04', 'WORKPIECE', 'work'],
        ['05', 'LEAD_SCREW', 'screw'], ['06', 'CARRIAGE + TOOL', 'car'],
        ['07', 'TAILSTOCK', 'tail'], ['08', 'BED', 'bed']
    ];
    function off(p) { return [EXP[p][0] * st.t, EXP[p][1] * st.t]; }

    var hud = {
        rpm: document.getElementById('la-rpm'), tpi: document.getElementById('la-tpi'),
        ratio: document.getElementById('la-ratio'), feed: document.getElementById('la-feed'),
        pass: document.getElementById('la-pass')
    };

    // ---- Drawing helpers -----------------------------------------------------
    var scale = 1, ox = 0, oy = 0;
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
    function gear(x, y, teeth, phi, label) {
        var r = 12 + teeth * 0.6;
        var a = P(x, y);
        g.beginPath(); g.arc(a[0], a[1], r * scale, 0, 7);
        g.fillStyle = PAPER; g.fill();
        g.strokeStyle = INK; g.lineWidth = 2; g.stroke();
        var n = Math.max(10, Math.round(teeth / 2));
        g.strokeStyle = SOFT; g.lineWidth = 1.2;
        for (var i = 0; i < n; i++) {
            var t2 = phi + i / n * Math.PI * 2;
            g.beginPath();
            g.moveTo(a[0] + Math.cos(t2) * (r - 5) * scale, a[1] + Math.sin(t2) * (r - 5) * scale);
            g.lineTo(a[0] + Math.cos(t2) * (r + 2) * scale, a[1] + Math.sin(t2) * (r + 2) * scale);
            g.stroke();
        }
        // one accent spoke so the speed is readable
        g.strokeStyle = HOT; g.lineWidth = 2.4;
        g.beginPath(); g.moveTo(a[0], a[1]);
        g.lineTo(a[0] + Math.cos(phi) * (r - 6) * scale, a[1] + Math.sin(phi) * (r - 6) * scale);
        g.stroke();
        g.beginPath(); g.arc(a[0], a[1], 4 * scale, 0, 7);
        g.fillStyle = INK; g.fill();
        if (label) {
            g.font = '10px ui-monospace, Menlo, monospace';
            g.fillStyle = SOFT; g.textAlign = 'center';
            g.fillText(label, a[0], a[1] + (r + 13) * scale);
            g.textAlign = 'left';
        }
        return r;
    }

    // ---- Step ---------------------------------------------------------------
    function step(dt) {
        var wsp = st.rpm * Math.PI / 30;             // spindle rad/s
        st.phi += wsp * dt;
        var feedPxPerSec = (st.rpm / 60) * (1 / st.tpi) * PXIN;
        st.carX -= feedPxPerSec * dt;                // thread toward the chuck
        if (st.carX <= WORK_L) {                     // pass done: rapid return
            st.carX = WORK_R; CUT_EDGE = WORK_R; st.pass++;
        }
        CUT_EDGE = Math.max(st.carX, WORK_L);
    }

    // ---- Draw ---------------------------------------------------------------
    function draw() {
        var W2 = cv.clientWidth || 800, H2 = cv.clientHeight || 450;
        var dpr = Math.min(window.devicePixelRatio || 1, 2);
        if (cv.width !== Math.floor(W2 * dpr)) { cv.width = W2 * dpr; cv.height = H2 * dpr; }
        g.setTransform(dpr, 0, 0, dpr, 0, 0);
        g.clearRect(0, 0, W2, H2);
        scale = Math.min(W2 / (880 + 360 * st.t), H2 / (480 + 300 * st.t));
        ox = W2 / 2 + 30 * scale; oy = H2 / 2 - 30 * scale;

        var teeth = GEARS[st.tpi];
        var ratio = NS / st.tpi;                     // = teeth[0]/teeth[1]
        var phiLS = st.phi * ratio;
        var CL = -40;                                // work centerline

        // 08 bed (two rails)
        var o = off('bed');
        rect(-420 + o[0], 42 + o[1], 700, 16, METAL, INK, 2);
        rect(-420 + o[0], 66 + o[1], 700, 10, METAL, INK, 2);
        rect(-390 + o[0], 76 + o[1], 60, 60, PAPER, INK, 2);
        rect(180 + o[0], 76 + o[1], 60, 60, PAPER, INK, 2);

        // 05 lead screw: crawling square-thread hatch
        o = off('screw');
        var ly = 108 + o[1];
        line(-420 + o[0], ly, 300 + o[0], ly, INK, 5);
        var lead = PXIN / NS;                        // px per lead-screw rev
        var shift = (phiLS / (2 * Math.PI)) * lead % lead;
        g.strokeStyle = PAPER; g.lineWidth = 1.4;
        for (var x = -420 + shift; x < 300; x += lead) {
            var a = P(x + o[0], ly - 2.5), b = P(x + 3 + o[0], ly + 2.5);
            g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo(b[0], b[1]); g.stroke();
        }

        // 01 headstock
        o = off('head');
        rect(-420 + o[0], -150 + o[1], 145, 190, PAPER, INK, 2.4);
        rect(-400 + o[0], -125 + o[1], 105, 60, METAL, INK, 1.6);
        line(-420 + o[0], CL + o[1], -275 + o[0], CL + o[1], SOFT, 1, [4, 4]);

        // 02 change gears (left of the headstock): driver -> idler -> driven
        o = off('gears');
        gear(-352 + o[0], CL - 62 + o[1], teeth[0], st.phi, teeth[0] + 'T DRIVER');
        gear(-310 + o[0], CL + 26 + o[1], 20, -st.phi * (12 + teeth[0] * 0.6) / (12 + 20 * 0.6), 'IDLER');
        gear(-352 + o[0], 108 + o[1], teeth[1], phiLS, teeth[1] + 'T DRIVEN');

        // 03 chuck
        o = off('chuck');
        rect(-275 + o[0], -92 + o[1], 46, 104, PAPER, INK, 2.4);
        [-78, -34, 4].forEach(function (jy) {
            rect(-262 + o[0], jy + o[1], 20, 12, INK, null);
        });
        // rotation tell: hatch that cycles with spindle phase
        var ph = (st.phi % (Math.PI / 2)) / (Math.PI / 2);
        line(-270 + o[0], -85 + ph * 20 + o[1], -234 + o[0], -75 + ph * 20 + o[1], HOT, 2);

        // 04 workpiece with cut threads
        o = off('work');
        var top = CL - 24 + o[1], bot = CL + 24 + o[1];
        rect(-229 + o[0], top, 318, 48, '#efece7', INK, 2);
        line(-229 + o[0], CL + o[1], 92 + o[0], CL + o[1], HAIR, 1, [6, 5]);
        // thread ticks from the cut edge to the right end of the work
        var pitch = PXIN / st.tpi;
        g.strokeStyle = ACCENT; g.lineWidth = 1.4;
        for (var tx = Math.max(CUT_EDGE, WORK_L); tx < WORK_R; tx += pitch) {
            var a2 = P(tx + o[0], top), b2 = P(tx + pitch * 0.45 + o[0], top + 7);
            g.beginPath(); g.moveTo(a2[0], a2[1]); g.lineTo(b2[0], b2[1]); g.stroke();
            var a3 = P(tx + pitch * 0.45 + o[0], bot - 7), b3 = P(tx + o[0], bot);
            g.beginPath(); g.moveTo(a3[0], a3[1]); g.lineTo(b3[0], b3[1]); g.stroke();
        }

        // 07 tailstock
        o = off('tail');
        rect(120 + o[0], -80 + o[1], 110, 122, PAPER, INK, 2.4);
        var c1 = P(120 + o[0], CL - 10 + o[1]), c2 = P(94 + o[0], CL + o[1]), c3 = P(120 + o[0], CL + 10 + o[1]);
        g.fillStyle = INK; g.beginPath();
        g.moveTo(c1[0], c1[1]); g.lineTo(c2[0], c2[1]); g.lineTo(c3[0], c3[1]); g.closePath(); g.fill();

        // 06 carriage + tool (rides the bed, driven by the lead screw)
        o = off('car');
        rect(st.carX - 48 + o[0], 30 + o[1], 96, 46, PAPER, INK, 2.4);
        rect(st.carX - 10 + o[0], 2 + o[1], 20, 30, INK, null);
        line(st.carX + o[0], 2 + o[1], st.carX + o[0], CL + 26 + off('work')[1], HOT, 3);
        rect(st.carX - 26 + o[0], 76 + o[1], 52, 14, METAL, INK, 1.6);

        // callouts when exploded
        if (st.t > 0.25) {
            g.font = '700 11px ui-monospace, Menlo, monospace';
            var anchors = {
                head: [-348, -60], gears: [-352, 20], chuck: [-252, -40], work: [-70, -40],
                screw: [90, 108], car: [st.carX, 53], tail: [175, -20], bed: [-300, 50]
            };
            CALL.forEach(function (c) {
                var eo = EXP[c[2]], an = anchors[c[2]];
                var ax = an[0] + eo[0] * st.t, ay = an[1] + eo[1] * st.t;
                var side = c[2] === 'gears' ? 1 : (an[0] + eo[0]) >= 0 ? 1 : -1;
                var bx = ax + side * 70, by = ay - 30;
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

        // HUD
        if (hud.rpm) {
            hud.rpm.textContent = st.rpm;
            hud.tpi.textContent = st.tpi + ' TPI';
            hud.ratio.textContent = teeth[0] + 'T / ' + teeth[1] + 'T = ' + NS + '/' + st.tpi;
            hud.feed.textContent = (1 / st.tpi).toFixed(4) + ' in/rev';
            hud.pass.textContent = st.pass;
        }
    }

    // ---- Controls ------------------------------------------------------------
    document.querySelectorAll('.la-tpi-btn').forEach(function (b) {
        b.addEventListener('click', function () {
            st.tpi = +b.dataset.tpi;
            st.carX = WORK_R; CUT_EDGE = WORK_R; st.pass = 1;
            document.querySelectorAll('.la-tpi-btn').forEach(function (o2) {
                var on = o2 === b;
                o2.className = on
                    ? 'la-tpi-btn bg-primary text-on-primary font-label-md text-label-md py-sm px-md uppercase border border-primary'
                    : 'la-tpi-btn border border-on-background font-label-md text-label-md py-sm px-md uppercase hover:bg-on-background hover:text-on-primary transition-colors';
            });
            if (reduce) draw();
        });
    });
    var rpmS = document.getElementById('la-rpm-s');
    if (rpmS) rpmS.addEventListener('input', function () {
        st.rpm = +rpmS.value;
        document.getElementById('la-rpm-out').textContent = rpmS.value;
    });
    var exS = document.getElementById('la-ex-s');
    function setExplode(v, animate) {
        if (haveAnime) anime.remove(st);
        if (animate && haveAnime && !reduce) {
            anime({ targets: st, t: v, duration: 1400, easing: 'easeInOutQuart',
                    update: function () { exS.value = Math.round(st.t * 100); } });
        } else { st.t = v; exS.value = Math.round(v * 100); if (reduce) draw(); }
    }
    if (exS) exS.addEventListener('input', function () {
        if (haveAnime) anime.remove(st);
        st.t = exS.value / 100;
        if (reduce) draw();
    });
    var exB = document.getElementById('la-ex-btn');
    if (exB) exB.addEventListener('click', function () { setExplode(st.t > 0.5 ? 0 : 1, true); });

    // ---- Loop ----------------------------------------------------------------
    var running = true;
    if ('IntersectionObserver' in window) {
        new IntersectionObserver(function (en) { running = en[0].isIntersecting; }, { threshold: 0.05 })
            .observe(cv);
    }
    if (reduce) { step(0.001); draw(); }
    else {
        var last = performance.now();
        (function loop(now) {
            requestAnimationFrame(loop);
            if (!running) { last = now; return; }
            var dt = Math.min((now - last) / 1000, 0.05); last = now;
            step(dt);
            draw();
        })(last);
    }

    window.__lathe = {
        state: function () { return { tpi: st.tpi, rpm: st.rpm, carX: st.carX, pass: st.pass, t: st.t, ratio: NS / st.tpi }; },
        setExplode: setExplode
    };
})();
