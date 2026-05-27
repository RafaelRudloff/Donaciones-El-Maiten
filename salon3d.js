// ============================================================
//  Salón parroquial 3D · Three.js paramétrico
//  Piezas: 7 ventanas, 12 zinc techo, 14 cerchas, 22 paneles,
//  2 puertas, 4 latas barniz, 4 cajas clavos, 6 rollos aislante
//  Cada pieza pasa de wireframe a sólido al completarse.
//  Hover → la pieza se pinta de rojo + tooltip.
// ============================================================

(function () {
  const W = 11;    // largo del salón (m)
  const D = 6.5;   // ancho (m)
  const H = 2.6;   // altura muros
  const PEAK = 1.6;

  const COL_WIRE   = 0xa9c0e0;
  const COL_FLOOR  = 0xc9c7a8;
  const COL_GROUND = 0xb9c7a0;
  const COL_WOOD   = 0x6b3f1d;
  const COL_GLASS  = 0x9ea7af;
  const COL_ZINC   = 0x7c8389;
  const COL_BEAM   = 0xa67043;   // madera cercha
  const COL_PANEL  = 0xf2e8d0;
  const COL_CAN_LID  = 0x1f4ea8;
  const COL_CAN_BODY = 0xd9d4c2;
  const COL_BOX    = 0xb98b54;
  const COL_ROLL   = 0xe2d27a;
  const COL_HIGHLIGHT = 0xdc2626; // rojo hover

  let scene, camera, renderer, root;
  let pieces = { ventana: [], techo: [], cercha: [], panel: [], puerta: [], barniz: [], clavos: [], aislante: [] };
  let pendingFilled = null;
  let dragging = false, lastX = 0, lastY = 0, rotY = 0.6, rotX = 0.25;
  let mount;
  let hitMeshes = [];
  let raycaster, mouse;
  let onHover = null, onClick = null;
  let hovered = null; // { catId, idx }
  let mouseDown = false, downX = 0, downY = 0;

  function init(mountEl, opts = {}) {
    mount = mountEl;
    onHover = opts.onHover || null;
    onClick = opts.onClick || null;
    raycaster = new THREE.Raycaster();
    mouse = new THREE.Vector2();

    const width = mount.clientWidth;
    const height = Math.max(440, Math.round(width * 0.7));

    scene = new THREE.Scene();
    camera = new THREE.PerspectiveCamera(35, width / height, 0.1, 400);
    camera.position.set(0, 4, 20);

    renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setSize(width, height);
    mount.appendChild(renderer.domElement);

    scene.add(new THREE.AmbientLight(0xffffff, 0.85));
    const dir = new THREE.DirectionalLight(0xffffff, 0.55);
    dir.position.set(5, 10, 7);
    scene.add(dir);

    root = new THREE.Group();
    scene.add(root);

    const floor = new THREE.Mesh(
      new THREE.BoxGeometry(W + 0.4, 0.08, D + 0.4),
      new THREE.MeshLambertMaterial({ color: COL_FLOOR })
    );
    floor.position.y = -0.04;
    root.add(floor);

    // Pasto: textura procedural en canvas con tufts de distinto verde
    const grassCanvas = document.createElement('canvas');
    grassCanvas.width = grassCanvas.height = 256;
    const gctx = grassCanvas.getContext('2d');
    // base
    gctx.fillStyle = '#8ea96a';
    gctx.fillRect(0, 0, 256, 256);
    // manchas grandes más oscuras/claras
    for (let i = 0; i < 80; i++) {
      gctx.fillStyle = `hsla(${75 + Math.random()*30}, ${30 + Math.random()*20}%, ${30 + Math.random()*25}%, 0.55)`;
      gctx.beginPath();
      gctx.arc(Math.random()*256, Math.random()*256, 8 + Math.random()*22, 0, Math.PI*2);
      gctx.fill();
    }
    // tufts pequeños (pasto)
    for (let i = 0; i < 2200; i++) {
      gctx.fillStyle = `hsl(${75 + Math.random()*35}, ${30 + Math.random()*25}%, ${25 + Math.random()*30}%)`;
      gctx.fillRect(Math.random()*256, Math.random()*256, 1 + Math.random()*1.5, 1 + Math.random()*2);
    }
    // micro-puntos amarillos (flores)
    for (let i = 0; i < 120; i++) {
      gctx.fillStyle = `hsl(${45 + Math.random()*20}, 70%, ${55 + Math.random()*20}%)`;
      gctx.fillRect(Math.random()*256, Math.random()*256, 1, 1);
    }
    const grassTex = new THREE.CanvasTexture(grassCanvas);
    grassTex.wrapS = grassTex.wrapT = THREE.RepeatWrapping;
    grassTex.repeat.set(45, 45);
    grassTex.anisotropy = 4;

    const ground = new THREE.Mesh(
      new THREE.PlaneGeometry(320, 320),
      new THREE.MeshLambertMaterial({ map: grassTex })
    );
    ground.rotation.x = -Math.PI / 2;
    ground.position.y = -0.06;
    root.add(ground);

    buildMountains();
    buildClouds();
    buildFrame();
    buildCerchas();      // 14
    buildWindows();      // 7
    buildDoors();        // 2
    buildPanelsWall();   // 22
    buildRoofPanels();   // 12
    buildAccessories();  // 4 + 4 + 6

    renderer.domElement.style.cursor = 'grab';
    renderer.domElement.addEventListener('pointerdown', (e) => {
      mouseDown = true; dragging = false;
      downX = lastX = e.clientX; downY = lastY = e.clientY;
      renderer.domElement.setPointerCapture(e.pointerId);
    });
    renderer.domElement.addEventListener('pointerup', (e) => {
      if (mouseDown && !dragging) {
        // Click: raycast y avisar
        const rect = renderer.domElement.getBoundingClientRect();
        mouse.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
        mouse.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
        raycaster.setFromCamera(mouse, camera);
        const hits = raycaster.intersectObjects(hitMeshes, false);
        if (hits.length && onClick) onClick(hits[0].object.userData);
      }
      mouseDown = false; dragging = false;
      renderer.domElement.style.cursor = 'grab';
    });
    renderer.domElement.addEventListener('pointermove', (e) => {
      if (mouseDown) {
        if (!dragging && Math.abs(e.clientX - downX) + Math.abs(e.clientY - downY) > 5) {
          dragging = true;
          renderer.domElement.style.cursor = 'grabbing';
        }
        if (dragging) {
          const dx = e.clientX - lastX, dy = e.clientY - lastY;
          lastX = e.clientX; lastY = e.clientY;
          rotY += dx * 0.008;
          rotX = Math.max(-0.2, Math.min(0.7, rotX + dy * 0.005));
        }
        return;
      }
      const rect = renderer.domElement.getBoundingClientRect();
      mouse.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      mouse.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(mouse, camera);
      const hits = raycaster.intersectObjects(hitMeshes, false);
      const target = hits.length ? hits[0].object.userData : null;
      setHover(target);
      renderer.domElement.style.cursor = target ? 'pointer' : 'grab';
      if (onHover) onHover(target, { x: e.clientX, y: e.clientY });
    });
    renderer.domElement.addEventListener('pointerleave', () => {
      setHover(null);
      if (onHover) onHover(null);
    });

    window.addEventListener('resize', onResize);
    animate();

    if (pendingFilled) { applyFilled(pendingFilled); pendingFilled = null; }
  }

  function onResize() {
    if (!mount) return;
    const width = mount.clientWidth;
    const height = Math.max(440, Math.round(width * 0.7));
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
    renderer.setSize(width, height);
  }

  // Hit invisible
  function addHit(grp, size, catId, idx) {
    const hit = new THREE.Mesh(
      new THREE.BoxGeometry(size.x, size.y, size.z),
      new THREE.MeshBasicMaterial({ visible: false })
    );
    grp.add(hit);
    hit.userData = { catId, idx };
    hitMeshes.push(hit);
    return hit;
  }

  // ===== Nubes =====
  function buildClouds() {
    const cloudMat = new THREE.MeshLambertMaterial({
      color: 0xffffff, transparent: true, opacity: 0.92, flatShading: true,
    });
    const cloudMatShade = new THREE.MeshLambertMaterial({
      color: 0xe8eef5, transparent: true, opacity: 0.85, flatShading: true,
    });
    const N = 22;
    for (let i = 0; i < N; i++) {
      const cloud = new THREE.Group();
      const puffs = 4 + Math.floor(Math.random() * 5); // 4–8 bolitas
      const sizeScale = 0.9 + Math.random() * 1.2;
      for (let p = 0; p < puffs; p++) {
        const r = (1.6 + Math.random() * 1.6) * sizeScale;
        const puff = new THREE.Mesh(
          new THREE.SphereGeometry(r, 8, 6),
          p === 0 || Math.random() > 0.7 ? cloudMat : cloudMatShade
        );
        puff.position.set(
          (Math.random() - 0.5) * 6 * sizeScale,
          (Math.random() - 0.5) * 1.2,
          (Math.random() - 0.5) * 3 * sizeScale
        );
        puff.scale.y = 0.55 + Math.random() * 0.2; // achatar (nubes son más anchas que altas)
        cloud.add(puff);
      }
      const ang = (i / N) * Math.PI * 2 + Math.random() * 0.5;
      const dist = 35 + Math.random() * 65;
      const y = 28 + Math.random() * 28;
      cloud.position.set(Math.cos(ang) * dist, y, Math.sin(ang) * dist);
      cloud.rotation.y = Math.random() * Math.PI * 2;
      root.add(cloud);
    }
  }

  // ===== Cordillera andina =====
  // Cerros construidos a partir de IcosahedronGeometry deformada:
  // se "empuja" hacia arriba con ruido pseudo-aleatorio para conseguir
  // siluetas orgánicas (no cónicas) tipo Andes.
  function buildMountains() {
    // Ruido simple basado en seno de combinaciones
    function noise(x, y, z, seed = 0) {
      return (
        Math.sin(x * 1.3 + seed * 0.7) * 0.5 +
        Math.sin(z * 1.7 + seed * 1.1) * 0.3 +
        Math.sin(x * 4.1 + z * 3.7 + seed) * 0.15 +
        Math.sin(y * 2.3 + x * 5.1) * 0.1
      );
    }

    // Construye una montaña deformando una icosfera achatada
    function makeMountain(r, h, color, snowFrac) {
      const grp = new THREE.Group();
      const seed = Math.random() * 100;

      // Geometría base: icosfera detallada
      const geom = new THREE.IcosahedronGeometry(r, 3);
      const pos = geom.attributes.position;
      const v = new THREE.Vector3();
      let maxY = 0;

      for (let i = 0; i < pos.count; i++) {
        v.fromBufferAttribute(pos, i);
        // Achatar mitad inferior (queda solo la parte superior de la esfera)
        let y = Math.max(0, v.y);
        // Estirar verticalmente a la altura objetivo
        y = (y / r) * h;
        // Distorsión radial: cuanto más arriba, más estrecho (silueta de cerro)
        const heightFactor = y / h; // 0 abajo, 1 cima
        const taper = 1 - heightFactor * 0.55; // se angosta hacia arriba
        // Ruido en XZ para que el contorno sea irregular
        const n1 = noise(v.x * 0.7, y * 0.5, v.z * 0.7, seed);
        const xzScale = taper * (1 + n1 * 0.35);
        const newX = v.x * xzScale;
        const newZ = v.z * xzScale;
        // Ruido vertical: agrega lomas y depresiones
        const n2 = noise(v.x * 1.1, 0, v.z * 1.1, seed + 7);
        const newY = y + n2 * h * 0.18 * heightFactor;
        const finalY = Math.max(0, newY);
        pos.setXYZ(i, newX, finalY, newZ);
        if (finalY > maxY) maxY = finalY;
      }
      geom.computeVertexNormals();

      const rockMat = new THREE.MeshLambertMaterial({ color, flatShading: true });
      grp.add(new THREE.Mesh(geom, rockMat));

      // Casquete de nieve: otra icosfera, posicionada arriba, con borde inferior irregular
      if (snowFrac > 0) {
        const snowH = maxY * snowFrac;
        const snowR = r * (snowFrac * 0.9 + 0.18);
        const sgeom = new THREE.IcosahedronGeometry(snowR, 2);
        const sp = sgeom.attributes.position;
        const sseed = Math.random() * 100;
        for (let i = 0; i < sp.count; i++) {
          v.fromBufferAttribute(sp, i);
          let y = Math.max(0, v.y);
          y = (y / snowR) * snowH;
          const heightFactor = y / snowH;
          const taper = 1 - heightFactor * 0.55;
          const n1 = noise(v.x * 1.5, y, v.z * 1.5, sseed);
          // Mucho ruido en la base de la nieve para línea de nieve serpenteante
          const baseRough = (1 - heightFactor) * 0.55;
          const xzScale = taper * (1 + n1 * (0.25 + baseRough));
          const newX = v.x * xzScale;
          const newZ = v.z * xzScale;
          const n2 = noise(v.x, 0, v.z, sseed + 11);
          const newY = Math.max(0, y + n2 * snowH * 0.25 - baseRough * snowH * 0.3);
          sp.setXYZ(i, newX, newY, newZ);
        }
        sgeom.computeVertexNormals();
        const snowMat = new THREE.MeshLambertMaterial({ color: 0xf3f6fa, flatShading: true });
        const snow = new THREE.Mesh(sgeom, snowMat);
        snow.position.y = maxY - snowH * 0.92;
        grp.add(snow);
      }
      return grp;
    }

    // 4 anillos, todos sin nieve, alejados del salón
    const anillos = [
      // [n, distMin, distRange, hMin, hRange, rMin, rRange, palette, snowMin, snowRange]
      [32, 38, 8,  6,   4,   3.2, 1.4,
        [0x5e5042, 0x4a3f33, 0x6b5d4d, 0x3f3528, 0x665949, 0x55483a, 0x594c3d], 0, 0],
      [38, 55, 10, 10,  5,   4.0, 1.7,
        [0x7a7468, 0x827b6c, 0x6b6660, 0x5e574c, 0x6f6a5e, 0x736d60, 0x655e52], 0, 0],
      [44, 78, 12, 15,  6,   5.0, 1.9,
        [0x88909c, 0x7d8693, 0x939aa6, 0x8a939f, 0x7a8390, 0x848d99, 0x6f7a85], 0, 0],
      [40, 105, 18, 22, 8,   6.5, 2.6,
        [0xa9b3bf, 0xb4bdc7, 0x9faabb, 0xb9c1cc, 0xa1abb8, 0xafb9c4, 0x9aa5b2], 0, 0],
    ];

    anillos.forEach(([n, dMin, dRange, hMin, hRange, rMin, rRange, palette, sMin, sRange]) => {
      for (let i = 0; i < n; i++) {
        const ang = (i / n) * Math.PI * 2 + (Math.random() - 0.5) * 0.35;
        const dist = dMin + Math.random() * dRange;
        const h = hMin + Math.random() * hRange;
        const r = rMin + Math.random() * rRange;
        const snow = sMin + Math.random() * sRange;
        const color = palette[Math.floor(Math.random() * palette.length)];
        const m = makeMountain(r, h, color, snow);
        m.position.set(Math.cos(ang) * dist, -0.05, Math.sin(ang) * dist);
        m.rotation.y = Math.random() * Math.PI * 2;
        root.add(m);
      }
    });
  }

  // ===== Estructura wireframe básica (sin cerchas, esas son piezas aparte) =====
  function buildFrame() {
    const mat = new THREE.LineBasicMaterial({ color: COL_WIRE });
    function line(p1, p2) {
      const g = new THREE.BufferGeometry().setFromPoints([
        new THREE.Vector3(...p1), new THREE.Vector3(...p2)
      ]);
      root.add(new THREE.LineSegments(g, mat));
    }
    // Vigas perimetrales superiores
    line([-W/2, H, -D/2], [W/2, H, -D/2]);
    line([-W/2, H,  D/2], [W/2, H,  D/2]);
    line([-W/2, H, -D/2], [-W/2, H, D/2]);
    line([ W/2, H, -D/2], [ W/2, H, D/2]);
    // Cumbrera
    line([-W/2, H + PEAK, 0], [W/2, H + PEAK, 0]);
    // Borde de piso
    line([-W/2, 0, -D/2], [W/2, 0, -D/2]);
    line([-W/2, 0,  D/2], [W/2, 0,  D/2]);
    line([-W/2, 0, -D/2], [-W/2, 0, D/2]);
    line([ W/2, 0, -D/2], [ W/2, 0, D/2]);
  }

  // ===== Cerchas (14, distribuidas a lo largo del salón) =====
  function buildCerchas() {
    const N = 14;
    const slope = Math.atan2(PEAK, D/2);
    const rafterLen = Math.hypot(D/2, PEAK);
    const beamT = 0.08; // grosor de viga

    for (let i = 0; i < N; i++) {
      const x = -W/2 + (i + 0.5) * (W / N);
      const grp = new THREE.Group();
      grp.position.x = x;

      // Wireframe: 3 segmentos (rafter izq, rafter der, tirante)
      const lmat = new THREE.LineBasicMaterial({ color: COL_WIRE });
      function lineLocal(p1, p2) {
        const g = new THREE.BufferGeometry().setFromPoints([
          new THREE.Vector3(...p1), new THREE.Vector3(...p2)
        ]);
        return new THREE.LineSegments(g, lmat);
      }
      const wfGroup = new THREE.Group();
      wfGroup.add(lineLocal([0, H, -D/2], [0, H + PEAK, 0]));
      wfGroup.add(lineLocal([0, H,  D/2], [0, H + PEAK, 0]));
      wfGroup.add(lineLocal([0, H, -D/2], [0, H,  D/2]));
      grp.add(wfGroup);

      // Sólido: 3 vigas de madera
      const beamMat = new THREE.MeshLambertMaterial({ color: COL_BEAM });
      const solidGroup = new THREE.Group();
      // Tirante horizontal
      const tirante = new THREE.Mesh(new THREE.BoxGeometry(beamT, beamT, D), beamMat);
      tirante.position.set(0, H, 0);
      solidGroup.add(tirante);
      // Rafter izquierdo (z<0)
      const r1 = new THREE.Mesh(new THREE.BoxGeometry(beamT, beamT, rafterLen), beamMat);
      r1.position.set(0, H + PEAK/2, -D/4);
      r1.rotation.x = -slope;
      solidGroup.add(r1);
      // Rafter derecho (z>0)
      const r2 = new THREE.Mesh(new THREE.BoxGeometry(beamT, beamT, rafterLen), beamMat);
      r2.position.set(0, H + PEAK/2,  D/4);
      r2.rotation.x =  slope;
      solidGroup.add(r2);
      solidGroup.visible = false;
      grp.add(solidGroup);

      // Hit: caja delgada en el plano YZ a la altura del techo
      addHit(grp, { x: 0.25, y: PEAK + 0.3, z: D + 0.3 }, 'cercha', i);
      // Pero la caja debe estar centrada en H+PEAK/2... ajustar:
      const lastHit = hitMeshes[hitMeshes.length - 1];
      lastHit.position.set(0, H + PEAK/2, 0);

      root.add(grp);
      pieces.cercha[i] = { wf: wfGroup, solid: solidGroup };
    }
  }

  // ===== Ventanas (7) =====
  // Convención: localmente la cara "exterior" (decorada) está en +z.
  // Por lo tanto orientamos el grupo con ry tal que +localZ apunte hacia afuera.
  function buildWindows() {
    const ww = 1.4, wh = 1.1;
    const yC = H * 0.55;
    const positions = [
      // Frontal (pared z=-D/2): afuera es -z → ry = π
      { x: -3.0, y: yC, z: -D/2, ry: Math.PI },
      { x:  3.0, y: yC, z: -D/2, ry: Math.PI },
      // Trasera (z=+D/2): afuera es +z → ry = 0
      { x: -3.0, y: yC, z:  D/2, ry: 0 },
      { x:  3.0, y: yC, z:  D/2, ry: 0 },
      // Lateral oeste (x=-W/2): afuera es -x → ry = -π/2
      { x: -W/2, y: yC, z: -1.4, ry: -Math.PI/2 },
      { x: -W/2, y: yC, z:  1.4, ry: -Math.PI/2 },
      // Lateral este (x=+W/2): afuera es +x → ry = +π/2
      { x:  W/2, y: yC, z:  0,    ry:  Math.PI/2 },
    ];

    positions.forEach((p, i) => {
      const grp = new THREE.Group();
      grp.position.set(p.x, p.y, p.z);
      grp.rotation.y = p.ry;

      // Wireframe (caja delgada)
      const wf = new THREE.LineSegments(
        new THREE.EdgesGeometry(new THREE.BoxGeometry(ww, wh, 0.12)),
        new THREE.LineBasicMaterial({ color: COL_WIRE })
      );
      grp.add(wf);

      // Sólido: marco + vidrio + cruceta, con la cara visible en +localZ (afuera)
      const solid = new THREE.Group();
      const frame = new THREE.Mesh(
        new THREE.BoxGeometry(ww, wh, 0.08),
        new THREE.MeshLambertMaterial({ color: COL_WOOD })
      );
      solid.add(frame);
      const glass = new THREE.Mesh(
        new THREE.BoxGeometry(ww * 0.86, wh * 0.78, 0.04),
        new THREE.MeshLambertMaterial({ color: COL_GLASS })
      );
      glass.position.z = 0.045;
      solid.add(glass);
      const cross = new THREE.Mesh(
        new THREE.BoxGeometry(0.04, wh * 0.78, 0.06),
        new THREE.MeshLambertMaterial({ color: COL_WOOD })
      );
      cross.position.z = 0.055;
      solid.add(cross);
      solid.visible = false;
      grp.add(solid);

      addHit(grp, { x: ww, y: wh, z: 0.2 }, 'ventana', i);
      root.add(grp);
      pieces.ventana[i] = { wf, solid };
    });
  }

  // ===== Puertas (2: frontal + trasera) =====
  function buildDoors() {
    const dw = 1.3, dh = 2.1;
    const positions = [
      // Frontal: muro z=-D/2, afuera es -z → ry=π (manija mira hacia afuera)
      { x: 0, z: -D/2, ry: Math.PI },
      // Trasera: muro z=+D/2, afuera es +z → ry=0
      { x: 0, z:  D/2, ry: 0 },
    ];

    positions.forEach((p, i) => {
      const grp = new THREE.Group();
      grp.position.set(p.x, dh/2, p.z);
      grp.rotation.y = p.ry;

      const wf = new THREE.LineSegments(
        new THREE.EdgesGeometry(new THREE.BoxGeometry(dw, dh, 0.12)),
        new THREE.LineBasicMaterial({ color: COL_WIRE })
      );
      grp.add(wf);

      const solid = new THREE.Group();
      const slab = new THREE.Mesh(
        new THREE.BoxGeometry(dw, dh, 0.1),
        new THREE.MeshLambertMaterial({ color: COL_WOOD })
      );
      solid.add(slab);
      const handle = new THREE.Mesh(
        new THREE.SphereGeometry(0.05, 12, 8),
        new THREE.MeshLambertMaterial({ color: 0xd4b873 })
      );
      handle.position.set(dw/2 - 0.18, 0, 0.07); // manija en cara exterior
      solid.add(handle);
      solid.visible = false;
      grp.add(solid);

      addHit(grp, { x: dw, y: dh, z: 0.2 }, 'puerta', i);
      root.add(grp);
      pieces.puerta[i] = { wf, solid };
    });
  }

  // ===== Paneles murales (22) =====
  function buildPanelsWall() {
    const pw = 1.5, ph = H - 0.1;
    const positions = [];
    // Oeste (x=-W/2): afuera -x → ry = -π/2
    for (let i = 0; i < 6; i++)
      positions.push({ x: -W/2, y: H/2, z: -D/2 + 0.5 + i*(D-1)/5, ry: -Math.PI/2 });
    // Este (x=+W/2): afuera +x → ry = +π/2
    for (let i = 0; i < 6; i++)
      positions.push({ x:  W/2, y: H/2, z: -D/2 + 0.5 + i*(D-1)/5, ry:  Math.PI/2 });
    // Frontal (z=-D/2): afuera -z → ry = π
    for (let i = 0; i < 5; i++)
      positions.push({ x: -W/2 + 1.5 + i*(W-3)/4, y: H/2, z: -D/2, ry: Math.PI });
    // Trasera (z=+D/2): afuera +z → ry = 0
    for (let i = 0; i < 5; i++)
      positions.push({ x: -W/2 + 1.5 + i*(W-3)/4, y: H/2, z:  D/2, ry: 0 });

    positions.slice(0, 22).forEach((p, i) => {
      const grp = new THREE.Group();
      grp.position.set(p.x, p.y, p.z);
      grp.rotation.y = p.ry;

      const wf = new THREE.LineSegments(
        new THREE.EdgesGeometry(new THREE.BoxGeometry(pw, ph, 0.05)),
        new THREE.LineBasicMaterial({ color: COL_WIRE })
      );
      grp.add(wf);

      const solid = new THREE.Mesh(
        new THREE.BoxGeometry(pw, ph, 0.04),
        new THREE.MeshLambertMaterial({ color: COL_PANEL })
      );
      solid.visible = false;
      grp.add(solid);

      addHit(grp, { x: pw, y: ph, z: 0.08 }, 'panel', i);
      root.add(grp);
      pieces.panel[i] = { wf, solid };
    });
  }

  // ===== Techo (12 chapas de zinc, 6 por agua) =====
  function buildRoofPanels() {
    const slope = Math.atan2(PEAK, D/2);
    const pw = W / 6;
    const pl = Math.hypot(D/2, PEAK);
    const ph = 0.06;

    for (let side = 0; side < 2; side++) {
      const sign = side === 0 ? -1 : 1;
      const rot = side === 0 ? -slope : slope;
      for (let i = 0; i < 6; i++) {
        const x = -W/2 + pw/2 + i * pw;
        const grp = new THREE.Group();
        grp.position.set(x, H + PEAK/2, sign * D/4);
        grp.rotation.x = rot;

        const wf = new THREE.LineSegments(
          new THREE.EdgesGeometry(new THREE.BoxGeometry(pw * 0.98, ph, pl * 0.98)),
          new THREE.LineBasicMaterial({ color: COL_WIRE })
        );
        grp.add(wf);

        const solid = new THREE.Mesh(
          new THREE.BoxGeometry(pw * 0.98, ph * 1.4, pl * 0.98),
          new THREE.MeshLambertMaterial({ color: COL_ZINC })
        );
        solid.visible = false;
        grp.add(solid);

        addHit(grp, { x: pw * 0.98, y: ph * 2, z: pl * 0.98 }, 'techo', side * 6 + i);
        root.add(grp);
        pieces.techo[side * 6 + i] = { wf, solid };
      }
    }
  }

  // ===== Accesorios =====
  function buildAccessories() {
    // Latas barniz (4): cilindros con tapa azul
    const barnizPos = [
      [-W/2 - 1.2, 0.25, -1.2],
      [-W/2 - 1.2, 0.25,  1.2],
      [ W/2 + 1.2, 0.25, -1.2],
      [ W/2 + 1.2, 0.25,  1.2],
    ];
    barnizPos.forEach((p, i) => {
      const grp = new THREE.Group();
      grp.position.set(...p);
      const wf = new THREE.LineSegments(
        new THREE.EdgesGeometry(new THREE.CylinderGeometry(0.28, 0.28, 0.5, 14)),
        new THREE.LineBasicMaterial({ color: COL_WIRE })
      );
      grp.add(wf);
      const solid = new THREE.Group();
      const body = new THREE.Mesh(
        new THREE.CylinderGeometry(0.28, 0.28, 0.5, 24),
        new THREE.MeshLambertMaterial({ color: COL_CAN_BODY })
      );
      solid.add(body);
      const lid = new THREE.Mesh(
        new THREE.CylinderGeometry(0.29, 0.29, 0.06, 24),
        new THREE.MeshLambertMaterial({ color: COL_CAN_LID })
      );
      lid.position.y = 0.28;
      solid.add(lid);
      solid.visible = false;
      grp.add(solid);
      addHit(grp, { x: 0.6, y: 0.6, z: 0.6 }, 'barniz', i);
      root.add(grp);
      pieces.barniz[i] = { wf, solid };
    });

    // Cajas clavos (4): cubos
    const clavosPos = [
      [-W/2 - 1.2, 0.25, -D/2 + 0.5],
      [-W/2 - 1.2, 0.25,  D/2 - 0.5],
      [ W/2 + 1.2, 0.25, -D/2 + 0.5],
      [ W/2 + 1.2, 0.25,  D/2 - 0.5],
    ];
    clavosPos.forEach((p, i) => {
      const grp = new THREE.Group();
      grp.position.set(...p);
      const wf = new THREE.LineSegments(
        new THREE.EdgesGeometry(new THREE.BoxGeometry(0.5, 0.4, 0.5)),
        new THREE.LineBasicMaterial({ color: COL_WIRE })
      );
      grp.add(wf);
      const solid = new THREE.Mesh(
        new THREE.BoxGeometry(0.5, 0.4, 0.5),
        new THREE.MeshLambertMaterial({ color: COL_BOX })
      );
      solid.visible = false;
      grp.add(solid);
      addHit(grp, { x: 0.55, y: 0.45, z: 0.55 }, 'clavos', i);
      root.add(grp);
      pieces.clavos[i] = { wf, solid };
    });

    // Rollos aislante (6): cilindros acostados
    for (let i = 0; i < 6; i++) {
      const grp = new THREE.Group();
      grp.position.set(-W/2 + 1 + i * 1.7, 0.25, -D/2 - 1.3);
      grp.rotation.z = Math.PI / 2;
      const wf = new THREE.LineSegments(
        new THREE.EdgesGeometry(new THREE.CylinderGeometry(0.22, 0.22, 0.8, 14)),
        new THREE.LineBasicMaterial({ color: COL_WIRE })
      );
      grp.add(wf);
      const solid = new THREE.Mesh(
        new THREE.CylinderGeometry(0.22, 0.22, 0.8, 24),
        new THREE.MeshLambertMaterial({ color: COL_ROLL })
      );
      solid.visible = false;
      grp.add(solid);
      addHit(grp, { x: 0.5, y: 0.9, z: 0.5 }, 'aislante', i);
      root.add(grp);
      pieces.aislante[i] = { wf, solid };
    }
  }

  // ===== Highlight rojo en hover =====
  // Recorre todos los materiales (LineBasic en wf, MeshLambert en solid) y los pinta de rojo.
  // En la primera vez guarda el color original en material._orig.
  function tintPiece(p, color) {
    function visit(obj) {
      if (obj.material && obj.material.color) {
        if (obj.material._orig === undefined) obj.material._orig = obj.material.color.getHex();
        obj.material.color.setHex(color === null ? obj.material._orig : color);
      }
      if (obj.children) obj.children.forEach(visit);
    }
    if (!p) return;
    if (p.wf) visit(p.wf);
    if (p.solid) visit(p.solid);
  }

  function setHover(target) {
    if (hovered && (!target || hovered.catId !== target.catId || hovered.idx !== target.idx)) {
      const prev = pieces[hovered.catId]?.[hovered.idx];
      tintPiece(prev, null);
      hovered = null;
    }
    if (target && (!hovered || hovered.catId !== target.catId || hovered.idx !== target.idx)) {
      const p = pieces[target.catId]?.[target.idx];
      if (p) { tintPiece(p, COL_HIGHLIGHT); hovered = { catId: target.catId, idx: target.idx }; }
    }
  }

  function animate() {
    requestAnimationFrame(animate);
    if (root) {
      root.rotation.y += (rotY - root.rotation.y) * 0.12;
      root.rotation.x += (rotX - root.rotation.x) * 0.12;
    }
    renderer.render(scene, camera);
  }

  function applyFilled(filled) {
    Object.keys(pieces).forEach(k => {
      const list = pieces[k]; const flags = filled[k] || [];
      list.forEach((p, i) => {
        const on = !!flags[i];
        if (p.solid) p.solid.visible = on;
        if (p.wf) p.wf.visible = !on;
      });
    });
  }

  window.salon3D = {
    init,
    update(filled) {
      if (!scene) { pendingFilled = filled; return; }
      applyFilled(filled);
    }
  };
})();
