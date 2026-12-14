import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { EffectComposer } from "three/examples/jsm/postprocessing/EffectComposer.js";
import { RenderPass } from "three/examples/jsm/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "three/examples/jsm/postprocessing/UnrealBloomPass.js";
import { ShaderPass } from "three/examples/jsm/postprocessing/ShaderPass.js";
import { OutputPass } from "three/examples/jsm/postprocessing/OutputPass.js";
import {
  beamFrag, beamVert, coreFrag, coreVert, frameFrag, frameVert, gradeFrag,
  particlesFrag, particlesVert, screenFrag, screenVert,
} from "./shaders";

/*
 * One continuous world laid out along -Z. The camera travels between "stations"
 * (progress 0 → 4) as the page scrolls:
 *   0  Intro      — a camera lens with a working iris, floating over a dark stage
 *   1  Projects   — a ring of curved cinema screens showing each project
 *   2→3 Creative  — a helix of film frames the camera flies through
 *   4  Finale     — the lens again, projecting a beam of light toward the viewer
 * Every setter only changes a target; the render loop damps towards it, so scroll
 * input never causes visual jumps.
 */

export type WorldQuality = "high" | "low";
export type WorldProject = { title: string; image: string | null };
export type WorldOptions = {
  canvas: HTMLCanvasElement;
  quality: WorldQuality;
  reduced: boolean;
  projects: WorldProject[];
  /** Initial station (0–4). The contact page starts at the finale. */
  start?: number;
  onProgress?: (loaded: number) => void;
};

const STATIONS = {
  intro: new THREE.Vector3(0, 0, 0),
  ring: new THREE.Vector3(0, 0, -60),
  helixStart: -104,
  helixEnd: -152,
  finale: new THREE.Vector3(0, 0, -192),
};
const GOLD = new THREE.Color("#c6a16b");
const RING_RADIUS = 9;

const KEYS: { pos: THREE.Vector3; look: THREE.Vector3 }[] = [
  { pos: new THREE.Vector3(0, 0.15, 9.5), look: new THREE.Vector3(0, 0, 0) },
  { pos: new THREE.Vector3(0, 1.3, -60 + RING_RADIUS + 9.5), look: new THREE.Vector3(0, 0.3, -60) },
  { pos: new THREE.Vector3(0, 0, -98), look: new THREE.Vector3(0, 0, -128) },
  { pos: new THREE.Vector3(0, 0, -150), look: new THREE.Vector3(0, 0, -186) },
  { pos: new THREE.Vector3(0, 0.25, -192 + 10.5), look: new THREE.Vector3(0, 0, -192) },
];

const damp = (a: number, b: number, lambda: number, dt: number) => THREE.MathUtils.lerp(a, b, 1 - Math.exp(-lambda * dt));

export function webglAvailable(): boolean {
  try {
    const c = document.createElement("canvas");
    return Boolean(c.getContext("webgl2") || c.getContext("webgl"));
  } catch {
    return false;
  }
}

export class World {
  private renderer: THREE.WebGLRenderer;
  private scene = new THREE.Scene();
  private camera: THREE.PerspectiveCamera;
  private composer: EffectComposer | null = null;
  private grade: ShaderPass | null = null;
  private clock = new THREE.Timer();
  private raf = 0;
  private running = false;
  private disposed = false;
  private opts: WorldOptions;

  private posCurve: THREE.CatmullRomCurve3;
  private lookCurve: THREE.CatmullRomCurve3;
  private progress: number;
  private progressTarget: number;
  private ring = 0;
  private ringTarget = 0;
  private iris = 0;
  private irisTarget = 0;
  private converge = 0;
  private convergeTarget = 0;
  private pointer = new THREE.Vector2();
  private pointerSmooth = new THREE.Vector2();
  private hover = -1;
  private active = true;
  private pixelRatio: number;
  private frameTimes: number[] = [];

