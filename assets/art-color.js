/* Color and Light interactive study (art-color-light.html).
   Plain canvas + DOM, animated with anime.js. All conversions are the real
   HSV->RGB math shown on the page; the sphere is per-pixel Lambert shading.
   Honors prefers-reduced-motion (no idle light orbit, no tween sweeps). */
(function () {
    var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    var haveAnime = typeof anime !== 'undefined';
    var doAnim = haveAnime && !reduce;

    // ---- Shared color math ---------------------------------------------------
    function hsv2rgb(h, s, v) {           // h deg, s/v 0..1 -> [0..255]x3
        h = ((h % 360) + 360) % 360;
        var c = v * s, x = c * (1 - Math.abs((h / 60) % 2 - 1)), m = v - c;
        var r = [c, x, 0], k = Math.floor(h / 60);
        var seq = [[c, x, 0], [x, c, 0], [0, c, x], [0, x, c], [x, 0, c], [c, 0, x]][k] || r;
        return seq.map(function (u) { return Math.round((u + m) * 255); });
    }
    function hex(rgb) {
        return '#' + rgb.map(function (v) { return ('0' + v.toString(16)).slice(-2).toUpperCase(); }).join('');
    }
    function pad3(n) { return ('00' + Math.round(n)).slice(-3); }

    // ---- FIG.01 hue wheel ----------------------------------------------------
    var wheel = document.getElementById('cw-wheel');
    if (!wheel) return;
    var wcx = wheel.getContext('2d');
    var W = 280, CX = 140, CY = 140, R_OUT = 128, R_IN = 84;
    var HARMS = {
        COMP:   { label: 'COMPLEMENT +180°', offs: [180] },
        ANALOG: { label: 'ANALOGOUS ±30°',   offs: [-30, 30] },
        TRIAD:  { label: 'TRIAD ±120°',      offs: [120, 240] },
        SPLIT:  { label: 'SPLIT-COMP ±150°', offs: [150, 210] }
    };
    var st = { h: 32, harm: 'COMP' };

    function drawWheel() {
        wcx.clearRect(0, 0, W, W);
        // hue ring
        for (var a = 0; a < 360; a += 2) {
            var rgb = hsv2rgb(a, 0.92, 0.95);
            wcx.beginPath();
            wcx.fillStyle = 'rgb(' + rgb.join(',') + ')';
            var a0 = (a - 90) * Math.PI / 180, a1 = (a + 2.2 - 90) * Math.PI / 180;
            wcx.arc(CX, CY, R_OUT, a0, a1);
            wcx.arc(CX, CY, R_IN, a1, a0, true);
            wcx.fill();
        }
        wcx.strokeStyle = '#161b1e'; wcx.lineWidth = 1.5;
        wcx.beginPath(); wcx.arc(CX, CY, R_OUT, 0, 7); wcx.stroke();
        wcx.beginPath(); wcx.arc(CX, CY, R_IN, 0, 7); wcx.stroke();
        // arms: selected hue (solid) + harmony hues (dashed)
        function arm(angle, dashed) {
            var t = (angle - 90) * Math.PI / 180;
            wcx.beginPath();
            wcx.setLineDash(dashed ? [5, 4] : []);
            wcx.strokeStyle = dashed ? '#505b61' : '#161b1e';
            wcx.lineWidth = dashed ? 1.5 : 2.5;
            wcx.moveTo(CX + (R_IN - 26) * Math.cos(t), CY + (R_IN - 26) * Math.sin(t));
            wcx.lineTo(CX + (R_OUT + 6) * Math.cos(t), CY + (R_OUT + 6) * Math.sin(t));
            wcx.stroke();
            wcx.setLineDash([]);
            var mx = CX + (R_IN + (R_OUT - R_IN) / 2) * Math.cos(t),
                my = CY + (R_IN + (R_OUT - R_IN) / 2) * Math.sin(t);
            wcx.beginPath();
            wcx.fillStyle = '#fffefa';
            wcx.strokeStyle = '#161b1e'; wcx.lineWidth = 2;
            wcx.rect(mx - 5, my - 5, 10, 10);
            wcx.fill(); wcx.stroke();
        }
        HARMS[st.harm].offs.forEach(function (o) { arm(st.h + o, true); });
        arm(st.h, false);
        // center swatch
        wcx.beginPath();
        wcx.fillStyle = hex(hsv2rgb(st.h, 0.92, 0.85));
        wcx.arc(CX, CY, 34, 0, 7);
        wcx.fill();
        wcx.strokeStyle = '#161b1e'; wcx.lineWidth = 1.5; wcx.stroke();
    }

    var elH = document.getElementById('cw-h'), elHarm = document.getElementById('cw-harm'),
        elHex = document.getElementById('cw-hex'), elSw = document.getElementById('cw-swatches');
    function updateWheelUI() {
        drawWheel();
        var hue = ((st.h % 360) + 360) % 360;
        elH.textContent = pad3(hue) + '°';
        elHarm.textContent = HARMS[st.harm].label;
        elHex.textContent = hex(hsv2rgb(hue, 0.92, 0.85));
        var hues = [hue].concat(HARMS[st.harm].offs.map(function (o) { return hue + o; }));
        elSw.innerHTML = hues.map(function (hh, i) {
            return '<div style="width:44px;height:44px;background:' + hex(hsv2rgb(hh, 0.92, 0.85)) +
                ';border:1px solid #161b1e' + (i === 0 ? ';outline:2px solid #c25132;outline-offset:1px' : '') + '"></div>';
        }).join('');
    }

    function setHue(target) {
        if (doAnim) {
            anime.remove(st);
            anime({ targets: st, h: target, duration: 550, easing: 'easeOutCubic', update: updateWheelUI, complete: updateWheelUI });
        } else { st.h = target; updateWheelUI(); }
    }
    function wheelPick(ev) {
        var r = wheel.getBoundingClientRect();
        var x = ev.clientX - r.left - CX, y = ev.clientY - r.top - CY;
        var ang = Math.atan2(y, x) * 180 / Math.PI + 90;
        ang = ((ang % 360) + 360) % 360;
        // tween the short way around
        var cur = ((st.h % 360) + 360) % 360;
        var d = ang - cur;
        if (d > 180) d -= 360;
        if (d < -180) d += 360;
        st.h = cur;
        setHue(cur + d);
    }
    wheel.addEventListener('pointerdown', wheelPick);
    document.querySelectorAll('.harm-btn').forEach(function (b) {
        b.addEventListener('click', function () {
            st.harm = b.dataset.harm;
            document.querySelectorAll('.harm-btn').forEach(function (o) {
                var on = o === b;
                o.className = (on
                    ? 'harm-btn bg-primary text-on-primary font-label-md text-label-md py-xs px-sm uppercase border border-primary'
                    : 'harm-btn border border-on-background font-label-md text-label-md py-xs px-sm uppercase hover:bg-on-background hover:text-on-primary transition-colors');
            });
            updateWheelUI();
        });
    });
    updateWheelUI();

    // ---- FIG.02 HSV sliders --------------------------------------------------
    var sH = document.getElementById('hsv-h'), sS = document.getElementById('hsv-s'), sV = document.getElementById('hsv-v');
    var oH = document.getElementById('hsv-h-out'), oS = document.getElementById('hsv-s-out'), oV = document.getElementById('hsv-v-out');
    var swatch = document.getElementById('hsv-swatch'), calc = document.getElementById('hsv-calc');
    function updateHSV() {
        var h = +sH.value, s = +sS.value, v = +sV.value;
        var rgb = hsv2rgb(h, s / 100, v / 100);
        oH.textContent = pad3(h) + '°';
        oS.textContent = pad3(s) + '%';
        oV.textContent = pad3(v) + '%';
        swatch.style.background = hex(rgb);
        calc.textContent = 'HSV(' + h + '°, ' + s + '%, ' + v + '%) → RGB(' + rgb.join(', ') + ') → ' + hex(rgb);
    }
    [sH, sS, sV].forEach(function (s) { s.addEventListener('input', updateHSV); });
    updateHSV();

    // ---- FIG.03 / FIG.04 mixing ----------------------------------------------
    // Canvas, not CSS blend modes: WebKit does not repaint mix-blend-mode
    // elements reliably when only their opacity changes. globalCompositeOperation
    // "lighter" is true additive light; "multiply" is the pigment model.
    function mixFig(canvasId, sliderIds, colors, op, bg) {
        var mc = document.getElementById(canvasId);
        if (!mc) return;
        var mcx = mc.getContext('2d');
        var sliders = sliderIds.map(function (id) { return document.getElementById(id); });
        function drawMix() {
            var w = mc.clientWidth || 480, h = mc.clientHeight || 224;
            var dpr = Math.min(window.devicePixelRatio || 1, 2);
            if (mc.width !== Math.floor(w * dpr)) { mc.width = w * dpr; mc.height = h * dpr; }
            mcx.setTransform(dpr, 0, 0, dpr, 0, 0);
            mcx.globalCompositeOperation = 'source-over';
            mcx.fillStyle = bg;
            mcx.fillRect(0, 0, w, h);
            mcx.globalCompositeOperation = op;
            var rad = h * 0.36;
            var centers = [[w * 0.42, h * 0.40], [w * 0.58, h * 0.40], [w * 0.50, h * 0.66]];
            centers.forEach(function (c, i) {
                var a = sliders[i].value / 100;
                mcx.fillStyle = 'rgba(' + colors[i].join(',') + ',' + a + ')';
                mcx.beginPath();
                mcx.arc(c[0], c[1], rad, 0, Math.PI * 2);
                mcx.fill();
            });
            mcx.globalCompositeOperation = 'source-over';
        }
        sliders.forEach(function (s) { s.addEventListener('input', drawMix); });
        window.addEventListener('resize', drawMix);
        drawMix();
        return drawMix;
    }
    var drawAdd = mixFig('mix-add', ['mixr-s', 'mixg-s', 'mixb-s'],
        [[255, 0, 0], [0, 255, 0], [0, 0, 255]], 'lighter', '#121212');
    var drawSub = mixFig('mix-sub', ['mixc-s', 'mixm-s', 'mixy-s'],
        [[0, 255, 255], [255, 0, 255], [255, 255, 0]], 'multiply', '#ffffff');

    // ---- FIG.05 Lambert sphere ----------------------------------------------
    var sc = document.getElementById('sphere-cv');
    var scx = sc.getContext('2d');
    var SW = 300, SR = 92, SCX = 150, SCY = 132;
    var KA = 0.15, KD = 0.85;
    var sph = { a: 35 };                  // light angle, degrees
    var sSlider = document.getElementById('sph-a'), sOut = document.getElementById('sph-a-out'),
        sCalc = document.getElementById('sph-calc');
    var img = scx.createImageData(SW, SW);

    function drawSphere() {
        var arad = sph.a * Math.PI / 180;
        // light dir: orbits in the image plane, tipped toward the viewer
        var lx = Math.cos(arad) * 0.78, ly = -Math.sin(arad) * 0.78, lz = 0.55;
        var ln = Math.hypot(lx, ly, lz); lx /= ln; ly /= ln; lz /= ln;
        var d = img.data;
        var hue = ((st.h % 360) + 360) % 360;
        var base = hsv2rgb(hue, 0.55, 1);
        for (var y = 0; y < SW; y++) {
            for (var x = 0; x < SW; x++) {
                var i = (y * SW + x) * 4;
                var dx = (x - SCX) / SR, dy = (y - SCY) / SR;
                var rr = dx * dx + dy * dy;
                if (rr > 1) { d[i + 3] = 0; continue; }
                var nz = Math.sqrt(1 - rr);
                var ndl = dx * lx + dy * ly + nz * lz;
                var I = KA + KD * Math.max(ndl, 0);
                // reflected light: faint bounce from below-opposite the key
                I += 0.10 * Math.max(-(dx * lx + dy * ly), 0) * (1 - nz * 0.5);
                I = Math.min(I, 1);
                d[i] = base[0] * I; d[i + 1] = base[1] * I; d[i + 2] = base[2] * I; d[i + 3] = 255;
            }
        }
        // putImageData replaces pixels (alpha included), so it goes first and
        // every vector overlay is drawn after it.
        scx.putImageData(img, 0, 0, 0, 0, SW, SW);
        // cast shadow: ellipse on the ground line, opposite the light x
        scx.beginPath();
        scx.fillStyle = 'rgba(27,27,27,0.18)';
        scx.ellipse(SCX - lx * 46, SCY + SR + 22, SR * 0.82, 15, 0, 0, 7);
        scx.fill();
        // ground line
        scx.strokeStyle = '#c5cbcb';
        scx.beginPath(); scx.moveTo(10, SCY + SR + 22); scx.lineTo(SW - 10, SCY + SR + 22); scx.stroke();
        // light marker: small sun at the light azimuth
        var mx = SCX + Math.cos(arad) * (SR + 34), my = SCY - Math.sin(arad) * (SR + 34);
        scx.strokeStyle = '#c25132'; scx.lineWidth = 2;
        scx.beginPath(); scx.arc(mx, my, 7, 0, 7); scx.stroke();
        for (var k = 0; k < 8; k++) {
            var t = k / 8 * Math.PI * 2;
            scx.beginPath();
            scx.moveTo(mx + Math.cos(t) * 10, my + Math.sin(t) * 10);
            scx.lineTo(mx + Math.cos(t) * 14, my + Math.sin(t) * 14);
            scx.stroke();
        }
        scx.lineWidth = 1;
        // labels: highlight + core shadow, in the mono voice
        scx.font = '10px ui-monospace, Menlo, monospace';
        scx.fillStyle = '#505b61';
        var hx = SCX + Math.cos(arad) * SR * 0.55, hy = SCY - Math.sin(arad) * SR * 0.55;
        scx.fillText('HIGHLIGHT', hx + (hx > SCX ? -68 : 8), hy - 6);
        var cx2 = SCX - Math.cos(arad) * SR * 0.8, cy2 = SCY + Math.sin(arad) * SR * 0.8;
        scx.fillText('CORE_SHADOW', cx2 + (cx2 > SCX ? -80 : 4), cy2 + 12);
        scx.fillText('CAST_SHADOW', SCX - lx * 46 - 36, SCY + SR + 40);
        // readout
        sOut.textContent = pad3(((sph.a % 360) + 360) % 360) + '°';
        var ndlC = lz;                    // at the sphere center, n = (0,0,1)
        sCalc.textContent = 'n·l at center: ' + ndlC.toFixed(2) + ' → I = ' + KA + ' + ' + KD + '(' + ndlC.toFixed(2) + ') = ' + (KA + KD * ndlC).toFixed(2);
    }
    drawSphere();

    var idle = null, userLit = false;
    sSlider.addEventListener('input', function () {
        userLit = true;
        if (idle) { idle.pause(); }
        sph.a = +sSlider.value;
        drawSphere();
    });
    // keep the sphere in the selected hue: redraw when the wheel changes
    wheel.addEventListener('pointerdown', function () { setTimeout(drawSphere, 600); });

    if (doAnim) {
        idle = anime({
            targets: sph, a: 395, duration: 26000, easing: 'linear', loop: true,
            update: function () {
                if (userLit) return;
                sSlider.value = ((Math.round(sph.a) % 360) + 360) % 360;
                drawSphere();
            }
        });
        if ('IntersectionObserver' in window) {
            new IntersectionObserver(function (en) {
                if (!idle || userLit) return;
                en[0].isIntersecting ? idle.play() : idle.pause();
            }, { threshold: 0.05 }).observe(sc);
        }
    }

    window.__color = { hsv2rgb: hsv2rgb, hex: hex, state: function () { return { h: st.h, harm: st.harm }; }, setHue: setHue };
})();
