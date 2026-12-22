"use client";

import React, { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { DESTINATIONS, type DestinationId } from "@/data/circuits";

interface Props {
  selected: DestinationId;
  onSelect: (id: DestinationId) => void;
}

// Simplified Kenya outline (lon, lat), clockwise from the south-west
const OUTLINE: [number, number][] = [
  [33.91, -1.0], [34.0, 0.4], [34.45, 1.25], [34.08, 3.0], [34.38, 4.25], [35.3, 4.62], [35.83, 4.45],
  [35.95, 5.02], [36.9, 4.45], [38.4, 3.6], [39.5, 3.48], [40.98, 3.98], [41.88, 3.96], [41.0, 2.7],
  [40.98, 1.0], [41.6, -1.68], [40.9, -2.1], [40.12, -2.6], [39.66, -4.05], [39.2, -4.68], [38.4, -3.6],
  [37.7, -3.1], [37.6, -3.45], [34.9, -1.05],
];

const LON_MIN = 33.4, LON_MAX = 42.3, LAT_MIN = -5.1, LAT_MAX = 5.4;
const MAP_W = 10;
    type LabelPos = { dx: number; dy: number; anchor: "above" | "below" | "left" | "right" };
    const LABEL_POS: Partial<Record<DestinationId, LabelPos>> = {
      mara: { dx: -14, dy: 0, anchor: "left" },
      laikipia: { dx: -14, dy: -4, anchor: "left" },
      samburu: { dx: 0, dy: -8, anchor: "above" },
      nairobi: { dx: 16, dy: 0, anchor: "right" },
      amboseli: { dx: -14, dy: 2, anchor: "left" },
      diani: { dx: 0, dy: 4, anchor: "below" },
    };
    const LABEL_POS_NARROW: Partial<Record<DestinationId, LabelPos>> = {
      mara: { dx: 44, dy: 12, anchor: "below" },
      laikipia: { dx: -12, dy: -2, anchor: "left" },
      samburu: { dx: 6, dy: -8, anchor: "above" },
      nairobi: { dx: 14, dy: 2, anchor: "right" },
      amboseli: { dx: -12, dy: 2, anchor: "left" },
      diani: { dx: 0, dy: 4, anchor: "below" },
    };

function project(lon: number, lat: number): [number, number] {
  const x = ((lon - LON_MIN) / (LON_MAX - LON_MIN) - 0.5) * MAP_W;
  const z = -((lat - LAT_MIN) / (LAT_MAX - LAT_MIN) - 0.5) * MAP_W * ((LAT_MAX - LAT_MIN) / (LON_MAX - LON_MIN));
  return [x, z];
}

function makeTexture(kind: "sandstone" | "ocean"): THREE.CanvasTexture {
  const c = document.createElement("canvas");
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext("2d")!;
  if (kind === "sandstone") {
    ctx.fillStyle = "#D9C39C";
    ctx.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 5200; i++) {
      const v = Math.random();
      ctx.fillStyle = v > 0.6 ? "rgba(140,110,70,0.16)" : v > 0.3 ? "rgba(255,244,220,0.22)" : "rgba(164,74,45,0.07)";
      ctx.fillRect(Math.random() * 512, Math.random() * 512, 1 + Math.random() * 3, 1 + Math.random() * 2);
    }
    ctx.strokeStyle = "rgba(120,92,55,0.10)";
    for (let y = 0; y < 512; y += 14) {
      ctx.beginPath();
      for (let x = 0; x <= 512; x += 8) {
        const yy = y + Math.sin(x * 0.03 + y) * 3;
        if (x === 0) ctx.moveTo(x, yy);
        else ctx.lineTo(x, yy);
      }
      ctx.stroke();
    }
  } else {
    ctx.fillStyle = "#1C1712";
    ctx.fillRect(0, 0, 512, 512);
    ctx.strokeStyle = "rgba(197,155,95,0.07)";
    for (let i = 0; i < 512; i += 16) {
      ctx.beginPath();
      ctx.moveTo(i, 0);
      ctx.lineTo(i, 512);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(0, i);
      ctx.lineTo(512, i);
      ctx.stroke();
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export default function KenyaSafariMap3D({ selected, onSelect }: Props) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const labelLayerRef = useRef<HTMLDivElement | null>(null);
  const [failed, setFailed] = useState(false);
  const [ready, setReady] = useState(false);
  const selectedRef = useRef<DestinationId>(selected);
  const onSelectRef = useRef(onSelect);
  const applySelectionRef = useRef<((id: DestinationId) => void) | null>(null);

  useEffect(() => {
    onSelectRef.current = onSelect;
  }, [onSelect]);

  useEffect(() => {
    selectedRef.current = selected;
    applySelectionRef.current?.(selected);
  }, [selected]);

  useEffect(() => {
    const mount = mountRef.current;
    const labelLayer = labelLayerRef.current;
    if (!mount || !labelLayer) return;
    const mountEl = mount;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: "high-performance" });
    } catch {
      setFailed(true);
      return;
    }

    const width = mount.clientWidth || 600;
    const height = mount.clientHeight || 480;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(width, height);
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.05;
    renderer.domElement.style.display = "block";
    renderer.domElement.style.touchAction = "pan-y";
    mount.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(38, width / height, 0.1, 200);

    scene.add(new THREE.HemisphereLight(0xfff1d6, 0x2a1d12, 0.9));
    const key = new THREE.DirectionalLight(0xffe2b8, 2.4);
    key.position.set(-6, 12, 7);
    key.castShadow = true;
    key.shadow.mapSize.set(1024, 1024);
    key.shadow.camera.left = -12;
    key.shadow.camera.right = 12;
    key.shadow.camera.top = 12;
    key.shadow.camera.bottom = -12;
    scene.add(key);
    const rim = new THREE.DirectionalLight(0xc59b5f, 0.9);
    rim.position.set(8, 4, -6);
    scene.add(rim);

    const root = new THREE.Group();
    scene.add(root);

    // Base plinth (brushed dark timber with brass inlay)
    const plinth = new THREE.Mesh(
      new THREE.BoxGeometry(13.6, 0.42, 13.6),
      new THREE.MeshStandardMaterial({ color: 0x241c15, roughness: 0.55, metalness: 0.25 })
    );
    plinth.position.y = -0.62;
    plinth.receiveShadow = true;
    root.add(plinth);
    const inlay = new THREE.Mesh(
      new THREE.BoxGeometry(13.1, 0.02, 13.1),
      new THREE.MeshStandardMaterial({ color: 0x1c1712, roughness: 0.8, map: makeTexture("ocean") })
    );
    inlay.position.y = -0.4;
    inlay.receiveShadow = true;
    root.add(inlay);
    const brassFrame = new THREE.Mesh(
      new THREE.BoxGeometry(13.7, 0.06, 13.7),
      new THREE.MeshStandardMaterial({ color: 0xc59b5f, roughness: 0.3, metalness: 0.85 })
    );
    brassFrame.position.y = -0.82;
    root.add(brassFrame);

    // Kenya relief
    const shape = new THREE.Shape();
    OUTLINE.forEach(([lon, lat], i) => {
      const [x, z] = project(lon, lat);
      if (i === 0) shape.moveTo(x, -z);
      else shape.lineTo(x, -z);
    });
    shape.closePath();
    const depth = 0.55;
    const geo = new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: true, bevelThickness: 0.06, bevelSize: 0.06, bevelSegments: 3, curveSegments: 8 });
    geo.rotateX(-Math.PI / 2);
    const sandTex = makeTexture("sandstone");
    const sideMat = new THREE.MeshStandardMaterial({ color: 0x8a6a42, roughness: 0.5, metalness: 0.35 });
    const topMat = new THREE.MeshStandardMaterial({ map: sandTex, color: 0xe6d3ae, roughness: 0.82, metalness: 0.05 });
    const land = new THREE.Mesh(geo, [topMat, sideMat]);
    land.castShadow = true;
    land.receiveShadow = true;
    root.add(land);

    // Brass coastline edge
    const edgePts = OUTLINE.map(([lon, lat]) => {
      const [x, z] = project(lon, lat);
      return new THREE.Vector3(x, depth + 0.07, z);
    });
    edgePts.push(edgePts[0].clone());
    const coast = new THREE.Line(
      new THREE.BufferGeometry().setFromPoints(edgePts),
      new THREE.LineBasicMaterial({ color: 0xc59b5f, transparent: true, opacity: 0.9 })
    );
    root.add(coast);

    // Topographic contour hints
    const contourMat = new THREE.LineBasicMaterial({ color: 0x8c6e45, transparent: true, opacity: 0.22 });
    for (let r = 0; r < 3; r++) {
      const pts: THREE.Vector3[] = [];
      const scale = 0.78 - r * 0.2;
      OUTLINE.forEach(([lon, lat]) => {
        const [x, z] = project(lon, lat);
        pts.push(new THREE.Vector3(x * scale + 0.2, depth + 0.075, z * scale + 0.1));
      });
      pts.push(pts[0].clone());
      root.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), contourMat));
    }

    // Relief bumps: Rift escarpment, Mt Kenya, Kilimanjaro side
    const hillMat = new THREE.MeshStandardMaterial({ color: 0xcdb389, roughness: 0.85 });
    const hills: [number, number, number, number][] = [
      [36.8, -0.15, 0.55, 0.22],
      [37.3, -0.15, 0.5, 0.34],
      [36.4, 0.9, 0.45, 0.2],
      [37.36, -3.06, 0.6, 0.3],
    ];
    hills.forEach(([lon, lat, rad, h]) => {
      const [x, z] = project(lon, lat);
      const hill = new THREE.Mesh(new THREE.ConeGeometry(rad, h, 24), hillMat);
      hill.position.set(x, depth + h / 2 + 0.05, z);
      hill.castShadow = true;
      root.add(hill);
    });
    // Lake Turkana & Victoria hints
    const lakeMat = new THREE.MeshStandardMaterial({ color: 0x5c6b62, roughness: 0.4, metalness: 0.2 });
    const [tx, tz] = project(36.1, 3.55);
    const turkana = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.02, 24), lakeMat);
    turkana.scale.set(0.7, 1, 2.6);
    turkana.position.set(tx, depth + 0.07, tz);
    root.add(turkana);

    // Destinations
    const topY = depth + 0.08;
    const markers = new Map<DestinationId, { group: THREE.Group; ring: THREE.Mesh; pin: THREE.Mesh; pos: THREE.Vector3 }>();
    const pickables: THREE.Object3D[] = [];
    const labelEls = new Map<DestinationId, HTMLButtonElement>();

    DESTINATIONS.forEach((d) => {
      const [x, z] = project(d.lon, d.lat);
      const g = new THREE.Group();
      g.position.set(x, topY, z);
      const isHub = d.id === "nairobi";
      const pin = new THREE.Mesh(
        isHub ? new THREE.CylinderGeometry(0.13, 0.17, 0.42, 20) : new THREE.SphereGeometry(0.15, 24, 24),
        new THREE.MeshStandardMaterial({ color: isHub ? 0xa44a2d : 0xc59b5f, roughness: 0.28, metalness: 0.8, emissive: 0x000000 })
      );
      pin.position.y = isHub ? 0.21 : 0.2;
      pin.castShadow = true;
      pin.userData.id = d.id;
      g.add(pin);
      const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.2, 8), new THREE.MeshStandardMaterial({ color: 0xc59b5f, metalness: 0.9, roughness: 0.3 }));
      if (!isHub) {
        stem.position.y = 0.08;
        g.add(stem);
      }
      const ring = new THREE.Mesh(
        new THREE.RingGeometry(0.24, 0.3, 40),
        new THREE.MeshBasicMaterial({ color: 0xc59b5f, transparent: true, opacity: 0.55, side: THREE.DoubleSide })
      );
      ring.rotation.x = -Math.PI / 2;
      ring.position.y = 0.01;
      g.add(ring);
      root.add(g);
      markers.set(d.id, { group: g, ring, pin, pos: new THREE.Vector3(x, topY, z) });
      pickables.push(pin);

      const btn = document.createElement("button");
      btn.type = "button";
      btn.textContent = d.id === "nairobi" ? "WILSON HUB" : d.name.toUpperCase();
      btn.setAttribute("aria-label", "Focus " + d.name);
      btn.dataset.dest = d.id;
      btn.style.cssText =
        "position:absolute;left:0;top:0;transform:translate(-50%,-130%);white-space:nowrap;font:500 9px/1 var(--font-mono-code, ui-monospace, monospace);letter-spacing:.16em;padding:5px 7px;border:1px solid rgba(197,155,95,.55);background:rgba(22,18,14,.82);color:#F7F2E8;cursor:pointer;pointer-events:auto;transition:background .3s,color .3s,border-color .3s;";
      btn.onclick = () => onSelectRef.current(d.id);
      labelLayer.appendChild(btn);
      labelEls.set(d.id, btn);
    });

    // Flight arcs from Wilson
    const hub = markers.get("nairobi")!.pos;
    const arcs = new Map<DestinationId, { line: THREE.Mesh; curve: THREE.QuadraticBezierCurve3; traveler: THREE.Mesh; mat: THREE.MeshStandardMaterial }>();
    DESTINATIONS.filter((d) => d.id !== "nairobi").forEach((d) => {
      const end = markers.get(d.id)!.pos;
      const mid = hub.clone().lerp(end, 0.5);
      mid.y += 0.9 + hub.distanceTo(end) * 0.32;
      const curve = new THREE.QuadraticBezierCurve3(hub.clone().setY(topY + 0.35), mid, end.clone().setY(topY + 0.22));
      const mat = new THREE.MeshStandardMaterial({ color: 0xc59b5f, emissive: 0xc59b5f, emissiveIntensity: 0.35, roughness: 0.3, metalness: 0.7, transparent: true, opacity: 0.75 });
      const tube = new THREE.Mesh(new THREE.TubeGeometry(curve, 64, 0.022, 8, false), mat);
      root.add(tube);
      const traveler = new THREE.Mesh(new THREE.SphereGeometry(0.06, 12, 12), new THREE.MeshBasicMaterial({ color: 0xffe6b8 }));
      root.add(traveler);
      arcs.set(d.id, { line: tube, curve, traveler, mat });
    });

    // Camera state
    const defaultTarget = new THREE.Vector3(0, 0, 0);
    const camTarget = defaultTarget.clone();
    const desiredTarget = defaultTarget.clone();
    const spherical = new THREE.Spherical(19, 0.8, 0.25);
    const desiredSpherical = spherical.clone();
    let userInteractedAt = 0;

    const applySelection = (id: DestinationId) => {
      const m = markers.get(id);
      if (!m) return;
      if (id === "nairobi") {
        desiredTarget.copy(defaultTarget);
        desiredSpherical.radius = baseRadius();
      } else {
        desiredTarget.copy(m.pos).multiplyScalar(0.55);
        desiredTarget.y = 0;
        desiredSpherical.radius = baseRadius() * 0.86;
      }
      markers.forEach((mk, key2) => {
        const active = key2 === id;
        (mk.pin.material as THREE.MeshStandardMaterial).emissive.set(active ? 0xa44a2d : 0x000000);
        (mk.pin.material as THREE.MeshStandardMaterial).emissiveIntensity = active ? 0.9 : 0;
        (mk.ring.material as THREE.MeshBasicMaterial).color.set(active ? 0xf1d3a0 : 0xc59b5f);
        (mk.ring.material as THREE.MeshBasicMaterial).opacity = active ? 1 : 0.5;
      });
      arcs.forEach((a, key2) => {
        const active = key2 === id || id === "nairobi";
        a.mat.opacity = active ? 1 : 0.28;
        a.mat.emissiveIntensity = key2 === id ? 1.3 : id === "nairobi" ? 0.45 : 0.12;
        a.mat.color.set(key2 === id ? 0xf0c98a : 0xc59b5f);
      });
      labelEls.forEach((el, key2) => {
        const active = key2 === id;
        el.style.background = active ? "#C59B5F" : "rgba(22,18,14,.82)";
        el.style.color = active ? "#16120E" : "#F7F2E8";
        el.style.borderColor = active ? "#C59B5F" : "rgba(197,155,95,.55)";
      });
    };
    applySelectionRef.current = applySelection;
    applySelection(selectedRef.current);

    // Pointer interaction: drag to orbit, click to pick
    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2();
    let dragging = false;
    let moved = 0;
    let lastX = 0;
    let lastY = 0;
    const el = renderer.domElement;

    const onDown = (e: PointerEvent) => {
      dragging = true;
      moved = 0;
      lastX = e.clientX;
      lastY = e.clientY;
    };
    const onMove = (e: PointerEvent) => {
      if (!dragging) return;
      const dx = e.clientX - lastX;
      const dy = e.clientY - lastY;
      moved += Math.abs(dx) + Math.abs(dy);
      lastX = e.clientX;
      lastY = e.clientY;
      if (e.pointerType === "touch" && Math.abs(dy) > Math.abs(dx)) return; // allow vertical page scroll on touch
      desiredSpherical.theta -= dx * 0.005;
      desiredSpherical.phi = THREE.MathUtils.clamp(desiredSpherical.phi + dy * 0.004, 0.45, 1.2);
      userInteractedAt = performance.now();
    };
    const onUp = (e: PointerEvent) => {
      if (!dragging) return;
      dragging = false;
      if (moved > 6) return;
      const rect = el.getBoundingClientRect();
      pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointer, camera);
      const hits = raycaster.intersectObjects(pickables, false);
      if (hits[0]) {
        const id = hits[0].object.userData.id as DestinationId;
        onSelectRef.current(id);
      }
    };
    el.addEventListener("pointerdown", onDown);
    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);

    function baseRadius() {
      const w = mountEl.clientWidth || 600;
      const h = mountEl.clientHeight || 480;
      const aspect = w / h;
      // Fit the ~13.6-unit plinth for both wide and narrow stages
      const fit = aspect < 1.15 ? 21 / Math.max(aspect, 0.6) : 17.5;
      return Math.min(34, Math.max(17, fit));
    }
    const resize = () => {
      const w = mountEl.clientWidth || 600;
      const h = mountEl.clientHeight || 480;
      renderer.setSize(w, h);
      camera.aspect = w / h;
      camera.fov = w < 520 ? 44 : 38;
      camera.updateProjectionMatrix();
      desiredSpherical.radius = baseRadius() * (selectedRef.current === "nairobi" ? 1 : 0.88);
      spherical.radius = desiredSpherical.radius;
    };
    const ro = new ResizeObserver(resize);
    ro.observe(mount);
    resize();

    const clock = new THREE.Clock();
    let raf = 0;
    const tmp = new THREE.Vector3();
    const projected = new THREE.Vector3();

    const animate = () => {
      raf = requestAnimationFrame(animate);
      const t = clock.getElapsedTime();

      // Gentle idle orbit (kept active regardless of reduced-motion preference)
      if (!dragging && performance.now() - userInteractedAt > 3500) {
        desiredSpherical.theta = 0.32 + Math.sin(t * 0.12) * 0.16;
      }
      spherical.theta += (desiredSpherical.theta - spherical.theta) * 0.05;
      spherical.phi += (desiredSpherical.phi - spherical.phi) * 0.05;
      spherical.radius += (desiredSpherical.radius - spherical.radius) * 0.05;
      camTarget.lerp(desiredTarget, 0.05);
      camera.position.setFromSpherical(spherical).add(camTarget);
      camera.lookAt(camTarget);

      markers.forEach((m, id) => {
        const active = id === selectedRef.current;
        const s = 1 + Math.sin(t * 2.2 + m.pos.x) * (active ? 0.22 : 0.08);
        m.ring.scale.setScalar(active ? s * 1.25 : s);
      });

      let i = 0;
      arcs.forEach((a) => {
        const p = (t * 0.18 + i * 0.23) % 1;
        a.curve.getPoint(p, tmp);
        a.traveler.position.copy(tmp);
        i++;
      });

      root.rotation.y = 0;
      renderer.render(scene, camera);

      // Project labels
      const w = mount.clientWidth;
      const h = mount.clientHeight;
      markers.forEach((m, id) => {
        const lbl = labelEls.get(id);
        if (!lbl) return;
        projected.copy(m.pos).add(new THREE.Vector3(0, 0.55, 0)).project(camera);
        const x = (projected.x * 0.5 + 0.5) * w;
        const y = (-projected.y * 0.5 + 0.5) * h;
        const visible = projected.z < 1;
        const narrow = w < 520;
        const off = (narrow ? LABEL_POS_NARROW : LABEL_POS)[id] ?? { dx: 0, dy: 0, anchor: "above" };
        const base = off.anchor === "below" ? "translate(-50%,34%)" : off.anchor === "left" ? "translate(-100%,-50%)" : off.anchor === "right" ? "translate(0%,-50%)" : "translate(-50%,-130%)";
        lbl.style.transform = base + " translate(" + (x + off.dx).toFixed(1) + "px," + (y + off.dy).toFixed(1) + "px)";
        lbl.style.fontSize = narrow ? "8px" : "9px";
        lbl.style.opacity = visible ? "1" : "0";
      });
      // Separate any labels that collide as the relief orbits or the camera focuses
      const placed = [...labelEls.values()].map((el) => {
        const tf = el.style.transform;
        const mm = tf.match(/translate\(\s*([-\d.]+)px,\s*([-\d.]+)px\s*\)$/);
        return { el, x: mm ? parseFloat(mm[1]) : 0, y: mm ? parseFloat(mm[2]) : 0, base: mm ? tf.slice(0, mm.index) : tf, ok: !!mm };
      }).filter((q) => q.ok);
      const apply = (q: { el: HTMLElement; x: number; y: number; base: string }) => {
        q.el.style.transform = q.base + " translate(" + q.x.toFixed(1) + "px," + q.y.toFixed(1) + "px)";
      };
      for (let pass = 0; pass < 8; pass++) {
        let moved = false;
        for (let a = 0; a < placed.length; a++) for (let c = a + 1; c < placed.length; c++) {
          const ra = placed[a].el.getBoundingClientRect(), rb = placed[c].el.getBoundingClientRect();
          const gap = 3;
          if (ra.left < rb.right + gap && rb.left < ra.right + gap && ra.top < rb.bottom + gap && rb.top < ra.bottom + gap) {
            const push = (Math.min(ra.bottom, rb.bottom) - Math.max(ra.top, rb.top) + gap) / 2 + 0.5;
            const aLower = ra.top + ra.bottom >= rb.top + rb.bottom;
            placed[a].y += aLower ? push : -push;
            placed[c].y += aLower ? -push : push;
            apply(placed[a]); apply(placed[c]);
            moved = true;
          }
        }
        if (!moved) break;
      }
      placed.forEach((q) => {
        q.el.style.transform = q.base + " translate(" + q.x.toFixed(1) + "px," + q.y.toFixed(1) + "px)";
      });
    };
    animate();
    setReady(true);

    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      el.removeEventListener("pointerdown", onDown);
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
      labelEls.forEach((b) => b.remove());
      scene.traverse((obj) => {
        const mesh = obj as THREE.Mesh;
        if (mesh.geometry) mesh.geometry.dispose();
        const mat = mesh.material as THREE.Material | THREE.Material[] | undefined;
        if (Array.isArray(mat)) mat.forEach((m) => m.dispose());
        else if (mat) mat.dispose();
      });
      sandTex.dispose();
      renderer.dispose();
      if (el.parentNode === mount) mount.removeChild(el);
      applySelectionRef.current = null;
    };
  }, []);

  if (failed) {
    return (
      <div className="relative flex h-full w-full flex-col items-center justify-center gap-4 bg-[#1C1712] p-6 text-center">
        <p className="font-mono text-[10px] uppercase tracking-[0.25em] text-[#C59B5F]">Kenya Safari Circuit</p>
        <div className="grid grid-cols-2 gap-2">
          {DESTINATIONS.map((d) => (
            <button
              key={d.id}
              type="button"
              onClick={() => onSelect(d.id)}
              className={"border px-3 py-2 font-mono text-[10px] uppercase tracking-[0.18em] " + (selected === d.id ? "border-[#C59B5F] bg-[#C59B5F] text-[#16120E]" : "border-[#C59B5F]/40 text-[#F7F2E8]")}
            >
              {d.name}
            </button>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="relative h-full w-full">
      <div ref={mountRef} className="absolute inset-0 cursor-grab active:cursor-grabbing" aria-label="Interactive 3D relief map of Kenya's safari circuit" role="img" />
      <div ref={labelLayerRef} className="pointer-events-none absolute inset-0 overflow-hidden" />
      {!ready && (
        <div className="absolute inset-0 flex items-center justify-center font-mono text-[10px] uppercase tracking-[0.3em] text-[#C59B5F] animate-soft-pulse">
          Plotting circuit…
        </div>
      )}
    </div>
  );
}
