/* Exploded-view exploration of the 6-DOF arm (sim-arm-exploded.html).
   Same stack as the homepage hero: three.js + the ink-metal GLSL shader +
   anime.js. The arm is built in its straight-up pose as 7 separate part
   assemblies. The explode factor t (0..1) lifts each part along the assembly
   axis (Y) with widening gaps, patent-drawing style, with numbered callout
   sprites and dashed leader lines that ride along.

   Interactions:
     - click a part (or a PARTS_LIST row) -> highlight + info readouts
     - hover -> soft highlight + pointer cursor
     - drag  -> orbit the camera (auto-orbit resumes after 2.5 s)
     - EXPLODE/ASSEMBLE button + slider -> drive t
   Reduced motion: no auto-orbit, no tweens; selection and explode are
   instant. Test hook: window.__exploded. */
import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js';

(function () {
    var canvas = document.getElementById('sim-gl');
    if (!canvas) return;

    var L1 = 0.30, L2 = 0.30, L3 = 0.25;
    var INK = 0x232120, INK_SOFT = 0x3a3634, ORANGE = 0xd43f00, ORANGE_DEEP = 0xaa3000, CREAM = 0xf4f4f2;
    var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    var haveAnime = typeof anime !== 'undefined';

    var renderer;
    try {
        renderer = new THREE.WebGLRenderer({ canvas: canvas, antialias: true, alpha: true });
    } catch (e) { return; }
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    var scene = new THREE.Scene();
    var camera = new THREE.PerspectiveCamera(32, 16 / 9, 0.1, 20);

    scene.add(new THREE.HemisphereLight(0xfff8ee, 0xd8cfc4, 0.9));
    var key = new THREE.DirectionalLight(0xffffff, 1.4);
    key.position.set(1.4, 2.2, 1.1);
    key.castShadow = true;
    key.shadow.mapSize.set(1024, 1024);
    key.shadow.camera.left = -0.9; key.shadow.camera.right = 0.9;
    key.shadow.camera.top = 2.0; key.shadow.camera.bottom = -0.2;
    key.shadow.radius = 6;
    scene.add(key);
    var kicker = new THREE.PointLight(ORANGE, 0.25, 2.5);
    kicker.position.set(-0.5, 0.5, -0.4);
    scene.add(kicker);

    // Ink-metal shader with a uHi highlight uniform (0..1 -> burnt orange).
    function inkMetal(baseHex, bandStrength) {
        return new THREE.ShaderMaterial({
            uniforms: {
                uBase: { value: new THREE.Color(baseHex) },
                uRim: { value: new THREE.Color(CREAM) },
                uLightDir: { value: key.position.clone().normalize() },
                uBand: { value: bandStrength },
                uHi: { value: 0 }
            },
            vertexShader: [
                'varying vec3 vN; varying vec3 vV; varying vec3 vW;',
                'void main(){',
                '  vec4 wp = modelMatrix * vec4(position,1.0);',
                '  vW = wp.xyz;',
                '  vN = normalize(mat3(modelMatrix) * normal);',
                '  vV = normalize(cameraPosition - wp.xyz);',
                '  gl_Position = projectionMatrix * viewMatrix * wp;',
                '}'
            ].join('\n'),
            fragmentShader: [
                'uniform vec3 uBase; uniform vec3 uRim; uniform vec3 uLightDir; uniform float uBand; uniform float uHi;',
                'varying vec3 vN; varying vec3 vV; varying vec3 vW;',
                'void main(){',
                '  vec3 N = normalize(vN); vec3 V = normalize(vV);',
                '  float dif = dot(N, normalize(uLightDir)) * 0.5 + 0.5;',
                '  vec3 col = uBase * mix(0.55, 1.25, dif);',
                '  float fr = pow(1.0 - max(dot(N, V), 0.0), 2.4);',
                '  col += uRim * fr * 0.55;',
                '  col *= 1.0 - uBand * (0.5 + 0.5 * sin(vW.y * 320.0)) * 0.10;',
                '  vec3 H = normalize(normalize(uLightDir) + V);',
                '  col += vec3(0.9,0.85,0.8) * pow(max(dot(N,H),0.0), 60.0) * 0.35;',
                // selection highlight: pull toward the brand burnt orange
                '  col = mix(col, vec3(0.72, 0.22, 0.03), uHi * 0.5);',
                '  col += vec3(0.83, 0.35, 0.10) * fr * uHi * 0.5;',
                '  gl_FragColor = vec4(col, 1.0);',
                '}'
            ].join('\n')
        });
    }
    var matHub = new THREE.MeshStandardMaterial({
        color: ORANGE_DEEP, roughness: 0.35, metalness: 0.15,
        emissive: ORANGE, emissiveIntensity: 0.35
    });
    var matEdge = new THREE.LineBasicMaterial({ color: 0x111010, transparent: true, opacity: 0.5 });
    var matLeader = new THREE.LineDashedMaterial({ color: 0x4c4546, dashSize: 0.02, gapSize: 0.014, transparent: true, opacity: 0.8 });

    var root = new THREE.Group();
    scene.add(root);

    // Static context: shadow catcher + turntable plate (not a numbered part).
    var ground = new THREE.Mesh(new THREE.PlaneGeometry(3, 3), new THREE.ShadowMaterial({ opacity: 0.16 }));
    ground.rotation.x = -Math.PI / 2;
    ground.receiveShadow = true;
    root.add(ground);
    var plate = new THREE.Mesh(
        new THREE.CylinderGeometry(0.5, 0.5, 0.012, 96),
        new THREE.MeshStandardMaterial({ color: 0xe9e5df, roughness: 0.92, metalness: 0.05 })
    );
    plate.position.y = 0.006;
    plate.receiveShadow = true;
    root.add(plate);

    // ---- Part construction ---------------------------------------------------
    function body(part, geo, mat, tx, ty, tz, rz) {
        var m = new THREE.Mesh(geo, mat);
        m.castShadow = true;
        m.userData.pi = part.userData.pi;
        if (rz) m.rotation.z = rz;
        m.position.set(tx || 0, ty || 0, tz || 0);
        part.add(m);
        var eg = new THREE.LineSegments(new THREE.EdgesGeometry(geo, 24), matEdge);
        eg.rotation.copy(m.rotation);
        eg.position.copy(m.position);
        part.add(eg);
        return m;
    }
    function hubTorus(part, r, tube, y) {
        var h = new THREE.Mesh(new THREE.TorusGeometry(r, tube, 10, 48), matHub);
        h.rotation.x = Math.PI / 2;
        h.position.y = y;
        h.userData.pi = part.userData.pi;
        part.add(h);
    }
    function axleCaps(part, r, len) {
        [-1, 1].forEach(function (s) {
            var cap = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.72, r * 0.72, 0.012, 24), matHub);
            cap.rotation.z = Math.PI / 2;
            cap.position.x = s * (len / 2 + 0.005);
            cap.userData.pi = part.userData.pi;
            part.add(cap);
        });
    }

    /* Part data. y0 = assembled base height; exp = explode travel multiplier.
       All values come from the kinematic model (L1/L2/L3), not decoration. */
    var PARTS = [
        { no: '01', name: 'BASE_PEDESTAL', type: 'JOINT', joint: 'J1 / REVOLUTE (YAW)', dof: '1',
          meta: 'PART 01 / JOINT / AXIS: VERTICAL', y0: 0, exp: 0,
          body: 'The pedestal attaches the arm to the table. Joint J1 turns the full arm about the vertical axis. All other parts ride on this joint.' },
        { no: '02', name: 'SHOULDER_YOKE', type: 'JOINT', joint: 'J2 / REVOLUTE (PITCH)', dof: '1',
          meta: 'PART 02 / JOINT / AXIS: HORIZONTAL', y0: 0.16, exp: 0.10,
          body: 'The yoke carries the upper arm. Joint J2 tilts the arm forward and back. This joint carries the largest load in the assembly.' },
        { no: '03', name: 'UPPER_ARM', type: 'LINK', joint: 'NONE (RIGID LINK)', dof: '0',
          meta: 'PART 03 / LINK / L1 = 0.30 M', y0: 0.16, exp: 0.20,
          body: 'A rigid link. It connects the shoulder to the elbow. The ribs add stiffness with low mass.' },
        { no: '04', name: 'ELBOW_AXLE', type: 'JOINT', joint: 'J3 / REVOLUTE (PITCH)', dof: '1',
          meta: 'PART 04 / JOINT / AXIS: HORIZONTAL', y0: 0.16 + L1, exp: 0.32,
          body: 'Joint J3 bends the arm at its middle. Together with J2, it sets the reach of the wrist.' },
        { no: '05', name: 'FOREARM', type: 'LINK', joint: 'NONE (RIGID LINK)', dof: '0',
          meta: 'PART 05 / LINK / L2 = 0.30 M', y0: 0.16 + L1, exp: 0.42,
          body: 'A rigid link. It connects the elbow to the wrist assembly.' },
        { no: '06', name: 'WRIST_ASSY', type: 'ASSEMBLY', joint: 'J4 + J5 / REVOLUTE', dof: '2',
          meta: 'PART 06 / ASSEMBLY / 2 JOINTS', y0: 0.16 + L1 + L2, exp: 0.56,
          body: 'Two joints in one housing. Joint J4 turns about the forearm axis (roll). Joint J5 tilts the hand (pitch).' },
        { no: '07', name: 'HAND_GRIPPER', type: 'ASSEMBLY', joint: 'J6 / REVOLUTE (ROLL)', dof: '1',
          meta: 'PART 07 / ASSEMBLY / L3 = 0.25 M TO TOOL POINT', y0: 0.16 + L1 + L2 + 0.08, exp: 0.70,
          body: 'Joint J6 turns the tool. The two fingers hold the workpiece. The tool point is 0.25 m past the wrist.' }
    ];

    var parts = PARTS.map(function (d, i) {
        var g = new THREE.Group();
        g.userData.pi = i;
        g.position.y = d.y0;
        root.add(g);
        d.group = g;
        d.mat = inkMetal(INK, 1.0);
        d.matSoft = inkMetal(INK_SOFT, 0.0);
        return d;
    });

    // 01 base pedestal + J1 housing
    body(parts[0].group, new THREE.CylinderGeometry(0.10, 0.115, 0.07, 48), parts[0].mat, 0, 0.035);
    body(parts[0].group, new THREE.CylinderGeometry(0.075, 0.09, 0.09, 48), parts[0].mat, 0, 0.115);
    hubTorus(parts[0].group, 0.082, 0.008, 0.075);
    // 02 shoulder yoke axle
    body(parts[1].group, new THREE.CylinderGeometry(0.055, 0.055, 0.15, 32), parts[1].mat, 0, 0, 0, Math.PI / 2);
    axleCaps(parts[1].group, 0.055, 0.15);
    // 03 upper arm + ribs
    body(parts[2].group, new THREE.BoxGeometry(0.085, L1, 0.068), parts[2].mat, 0, L1 / 2);
    body(parts[2].group, new THREE.BoxGeometry(0.095, 0.012, 0.078), parts[2].matSoft, 0, L1 * 0.33);
    body(parts[2].group, new THREE.BoxGeometry(0.095, 0.012, 0.078), parts[2].matSoft, 0, L1 * 0.66);
    // 04 elbow axle
    body(parts[3].group, new THREE.CylinderGeometry(0.046, 0.046, 0.13, 32), parts[3].mat, 0, 0, 0, Math.PI / 2);
    axleCaps(parts[3].group, 0.046, 0.13);
    // 05 forearm + rib
    body(parts[4].group, new THREE.BoxGeometry(0.072, L2, 0.058), parts[4].mat, 0, L2 / 2);
    body(parts[4].group, new THREE.BoxGeometry(0.082, 0.012, 0.068), parts[4].matSoft, 0, L2 * 0.5);
    // 06 wrist: roll housing + hub + pitch axle
    body(parts[5].group, new THREE.CylinderGeometry(0.036, 0.042, 0.07, 32), parts[5].mat, 0, 0.035);
    hubTorus(parts[5].group, 0.04, 0.006, 0.072);
    body(parts[5].group, new THREE.CylinderGeometry(0.032, 0.032, 0.09, 32), parts[5].mat, 0, 0.08, 0, Math.PI / 2);
    axleCaps(parts[5].group, 0.032, 0.09);
    // 07 hand cylinder + palm + fingers
    var handLen = L3 - 0.14;
    body(parts[6].group, new THREE.CylinderGeometry(0.028, 0.032, handLen, 28), parts[6].mat, 0, handLen / 2 + 0.03);
    var palmY = handLen + 0.03;
    body(parts[6].group, new THREE.BoxGeometry(0.075, 0.016, 0.04), parts[6].matSoft, 0, palmY + 0.012);
    body(parts[6].group, new THREE.BoxGeometry(0.012, 0.055, 0.028), parts[6].mat, -0.03, palmY + 0.045);
    body(parts[6].group, new THREE.BoxGeometry(0.012, 0.055, 0.028), parts[6].mat, 0.03, palmY + 0.045);

    // Part centers (local Y) for callout anchors.
    var CENTER = [0.08, 0, L1 / 2, 0, L2 / 2, 0.05, 0.11];

    // ---- Callouts: numbered sprites + dashed leader lines, in a rig that
    //      follows the camera azimuth so they always sit screen-left/right.
    var rig = new THREE.Group();
    root.add(rig);
    parts.forEach(function (p, i) {
        var cv = document.createElement('canvas'); cv.width = 96; cv.height = 96;
        var c = cv.getContext('2d');
        c.fillStyle = '#fffefa'; c.fillRect(8, 8, 80, 80);
        c.strokeStyle = '#161b1e'; c.lineWidth = 5; c.strokeRect(8, 8, 80, 80);
        c.font = '700 44px ui-monospace, Menlo, monospace';
        c.fillStyle = '#161b1e'; c.textAlign = 'center'; c.textBaseline = 'middle';
        c.fillText(p.no, 48, 52);
        p.sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(cv) }));
        p.sprite.scale.setScalar(0.085);
        p.sprite.userData.pi = i;
        rig.add(p.sprite);
        var lg = new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(), new THREE.Vector3()]);
        p.leader = new THREE.Line(lg, matLeader);
        p.leader.frustumCulled = false;
        rig.add(p.leader);
    });

    // ---- State ---------------------------------------------------------------
    var st = { t: 0 };                 // explode factor 0..1
    var cam = { az: 32, h: 0.85, dist: 2.35 };
    var sel = -1, hov = -1;
    var EXPLODE_TRAVEL = 0.85;         // world units of extra lift at t = 1

    var hud = {
        no: document.getElementById('ex-no'), name: document.getElementById('ex-name'),
        type: document.getElementById('ex-type'), joint: document.getElementById('ex-joint'),
        dof: document.getElementById('ex-dof')
    };
    var det = {
        title: document.getElementById('exd-title'), meta: document.getElementById('exd-meta'),
        body: document.getElementById('exd-body')
    };
    var slider = document.getElementById('ex-slider');
    var listEl = document.getElementById('ex-list');

    // Build the PARTS_LIST rows.
    parts.forEach(function (p, i) {
        var row = document.createElement('button');
        row.className = 'w-full text-left flex items-center gap-sm px-md py-sm font-code text-code uppercase border-b border-outline-variant hover:bg-secondary hover:text-on-secondary transition-colors duration-75';
        row.innerHTML = '<span class="text-secondary font-bold">' + p.no + '</span><span class="flex-1">' + p.name +
            '</span><span class="text-[10px] opacity-60">' + p.type + '</span>';
        row.addEventListener('click', function () { select(i); });
        listEl.appendChild(row);
        p.row = row;
    });

    function setHi(p, v) {
        if (haveAnime && !reduce) {
            anime.remove([p.mat.uniforms.uHi, p.matSoft.uniforms.uHi]);
            anime({ targets: [p.mat.uniforms.uHi, p.matSoft.uniforms.uHi], value: v, duration: 260, easing: 'easeOutQuad' });
        } else {
            p.mat.uniforms.uHi.value = v;
            p.matSoft.uniforms.uHi.value = v;
        }
    }
    function select(i) {
        sel = i;
        parts.forEach(function (p, k) {
            setHi(p, k === i ? 1 : 0);
            p.row.classList.toggle('bg-secondary', k === i);
            p.row.classList.toggle('text-on-secondary', k === i);
        });
        var p = parts[i];
        hud.no.textContent = p.no;
        hud.name.textContent = p.name;
        hud.type.textContent = p.type;
        hud.joint.textContent = p.joint;
        hud.dof.textContent = p.dof;
        det.title.textContent = p.no + ' / ' + p.name;
        det.meta.textContent = p.meta;
        det.body.textContent = p.body;
    }

    // ---- Explode drive -------------------------------------------------------
    function setExplode(v, animate) {
        v = Math.max(0, Math.min(1, v));
        if (haveAnime) anime.remove(st);
        if (animate && haveAnime && !reduce) {
            anime({
                targets: st, t: v, duration: 1400, easing: 'easeInOutQuart',
                update: function () { slider.value = Math.round(st.t * 100); }
            });
        } else {
            st.t = v;
            slider.value = Math.round(v * 100);
        }
    }
    document.getElementById('ex-toggle').addEventListener('click', function () {
        setExplode(st.t > 0.5 ? 0 : 1, true);
    });
    slider.addEventListener('input', function () {
        if (haveAnime) anime.remove(st);
        st.t = slider.value / 100;
    });

    // ---- Pointer: orbit drag + pick ------------------------------------------
    var ray = new THREE.Raycaster();
    var ptr = new THREE.Vector2();
    var pickables = [];
    parts.forEach(function (p) {
        p.group.traverse(function (o) { if (o.isMesh) pickables.push(o); });
        pickables.push(p.sprite);
    });
    function pick(ev) {
        var r = canvas.getBoundingClientRect();
        ptr.x = ((ev.clientX - r.left) / r.width) * 2 - 1;
        ptr.y = -((ev.clientY - r.top) / r.height) * 2 + 1;
        ray.setFromCamera(ptr, camera);
        var hits = ray.intersectObjects(pickables, false);
        return hits.length ? hits[0].object.userData.pi : -1;
    }
    var dragging = false, moved = 0, px = 0, py = 0, lastDragEnd = 0;
    canvas.addEventListener('pointerdown', function (ev) {
        dragging = true; moved = 0; px = ev.clientX; py = ev.clientY;
        canvas.setPointerCapture(ev.pointerId);
    });
    canvas.addEventListener('pointermove', function (ev) {
        if (dragging) {
            var dx = ev.clientX - px, dy = ev.clientY - py;
            moved += Math.abs(dx) + Math.abs(dy);
            cam.az -= dx * 0.35;
            cam.h = Math.max(0.25, Math.min(1.9, cam.h + dy * 0.004));
            px = ev.clientX; py = ev.clientY;
            canvas.style.cursor = 'grabbing';
        } else {
            var over = pick(ev);
            if (over !== hov) {
                if (hov >= 0 && hov !== sel) setHi(parts[hov], 0);
                hov = over;
                if (hov >= 0 && hov !== sel) setHi(parts[hov], 0.35);
            }
            canvas.style.cursor = over >= 0 ? 'pointer' : 'grab';
        }
    });
    canvas.addEventListener('pointerup', function (ev) {
        dragging = false;
        lastDragEnd = performance.now();
        canvas.style.cursor = 'grab';
        if (moved < 6) {
            var i = pick(ev);
            if (i >= 0) select(i);
        }
    });

    // ---- Frame loop ----------------------------------------------------------
    var running = true;
    if ('IntersectionObserver' in window) {
        new IntersectionObserver(function (en) { running = en[0].isIntersecting; }, { threshold: 0.05 })
            .observe(canvas);
    }
    var lastFrame = performance.now();
    function frame() {
        requestAnimationFrame(frame);
        if (!running) return;
        var now = performance.now(), dt = Math.min((now - lastFrame) / 1000, 0.1);
        lastFrame = now;

        // Auto-orbit unless the user drove the view in the last 2.5 s.
        if (!reduce && !dragging && now - lastDragEnd > 2500) cam.az += dt * 5.5;

        var t = st.t;
        var azRad = cam.az * Math.PI / 180;
        parts.forEach(function (p, i) {
            var y = p.y0 + p.exp * EXPLODE_TRAVEL * t;
            p.group.position.y = y;
            var cy = y + CENTER[i];
            var side = (i % 2 === 0) ? 1 : -1;
            p.sprite.position.set(side * 0.52, cy, 0);
            var lp = p.leader.geometry.attributes.position;
            lp.setXYZ(0, side * 0.45, cy, 0);
            lp.setXYZ(1, side * 0.12, cy, 0);
            lp.needsUpdate = true;
            p.leader.computeLineDistances();
        });
        rig.rotation.y = -azRad + Math.PI / 2;

        var lookY = 0.32 + 0.52 * t;
        var dist = cam.dist + 1.1 * t;
        camera.position.set(dist * Math.sin(azRad), cam.h + 0.65 * t, dist * Math.cos(azRad));
        camera.lookAt(0, lookY, 0);

        var w = canvas.clientWidth || 800, h = canvas.clientHeight || 450;
        if (canvas.width !== Math.floor(w * renderer.getPixelRatio())) {
            renderer.setSize(w, h, false);
            camera.aspect = w / h;
            camera.updateProjectionMatrix();
        }
        renderer.render(scene, camera);
    }
    frame();

    // Power-on reveal + an opening explode pulse so the interaction is obvious.
    if (haveAnime && !reduce) {
        root.scale.setScalar(0.92);
        anime({ targets: root.scale, x: 1, y: 1, z: 1, duration: 900, easing: 'easeOutCubic' });
        anime({ targets: canvas.style, opacity: [0, 1], duration: 700, easing: 'easeOutQuad' });
        anime({
            targets: st, t: [0, 0.35, 0], duration: 2600, delay: 700, easing: 'easeInOutQuad',
            update: function () { slider.value = Math.round(st.t * 100); }
        });
    }

    window.__exploded = {
        state: function () { return { t: st.t, sel: sel, parts: parts.length }; },
        setExplode: setExplode,
        select: select
    };
})();