  private lenses: { group: THREE.Group; blades: THREE.Object3D[]; core: THREE.Mesh; light: THREE.PointLight; rings: THREE.Mesh[] }[] = [];
  private coreMat!: THREE.ShaderMaterial;
  private particlesMat!: THREE.ShaderMaterial;
  private frameMat!: THREE.ShaderMaterial;
  private beamMat!: THREE.ShaderMaterial;
  private ringGroup = new THREE.Group();
  private screens: THREE.Mesh<THREE.BufferGeometry, THREE.ShaderMaterial>[] = [];
  private helix!: THREE.InstancedMesh;
  private raycaster = new THREE.Raycaster();
  private textures: THREE.Texture[] = [];
  private envTarget: THREE.WebGLRenderTarget | null = null;
  private tmpLook = new THREE.Vector3();
  private tmpPos = new THREE.Vector3();
  private onVisibility = () => this.updateRunning();

  constructor(opts: WorldOptions) {
    this.opts = opts;
    const high = opts.quality === "high";
    this.renderer = new THREE.WebGLRenderer({
      canvas: opts.canvas,
      antialias: !high, // bloom pass resolves aliasing well enough on high
      alpha: false,
      powerPreference: "high-performance",
    });
    this.pixelRatio = Math.min(window.devicePixelRatio || 1, high ? 1.75 : 1.25);
    this.renderer.setPixelRatio(this.pixelRatio);
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.05;
    this.renderer.setClearColor("#0a0a0a", 1);
    this.renderer.shadowMap.enabled = high;
    this.renderer.shadowMap.type = THREE.PCFShadowMap;

    this.camera = new THREE.PerspectiveCamera(38, 1, 0.1, 260);
    this.scene.fog = new THREE.FogExp2("#0a0a0a", 0.028);
    this.scene.background = new THREE.Color("#0a0a0a");

    this.posCurve = new THREE.CatmullRomCurve3(KEYS.map((k) => k.pos), false, "centripetal");
    this.lookCurve = new THREE.CatmullRomCurve3(KEYS.map((k) => k.look), false, "centripetal");
    this.progress = this.progressTarget = opts.start ?? 0;
    if (this.progress > 0) this.iris = this.irisTarget = 1;
    if (this.progress >= 3.5) this.converge = this.convergeTarget = 1;
  }

  /** Builds every environment and loads project textures. Resolves when the first frame can render. */
  async init(): Promise<void> {
    const report = (v: number) => this.opts.onProgress?.(Math.min(1, v));
    report(0.05);
    this.buildLights();
    this.buildEnvironment();
    report(0.2);
    this.lenses.push(this.buildLens(STATIONS.intro, 1));
    const finale = this.buildLens(STATIONS.finale, 1.15);
    this.lenses.push(finale);
    this.buildBeam(finale.group);
    this.buildStage();
    report(0.35);
    this.buildParticles();
    this.buildHelix();
    report(0.45);
    await this.buildRing((f) => report(0.45 + f * 0.5));
    this.resize();
    if (this.opts.quality === "high") this.buildComposer();
    // Compile shaders up front so the first scroll doesn't hitch.
    this.renderer.compile(this.scene, this.camera);
    report(1);
    window.addEventListener("resize", this.resize);
    document.addEventListener("visibilitychange", this.onVisibility);
    this.updateRunning();
  }

  // ---------- public controls ----------
  setProgress(p: number, immediate = false) {
    this.progressTarget = THREE.MathUtils.clamp(p, 0, 4);
    if (p > 0.02) this.irisTarget = 1;
    if (immediate) this.progress = this.progressTarget;
  }
  setIris(v: number) {
    this.irisTarget = THREE.MathUtils.clamp(v, 0, 1);
  }
  setRing(f: number) {
    this.ringTarget = f;
  }
  setConverge(v: number) {
    this.convergeTarget = v;
  }
  setPointer(x: number, y: number) {
    if (!this.opts.reduced) this.pointer.set(x, y);
  }
  setActive(on: boolean) {
    this.active = on;
    this.updateRunning();
  }
  /** Returns the index of the project screen under a pointer in NDC, or -1. */
  pick(x: number, y: number): number {
    if (Math.abs(this.progress - 1) > 0.15) return -1;
    this.raycaster.setFromCamera(new THREE.Vector2(x, y), this.camera);
    const hit = this.raycaster.intersectObjects(this.screens, false)[0];
    return hit ? this.screens.indexOf(hit.object as (typeof this.screens)[number]) : -1;
  }
  setHover(i: number) {
    this.hover = i;
  }
  renderOnce() {
    this.tick(true);
  }

