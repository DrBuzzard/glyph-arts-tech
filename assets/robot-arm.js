/* Homepage hero: shaded 3D render of the 6-DOF anthropomorphic arm.
   WebGL (three.js) + a custom GLSL "ink metal" shader; anime.js choreographs
   joint poses and the camera orbit, exactly like the animejs.com hero drives
   its device.

   Kinematics ported from /robotarm/manipulability_simulation.py
   (define_6R_robot):
     J1 base yaw · J2 shoulder pitch · J3 elbow pitch
     J4 wrist roll · J5 wrist pitch · J6 wrist roll
     L1 = 0.30 m, L2 = 0.30 m, L3 = 0.25 m  (reach ~0.85 m)

   Look: ink-charcoal machined metal with a half-lambert + fresnel-rim GLSL
   shader and a machined-finish micro-banding term, glowing burnt-orange
   joint hubs, ink outline edges on every body (technical-drawing DNA),
   engraved turntable dial, soft drop shadow on the cream page.

   HUD (SVG overlay in index.html): live J1–J6, Yoshikawa manipulability
   w = sqrt(det(Jv·Jvᵀ)) from a numeric Jacobian, pose name, EE-speed dots.

   Graceful degradation: no WebGL -> HUD only on the dot grid; reduced
   motion -> single static shaded frame. */
import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js';

