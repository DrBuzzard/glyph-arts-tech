/* Perspective geometry study (art-perspective.html).
   A block "street" is projected onto a 2D canvas by our own matrix pipeline,
   the same rotation matrices as the robot-arm notes:
     p_c = Rx(-pitch) * Ry(-yaw) * (p - C),   u = f x_c/z_c,  v = f y_c/z_c
   Vanishing points are computed exactly as the math card states: the image of
   a direction, u_vp = f (Rd)_x/(Rd)_z. The HUD shows the live R matrix.
   anime.js tweens the camera between the 1/2/3-point presets; dragging the
   canvas turns the camera by hand. Redraws on demand (no rAF loop). */
(function () {
    var cv = document.getElementById('persp-cv');
    if (!cv) return;
    var cx2d = cv.getContext('2d');
    var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    var haveAnime = typeof anime !== 'undefined';
    var D2R = Math.PI / 180;

    var INK = '#161b1e', MUTED = 'rgba(80,91,97,0.55)', GRID = 'rgba(80,91,97,0.30)',
        ACCENT = '#c25132', ACCENT_SOFT = 'rgba(194,81,50,0.22)', HOT = '#c25132';

    // ---- Scene: a street of blocks (x across, y up, z into the distance) ----
    function box(x, z, w, d, h) {
        var x0 = x - w / 2, x1 = x + w / 2, z0 = z - d / 2, z1 = z + d / 2;
        var P = [
            [x0, 0, z0], [x1, 0, z0], [x1, 0, z1], [x0, 0, z1],
            [x0, h, z0], [x1, h, z0], [x1, h, z1], [x0, h, z1]
        ];
        // each edge: [i, j, axis]
        var E = [
            [0, 1, 'x'], [3, 2, 'x'], [4, 5, 'x'], [7, 6, 'x'],
            [0, 3, 'z'], [1, 2, 'z'], [4, 7, 'z'], [5, 6, 'z'],
            [0, 4, 'y'], [1, 5, 'y'], [2, 6, 'y'], [3, 7, 'y']
        ];
        return { P: P, E: E, top: 6, h: h };
    }
    var boxes = [
        box(-2.6, 3, 1.5, 1.7, 1.8), box(-2.6, 7, 1.5, 1.7, 2.6),
        box(-2.6, 11, 1.5, 1.7, 1.6), box(-2.6, 15, 1.5, 1.7, 3.0),
        box(2.6, 5, 1.5, 1.7, 2.2), box(2.6, 9, 1.5, 1.7, 3.8),
        box(2.6, 13, 1.5, 1.7, 1.8)
    ];

    // ---- Camera --------------------------------------------------------------
    var cam = { yaw: 32, pitch: 0, f: 640 };
    var C = [0, 1.6, -7];
    var NEAR = 0.15;
    var MODES = { 1: { yaw: 0, pitch: 0 }, 2: { yaw: 32, pitch: 0 }, 3: { yaw: 32, pitch: -16 } };
    var modeName = '2-POINT';

    function rmat() {                     // R = Rx(-pitch) * Ry(-yaw)
        var cy = Math.cos(-cam.yaw * D2R), sy = Math.sin(-cam.yaw * D2R);
        var cp = Math.cos(-cam.pitch * D2R), sp = Math.sin(-cam.pitch * D2R);
        // Ry(-yaw)
        var A = [cy, 0, sy, 0, 1, 0, -sy, 0, cy];
        // Rx(-pitch)
        var B = [1, 0, 0, 0, cp, -sp, 0, sp, cp];
        var M = new Array(9);
        for (var r = 0; r < 3; r++)
            for (var c = 0; c < 3; c++)
                M[r * 3 + c] = B[r * 3] * A[c] + B[r * 3 + 1] * A[3 + c] + B[r * 3 + 2] * A[6 + c];
        return M;
    }
    function xf(R, p) {
        var x = p[0] - C[0], y = p[1] - C[1], z = p[2] - C[2];
        return [R[0] * x + R[1] * y + R[2] * z,
                R[3] * x + R[4] * y + R[5] * z,
                R[6] * x + R[7] * y + R[8] * z];
    }

    var W = 0, H = 0, MIDX = 0, MIDY = 0;
    function proj(pc) { return [MIDX + cam.f * pc[0] / pc[2], MIDY - cam.f * pc[1] / pc[2]]; }
    function vpOf(R, d) {                 // vanishing point of a world direction
        var dc = [R[0] * d[0] + R[1] * d[1] + R[2] * d[2],
                  R[3] * d[0] + R[4] * d[1] + R[5] * d[2],
                  R[6] * d[0] + R[7] * d[1] + R[8] * d[2]];
        if (Math.abs(dc[2]) < 0.015) return null;      // parallel to the canvas
        return [MIDX + cam.f * dc[0] / dc[2], MIDY - cam.f * dc[1] / dc[2], dc[2]];
    }
    function seg(R, a, b) {               // clip at the near plane, then project
        var pa = xf(R, a), pb = xf(R, b);
        if (pa[2] < NEAR && pb[2] < NEAR) return null;
        if (pa[2] < NEAR || pb[2] < NEAR) {
            var t = (NEAR - pa[2]) / (pb[2] - pa[2]);
            var m = [pa[0] + (pb[0] - pa[0]) * t, pa[1] + (pb[1] - pa[1]) * t, NEAR];
            if (pa[2] < NEAR) pa = m; else pb = m;
        }
        return [proj(pa), proj(pb)];
    }
    function line(s, style, width, dash) {
        if (!s) return;
        cx2d.strokeStyle = style;
        cx2d.lineWidth = width;
        cx2d.setLineDash(dash || []);
        cx2d.beginPath();
        cx2d.moveTo(s[0][0], s[0][1]);
        cx2d.lineTo(s[1][0], s[1][1]);
        cx2d.stroke();
        cx2d.setLineDash([]);
    }

    // ---- HUD -----------------------------------------------------------------
    var hud = {
        mode: document.getElementById('pp-mode'), yaw: document.getElementById('pp-yaw'),
        pitch: document.getElementById('pp-pitch'), f: document.getElementById('pp-f'),
        r: [document.getElementById('pp-r1'), document.getElementById('pp-r2'), document.getElementById('pp-r3')],
        vpx: document.getElementById('pp-vpx'), vpy: document.getElementById('pp-vpy'), vpz: document.getElementById('pp-vpz')
    };
    function fdeg(v) { var n = Math.round(v); return (n < 0 ? '-' : '+') + ('00' + Math.abs(n)).slice(-3) + '°'; }
    function fm(v) { return (v < 0 ? '-' : '+') + Math.abs(v).toFixed(2); }
    function fvp(vp) {
        if (!vp) return 'AT INFINITY';
        var dx = Math.round(vp[0] - MIDX), dy = Math.round(MIDY - vp[1]);
        if (Math.abs(dx) > 99999 || Math.abs(dy) > 99999) return 'AT INFINITY';
        return '(' + (dx < 0 ? '' : '+') + dx + ', ' + (dy < 0 ? '' : '+') + dy + ')';
    }

    // ---- Draw ----------------------------------------------------------------
    function draw() {
        var cw = cv.clientWidth || 800, ch = cv.clientHeight || 450;
        var dpr = Math.min(window.devicePixelRatio || 1, 2);
        if (cv.width !== Math.floor(cw * dpr)) { cv.width = cw * dpr; cv.height = ch * dpr; }
        cx2d.setTransform(dpr, 0, 0, dpr, 0, 0);
        cx2d.clearRect(0, 0, cw, ch);
        W = cw; H = ch; MIDX = cw / 2; MIDY = ch / 2;

        var R = rmat();
        var vpX = vpOf(R, [1, 0, 0]), vpY = vpOf(R, [0, 1, 0]), vpZ = vpOf(R, [0, 0, 1]);

        // horizon: the line through the horizontal-direction VPs
        var horPts = [vpX, vpZ].filter(Boolean);
        if (horPts.length === 2) {
            var dx = horPts[1][0] - horPts[0][0], dy = horPts[1][1] - horPts[0][1];
            var L = Math.hypot(dx, dy) || 1; dx /= L; dy /= L;
            line([[horPts[0][0] - dx * 6000, horPts[0][1] - dy * 6000],
                  [horPts[0][0] + dx * 6000, horPts[0][1] + dy * 6000]], ACCENT, 1, [8, 6]);
        } else if (horPts.length === 1) {
            line([[0, horPts[0][1]], [cw, horPts[0][1]]], ACCENT, 1, [8, 6]);
        }

        // ground grid
        for (var gx = -4; gx <= 4; gx++) line(seg(R, [gx, 0, 0.5], [gx, 0, 24]), GRID, 1);
        for (var gz = 1; gz <= 24; gz += 2) line(seg(R, [-4, 0, gz], [4, 0, gz]), GRID, 1);

        // construction rays: from the top-front corners of two boxes to each VP
        [[vpX, 'x'], [vpZ, 'z'], [vpY, 'y']].forEach(function (pair) {
            var vp = pair[0];
            if (!vp) return;
            [boxes[1], boxes[5]].forEach(function (b) {
                var pc = xf(R, b.P[4]);
                if (pc[2] < NEAR) return;
                var p2 = proj(pc);
                line([[vp[0], vp[1]], p2], ACCENT_SOFT, 1, [4, 5]);
            });
        });

        // blocks
        boxes.forEach(function (b) {
            b.E.forEach(function (e) {
                line(seg(R, b.P[e[0]], b.P[e[1]]), INK, 1.7);
            });
        });

        // VP markers
        [[vpX, 'VP_X'], [vpZ, 'VP_Z'], [vpY, 'VP_Y']].forEach(function (pair) {
            var vp = pair[0];
            if (!vp) return;
            if (vp[0] < -60 || vp[0] > cw + 60 || vp[1] < -60 || vp[1] > ch + 60) return;
            cx2d.fillStyle = '#fffefa';
            cx2d.strokeStyle = HOT;
            cx2d.lineWidth = 2;
            cx2d.fillRect(vp[0] - 5, vp[1] - 5, 10, 10);
            cx2d.strokeRect(vp[0] - 5, vp[1] - 5, 10, 10);
            cx2d.font = '700 10px ui-monospace, Menlo, monospace';
            cx2d.fillStyle = ACCENT;
            cx2d.fillText(pair[1], vp[0] + 9, vp[1] - 8);
        });

        // HUD
        hud.mode.textContent = modeName;
        hud.yaw.textContent = fdeg(cam.yaw);
        hud.pitch.textContent = fdeg(cam.pitch);
        hud.f.textContent = ('0000' + Math.round(cam.f)).slice(-4);
        for (var r = 0; r < 3; r++) {
            hud.r[r].textContent = '[ ' + fm(R[r * 3]) + '  ' + fm(R[r * 3 + 1]) + '  ' + fm(R[r * 3 + 2]) + ' ]';
        }
        hud.vpx.textContent = fvp(vpX);
        hud.vpy.textContent = fvp(vpY);
        hud.vpz.textContent = fvp(vpZ);
    }

    // ---- Interaction ---------------------------------------------------------
    function setMode(m) {
        modeName = m + '-POINT';
        var goal = MODES[m];
        document.querySelectorAll('.pp-btn').forEach(function (b) {
            var on = b.dataset.mode === String(m);
            b.className = on
                ? 'pp-btn bg-primary text-on-primary font-label-md text-label-md py-sm px-md uppercase border border-primary'
                : 'pp-btn border border-on-background font-label-md text-label-md py-sm px-md uppercase hover:bg-on-background hover:text-on-primary transition-colors';
        });
        if (haveAnime && !reduce) {
            anime.remove(cam);
            anime({ targets: cam, yaw: goal.yaw, pitch: goal.pitch, duration: 1100, easing: 'easeInOutQuart', update: draw, complete: draw });
        } else {
            cam.yaw = goal.yaw; cam.pitch = goal.pitch; draw();
        }
    }
    document.querySelectorAll('.pp-btn').forEach(function (b) {
        b.addEventListener('click', function () { setMode(+b.dataset.mode); });
    });
    document.getElementById('pp-focal').addEventListener('input', function (ev) {
        cam.f = +ev.target.value;
        draw();
    });

    var dragging = false, px = 0, py = 0;
    cv.addEventListener('pointerdown', function (ev) {
        dragging = true; px = ev.clientX; py = ev.clientY;
        if (haveAnime) anime.remove(cam);
        cv.setPointerCapture(ev.pointerId);
        cv.style.cursor = 'grabbing';
    });
    cv.addEventListener('pointermove', function (ev) {
        if (!dragging) return;
        cam.yaw += (ev.clientX - px) * 0.22;
        cam.pitch = Math.max(-32, Math.min(32, cam.pitch + (ev.clientY - py) * 0.18));
        px = ev.clientX; py = ev.clientY;
        modeName = 'CUSTOM';
        draw();
    });
    cv.addEventListener('pointerup', function () { dragging = false; cv.style.cursor = 'grab'; });

    window.addEventListener('resize', draw);
    draw();
    // Opening move: sweep from 1-point to 2-point so the convergence is seen.
    if (haveAnime && !reduce) {
        cam.yaw = 0; cam.pitch = 0;
        anime({ targets: cam, yaw: 32, duration: 2200, delay: 500, easing: 'easeInOutQuad', update: draw, complete: draw });
    }

    window.__persp = {
        cam: cam,
        setMode: setMode,
        vp: function (d) { var R = rmat(); return vpOf(R, d); },
        draw: draw
    };
})();