  dispose() {
    this.disposed = true;
    cancelAnimationFrame(this.raf);
    window.removeEventListener("resize", this.resize);
    document.removeEventListener("visibilitychange", this.onVisibility);
    this.scene.traverse((o) => {
      const m = o as THREE.Mesh;
      m.geometry?.dispose();
      const mats = Array.isArray(m.material) ? m.material : m.material ? [m.material] : [];
      mats.forEach((mat) => mat.dispose());
      if ((o as THREE.Light).isLight && (o as THREE.DirectionalLight).shadow?.map) (o as THREE.DirectionalLight).shadow.map?.dispose();
    });
    this.textures.forEach((t) => t.dispose());
    this.envTarget?.dispose();
    this.composer?.dispose();
    this.renderer.dispose();
    this.renderer.forceContextLoss();
  }

  // ---------- loop ----------
  private updateRunning() {
    const should = this.active && !document.hidden && !this.disposed;
    if (should && !this.running) {
      this.running = true;
      this.clock.reset();
      this.raf = requestAnimationFrame(this.loop);
    } else if (!should && this.running) {
      this.running = false;
      cancelAnimationFrame(this.raf);
    }
  }

  private loop = () => {
    if (!this.running) return;
    this.tick(false);
    this.raf = requestAnimationFrame(this.loop);
  };

  private tick(still: boolean) {
    this.clock.update();
    const dt = still ? 1 : Math.min(this.clock.getDelta(), 0.05);
    const t = this.clock.getElapsed();
    const reduced = this.opts.reduced;
    const k = reduced ? 50 : 1;

    this.progress = damp(this.progress, this.progressTarget, 3.2 * k, dt);
    this.ring = damp(this.ring, this.ringTarget, 4 * k, dt);
    this.iris = damp(this.iris, this.irisTarget, 2.2 * k, dt);
    this.converge = damp(this.converge, this.convergeTarget, 1.5 * k, dt);
    this.pointerSmooth.x = damp(this.pointerSmooth.x, this.pointer.x, 2.5, dt);
    this.pointerSmooth.y = damp(this.pointerSmooth.y, this.pointer.y, 2.5, dt);

    // Camera along the path, with a gentle handheld drift and mouse parallax.
    const u = this.progress / (KEYS.length - 1);
    this.posCurve.getPoint(u, this.tmpPos);
    this.lookCurve.getPoint(u, this.tmpLook);
    const drift = reduced ? 0 : 1;
    this.tmpPos.x += this.pointerSmooth.x * 0.9 + Math.sin(t * 0.21) * 0.08 * drift;
    this.tmpPos.y += this.pointerSmooth.y * 0.5 + Math.cos(t * 0.17) * 0.06 * drift;
    this.camera.position.copy(this.tmpPos);
    this.camera.lookAt(this.tmpLook);

    // Lenses: iris aperture, slow rotation, core glow.
    this.lenses.forEach((lens, li) => {
      const open = li === 0 ? this.iris : 0.55 + 0.45 * this.converge;
      lens.blades.forEach((b) => (b.rotation.z = THREE.MathUtils.lerp(0.62, -0.42, open)));
      if (!reduced) {
        lens.group.rotation.z = t * 0.03 * (li ? -1 : 1);
        lens.group.rotation.y = this.pointerSmooth.x * 0.18;
        lens.group.rotation.x = -this.pointerSmooth.y * 0.12;
        lens.rings.forEach((r, i) => {
          r.rotation.x = Math.PI / 2 + Math.sin(t * 0.2 + i) * 0.35;
          r.rotation.y = t * (0.08 + i * 0.03) * (i % 2 ? -1 : 1);
        });
      }
      lens.light.intensity = 4 + 26 * open;
    });
    this.coreMat.uniforms.uTime.value = t;
    this.coreMat.uniforms.uIntensity.value = 0.35 + 1.1 * this.iris;
    this.particlesMat.uniforms.uTime.value = t;
    this.particlesMat.uniforms.uConverge.value = this.converge;
    this.frameMat.uniforms.uTime.value = t;
    this.beamMat.uniforms.uTime.value = t;
    this.beamMat.uniforms.uStrength.value = 0.4 + 0.6 * this.converge;
    if (!reduced) this.helix.rotation.z = t * 0.02 + this.progress * 0.6;

    // Project ring: rotate so the active screen faces the camera.
    const n = this.screens.length;
    if (n) {
      this.ringGroup.rotation.y = -(this.ring / n) * Math.PI * 2 + (reduced ? 0 : Math.sin(t * 0.3) * 0.01);
      this.screens.forEach((s, i) => {
        let d = Math.abs(((this.ring - i) % n + n) % n);
        d = Math.min(d, n - d);
        const u2 = s.material.uniforms;
        u2.uActive.value = damp(u2.uActive.value, 1 - Math.min(d, 1), 6, dt);
        u2.uHover.value = damp(u2.uHover.value, this.hover === i ? 1 : 0, 8, dt);
        u2.uTime.value = t;
      });
    }

    this.adapt(dt, still);
    if (this.composer) {
      if (this.grade) this.grade.uniforms.uTime.value = t;
      this.composer.render(dt);
    } else {
      this.renderer.render(this.scene, this.camera);
    }
  }

