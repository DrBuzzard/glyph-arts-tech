/* Interactive four-bar linkage (Machine Design).
   The canonical 1-DOF closed-loop mechanism from the Ch.1 notes: drive the
   crank and the coupler + rocker follow through loop closure. Same stack as the
   homepage arm — three.js + ink-metal GLSL shader + anime.js.

   Grashof crank-rocker: ground g=2.0, crank a=0.6 (shortest, fully rotates),
   coupler b=1.6, rocker c=1.2  ->  s+l = 2.6 <= p+q = 2.8.  A point on the
   coupler traces the classic coupler curve. Drag anywhere to turn the crank by
   hand; it auto-rotates when idle. Reduced motion -> no auto spin (still
   draggable). No WebGL -> HUD only. */
import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js';

(function () {
    var canvas = document.getElementById('fb-gl');
    if (!canvas) return;

    // Link geometry (world units).
    var A = 0.6, B = 1.6, C = 1.2, G = 2.0;      // crank, coupler, rocker, ground
    var O2 = new THREE.Vector2(-G / 2, 0), O4 = new THREE.Vector2(G / 2, 0);
    var PX = 0.5 * B, PY = 0.62;                  // coupler point offset (along, perp)
    var D2R = Math.PI / 180, R2D = 180 / Math.PI;
    var INK = 0x232120, INK_SOFT = 0x3a3634, ORANGE = 0xd43f00, ORANGE_DEEP = 0xaa3000, CREAM = 0xf4f4f2;

    var renderer;
    try { renderer = new THREE.WebGLRenderer({ canvas: canvas, antialias: true, alpha: true }); }
    catch (e) { return; }
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));

    var scene = new THREE.Scene();
    var camera = new THREE.PerspectiveCamera(34, 16 / 9, 0.1, 40);
    camera.position.set(0, 0.35, 6.6); camera.lookAt(0, 0.35, 0);

    scene.add(new THREE.HemisphereLight(0xfff8ee, 0xd8cfc4, 0.95));
    var key = new THREE.DirectionalLight(0xffffff, 1.35); key.position.set(1.6, 2.0, 2.4); scene.add(key);
    var kick = new THREE.PointLight(ORANGE, 0.4, 8); kick.position.set(-1.4, 0.8, 1.2); scene.add(kick);

    function inkMetal(baseHex, rimHex) {
        return new THREE.ShaderMaterial({
            uniforms: { uBase: { value: new THREE.Color(baseHex) }, uRim: { value: new THREE.Color(rimHex) }, uLightDir: { value: key.position.clone().normalize() } },
            vertexShader: ['varying vec3 vN; varying vec3 vV;',
                'void main(){ vec4 wp=modelMatrix*vec4(position,1.0); vN=normalize(mat3(modelMatrix)*normal); vV=normalize(cameraPosition-wp.xyz); gl_Position=projectionMatrix*viewMatrix*wp; }'].join('\n'),
            fragmentShader: ['uniform vec3 uBase; uniform vec3 uRim; uniform vec3 uLightDir; varying vec3 vN; varying vec3 vV;',
                'void main(){ vec3 N=normalize(vN),V=normalize(vV); float dif=dot(N,normalize(uLightDir))*0.5+0.5; vec3 col=uBase*mix(0.55,1.25,dif);',
                'float fr=pow(1.0-max(dot(N,V),0.0),2.4); col+=uRim*fr*0.5; vec3 H=normalize(normalize(uLightDir)+V); col+=vec3(0.9,0.85,0.8)*pow(max(dot(N,H),0.0),60.0)*0.35; gl_FragColor=vec4(col,1.0); }'].join('\n')
        });
    }
    var matBody = inkMetal(INK, CREAM), matSoft = inkMetal(INK_SOFT, CREAM);
    var matHub = new THREE.MeshStandardMaterial({ color: ORANGE_DEEP, roughness: 0.35, metalness: 0.15, emissive: ORANGE, emissiveIntensity: 0.4 });
    var matEdge = new THREE.LineBasicMaterial({ color: 0x111010, transparent: true, opacity: 0.5 });

    var root = new THREE.Group(); scene.add(root);

    // A stretchable link: unit box along +X (0..1), scaled to length each frame.
    function makeLink(w, thick) {
        var g = new THREE.Group();
        var geo = new THREE.BoxGeometry(1, w, thick); geo.translate(0.5, 0, 0);
        g.add(new THREE.Mesh(geo, matBody));
        g.add(new THREE.LineSegments(new THREE.EdgesGeometry(geo, 24), matEdge));
        root.add(g); return g;
    }
    function setLink(g, p1, p2) {
        var dx = p2.x - p1.x, dy = p2.y - p1.y, len = Math.hypot(dx, dy);
        g.position.set(p1.x, p1.y, 0); g.rotation.z = Math.atan2(dy, dx); g.scale.x = len;
    }
    var linkCrank = makeLink(0.11, 0.085);
    var linkCoupler = makeLink(0.10, 0.08);
    var linkRocker = makeLink(0.11, 0.085);
    var strutAP = makeLink(0.05, 0.05);      // coupler triangle struts to point P
    var strutBP = makeLink(0.05, 0.05);

    function hub(r) { var m = new THREE.Mesh(new THREE.TorusGeometry(r, r * 0.28, 8, 28), matHub); root.add(m); return m; }
    var hO2 = hub(0.09), hO4 = hub(0.09), hA = hub(0.07), hB = hub(0.07), hP = hub(0.055);
    hO2.position.set(O2.x, O2.y, 0); hO4.position.set(O4.x, O4.y, 0);

    // Fixed ground bases (little hatched wedges under O2 and O4).
    function groundBase(o) {
        var g = new THREE.Group();
        var tri = new THREE.Shape(); tri.moveTo(0, 0); tri.lineTo(-0.11, -0.16); tri.lineTo(0.11, -0.16); tri.lineTo(0, 0);
        g.add(new THREE.Mesh(new THREE.ShapeGeometry(tri), matSoft));
        var hatch = [];
        for (var i = -1; i <= 3; i++) { hatch.push(new THREE.Vector3(-0.11 + i * 0.055, -0.16, 0), new THREE.Vector3(-0.16 + i * 0.055, -0.22, 0)); }
        g.add(new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(hatch), matEdge));
        g.position.set(o.x, o.y, -0.01); root.add(g);
    }
    groundBase(O2); groundBase(O4);
    // Ground reference bar O2–O4 (dashed).
    var gbar = new THREE.Line(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(O2.x, O2.y, -0.02), new THREE.Vector3(O4.x, O4.y, -0.02)]),
        new THREE.LineDashedMaterial({ color: 0xa89e97, dashSize: 0.06, gapSize: 0.05 }));
    gbar.computeLineDistances(); root.add(gbar);

    // Coupler curve trace (the point P path).
    var TN = 240, traceGeo = new THREE.BufferGeometry();
    traceGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(TN * 3), 3));
    var traceLine = new THREE.Line(traceGeo, new THREE.LineBasicMaterial({ color: ORANGE_DEEP, transparent: true, opacity: 0.8 }));
    traceLine.frustumCulled = false; root.add(traceLine);
    var traceN = 0, traceSeen = 0;

    // ---- Loop-closure kinematics -------------------------------------------
    var lastB = new THREE.Vector2(O4.x, C);   // seed "upper" assembly branch
    function circleInt(c1, r1, c2, r2) {
        var dx = c2.x - c1.x, dy = c2.y - c1.y, d = Math.hypot(dx, dy);
        if (d < 1e-6) return null;
        var aa = (r1 * r1 - r2 * r2 + d * d) / (2 * d);
        var h2 = r1 * r1 - aa * aa; var h = Math.sqrt(Math.max(0, h2));
        var xm = c1.x + aa * dx / d, ym = c1.y + aa * dy / d;
        var ox = -dy / d * h, oy = dx / d * h;
        return [new THREE.Vector2(xm + ox, ym + oy), new THREE.Vector2(xm - ox, ym - oy)];
    }
    function solve(theta2) {
        var Ap = new THREE.Vector2(O2.x + A * Math.cos(theta2), O2.y + A * Math.sin(theta2));
        var sol = circleInt(Ap, B, O4, C);
        var Bp;
        if (!sol) Bp = lastB.clone();
        else Bp = (sol[0].distanceTo(lastB) <= sol[1].distanceTo(lastB)) ? sol[0] : sol[1];
        lastB.copy(Bp);
        // coupler point P (rigid on coupler AB)
        var ux = (Bp.x - Ap.x) / B, uy = (Bp.y - Ap.y) / B;      // unit A->B
        var Pp = new THREE.Vector2(Ap.x + PX * ux - PY * uy, Ap.y + PX * uy + PY * ux);
        // rocker angle + transmission angle at B
        var th4 = Math.atan2(Bp.y - O4.y, Bp.x - O4.x);
        var v1x = Ap.x - Bp.x, v1y = Ap.y - Bp.y, v2x = O4.x - Bp.x, v2y = O4.y - Bp.y;
        var mu = Math.acos(Math.max(-1, Math.min(1, (v1x * v2x + v1y * v2y) / (B * C))));
        return { Ap: Ap, Bp: Bp, Pp: Pp, th4: th4, mu: mu };
    }

    // ---- State + HUD --------------------------------------------------------
    var th2 = 0.6, th2cur = 0.6, dir = 1;
    var hud = {
        t2: document.getElementById('fb-t2'), t4: document.getElementById('fb-t4'),
        mu: document.getElementById('fb-mu'), dof: document.getElementById('fb-dof')
    };
    function fmt(rad) { var d = Math.round(rad * R2D); return (d < 0 ? '-' : '+') + ('00' + Math.abs(d)).slice(-3) + '°'; }
    function approach(cur, goal) { return cur + Math.atan2(Math.sin(goal - cur), Math.cos(goal - cur)) * 0.3; }

    function step() {
        th2cur = approach(th2cur, th2);
        var s = solve(th2cur);
        setLink(linkCrank, O2, s.Ap);
        setLink(linkCoupler, s.Ap, s.Bp);
        setLink(linkRocker, O4, s.Bp);
        setLink(strutAP, s.Ap, s.Pp);
        setLink(strutBP, s.Bp, s.Pp);
        hA.position.set(s.Ap.x, s.Ap.y, 0); hB.position.set(s.Bp.x, s.Bp.y, 0); hP.position.set(s.Pp.x, s.Pp.y, 0.001);

        // trace of P
        var tp = traceGeo.attributes.position;
        if (traceN < TN) { tp.setXYZ(traceN++, s.Pp.x, s.Pp.y, -0.005); }
        else { for (var i = 0; i < TN - 1; i++) tp.setXYZ(i, tp.getX(i + 1), tp.getY(i + 1), -0.005); tp.setXYZ(TN - 1, s.Pp.x, s.Pp.y, -0.005); }
        traceSeen = Math.min(traceSeen + 1, TN); tp.needsUpdate = true; traceGeo.setDrawRange(0, traceSeen);

        if (hud.t2) hud.t2.textContent = fmt(((th2cur % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI));
        if (hud.t4) hud.t4.textContent = fmt(s.th4);
        if (hud.mu) { hud.mu.textContent = Math.round(s.mu * R2D) + '°'; var m = s.mu * R2D; hud.mu.style.color = (m < 40 || m > 140) ? '#ba1a1a' : '#c25132'; }
        if (hud.dof) hud.dof.textContent = '1';
    }

    function frame() {
        var w = canvas.clientWidth || 800, h = canvas.clientHeight || 450;
        if (canvas.width !== Math.floor(w * renderer.getPixelRatio())) { renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix(); }
        renderer.render(scene, camera);
    }

    // ---- Pointer: drag anywhere to turn the crank ---------------------------
    var ray = new THREE.Raycaster(), plane = new THREE.Plane(new THREE.Vector3(0, 0, 1), 0);
    var userActive = false, idleTimer = null, dragging = false;
    function toWorld(cx, cy) {
        var r = canvas.getBoundingClientRect();
        ray.setFromCamera(new THREE.Vector2(((cx - r.left) / r.width) * 2 - 1, -((cy - r.top) / r.height) * 2 + 1), camera);
        var hit = new THREE.Vector3(); return ray.ray.intersectPlane(plane, hit) ? hit : null;
    }
    function fromPointer(cx, cy) {
        var w = toWorld(cx, cy); if (!w) return;
        th2 = Math.atan2(w.y - O2.y, w.x - O2.x);
        userActive = true; if (idleTimer) clearTimeout(idleTimer);
        idleTimer = setTimeout(function () { userActive = false; }, 3500);
    }
    canvas.style.touchAction = 'none';
    canvas.addEventListener('pointerdown', function (e) { dragging = true; canvas.setPointerCapture(e.pointerId); fromPointer(e.clientX, e.clientY); });
    canvas.addEventListener('pointermove', function (e) { if (dragging) fromPointer(e.clientX, e.clientY); });
    window.addEventListener('pointerup', function () { dragging = false; });

    var revBtn = document.getElementById('fb-reverse');
    if (revBtn) revBtn.addEventListener('click', function () { dir = -dir; });
    var clrBtn = document.getElementById('fb-clear');
    if (clrBtn) clrBtn.addEventListener('click', function () { traceN = 0; traceSeen = 0; });

    window.__fourbar = {
        setCrank: function (deg) { th2 = deg * D2R; th2cur = th2; userActive = true; },
        state: function () { var s = solve(th2cur); return { th2: th2cur, coupler: s.Ap.distanceTo(s.Bp), rocker: O4.distanceTo(s.Bp), mu: s.mu * R2D }; }
    };

    // ---- Drive (anime.js) + render loop -------------------------------------
    var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    var spin = { v: 0.6 };
    if (typeof anime !== 'undefined' && !reduce) {
        anime({ targets: matHub, emissiveIntensity: 0.85, duration: 1200, easing: 'easeInOutSine', direction: 'alternate', loop: true });
        anime({ targets: canvas.style, opacity: [0, 1], duration: 700, easing: 'easeOutQuad' });
    }
    var running = true, last = performance.now();
    if ('IntersectionObserver' in window) new IntersectionObserver(function (en) { running = en[0].isIntersecting; }, { threshold: 0.02 }).observe(canvas);
    (function loop(t) {
        requestAnimationFrame(loop);
        var dt = Math.min(0.05, (t - last) / 1000); last = t;
        if (!running) return;
        if (!userActive && !reduce) { th2 += dir * 1.1 * dt; }   // auto-rotate the crank
        step(); frame();
    })(last);
})();