(function () {
    var canvas = document.getElementById('robot-gl');
    if (!canvas) return;

    // ---- Constants (match the Python model) --------------------------------
    var L1 = 0.30, L2 = 0.30, L3 = 0.25;
    var D2R = Math.PI / 180;
    var INK = 0x232120, INK_SOFT = 0x3a3634, ORANGE = 0xd43f00, ORANGE_DEEP = 0xaa3000, CREAM = 0xf4f4f2;

    // ---- Renderer / scene ----------------------------------------------------
    var renderer;
    try {
        renderer = new THREE.WebGLRenderer({ canvas: canvas, antialias: true, alpha: true });
    } catch (e) { return; }
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    var scene = new THREE.Scene();
    var camera = new THREE.PerspectiveCamera(32, 16 / 9, 0.1, 20);

    // Lights: warm key + cream fill + a faint orange kicker from the EE side.
    var hemi = new THREE.HemisphereLight(0xfff8ee, 0xd8cfc4, 0.9);
    scene.add(hemi);
    var key = new THREE.DirectionalLight(0xffffff, 1.4);
    key.position.set(1.4, 2.2, 1.1);
    key.castShadow = true;
    key.shadow.mapSize.set(1024, 1024);
    key.shadow.camera.left = -0.8; key.shadow.camera.right = 0.8;
    key.shadow.camera.top = 1.2; key.shadow.camera.bottom = -0.2;
    key.shadow.radius = 6;
    scene.add(key);
    var kicker = new THREE.PointLight(ORANGE, 0.5, 2.5);
    kicker.position.set(-0.5, 0.5, -0.4);
    scene.add(kicker);

    // ---- Custom GLSL "ink metal" shader -------------------------------------
    function inkMetal(baseHex, rimHex, bandStrength) {
        return new THREE.ShaderMaterial({
            uniforms: {
                uBase: { value: new THREE.Color(baseHex) },
                uRim: { value: new THREE.Color(rimHex) },
                uLightDir: { value: key.position.clone().normalize() },
                uBand: { value: bandStrength }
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
                'uniform vec3 uBase; uniform vec3 uRim; uniform vec3 uLightDir; uniform float uBand;',
                'varying vec3 vN; varying vec3 vV; varying vec3 vW;',
                'void main(){',
                '  vec3 N = normalize(vN); vec3 V = normalize(vV);',
                // half-lambert diffuse: soft studio read, never fully black
                '  float dif = dot(N, normalize(uLightDir)) * 0.5 + 0.5;',
                '  vec3 col = uBase * mix(0.55, 1.25, dif);',
                // fresnel rim: cream edge glow lifts the body off the page
                '  float fr = pow(1.0 - max(dot(N, V), 0.0), 2.4);',
                '  col += uRim * fr * 0.55;',
                // machined micro-banding along the link axis (finish texture)
                '  col *= 1.0 - uBand * (0.5 + 0.5 * sin(vW.y * 320.0)) * 0.10;',
                // tight specular ping
                '  vec3 H = normalize(normalize(uLightDir) + V);',
                '  col += vec3(0.9,0.85,0.8) * pow(max(dot(N,H),0.0), 60.0) * 0.35;',
                '  gl_FragColor = vec4(col, 1.0);',
                '}'
            ].join('\n')
        });
    }
    var matBody = inkMetal(INK, CREAM, 1.0);
    var matBodySoft = inkMetal(INK_SOFT, CREAM, 0.0);
    var matHub = new THREE.MeshStandardMaterial({
        color: ORANGE_DEEP, roughness: 0.35, metalness: 0.15,
        emissive: ORANGE, emissiveIntensity: 0.35
    });
    var matEdge = new THREE.LineBasicMaterial({ color: 0x111010, transparent: true, opacity: 0.5 });
    var matDial = new THREE.LineBasicMaterial({ color: 0x8a807b, transparent: true, opacity: 0.75 });
    var matDialFaint = new THREE.LineBasicMaterial({ color: 0xa89e97, transparent: true, opacity: 0.4 });
    var matArc = new THREE.LineBasicMaterial({ color: ORANGE, linewidth: 2 });
    var matTrace = new THREE.LineDashedMaterial({ color: ORANGE_DEEP, dashSize: 0.02, gapSize: 0.014, transparent: true, opacity: 0.9 });

    // Helper: shaded mesh + ink outline edges.
    function body(geo, mat, noEdges) {
        var g = new THREE.Group();
        var m = new THREE.Mesh(geo, mat || matBody);
        m.castShadow = true;
        g.add(m);
        if (!noEdges) {
            g.add(new THREE.LineSegments(new THREE.EdgesGeometry(geo, 24), matEdge));
        }
        return g;
    }

    // ---- Build the robot (three.js y-up; links extend along +Y) -------------
    var root = new THREE.Group();
    scene.add(root);

    // Ground: shadow catcher only (the cream dot grid is the page behind).
    var ground = new THREE.Mesh(
        new THREE.PlaneGeometry(3, 3),
        new THREE.ShadowMaterial({ opacity: 0.16 })
    );
    ground.rotation.x = -Math.PI / 2;
    ground.receiveShadow = true;
    root.add(ground);

    // Turntable dial: plate + engraved rings/ticks + degree numeral sprites.
    var dial = new THREE.Group();
    root.add(dial);
    var plate = new THREE.Mesh(
        new THREE.CylinderGeometry(0.5, 0.5, 0.012, 96),
        new THREE.MeshStandardMaterial({ color: 0xe9e5df, roughness: 0.92, metalness: 0.05 })
    );
    plate.position.y = 0.006;
    plate.receiveShadow = true;
    dial.add(plate);
    function circleLine(r, y, mat, n) {
        var pts = [];
        for (var i = 0; i <= (n || 96); i++) {
            var t = i / (n || 96) * Math.PI * 2;
            pts.push(new THREE.Vector3(r * Math.cos(t), y, r * Math.sin(t)));
        }
        return new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), mat);
    }
    [0.485, 0.44, 0.40, 0.20, 0.135].forEach(function (r, i) {
        dial.add(circleLine(r, 0.0135, i < 2 ? matDial : matDialFaint));
    });
    (function ticks() {
        var pts = [];
        for (var i = 0; i < 96; i++) {
            var t = i / 96 * Math.PI * 2, c = Math.cos(t), s = Math.sin(t);
            var r0 = (i % 12 === 0) ? 0.405 : (i % 4 === 0) ? 0.425 : 0.44;
            pts.push(new THREE.Vector3(r0 * c, 0.0135, r0 * s), new THREE.Vector3(0.465 * c, 0.0135, 0.465 * s));
        }
        dial.add(new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(pts), matDial));
    })();
    // Degree numerals as tiny canvas sprites lying on the dial.
    for (var li = 0; li < 8; li++) {
        var cv = document.createElement('canvas'); cv.width = 64; cv.height = 32;
        var cx2 = cv.getContext('2d');
        cx2.font = '700 20px ui-monospace, Menlo, monospace';
        cx2.fillStyle = '#6b625d'; cx2.textAlign = 'center';
        cx2.fillText(('00' + li * 45).slice(-3), 32, 24);
        var tex = new THREE.CanvasTexture(cv);
        var lbl = new THREE.Mesh(
            new THREE.PlaneGeometry(0.07, 0.035),
            new THREE.MeshBasicMaterial({ map: tex, transparent: true })
        );
        var a = li * 45 * D2R;
        lbl.position.set(0.53 * Math.cos(a), 0.002, -0.53 * Math.sin(a));
        lbl.rotation.set(-Math.PI / 2, 0, -a + Math.PI / 2);
        dial.add(lbl);
    }
    // Orange J1 indicator arc (drawRange-updated).
    var ARC_N = 91;
    var arcGeo = new THREE.BufferGeometry();
    arcGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(ARC_N * 3), 3));
    var arcLine = new THREE.Line(arcGeo, matArc);
    arcLine.frustumCulled = false;
    root.add(arcLine);

    // Kinematic chain groups.
    var jBase = new THREE.Group(); root.add(jBase);           // J1 (yaw, Y)
    var jShoulder = new THREE.Group(); jBase.add(jShoulder);  // J2 (pitch, X)
    var jElbow = new THREE.Group(); jShoulder.add(jElbow);    // J3
    jElbow.position.y = L1;
    var jWristR = new THREE.Group(); jElbow.add(jWristR);     // J4 (roll, Y)
    jWristR.position.y = L2;
    var jWristP = new THREE.Group(); jWristR.add(jWristP);    // J5 (pitch, X)
    var jHand = new THREE.Group(); jWristP.add(jHand);        // J6 (roll, Y)

    // Pedestal + J1 housing.
    jBase.add(body(new THREE.CylinderGeometry(0.10, 0.115, 0.07, 48)).translateY(0.035));
    jBase.add(body(new THREE.CylinderGeometry(0.075, 0.09, 0.09, 48)).translateY(0.115));
    var hubBase = new THREE.Mesh(new THREE.TorusGeometry(0.082, 0.008, 10, 48), matHub);
    hubBase.rotation.x = Math.PI / 2; hubBase.position.y = 0.075; jBase.add(hubBase);

    // Shoulder yoke + J2 axle. Chain origin (shoulder pivot) at y = 0.16.
    jShoulder.position.y = 0.16;
    function axle(group, r, len) {
        var ax = body(new THREE.CylinderGeometry(r, r, len, 32), matBody);
        ax.rotation.z = Math.PI / 2;
        group.add(ax);
        [-1, 1].forEach(function (s) {
            var cap = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.72, r * 0.72, 0.012, 24), matHub);
            cap.rotation.z = Math.PI / 2; cap.position.x = s * (len / 2 + 0.005);
            group.add(cap);
        });
    }
    axle(jShoulder, 0.055, 0.15);
    // Upper arm: main box + rib flanges.
    jShoulder.add(body(new THREE.BoxGeometry(0.085, L1, 0.068)).translateY(L1 / 2));
    [0.33, 0.66].forEach(function (f) {
        jShoulder.add(body(new THREE.BoxGeometry(0.095, 0.012, 0.078), matBodySoft).translateY(L1 * f));
    });
    // Elbow axle + forearm.
    axle(jElbow, 0.046, 0.13);
    jElbow.add(body(new THREE.BoxGeometry(0.072, L2, 0.058)).translateY(L2 / 2));
    jElbow.add(body(new THREE.BoxGeometry(0.082, 0.012, 0.068), matBodySoft).translateY(L2 * 0.5));
    // Wrist roll housing, pitch axle, hand.
    jWristR.add(body(new THREE.CylinderGeometry(0.036, 0.042, 0.07, 32)).translateY(0.035));
    var hubWrist = new THREE.Mesh(new THREE.TorusGeometry(0.04, 0.006, 8, 36), matHub);
    hubWrist.rotation.x = Math.PI / 2; hubWrist.position.y = 0.072; jWristR.add(hubWrist);
    jWristP.position.y = 0.08;
    axle(jWristP, 0.032, 0.09);
    jHand.add(body(new THREE.CylinderGeometry(0.028, 0.032, L3 - 0.14, 28)).translateY((L3 - 0.14) / 2 + 0.03));
    // Gripper fingers.
    var palmY = L3 - 0.14 + 0.03;
    jHand.add(body(new THREE.BoxGeometry(0.075, 0.016, 0.04), matBodySoft).translateY(palmY + 0.012));
    [-1, 1].forEach(function (s) {
        var fing = body(new THREE.BoxGeometry(0.012, 0.055, 0.028));
        fing.position.set(s * 0.03, palmY + 0.045, 0);
        jHand.add(fing);
    });
    var eeTip = new THREE.Object3D();
    eeTip.position.y = palmY + 0.075;
    jHand.add(eeTip);

    // Cable conduit: tube rebuilt only when the elbow bend changes visibly.
    var cableMesh = null, lastBend = null;
    function updateCable(q2, q3) {
        var bendKey = Math.round(q2) + ':' + Math.round(q3);
        if (bendKey === lastBend) return;
        lastBend = bendKey;
        if (cableMesh) { jShoulder.remove(cableMesh); cableMesh.geometry.dispose(); }
        var sag = 0.05 + 0.03 * Math.abs(Math.sin(q3 * D2R));
        var curve = new THREE.CatmullRomCurve3([
            new THREE.Vector3(0.055, 0.05, 0.045),
            new THREE.Vector3(0.085, L1 * 0.5, 0.06 + sag),
            new THREE.Vector3(0.05, L1 - 0.02, 0.04)
        ]);
        cableMesh = new THREE.Mesh(new THREE.TubeGeometry(curve, 14, 0.007, 6), matBodySoft);
        cableMesh.castShadow = true;
        jShoulder.add(cableMesh);
    }

    // End-effector trace (dashed orange line, drawRange-updated).
    var TRACE_N = 90;
    var traceGeo = new THREE.BufferGeometry();
    traceGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(TRACE_N * 3), 3));
    var traceLine = new THREE.Line(traceGeo, matTrace);
    traceLine.frustumCulled = false;
    root.add(traceLine);
    var traceCount = 0;

    // ---- FK + Yoshikawa (same math as before, for the HUD) ------------------
    function rotXm(a){var c=Math.cos(a),s=Math.sin(a);return [1,0,0, 0,c,-s, 0,s,c];}
    function rotYm(a){var c=Math.cos(a),s=Math.sin(a);return [c,0,s, 0,1,0, -s,0,c];}
    function rotZm(a){var c=Math.cos(a),s=Math.sin(a);return [c,-s,0, s,c,0, 0,0,1];}
    function mmul(A,B){var M=new Array(9);for(var r=0;r<3;r++)for(var c=0;c<3;c++)M[r*3+c]=A[r*3]*B[c]+A[r*3+1]*B[3+c]+A[r*3+2]*B[6+c];return M;}
    function mapp(R,v){return [R[0]*v[0]+R[1]*v[1]+R[2]*v[2],R[3]*v[0]+R[4]*v[1]+R[5]*v[2],R[6]*v[0]+R[7]*v[1]+R[8]*v[2]];}
    function vadd(a,b){return [a[0]+b[0],a[1]+b[1],a[2]+b[2]];}
    function fkEE(q){
        var R2=mmul(rotZm(q[0]),rotYm(q[1]));
        var p1=mapp(R2,[0,0,L1]);
        var R3=mmul(R2,rotYm(q[2]));
        var p2=vadd(p1,mapp(R3,[0,0,L2]));
        var R5=mmul(mmul(R3,rotXm(q[3])),rotYm(q[4]));
        return vadd(p2,mapp(R5,[0,0,L3]));
    }
    function yoshikawa(q){
        var e=1e-4, base=fkEE(q), J=[[],[],[]];
        for(var i=0;i<6;i++){
            var qq=q.slice(); qq[i]+=e;
            var pp=fkEE(qq);
            J[0].push((pp[0]-base[0])/e); J[1].push((pp[1]-base[1])/e); J[2].push((pp[2]-base[2])/e);
        }
        function dot(a,b){var s=0;for(var k=0;k<6;k++)s+=a[k]*b[k];return s;}
        var a=dot(J[0],J[0]),b=dot(J[0],J[1]),c=dot(J[0],J[2]),
            d=dot(J[1],J[1]),f=dot(J[1],J[2]),g=dot(J[2],J[2]);
        var det=a*(d*g-f*f)-b*(b*g-c*f)+c*(b*f-c*d);
        return Math.sqrt(Math.max(det,0));
    }

    // ---- State + HUD ---------------------------------------------------------
    var POSES=[
        {name:'EXTENDED', q:[0,45,-45,0,0,0]},
        {name:'BENT',     q:[35,60,-90,25,40,-30]},
        {name:'REACH',    q:[-45,70,-30,0,-40,45]},
        {name:'TUCK',     q:[10,25,-100,-30,62,0]}
    ];
    var state={q1:0,q2:45,q3:-45,q4:0,q5:0,q6:0};
    var cam={orbit:36, height:0.82, dist:2.35};
    var glow={v:0.35};
    var hud=[1,2,3,4,5,6].map(function(i){return document.getElementById('rj'+i+'-val');});
    var hudPose=document.getElementById('rpose-val');
    var hudW=document.getElementById('ryosh-val');
    var sparkEl=document.getElementById('rspark-path');
    var speeds=[], lastEE=null, lastT=null;

    function fmt(v){var n=Math.round(v);return (n<0?'-':'+')+('00'+Math.abs(n)).slice(-3)+'°';}

    function pose(){
        // Sim convention -> three.js chain (y-up): yaw stays yaw; pitches map
        // to -X so positive sim pitch leans the arm "forward" (+x world).
        jBase.rotation.y     = -state.q1*D2R;
        jShoulder.rotation.x =  state.q2*D2R;
        jElbow.rotation.x    =  state.q3*D2R;
        jWristR.rotation.y   =  state.q4*D2R;
        jWristP.rotation.x   =  state.q5*D2R;
        jHand.rotation.y     =  state.q6*D2R;
        updateCable(state.q2, state.q3);

        // J1 indicator arc on the dial.
        var n=Math.max(2,Math.min(ARC_N,Math.round(Math.abs(state.q1))+2));
        var ap=arcGeo.attributes.position;
        for(var i=0;i<n;i++){
            var t=(state.q1*(i/(n-1)))*D2R;
            ap.setXYZ(i, 0.44*Math.cos(t), 0.016, -0.44*Math.sin(t));
        }
        ap.needsUpdate=true;
        arcGeo.setDrawRange(0,n);

        // Trace + HUD.
        var q=[state.q1,state.q2,state.q3,state.q4,state.q5,state.q6].map(function(d){return d*D2R;});
        var wp=new THREE.Vector3();
        eeTip.getWorldPosition(wp);
        var tp=traceGeo.attributes.position;
        if(traceCount<TRACE_N){ tp.setXYZ(traceCount++, wp.x,wp.y,wp.z); }
        else {
            for(var m=0;m<TRACE_N-1;m++) tp.setXYZ(m, tp.getX(m+1),tp.getY(m+1),tp.getZ(m+1));
            tp.setXYZ(TRACE_N-1, wp.x,wp.y,wp.z);
        }
        tp.needsUpdate=true;
        traceGeo.setDrawRange(0,traceCount);
        traceLine.computeLineDistances();

        for(var j=0;j<6;j++){ if(hud[j]) hud[j].textContent=fmt(state['q'+(j+1)]); }
        if(hudW) hudW.textContent=yoshikawa(q).toFixed(4);

        var now=performance.now();
        if(lastEE&&lastT){
            var dt=(now-lastT)/1000;
            if(dt>0.01){
                speeds.push(wp.distanceTo(lastEE)/dt);
                if(speeds.length>34) speeds.shift();
                lastEE=wp.clone(); lastT=now;
            }
        } else { lastEE=wp.clone(); lastT=now; }
        if(sparkEl&&speeds.length>1){
            var maxv=Math.max(0.15,Math.max.apply(null,speeds));
            var d='';
            for(var s=0;s<speeds.length;s++){
                d+='M'+(349+s*3)+' '+(Math.round((196.5-(speeds[s]/maxv)*7)*10)/10)+'l.01 0';
            }
            sparkEl.setAttribute('d',d);
        }
        matHub.emissiveIntensity=glow.v;
    }

    function frame(){
        var a=cam.orbit*D2R;
        camera.position.set(cam.dist*Math.sin(a), cam.height, cam.dist*Math.cos(a));
        camera.lookAt(0,0.30,0);
        var w=canvas.clientWidth||800, h=canvas.clientHeight||450;
        if(canvas.width!==Math.floor(w*renderer.getPixelRatio())){
            renderer.setSize(w,h,false);
            camera.aspect=w/h;
            camera.updateProjectionMatrix();
        }
        renderer.render(scene,camera);
    }

    pose(); frame();

    var reduce=window.matchMedia&&window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if(typeof anime==='undefined'||reduce) return;

    // ---- Choreography (anime.js) --------------------------------------------
    anime({targets:cam,orbit:36+360,duration:40000,easing:'linear',loop:true});
    anime({targets:glow,v:0.85,duration:1100,easing:'easeInOutSine',direction:'alternate',loop:true});
    var tl=anime.timeline({loop:true});
    POSES.concat(POSES[0]).forEach(function(p,i){
        if(i===0) return;
        tl.add({
            targets:state,
            q1:p.q[0],q2:p.q[1],q3:p.q[2],q4:p.q[3],q5:p.q[4],q6:p.q[5],
            duration:2400,easing:'easeInOutQuad',
            begin:function(){ if(hudPose) hudPose.textContent=p.name; }
        }).add({duration:500});
    });

    // Render loop, paused when the hero is offscreen.
    var running=true;
    if('IntersectionObserver' in window){
        new IntersectionObserver(function(en){ running=en[0].isIntersecting; },{threshold:0.05})
            .observe(canvas);
    }
    (function loop(){
        requestAnimationFrame(loop);
        if(!running) return;
        pose(); frame();
    })();

    // Reveal: rise + settle, like a machine powering on.
    root.scale.setScalar(0.92); root.position.y=-0.04;
    anime({targets:root.scale,x:1,y:1,z:1,duration:900,easing:'easeOutCubic'});
    anime({targets:root.position,y:0,duration:900,easing:'easeOutCubic'});
    anime({targets:canvas.style,opacity:[0,1],duration:700,easing:'easeOutQuad'});
})();