  /** Lower the pixel ratio if frames run long; keeps scrolling smooth on weaker GPUs. */
  private adapt(dt: number, still: boolean) {
    if (still) return;
    this.frameTimes.push(dt);
    if (this.frameTimes.length < 90) return;
    const avg = this.frameTimes.reduce((a, b) => a + b, 0) / this.frameTimes.length;
    this.frameTimes.length = 0;
    if (avg > 1 / 45 && this.pixelRatio > 1) {
      this.pixelRatio = Math.max(1, this.pixelRatio - 0.25);
      this.renderer.setPixelRatio(this.pixelRatio);
      this.resize();
    }
  }

  private resize = () => {
    const w = this.opts.canvas.clientWidth || window.innerWidth;
    const h = this.opts.canvas.clientHeight || window.innerHeight;
    this.renderer.setSize(w, h, false);
    this.composer?.setSize(w, h);
    this.camera.aspect = w / h;
    // Portrait screens: widen the view so the lens and screens still fit.
    this.camera.fov = w < h ? 56 : 38;
    this.camera.updateProjectionMatrix();
    if (this.particlesMat) this.particlesMat.uniforms.uPixelRatio.value = this.pixelRatio;
  };

  // ---------- builders ----------
  private buildLights() {
    this.scene.add(new THREE.AmbientLight("#ffffff", 0.12));
    const key = new THREE.DirectionalLight("#ffe2bf", 2.4);
    key.position.set(-6, 9, 8);
    key.castShadow = this.opts.quality === "high";
    key.shadow.mapSize.set(1024, 1024);
    key.shadow.camera.near = 1;
    key.shadow.camera.far = 40;
    key.shadow.camera.left = key.shadow.camera.bottom = -8;
    key.shadow.camera.right = key.shadow.camera.top = 8;
    key.shadow.bias = -0.0004;
    this.scene.add(key);
    const rim = new THREE.SpotLight("#8fb4ff", 60, 30, 0.6, 0.6);
    rim.position.set(7, 3, -8);
    rim.target.position.set(0, 0, 0);
    this.scene.add(rim, rim.target);
  }

  private buildEnvironment() {
    const pmrem = new THREE.PMREMGenerator(this.renderer);
    this.envTarget = pmrem.fromScene(new RoomEnvironment(), 0.04);
    this.scene.environment = this.envTarget.texture;
    this.scene.environmentIntensity = 0.32;
    pmrem.dispose();
  }

