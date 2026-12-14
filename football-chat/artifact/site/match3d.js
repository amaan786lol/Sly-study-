// 3D renderer for the Season Challenge match, using three.js r128.
// Sim coordinates: x runs 0..W across the pitch, y runs 0..H along it; team 0 attacks toward y = 0.
window.Match3D = {
  create(el, o) {
    const T = THREE, { W, H, GOAL } = o;
    const X = x => x - W / 2, Z = y => y - H / 2;
    const coarse = matchMedia('(pointer:coarse)').matches;

    const r = new T.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    r.setPixelRatio(Math.min(devicePixelRatio || 1, 2));
    r.shadowMap.enabled = true; r.shadowMap.type = T.PCFSoftShadowMap;
    r.outputEncoding = T.sRGBEncoding; r.toneMapping = T.ACESFilmicToneMapping; r.toneMappingExposure = 1.1;
    el.appendChild(r.domElement);
    const scene = new T.Scene();
    const sky = '#0f1b2e';
    scene.background = new T.Color(sky); scene.fog = new T.Fog(sky, 150, 300);
    const cam = new T.PerspectiveCamera(45, 1, 0.5, 700);
    const disposables = [];
    const mat = (p, Kind = T.MeshStandardMaterial) => { const m = new Kind(p); disposables.push(m); return m; };
    const geo = g => { disposables.push(g); return g; };
    const canvasTex = (w, h, paint, repeat) => {
      const c = document.createElement('canvas'); c.width = w; c.height = h; paint(c.getContext('2d'), w, h);
      const t = new T.CanvasTexture(c); t.encoding = T.sRGBEncoding; t.anisotropy = r.capabilities.getMaxAnisotropy();
      if (repeat) { t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(...repeat); }
      disposables.push(t); return t;
    };

    // ---- lights ----
    scene.add(new T.HemisphereLight('#cfe0ff', '#24502a', 0.75));
    const sun = new T.DirectionalLight('#fff6e8', 1.25);
    sun.position.set(35, 90, 45); sun.castShadow = true;
    const sz = coarse ? 1024 : 2048; sun.shadow.mapSize.set(sz, sz);
    Object.assign(sun.shadow.camera, { left: -75, right: 75, top: 75, bottom: -75, near: 10, far: 220 });
    sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.03;
    scene.add(sun, sun.target);

    // ---- pitch ----
    const M = 5, PX = 12; // margin in units, pixels per unit
    const pitchTex = canvasTex((W + 2 * M) * PX, (H + 2 * M) * PX, (g, w, h) => {
      const u = v => v * PX, o = M * PX;
      g.fillStyle = '#2f7d34'; g.fillRect(0, 0, w, h);
      for (let i = 0; i < 14; i++) { g.fillStyle = i % 2 ? '#2f7d34' : '#38903c'; g.fillRect(0, o + i * u(H) / 14, w, u(H) / 14 + 1); }
      for (let i = 0; i < 9000; i++) { g.fillStyle = `rgba(${Math.random() < .5 ? '0,0,0' : '255,255,255'},.035)`; g.fillRect(Math.random() * w, Math.random() * h, 2, 2); }
      g.strokeStyle = 'rgba(255,255,255,.92)'; g.lineWidth = u(.35); g.fillStyle = 'rgba(255,255,255,.92)';
      g.strokeRect(o, o, u(W), u(H));
      g.beginPath(); g.moveTo(o, o + u(H / 2)); g.lineTo(o + u(W), o + u(H / 2)); g.stroke();
      g.beginPath(); g.arc(o + u(W / 2), o + u(H / 2), u(8), 0, 7); g.stroke();
      g.beginPath(); g.arc(o + u(W / 2), o + u(H / 2), u(.5), 0, 7); g.fill();
      for (const end of [0, 1]) {
        const y0 = end ? o + u(H) : o, s = end ? -1 : 1;
        g.strokeRect(o + u(14), y0, u(32), s * u(14));
        g.strokeRect(o + u(GOAL[0] - 2), y0, u(GOAL[1] - GOAL[0] + 4), s * u(5));
        g.beginPath(); g.arc(o + u(W / 2), y0 + s * u(10), u(.45), 0, 7); g.fill();
        g.beginPath(); g.arc(o + u(W / 2), y0 + s * u(10), u(8), end ? Math.PI + .64 : .64, end ? 2 * Math.PI - .64 : Math.PI - .64); g.stroke();
      }
      for (const [cx, cy, a] of [[0, 0, 0], [W, 0, Math.PI / 2], [W, H, Math.PI], [0, H, 1.5 * Math.PI]]) { g.beginPath(); g.arc(o + u(cx), o + u(cy), u(1.2), a, a + Math.PI / 2); g.stroke(); }
    });
    const pitch = new T.Mesh(geo(new T.PlaneGeometry(W + 2 * M, H + 2 * M)), mat({ map: pitchTex, roughness: .95 }));
    pitch.rotation.x = -Math.PI / 2; pitch.receiveShadow = true; scene.add(pitch);
    const apron = new T.Mesh(geo(new T.PlaneGeometry(W + 60, H + 110)), mat({ color: '#245f29', roughness: 1 }));
    apron.rotation.x = -Math.PI / 2; apron.position.y = -.02; apron.receiveShadow = true; scene.add(apron);

    // ---- ad boards ----
    const adTex = canvasTex(2048, 96, (g, w, h) => {
      const words = ['FOOTBALL CHAT', 'SEASON CHALLENGE', 'BEAT THE RIVALS'];
      for (let i = 0; i < 6; i++) { g.fillStyle = ['#0b5cd5', '#12141a', '#1f8a3a'][i % 3]; g.fillRect(i * w / 6, 0, w / 6, h);
        g.fillStyle = '#fff'; g.font = 'bold 30px system-ui,sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(words[i % 3], i * w / 6 + w / 12, h / 2, w / 6 - 40); }
    }, [2, 1]);
    const adMat = mat({ map: adTex, emissive: '#ffffff', emissiveMap: adTex, emissiveIntensity: .55, roughness: .6 });
    const board = (len, x, z, ry) => { const b = new T.Mesh(geo(new T.BoxGeometry(len, 1.3, .25)), adMat); b.position.set(x, .65, z); b.rotation.y = ry; b.castShadow = true; scene.add(b); };
    board(H + 2 * M, -(W / 2 + M + 1), 0, Math.PI / 2); board(H + 2 * M, W / 2 + M + 1, 0, -Math.PI / 2);
    board(W - 4, -(W / 4 + 4), -(H / 2 + M + 2), 0); board(W - 4, W / 4 + 4, -(H / 2 + M + 2), 0);
    board(W - 4, -(W / 4 + 4), H / 2 + M + 2, Math.PI); board(W - 4, W / 4 + 4, H / 2 + M + 2, Math.PI);

    // ---- stands with crowd ----
    const crowdTex = canvasTex(1024, 256, (g, w, h) => {
      g.fillStyle = '#1a2030'; g.fillRect(0, 0, w, h);
      const shirts = ['#d8d8d8', '#c62828', '#1565c0', '#f9a825', '#2e7d32', '#ffffff', '#6a1b9a', '#ef6c00', '#263238'];
      for (let y = 6; y < h; y += 11) for (let x = 3; x < w; x += 7) {
        if (Math.random() < .12) continue;
        g.fillStyle = shirts[(Math.random() * shirts.length) | 0]; g.fillRect(x + Math.random(), y + 3, 5, 6);
        g.fillStyle = ['#f1c7a3', '#c68863', '#8d5a3b', '#5b3a29'][(Math.random() * 4) | 0]; g.beginPath(); g.arc(x + 2.5, y + 1, 1.8, 0, 7); g.fill();
      }
    }, [3, 1]);
    const seatMat = mat({ map: crowdTex, roughness: .9 });
    const concrete = mat({ color: '#3a4150', roughness: .9 });
    const roofMat = mat({ color: '#1c2230', roughness: .6, metalness: .3 });
    function stand(len, cx, cz, ry) {
      const g = new T.Group();
      for (let i = 0; i < 7; i++) { // stepped tiers rising away from the pitch
        const tier = new T.Mesh(geo(new T.BoxGeometry(len, 2.2 + i * 2.2, 3)), i % 3 === 2 ? concrete : seatMat);
        tier.position.set(0, (2.2 + i * 2.2) / 2, i * 3); tier.receiveShadow = true; g.add(tier);
      }
      const roof = new T.Mesh(geo(new T.BoxGeometry(len + 2, .6, 16)), roofMat); roof.position.set(0, 21, 13); g.add(roof);
      g.position.set(cx, 0, cz); g.rotation.y = ry; scene.add(g);
    }
    stand(H + 30, -(W / 2 + 12), 0, -Math.PI / 2); stand(H + 30, W / 2 + 12, 0, Math.PI / 2);
    stand(W + 40, 0, -(H / 2 + 26), Math.PI); stand(W + 40, 0, H / 2 + 26, 0);

    // ---- floodlights ----
    const lampMat = mat({ color: '#ffffff', emissive: '#fff8e0', emissiveIntensity: 2 });
    for (const [x, z] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
      const pole = new T.Mesh(geo(new T.CylinderGeometry(.5, .7, 40, 8)), concrete); pole.position.set(x * (W / 2 + 26), 20, z * (H / 2 + 24)); scene.add(pole);
      const lamp = new T.Mesh(geo(new T.BoxGeometry(7, 4, 1)), lampMat); lamp.position.set(x * (W / 2 + 26), 41, z * (H / 2 + 24)); lamp.lookAt(0, 0, 0); scene.add(lamp);
    }

    // ---- goals ----
    const postMat = mat({ color: '#ffffff', roughness: .3 });
    const netTex = canvasTex(64, 64, (g) => { g.clearRect(0, 0, 64, 64); g.strokeStyle = 'rgba(255,255,255,.85)'; g.lineWidth = 2; g.strokeRect(0, 0, 64, 64); }, [16, 5]);
    const netMat = mat({ map: netTex, transparent: true, side: T.DoubleSide, depthWrite: false, roughness: 1 }, T.MeshLambertMaterial);
    const GW = GOAL[1] - GOAL[0], GH = 5.2, GD = 4;
    function goal(endZ, dir) {
      const g = new T.Group();
      const cyl = (len, x, y, z, rx = 0, rz = 0) => { const m = new T.Mesh(geo(new T.CylinderGeometry(.22, .22, len, 10)), postMat); m.position.set(x, y, z); m.rotation.set(rx, 0, rz); m.castShadow = true; g.add(m); };
      cyl(GH, -GW / 2, GH / 2, 0); cyl(GH, GW / 2, GH / 2, 0); cyl(GW + .44, 0, GH, 0, 0, Math.PI / 2);
      const plane = (w, h, x, y, z, rx, ry) => { const m = new T.Mesh(geo(new T.PlaneGeometry(w, h)), netMat); m.position.set(x, y, z); m.rotation.set(rx, ry, 0); g.add(m); };
      plane(GW, GH, 0, GH / 2, dir * GD, 0, 0);
      plane(GD, GH, -GW / 2, GH / 2, dir * GD / 2, 0, Math.PI / 2); plane(GD, GH, GW / 2, GH / 2, dir * GD / 2, 0, Math.PI / 2);
      plane(GW, GD, 0, GH, dir * GD / 2, Math.PI / 2, 0);
      g.position.set(X((GOAL[0] + GOAL[1]) / 2), 0, endZ); scene.add(g);
    }
    goal(Z(0), -1); goal(Z(H), 1);

    // ---- players ----
    const skins = ['#f1c7a3', '#d9a07a', '#b87850', '#8d5a3b', '#5e3b28'].map(c => mat({ color: c, roughness: .8 }));
    const hairM = mat({ color: '#1d1612', roughness: .9 }), bootM = mat({ color: '#111111', roughness: .5 }), sockM = mat({ color: '#f4f4f4', roughness: .8 });
    const shade = (hex, f) => { const c = new T.Color(hex); c.multiplyScalar(f); return c; };
    function makePlayer(p) {
      const shirt = p.gk ? (p.team ? o.gkB : o.gkA) : (p.team ? o.colB : o.colA);
      const shirtM = mat({ color: shirt, roughness: .7 }), shortsM = mat({ color: shade(shirt, p.gk ? .55 : .35), roughness: .7 });
      const skin = skins[(Math.random() * skins.length) | 0];
      const root = new T.Group(), body = new T.Group(); root.add(body);
      const add = (g, m, x, y, z, parent = body) => { const s = new T.Mesh(geo(g), m); s.position.set(x, y, z); s.castShadow = true; parent.add(s); return s; };
      const limb = (x, y, upperM, lowerM, r1, len) => { const pivot = new T.Group(); pivot.position.set(x, y, 0); body.add(pivot);
        add(new T.CylinderGeometry(r1, r1 * .85, len * .55, 8), upperM, 0, -len * .27, 0, pivot);
        add(new T.CylinderGeometry(r1 * .85, r1 * .75, len * .5, 8), lowerM, 0, -len * .75, 0, pivot); return pivot; };
      const legL = limb(-.2, 1.05, shortsM, sockM, .17, 1.05), legR = limb(.2, 1.05, shortsM, sockM, .17, 1.05);
      for (const leg of [legL, legR]) add(new T.BoxGeometry(.24, .14, .42), bootM, 0, -1.03, .08, leg);
      add(new T.CylinderGeometry(.42, .34, 1.05, 14), shirtM, 0, 1.6, 0);
      add(new T.SphereGeometry(.42, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2), shirtM, 0, 2.1, 0).scale.set(1, .35, .8);
      add(new T.CylinderGeometry(.11, .12, .18, 8), skin, 0, 2.25, 0);
      add(new T.SphereGeometry(.3, 16, 12), skin, 0, 2.55, 0);
      add(new T.SphereGeometry(.31, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2.2), hairM, 0, 2.6, -.02);
      const armL = limb(-.52, 2.0, shirtM, skin, .1, .85), armR = limb(.52, 2.0, shirtM, skin, .1, .85);
      root.scale.setScalar(1.25); scene.add(root);
      return { root, body, legL, legR, armL, armR, phase: Math.random() * 6, heading: p.team ? 0 : Math.PI };
    }
    const figs = new Map(o.players.map(p => [p, makePlayer(p)]));

    // ---- ball ----
    const ballTex = canvasTex(256, 128, (g, w, h) => {
      g.fillStyle = '#fafafa'; g.fillRect(0, 0, w, h); g.fillStyle = '#16181d';
      for (let i = 0; i < 12; i++) { const x = (i % 6) * w / 6 + (i < 6 ? 0 : w / 12), y = i < 6 ? h * .3 : h * .72;
        g.beginPath(); for (let k = 0; k < 5; k++) { const a = k / 5 * Math.PI * 2 - Math.PI / 2; g.lineTo(x + Math.cos(a) * 13, y + Math.sin(a) * 13); } g.fill(); }
    });
    const ballMesh = new T.Mesh(geo(new T.SphereGeometry(.55, 28, 18)), mat({ map: ballTex, roughness: .4 }));
    ballMesh.castShadow = true; scene.add(ballMesh);

    // ---- control marker + name tag ----
    const ring = new T.Mesh(geo(new T.RingGeometry(1.7, 2.15, 48)), mat({ color: '#ffe14d', transparent: true, opacity: .95, side: T.DoubleSide }, T.MeshBasicMaterial));
    ring.rotation.x = -Math.PI / 2; ring.position.y = .04; scene.add(ring);
    const arrow = new T.Mesh(geo(new T.ConeGeometry(.45, .8, 3)), mat({ color: '#ffe14d' }, T.MeshBasicMaterial)); arrow.rotation.x = Math.PI; scene.add(arrow);
    const tagCanvas = document.createElement('canvas'); tagCanvas.width = 512; tagCanvas.height = 96;
    const tagTex = new T.CanvasTexture(tagCanvas); disposables.push(tagTex);
    const tag = new T.Sprite(mat({ map: tagTex, depthTest: false, transparent: true }, T.SpriteMaterial)); tag.scale.set(9, 1.7, 1); scene.add(tag);
    let tagFor = null;
    function setTag(name) {
      const g = tagCanvas.getContext('2d'); g.clearRect(0, 0, 512, 96);
      g.font = '600 44px system-ui,sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
      const tw = Math.min(500, g.measureText(name).width + 40);
      g.fillStyle = 'rgba(10,14,20,.72)'; g.beginPath(); g.roundRect ? g.roundRect(256 - tw / 2, 14, tw, 68, 34) : g.rect(256 - tw / 2, 14, tw, 68); g.fill();
      g.fillStyle = '#fff'; g.fillText(name, 256, 50); tagTex.needsUpdate = true;
    }

    // ---- camera ----
    const camPos = new T.Vector3(0, 40, 60), look = new T.Vector3();
    let aspect = 1, time = 0;
    const angleLerp = (a, b, k) => { let d = ((b - a + Math.PI) % (2 * Math.PI) + 2 * Math.PI) % (2 * Math.PI) - Math.PI; return a + d * k; };

    return {
      resize(w, h) { r.setSize(w, h, false); r.domElement.style.width = w + 'px'; r.domElement.style.height = h + 'px'; aspect = w / h; cam.aspect = aspect; cam.fov = aspect < .8 ? 58 : 44; cam.updateProjectionMatrix(); },
      render(s, dt) {
        time += dt;
        for (const [p, f] of figs) {
          f.root.position.set(X(p.x), 0, Z(p.y));
          const sp = Math.hypot(p.vx, p.vy);
          if (p.slide > 0) f.heading = Math.atan2(p.sdx, p.sdy);
          else if (sp > 1.5) f.heading = angleLerp(f.heading, Math.atan2(p.vx, p.vy), Math.min(1, dt * 12));
          else if (s.ball) f.heading = angleLerp(f.heading, Math.atan2(s.ball.x - p.x, s.ball.y - p.y), Math.min(1, dt * 4));
          f.root.rotation.y = f.heading;
          f.phase += dt * (4 + sp * .55);
          const amp = Math.min(1, sp / 16) * .85, sw = Math.sin(f.phase) * amp;
          f.legL.rotation.x = sw; f.legR.rotation.x = -sw; f.armL.rotation.x = -sw * .8; f.armR.rotation.x = sw * .8;
          f.body.position.y = Math.abs(Math.cos(f.phase)) * amp * .12;
          if (p.slide > 0) { f.body.rotation.x = -1.15; f.body.position.y = .35; f.legL.rotation.x = 1.3; f.legR.rotation.x = .9; }
          else if (p.stun > 0) { f.body.rotation.x = .45; f.body.rotation.z = .25; }
          else { f.body.rotation.x *= .8; f.body.rotation.z *= .8; f.body.rotation.x += sp > 12 ? .12 * .2 : 0; }
          if (p.gk) { f.armL.rotation.z = -.35; f.armR.rotation.z = .35; }
        }
        const b = s.ball, bsp = Math.hypot(b.vx, b.vy);
        const lift = !b.owner && bsp > 44 ? Math.min(1.6, (bsp - 44) / 12) : 0;
        ballMesh.position.set(X(b.x), .55 + lift, Z(b.y));
        ballMesh.rotation.x += b.vy * dt / .55; ballMesh.rotation.z -= b.vx * dt / .55;

        const c = s.ctrl;
        if (c) {
          ring.position.x = X(c.x); ring.position.z = Z(c.y); ring.visible = arrow.visible = tag.visible = true;
          arrow.position.set(X(c.x), 4.1 + Math.sin(time * 5) * .15, Z(c.y)); arrow.rotation.y += dt * 2;
          tag.position.set(X(c.x), 5.4, Z(c.y));
          if (tagFor !== c) { tagFor = c; setTag(c.name.split(' ').pop() || 'Player'); }
        }

        // broadcast camera behind the attacking direction, following the ball
        const portrait = aspect < .8;
        const fy = c ? b.y * .7 + c.y * .3 : b.y, fx = c ? b.x * .75 + c.x * .25 : b.x; // frame the ball and your player
        const tx = X(fx) * (portrait ? .85 : .6), tz = Math.max(-H / 2 + 12, Math.min(H / 2 - 12, Z(fy)));
        const want = new T.Vector3(tx * .9, portrait ? 30 : 34, tz + (portrait ? 30 : 40));
        const k = 1 - Math.exp(-dt * 3);
        camPos.lerp(want, k); look.lerp(new T.Vector3(tx * .85, 0, tz + (portrait ? 3 : -3)), k);
        cam.position.copy(camPos); cam.lookAt(look);
        r.render(scene, cam);
      },
      dispose() { for (const d of disposables) d.dispose(); r.dispose(); r.domElement.remove(); },
    };
  },
};