/* FIG // DRAFTING_VS_SEEING (same page): a small machine frame that morphs
   between a close camera (perspective) and a far camera with a long lens
   (the orthographic limit CAD drawings use). One slider drives the dolly:
   D runs 4 -> 80 while f = 260*D/4 keeps the image size constant, so the
   only visible change is the convergence dying out. The two orange edges are
   parallel on the part; the readout prints the ratio of their projected
   lengths (1.00 = parallel on paper = CAD). */
(function () {
    var oc = document.getElementById('ortho-cv');
    if (!oc) return;
    var octx = oc.getContext('2d');
    var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    var haveAnime = typeof anime !== 'undefined';

    var YAW = 45 * Math.PI / 180, PIT = 35.264 * Math.PI / 180;   // isometric pose
    var cy2 = Math.cos(YAW), sy2 = Math.sin(YAW), cp2 = Math.cos(PIT), sp2 = Math.sin(PIT);

    // a small mill-like frame: base slab, column, cross arm, head block
    function mkbox(x0, y0, z0, w, h, d) {
        var P = [], E = [[0,1],[2,3],[4,5],[6,7],[0,2],[1,3],[4,6],[5,7],[0,4],[1,5],[2,6],[3,7]];
        for (var i = 0; i < 8; i++) {
            P.push([x0 + (i & 1 ? w : -w) / 2, y0 + (i & 2 ? h : 0), z0 + (i & 4 ? d : -d) / 2]);
        }
        return { P: P, E: E };
    }
    var parts = [
        mkbox(0, 0, 0, 2.3, 0.35, 1.5),
        mkbox(-0.75, 0.35, 0, 0.55, 1.5, 0.6),
        mkbox(0.05, 1.85, 0, 2.1, 0.35, 0.55),
        mkbox(0.85, 1.15, 0, 0.5, 0.7, 0.5)
    ];
    // the two compared edges: front-bottom and back-top x-edges of the base
    // slab. They are parallel on the part; perspective shortens the far one.
    var probeA = [parts[0].P[4], parts[0].P[5]];   // near-ish bottom x-edge
    var probeB = [parts[0].P[2], parts[0].P[3]];   // opposite bottom x-edge

    var st = { v: 0 };   // 0 = close camera, 1 = orthographic limit
    var YMID = 0.95;     // vertical center of the model

    function project(p, D, f, w, h) {
        var x = p[0], y = p[1] - YMID, z = p[2];
        var x1 = x * cy2 + z * sy2, z1 = -x * sy2 + z * cy2;
        var y2 = y * cp2 - z1 * sp2, z2 = y * sp2 + z1 * cp2;
        var zc = z2 + D;
        return [w / 2 + f * x1 / zc, h * 0.52 - f * y2 / zc];
    }
    function edgeLen(e, D, f, w, h) {
        var a = project(e[0], D, f, w, h), b = project(e[1], D, f, w, h);
        return Math.hypot(b[0] - a[0], b[1] - a[1]);
    }

    function draw() {
        var w = oc.clientWidth || 800, h = oc.clientHeight || 288;
        var dpr = Math.min(window.devicePixelRatio || 1, 2);
        if (oc.width !== Math.floor(w * dpr)) { oc.width = w * dpr; oc.height = h * dpr; }
        octx.setTransform(dpr, 0, 0, dpr, 0, 0);
        octx.clearRect(0, 0, w, h);

        var D = 2.7 + st.v * 77.3;
        var f = 105 * D / 2.7 * (h / 288 + 0.55);   // scale with panel height
        octx.strokeStyle = '#161b1e';
        octx.lineWidth = 1.7;
        parts.forEach(function (b) {
            b.E.forEach(function (e) {
                var a = project(b.P[e[0]], D, f, w, h), c = project(b.P[e[1]], D, f, w, h);
                octx.beginPath(); octx.moveTo(a[0], a[1]); octx.lineTo(c[0], c[1]); octx.stroke();
            });
        });
        // the two compared parallel edges, in the accent color
        octx.strokeStyle = '#c25132';
        octx.lineWidth = 3;
        [probeA, probeB].forEach(function (e) {
            var a = project(e[0], D, f, w, h), c = project(e[1], D, f, w, h);
            octx.beginPath(); octx.moveTo(a[0], a[1]); octx.lineTo(c[0], c[1]); octx.stroke();
        });
        // readout
        var ratio = edgeLen(probeB, D, f, w, h) / edgeLen(probeA, D, f, w, h);
        var mode = Math.abs(ratio - 1) < 0.005 ? 'PARALLEL / CAD' : 'PERSPECTIVE';
        octx.font = '11px ui-monospace, Menlo, monospace';
        octx.fillStyle = '#fffefa';
        var label = 'D ' + D.toFixed(1) + '  f ' + Math.round(f) + '  EDGE_RATIO ' + ratio.toFixed(3) + '  ' + mode;
        var tw = octx.measureText(label).width;
        octx.fillRect(10, h - 30, tw + 14, 20);
        octx.strokeStyle = '#161b1e'; octx.lineWidth = 1;
        octx.strokeRect(10, h - 30, tw + 14, 20);
        octx.fillStyle = ratio > 0.995 ? '#c25132' : '#161b1e';
        octx.fillText(label, 17, h - 16);
    }

    var slider = document.getElementById('ortho-slider');
    function setV(v, animate) {
        if (haveAnime) anime.remove(st);
        if (animate && haveAnime && !reduce) {
            anime({
                targets: st, v: v, duration: 1600, easing: 'easeInOutQuart',
                update: function () { slider.value = Math.round(st.v * 100); draw(); }
            });
        } else { st.v = v; slider.value = Math.round(v * 100); draw(); }
    }
    slider.addEventListener('input', function () {
        if (haveAnime) anime.remove(st);
        st.v = slider.value / 100;
        draw();
    });
    document.querySelectorAll('.ortho-btn').forEach(function (b) {
        b.addEventListener('click', function () {
            document.querySelectorAll('.ortho-btn').forEach(function (o) {
                var on = o === b;
                o.className = on
                    ? 'ortho-btn bg-primary text-on-primary font-label-md text-label-md py-sm px-md uppercase border border-primary'
                    : 'ortho-btn border border-on-background font-label-md text-label-md py-sm px-md uppercase hover:bg-on-background hover:text-on-primary transition-colors';
            });
            setV(b.dataset.proj === 'ortho' ? 1 : 0, true);
        });
    });
    window.addEventListener('resize', draw);
    draw();

    window.__ortho = { state: function () { return { v: st.v }; }, set: setV, draw: draw };
})();