  /** A lathe-turned lens barrel with a knurled focus ring, a 9-blade iris, coated glass and a glowing core. */
  private buildLens(at: THREE.Vector3, scale: number) {
    const group = new THREE.Group();
    group.position.copy(at);
    group.scale.setScalar(scale);
    const high = this.opts.quality === "high";
    const metal = high
      ? new THREE.MeshPhysicalMaterial({ color: "#16161a", metalness: 0.9, roughness: 0.32, clearcoat: 0.6, clearcoatRoughness: 0.25 })
      : new THREE.MeshStandardMaterial({ color: "#1a1a1e", metalness: 0.85, roughness: 0.35 });
    const goldMat = new THREE.MeshStandardMaterial({ color: GOLD, metalness: 1, roughness: 0.28, emissive: GOLD, emissiveIntensity: 0.12 });

    // Barrel: profile revolved around Y, then turned to face the camera (+Z).
    const profile = [
      [1.5, -1.6], [1.62, -1.6], [1.66, -1.45], [1.66, -0.9], [1.78, -0.85], [1.78, -0.15], [1.66, -0.1],
      [1.66, 0.25], [1.9, 0.32], [1.95, 0.5], [1.95, 0.62], [1.62, 0.66], [1.55, 0.6],
    ].map(([x, y]) => new THREE.Vector2(x, y));
    const barrel = new THREE.Mesh(new THREE.LatheGeometry(profile, 128), metal);
    barrel.rotation.x = Math.PI / 2;
    barrel.castShadow = barrel.receiveShadow = high;
    group.add(barrel);

    // Knurled focus ring: a cylinder whose surface is displaced into fine ridges.
    const knurl = new THREE.CylinderGeometry(1.82, 1.82, 0.62, 240, 1, true);
    const pos = knurl.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i), z = pos.getZ(i);
      const a = Math.atan2(z, x);
      const r = 1.8 + (Math.sin(a * 120) > 0 ? 0.035 : 0);
      pos.setXYZ(i, Math.cos(a) * r, pos.getY(i), Math.sin(a) * r);
    }
    knurl.computeVertexNormals();
    const knurlMesh = new THREE.Mesh(knurl, new THREE.MeshStandardMaterial({ color: "#0d0d0f", metalness: 0.6, roughness: 0.6 }));
    knurlMesh.rotation.x = Math.PI / 2;
    knurlMesh.position.z = 0.5;
    group.add(knurlMesh);

    const accent = new THREE.Mesh(new THREE.TorusGeometry(1.93, 0.018, 12, 200), goldMat);
    accent.position.z = -0.62;
    group.add(accent);

    // Iris: nine curved blades, each pivoting on the barrel wall.
    const blade = new THREE.Shape();
    blade.moveTo(0, 0);
    blade.quadraticCurveTo(-0.7, -0.55, -1.62, -0.2);
    blade.lineTo(-1.58, 0.16);
    blade.quadraticCurveTo(-0.75, -0.08, 0.08, 0.42);
    blade.closePath();
    const bladeGeo = new THREE.ExtrudeGeometry(blade, { depth: 0.02, bevelEnabled: false, curveSegments: 18 });
    const bladeMat = new THREE.MeshStandardMaterial({ color: "#0b0b0d", metalness: 0.75, roughness: 0.42, side: THREE.DoubleSide });
    const blades: THREE.Object3D[] = [];
    const N = 9;
    for (let i = 0; i < N; i++) {
      const holder = new THREE.Group();
      holder.rotation.z = (i / N) * Math.PI * 2;
      holder.position.z = -0.15 + i * 0.006;
      const pivot = new THREE.Group();
      pivot.position.x = 1.52;
      const m = new THREE.Mesh(bladeGeo, bladeMat);
      m.castShadow = high;
      pivot.add(m);
      holder.add(pivot);
      group.add(holder);
      blades.push(pivot);
    }

    // Coated front element (iridescent like a real multicoated lens).
    const glass = new THREE.Mesh(
      new THREE.SphereGeometry(3.2, 64, 32, 0, Math.PI * 2, 0, 0.52),
      new THREE.MeshPhysicalMaterial({
        color: "#0a0c12", metalness: 0, roughness: 0.04, clearcoat: 1, transparent: true, opacity: 0.38,
        iridescence: 1, iridescenceIOR: 1.35, envMapIntensity: 2.2, depthWrite: false,
      }),
    );
    glass.rotation.x = Math.PI / 2;
    glass.position.z = 0.62 - 3.2 * Math.cos(0.52) - 0.02 + 0.06;
    group.add(glass);

    // Core: the light inside the lens, revealed as the iris opens.
    if (!this.coreMat) {
      this.coreMat = new THREE.ShaderMaterial({
        vertexShader: coreVert,
        fragmentShader: coreFrag,
        uniforms: { uTime: { value: 0 }, uIntensity: { value: 0.4 }, uColor: { value: GOLD.clone() } },
      });
    }
    const core = new THREE.Mesh(new THREE.SphereGeometry(0.9, 64, 32), this.coreMat);
    core.position.z = -0.9;
    group.add(core);
    const light = new THREE.PointLight("#ffcf8f", 10, 12, 1.6);
    light.position.z = -0.3;
    group.add(light);

    // Orbiting gold rings for scale and motion.
    const rings: THREE.Mesh[] = [];
    [2.9, 3.6, 4.4].forEach((r, i) => {
      const ring = new THREE.Mesh(new THREE.TorusGeometry(r, 0.006 + i * 0.002, 8, 220), goldMat);
      ring.rotation.x = Math.PI / 2;
      group.add(ring);
      rings.push(ring);
    });

    this.scene.add(group);
    return { group, blades, core, light, rings };
  }

  private buildStage() {
    const floor = new THREE.Mesh(
      new THREE.CircleGeometry(40, 64),
      new THREE.MeshStandardMaterial({ color: "#0c0c0d", metalness: 0.4, roughness: 0.7 }),
    );
    floor.rotation.x = -Math.PI / 2;
    floor.position.set(0, -3.4, 0);
    floor.receiveShadow = this.opts.quality === "high";
    this.scene.add(floor);
    const floor2 = floor.clone();
    floor2.position.set(0, -3.4, STATIONS.finale.z);
    this.scene.add(floor2);
  }

  private buildBeam(parent: THREE.Group) {
    this.beamMat = new THREE.ShaderMaterial({
      vertexShader: beamVert,
      fragmentShader: beamFrag,
      uniforms: { uTime: { value: 0 }, uStrength: { value: 0.5 }, uColor: { value: new THREE.Color("#ffd9a8") } },
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
    });
    const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 5.5, 16, 64, 1, true), this.beamMat);
    beam.rotation.x = Math.PI / 2;
    beam.position.z = 8;
    parent.add(beam);
  }

  private buildParticles() {
    const count = this.opts.quality === "high" ? 2600 : 900;
    const pos = new Float32Array(count * 3);
    const seed = new Float32Array(count);
    const size = new Float32Array(count);
    for (let i = 0; i < count; i++) {
      const z = THREE.MathUtils.randFloat(18, STATIONS.finale.z - 25);
      const r = THREE.MathUtils.randFloat(2.5, 20);
      const a = Math.random() * Math.PI * 2;
      pos.set([Math.cos(a) * r, Math.sin(a) * r * 0.6, z], i * 3);
      seed[i] = Math.random();
      size[i] = THREE.MathUtils.randFloat(0.6, 2.2);
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    geo.setAttribute("aSeed", new THREE.BufferAttribute(seed, 1));
    geo.setAttribute("aSize", new THREE.BufferAttribute(size, 1));
    this.particlesMat = new THREE.ShaderMaterial({
      vertexShader: particlesVert,
      fragmentShader: particlesFrag,
      uniforms: {
        uTime: { value: 0 },
        uPixelRatio: { value: this.pixelRatio },
        uConverge: { value: this.converge },
        uCenter: { value: STATIONS.finale.clone() },
        uColorA: { value: new THREE.Color("#f3e6d2") },
        uColorB: { value: GOLD.clone() },
      },
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    const points = new THREE.Points(geo, this.particlesMat);
    points.frustumCulled = false;
    this.scene.add(points);
  }

  /** Film frames spiralling around the flight path between the ring and the finale. */
  private buildHelix() {
    const count = this.opts.quality === "high" ? 60 : 36;
    this.frameMat = new THREE.ShaderMaterial({
      vertexShader: frameVert,
      fragmentShader: frameFrag,
      uniforms: { uTime: { value: 0 }, uGold: { value: GOLD.clone() } },
      transparent: true,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const geo = new THREE.PlaneGeometry(2.6, 1.6);
    const seeds = new Float32Array(count);
    this.helix = new THREE.InstancedMesh(geo, this.frameMat, count);
    const m = new THREE.Matrix4();
    const q = new THREE.Quaternion();
    const e = new THREE.Euler();
    const span = STATIONS.helixEnd - STATIONS.helixStart;
    for (let i = 0; i < count; i++) {
      const f = i / count;
      const a = f * Math.PI * 2 * 3.5;
      const r = 5.4 + Math.sin(i * 1.7) * 0.7;
      const p = new THREE.Vector3(Math.cos(a) * r, Math.sin(a) * r, STATIONS.helixStart + span * f);
      e.set(0, 0, a + Math.PI / 2);
      q.setFromEuler(e);
      // tilt frames toward the axis so they face the travelling camera
      q.multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), -0.95));
      m.compose(p, q, new THREE.Vector3(1, 1, 1));
      this.helix.setMatrixAt(i, m);
      seeds[i] = Math.random();
    }
    geo.setAttribute("aSeed", new THREE.InstancedBufferAttribute(seeds, 1));
    this.helix.frustumCulled = false;
    const holder = new THREE.Group();
    holder.add(this.helix);
    this.scene.add(holder);
  }

  /** Curved cinema screens on a ring, one per project, textured with each project's still. */
  private async buildRing(onLoad: (f: number) => void) {
    const projects = this.opts.projects.slice(0, 8);
    const n = Math.max(projects.length, 1);
    this.ringGroup.position.copy(STATIONS.ring);
    this.scene.add(this.ringGroup);
    const arc = Math.min((Math.PI * 2) / n - 0.12, 1.05);
    const height = 3.6;
    const geo = new THREE.PlaneGeometry(1, 1, 48, 1);
    const p = geo.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < p.count; i++) {
      const a = p.getX(i) * arc;
      p.setXYZ(i, Math.sin(a) * RING_RADIUS, p.getY(i) * height, Math.cos(a) * RING_RADIUS - RING_RADIUS);
    }
    geo.computeVertexNormals();
    const planeAspect = (arc * RING_RADIUS) / height;
    const loader = new THREE.TextureLoader();
    loader.setCrossOrigin("anonymous");
    let done = 0;
    await Promise.all(
      projects.map(async (proj, i) => {
        const mat = new THREE.ShaderMaterial({
          vertexShader: screenVert,
          fragmentShader: screenFrag,
          uniforms: {
            uMap: { value: null },
            uHasMap: { value: 0 },
            uActive: { value: i === 0 ? 1 : 0 },
            uHover: { value: 0 },
            uTime: { value: 0 },
            uCover: { value: new THREE.Vector2(1, 1) },
            uTint: { value: GOLD.clone() },
          },
          side: THREE.DoubleSide,
        });
        const mesh = new THREE.Mesh(geo, mat);
        const holder = new THREE.Group();
        holder.rotation.y = (i / n) * Math.PI * 2;
        mesh.position.z = RING_RADIUS;
        holder.add(mesh);
        this.ringGroup.add(holder);
        this.screens[i] = mesh;
        if (proj.image) {
          try {
            const tex = await loader.loadAsync(proj.image);
            tex.colorSpace = THREE.SRGBColorSpace;
            tex.anisotropy = 4;
            const img = tex.image as { width: number; height: number };
            const ia = img.width / img.height;
            mat.uniforms.uCover.value.set(ia > planeAspect ? planeAspect / ia : 1, ia > planeAspect ? 1 : ia / planeAspect);
            mat.uniforms.uMap.value = tex;
            mat.uniforms.uHasMap.value = 1;
            this.textures.push(tex);
          } catch {
            /* keep the tinted fallback screen */
          }
        }
        done += 1;
        onLoad(done / projects.length);
      }),
    );
    if (projects.length === 0) onLoad(1);
  }

  private buildComposer() {
    const composer = new EffectComposer(this.renderer);
    composer.setPixelRatio(this.pixelRatio);
    composer.addPass(new RenderPass(this.scene, this.camera));
    composer.addPass(new UnrealBloomPass(new THREE.Vector2(512, 512), 0.65, 0.55, 0.78));
    this.grade = new ShaderPass({
      uniforms: { tDiffuse: { value: null }, uTime: { value: 0 }, uGrain: { value: 0.035 } },
      vertexShader: "varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
      fragmentShader: gradeFrag,
    });
    composer.addPass(this.grade);
    composer.addPass(new OutputPass());
    this.composer = composer;
    this.resize();
  }
}
