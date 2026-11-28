/* Interactive inverse-kinematics simulator (Machine Design).
   Same stack as the homepage hero: three.js + a custom GLSL "ink metal"
   shader + anime.js. A planar 2-link arm; drag the target and it solves the
   joint angles analytically (law of cosines), showing the two IK solutions
   (elbow-up / elbow-down) discussed in the Ch.1 notes.

   Graceful degradation: no WebGL -> the HUD/controls still show; reduced
   motion -> no idle auto-demo (still fully draggable). */
import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js';

(function () {
    var canvas = document.getElementById('sim-gl');
    if (!canvas) return;

    // ---- Arm + scene constants ---------------------------------------------
    var L1 = 0.9, L2 = 0.7;           // link lengths (world units)
    var RMAX = L1 + L2, RMIN = Math.abs(L1 - L2);
    var D2R = Math.PI / 180, R2D = 180 / Math.PI;
    var INK = 0x232120, INK_SOFT = 0x3a3634, ORANGE = 0xd43f00, ORANGE_DEEP = 0xaa3000, CREAM = 0xf4f4f2;

    var renderer;
    try { renderer = new THREE.WebGLRenderer({ canvas: canvas, antialias: true, alpha: true }); }
    catch (e) { return; }
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));

    var scene = new THREE.Scene();
    var camera = new THREE.PerspectiveCamera(34, 16 / 9, 0.1, 40);
    camera.position.set(0, 0.1, 5.6);
    camera.lookAt(0, 0.1, 0);

    var hemi = new THREE.HemisphereLight(0xfff8ee, 0xd8cfc4, 0.95); scene.add(hemi);
    var key = new THREE.DirectionalLight(0xffffff, 1.35); key.position.set(1.6, 2.0, 2.2); scene.add(key);
    var kick = new THREE.PointLight(ORANGE, 0.4, 6); kick.position.set(-1.2, 0.6, 1.0); scene.add(kick);

    // ---- Ink-metal shader (shared look with the homepage arm) ---------------
    function inkMetal(baseHex, rimHex) {
        return new THREE.ShaderMaterial({
            uniforms: {
                uBase: { value: new THREE.Color(baseHex) },
                uRim: { value: new THREE.Color(rimHex) },
                uLightDir: { value: key.position.clone().normalize() }
            },
            vertexShader: [
                'varying vec3 vN; varying vec3 vV;',
                'void main(){',
                '  vec4 wp = modelMatrix * vec4(position,1.0);',
                '  vN = normalize(mat3(modelMatrix) * normal);',
                '  vV = normalize(cameraPosition - wp.xyz);',
                '  gl_Position = projectionMatrix * viewMatrix * wp;',
                '}'
            ].join('\n'),
            fragmentShader: [
                'uniform vec3 uBase; uniform vec3 uRim; uniform vec3 uLightDir;',
                'varying vec3 vN; varying vec3 vV;',
                'void main(){',
                '  vec3 N=normalize(vN); vec3 V=normalize(vV);',
                '  float dif=dot(N,normalize(uLightDir))*0.5+0.5;',
                '  vec3 col=uBase*mix(0.55,1.25,dif);',
                '  float fr=pow(1.0-max(dot(N,V),0.0),2.4);',
                '  col+=uRim*fr*0.5;',
                '  vec3 H=normalize(normalize(uLightDir)+V);',
                '  col+=vec3(0.9,0.85,0.8)*pow(max(dot(N,H),0.0),60.0)*0.35;',
                '  gl_FragColor=vec4(col,1.0);',
                '}'
            ].join('\n')
        });
    }
    var matBody = inkMetal(INK, CREAM);
    var matSoft = inkMetal(INK_SOFT, CREAM);
    var matHub = new THREE.MeshStandardMaterial({ color: ORANGE_DEEP, roughness: 0.35, metalness: 0.15, emissive: ORANGE, emissiveIntensity: 0.4 });
    var matEdge = new THREE.LineBasicMaterial({ color: 0x111010, transparent: true, opacity: 0.5 });
    var matRing = new THREE.LineBasicMaterial({ color: 0x8a807b, transparent: true, opacity: 0.7 });
    var matRingFaint = new THREE.LineDashedMaterial({ color: 0xa89e97, dashSize: 0.05, gapSize: 0.04, transparent: true, opacity: 0.6 });

    function body(geo, mat, noEdges) {
        var g = new THREE.Group();
        g.add(new THREE.Mesh(geo, mat || matBody));
        if (!noEdges) g.add(new THREE.LineSegments(new THREE.EdgesGeometry(geo, 24), matEdge));
        return g;
    }
    function circleXY(r, mat, dashed) {
        var pts = [];
        for (var i = 0; i <= 96; i++) { var t = i / 96 * Math.PI * 2; pts.push(new THREE.Vector3(r * Math.cos(t), r * Math.sin(t), 0)); }
        var line = new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), mat);
        if (dashed) line.computeLineDistances();
        line.frustumCulled = false;
        return line;
    }

    var root = new THREE.Group(); scene.add(root);

    // Workspace envelope: reachable annulus (max = solid, min = dashed).
    root.add(circleXY(RMAX, matRing));
    if (RMIN > 0.01) root.add(circleXY(RMIN, matRingFaint, true));

    // Base pedestal + shoulder hub.
    root.add(body(new THREE.CylinderGeometry(0.13, 0.16, 0.06, 40), matSoft, true).rotateX(Math.PI / 2));
    var hub0 = new THREE.Mesh(new THREE.TorusGeometry(0.1, 0.014, 10, 40), matHub); root.add(hub0);

    // Link 1 (rotates about Z by theta1), axis along +X.
    var seg1 = new THREE.Group(); root.add(seg1);
    seg1.add(body(new THREE.BoxGeometry(L1, 0.11, 0.09)).translateX(L1 / 2));
    var seg2 = new THREE.Group(); seg2.position.x = L1; seg1.add(seg2);   // elbow
    var hub1 = new THREE.Mesh(new THREE.TorusGeometry(0.075, 0.012, 10, 36), matHub); seg2.add(hub1);
    // Link 2 (rotates about Z by theta2), axis along +X.
    seg2.add(body(new THREE.BoxGeometry(L2, 0.085, 0.075)).translateX(L2 / 2));
    var tip = new THREE.Object3D(); tip.position.x = L2; seg2.add(tip);
    var hub2 = new THREE.Mesh(new THREE.TorusGeometry(0.055, 0.01, 10, 32), matHub); seg2.add(hub2.clone()); // wrist marker
    hub2.position.x = L2; seg2.add(hub2);

    // Target reticle (orange ring + crosshair) on z=0.
    var target = new THREE.Group();
    target.add(new THREE.Mesh(new THREE.TorusGeometry(0.07, 0.012, 8, 28), new THREE.MeshBasicMaterial({ color: ORANGE })));
    var cross = new THREE.LineSegments(
        new THREE.BufferGeometry().setFromPoints([
            new THREE.Vector3(-0.11, 0, 0), new THREE.Vector3(0.11, 0, 0),
            new THREE.Vector3(0, -0.11, 0), new THREE.Vector3(0, 0.11, 0)
        ]),
        new THREE.LineBasicMaterial({ color: ORANGE })
    );
    target.add(cross);
    root.add(target);

    // Dashed "gap" line drawn tip->target when the point is out of reach.
    var gapGeo = new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(), new THREE.Vector3()]);
    var gapLine = new THREE.Line(gapGeo, new THREE.LineDashedMaterial({ color: ORANGE_DEEP, dashSize: 0.04, gapSize: 0.03 }));
    gapLine.frustumCulled = false; gapLine.visible = false; root.add(gapLine);

    // ---- Inverse kinematics (2-link, analytic) ------------------------------
    var elbow = 1;   // +1 = elbow-down solution, -1 = elbow-up
    function solveIK(x, y) {
        var r = Math.hypot(x, y);
        var reach = 'REACHABLE', rc = r;
        if (r > RMAX) { rc = RMAX; reach = 'LIMIT'; }
        else if (r < RMIN) { rc = RMIN; reach = 'LIMIT'; }
        var cx = x, cy = y;
        if (reach === 'LIMIT') { var s = rc / (r || 1e-6); cx = x * s; cy = y * s; }
        var c2 = (cx * cx + cy * cy - L1 * L1 - L2 * L2) / (2 * L1 * L2);
        c2 = Math.max(-1, Math.min(1, c2));
        var th2 = elbow * Math.acos(c2);
        var th1 = Math.atan2(cy, cx) - Math.atan2(L2 * Math.sin(th2), L1 + L2 * Math.cos(th2));
        return { th1: th1, th2: th2, reach: reach, r: r };
    }

    // ---- State + smoothing ---------------------------------------------------
    var tgt = { x: RMAX * 0.55, y: RMAX * 0.45 };
    var cur = { th1: 0.5, th2: 0.6 };
    var hud = {
        t1: document.getElementById('ik-t1'), t2: document.getElementById('ik-t2'),
        tx: document.getElementById('ik-tx'), ty: document.getElementById('ik-ty'),
        reach: document.getElementById('ik-reach'), elbow: document.getElementById('ik-elbow')
    };
    function fmtDeg(rad) { var d = Math.round(rad * R2D); return (d < 0 ? '-' : '+') + ('00' + Math.abs(d)).slice(-3) + '°'; }
    function shortestApproach(curA, goalA) { return curA + Math.atan2(Math.sin(goalA - curA), Math.cos(goalA - curA)) * 0.25; }

    function step() {
        var sol = solveIK(tgt.x, tgt.y);
        cur.th1 = shortestApproach(cur.th1, sol.th1);
        cur.th2 = shortestApproach(cur.th2, sol.th2);
        seg1.rotation.z = cur.th1;
        seg2.rotation.z = cur.th2;
        target.position.set(tgt.x, tgt.y, 0.001);

        // out-of-reach gap indicator
        if (sol.reach === 'LIMIT') {
            var tw = new THREE.Vector3(); tip.getWorldPosition(tw);
            var ap = gapGeo.attributes.position;
            ap.setXYZ(0, tw.x, tw.y, 0); ap.setXYZ(1, tgt.x, tgt.y, 0); ap.needsUpdate = true;
            gapLine.computeLineDistances(); gapLine.visible = true;
        } else { gapLine.visible = false; }

        if (hud.t1) hud.t1.textContent = fmtDeg(cur.th1);
        if (hud.t2) hud.t2.textContent = fmtDeg(cur.th2);
        if (hud.tx) hud.tx.textContent = (tgt.x >= 0 ? '+' : '') + tgt.x.toFixed(2);
        if (hud.ty) hud.ty.textContent = (tgt.y >= 0 ? '+' : '') + tgt.y.toFixed(2);
        if (hud.reach) { hud.reach.textContent = sol.reach; hud.reach.style.color = sol.reach === 'LIMIT' ? '#ba1a1a' : '#c25132'; }
        if (hud.elbow) hud.elbow.textContent = elbow > 0 ? 'DOWN' : 'UP';
    }

    function frame() {
        var w = canvas.clientWidth || 800, h = canvas.clientHeight || 450;
        if (canvas.width !== Math.floor(w * renderer.getPixelRatio())) {
            renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix();
        }
        renderer.render(scene, camera);
    }

    // ---- Pointer interaction (raycast onto z=0 plane) -----------------------
    var ray = new THREE.Raycaster();
    var plane = new THREE.Plane(new THREE.Vector3(0, 0, 1), 0);
    var userActive = false, idleTimer = null;
    function toWorld(cx, cy) {
        var rect = canvas.getBoundingClientRect();
        var ndc = new THREE.Vector2(((cx - rect.left) / rect.width) * 2 - 1, -((cy - rect.top) / rect.height) * 2 + 1);
        ray.setFromCamera(ndc, camera);
        var hit = new THREE.Vector3();
        return ray.ray.intersectPlane(plane, hit) ? hit : null;
    }
    function setFromPointer(cx, cy) {
        var w = toWorld(cx, cy); if (!w) return;
        tgt.x = w.x; tgt.y = w.y;
        userActive = true;
        if (idleTimer) clearTimeout(idleTimer);
        idleTimer = setTimeout(function () { userActive = false; }, 3500);
    }
    var dragging = false;
    canvas.style.touchAction = 'none';
    canvas.addEventListener('pointerdown', function (e) { dragging = true; canvas.setPointerCapture(e.pointerId); setFromPointer(e.clientX, e.clientY); });
    canvas.addEventListener('pointermove', function (e) { if (dragging) setFromPointer(e.clientX, e.clientY); });
    window.addEventListener('pointerup', function () { dragging = false; });

    // Controls (buttons live in the page).
    var elbowBtn = document.getElementById('ik-toggle');
    if (elbowBtn) elbowBtn.addEventListener('click', function () { elbow = -elbow; });
    var resetBtn = document.getElementById('ik-reset');
    if (resetBtn) resetBtn.addEventListener('click', function () { tgt.x = RMAX * 0.55; tgt.y = RMAX * 0.45; userActive = true; if (idleTimer) clearTimeout(idleTimer); idleTimer = setTimeout(function () { userActive = false; }, 3500); });

    // Test hook.
    window.__ik = { setTarget: function (x, y) { tgt.x = x; tgt.y = y; userActive = true; }, state: function () { return { cur: cur, tgt: tgt, elbow: elbow }; } };

    // ---- Idle auto-demo (anime.js) + render loop ----------------------------
    var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    var idle = { t: 0 };
    if (typeof anime !== 'undefined' && !reduce) {
        anime({ targets: idle, t: Math.PI * 2, duration: 11000, easing: 'linear', loop: true });
        anime({ targets: matHub, emissiveIntensity: 0.85, duration: 1200, easing: 'easeInOutSine', direction: 'alternate', loop: true });
        anime({ targets: canvas.style, opacity: [0, 1], duration: 700, easing: 'easeOutQuad' });
    }

    var running = true;
    if ('IntersectionObserver' in window) {
        new IntersectionObserver(function (en) { running = en[0].isIntersecting; }, { threshold: 0.02 }).observe(canvas);
    }
    (function loop() {
        requestAnimationFrame(loop);
        if (!running) return;
        if (!userActive && typeof anime !== 'undefined' && !reduce) {
            // gentle Lissajous path through the reachable area
            var t = idle.t;
            tgt.x = RMAX * 0.72 * Math.sin(t * 1.0);
            tgt.y = RMAX * 0.5 * Math.sin(t * 1.7) + 0.35;
        }
        step();
        frame();
    })();
})();
