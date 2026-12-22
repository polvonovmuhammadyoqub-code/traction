import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import type { Agent } from "@shared/agents";
import type { Delivery, Mood } from "./state";

type Seat = {
  group: THREE.Group;
  bot: THREE.Group;
  head: THREE.Group;
  arms: THREE.Group[];
  eyes: THREE.Mesh[];
  body: THREE.MeshStandardMaterial;
  screen: THREE.MeshStandardMaterial;
  color: THREE.Color;
  mood: Mood;
  seed: number;
};
// Position and facing of each desk. The director's desk stands on the stage.
const places: Record<string, [x: number, y: number, z: number, turn: number]> =
  {
    director: [0, 0.3, -3.1, 0],
    claude: [-4.7, 0, -1.2, 0.55],
    antigravity: [4.7, 0, -1.2, -0.55],
    gemini: [-4.9, 0, 2.5, 0.4],
    nemotron: [-1.65, 0, 2.9, 0.12],
    deepseek: [1.65, 0, 2.9, -0.12],
    traction: [4.9, 0, 2.5, -0.4],
  };
const frameMs = 1000 / 30;
const flightMs = 1500;
const grey = new THREE.Color("#6d7079");

const paint = (color: string, roughness = 0.75) =>
  new THREE.MeshStandardMaterial({ color, roughness });

export class OfficeScene {
  private renderer: THREE.WebGLRenderer;
  private scene = new THREE.Scene();
  private camera = new THREE.PerspectiveCamera(32, 1, 0.1, 100);
  private controls: OrbitControls;
  private seats = new Map<string, Seat>();
  private papers: {
    mesh: THREE.Mesh;
    path: THREE.Curve<THREE.Vector3>;
    start: number;
  }[] = [];
  private sky = new THREE.MeshBasicMaterial();
  private sun = new THREE.DirectionalLight("#fff", 2);
  private ambient = new THREE.HemisphereLight("#fff", "#a98", 1);
  private lamps: THREE.PointLight[] = [];
  private bulbs = new THREE.MeshStandardMaterial({
    color: "#ffe2b0",
    emissive: "#ffc36b",
  });
  private board = document.createElement("canvas");
  private boardTexture = new THREE.CanvasTexture(this.board);
  private observer: ResizeObserver;
  private frame = 0;
  private last = 0;
  private still = matchMedia("(prefers-reduced-motion: reduce)");

  constructor(
    private canvas: HTMLCanvasElement,
    private labels: Map<string, HTMLElement>,
    agents: Agent[],
    pick: (id: string) => void,
  ) {
    this.renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: true,
      alpha: true,
    });
    this.renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
    this.renderer.shadowMap.enabled = true;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.room();
    for (const agent of agents) this.desk(agent);
    this.controls = new OrbitControls(this.camera, canvas);
    Object.assign(this.controls, {
      enablePan: false,
      enableZoom: false,
      minPolarAngle: 0.65,
      maxPolarAngle: 1.25,
      minAzimuthAngle: -0.6,
      maxAzimuthAngle: 0.6,
    });
    // Vertical swipes keep scrolling the page on phones.
    canvas.style.touchAction = "pan-y";
    this.controls.target.set(0, 0.7, 0);
    this.controls.addEventListener("change", this.invalidate);
    this.canvas.addEventListener("click", (e) => {
      const box = canvas.getBoundingClientRect();
      const ray = new THREE.Raycaster();
      ray.setFromCamera(
        new THREE.Vector2(
          ((e.clientX - box.left) / box.width) * 2 - 1,
          1 - ((e.clientY - box.top) / box.height) * 2,
        ),
        this.camera,
      );
      for (const [id, seat] of this.seats)
        if (ray.intersectObject(seat.group, true).length) return pick(id);
    });
    this.observer = new ResizeObserver(() => this.resize());
    this.observer.observe(canvas.parentElement!);
    this.resize();
    document.addEventListener("visibilitychange", this.invalidate);
  }

  private box(
    parent: THREE.Object3D,
    size: [number, number, number],
    at: [number, number, number],
    material: THREE.Material,
    radius = 0.05,
  ) {
    const mesh = new THREE.Mesh(
      new RoundedBoxGeometry(
        ...size,
        3,
        Math.min(radius, ...size.map((s) => s / 2.01)),
      ),
      material,
    );
    mesh.position.set(...at);
    mesh.castShadow = mesh.receiveShadow = true;
    parent.add(mesh);
    return mesh;
  }

  private round(
    parent: THREE.Object3D,
    [top, bottom, height]: [number, number, number],
    at: [number, number, number],
    material: THREE.Material,
  ) {
    const mesh = new THREE.Mesh(
      new THREE.CylinderGeometry(top, bottom, height, 40),
      material,
    );
    mesh.position.set(...at);
    mesh.castShadow = mesh.receiveShadow = true;
    parent.add(mesh);
    return mesh;
  }

  private room() {
    const { scene } = this;
    const wood = ["#b98a62", "#c29470", "#b08059"].map((c) => paint(c, 0.6));
    const wall = paint("#d9d2c5", 0.95);
    const frame = paint("#4b4038");
    this.box(scene, [14.6, 0.4, 11], [0, -0.23, -0.2], paint("#5d4a3c"), 0.15);
    for (let i = 0; i < 18; i++)
      this.box(
        scene,
        [0.79, 0.06, 10.8],
        [-6.8 + i * 0.8, -0.03, -0.2],
        wood[(i * 7) % 3],
        0.01,
      );
    this.box(scene, [14.6, 4.9, 0.25], [0, 2.25, -5.75], wall, 0.08);
    this.box(scene, [14.5, 0.22, 0.1], [0, 0.1, -5.58], frame, 0.02);
    for (const x of [-5, 5]) {
      this.box(scene, [3.2, 2.2, 0.12], [x, 2.35, -5.62], frame, 0.04);
      for (const side of [-0.75, 0.75])
        this.box(
          scene,
          [1.38, 1.95, 0.05],
          [x + side, 2.35, -5.56],
          this.sky,
          0.02,
        ).castShadow = false;
      this.box(scene, [3.4, 0.1, 0.35], [x, 1.2, -5.5], frame, 0.03);
    }
    this.board.width = 1024;
    this.board.height = 420;
    this.boardTexture.colorSpace = THREE.SRGBColorSpace;
    this.box(
      scene,
      [4.7, 2, 0.14],
      [0, 3.5, -5.6],
      paint("#17161c", 0.4),
      0.06,
    );
    const panel = new THREE.Mesh(
      new THREE.PlaneGeometry(4.5, 1.84),
      new THREE.MeshBasicMaterial({
        map: this.boardTexture,
        toneMapped: false,
      }),
    );
    panel.position.set(0, 3.5, -5.52);
    scene.add(panel);

    this.round(scene, [2.5, 2.6, 0.3], [0, 0.15, -3.1], paint("#8a5f42", 0.6));
    this.round(scene, [2.3, 2.3, 0.03], [0, 0.31, -3.1], paint("#a34f3a", 1));
    this.round(scene, [2.3, 2.3, 0.03], [0, 0.015, 0.75], paint("#48615c", 1));
    this.round(
      scene,
      [2.05, 2.05, 0.035],
      [0, 0.018, 0.75],
      paint("#577069", 1),
    );
    for (const [x, z, size] of [
      [-6.6, -4.8, 1.2],
      [6.6, -4.8, 1.2],
      [-6.7, 4.6, 0.8],
      [6.7, 4.6, 0.8],
    ])
      this.plant(x, z, size);
    this.shelf();
    for (const [x, z] of [
      [-1.9, 0.9],
      [1.9, 0.9],
      [-4.8, 0.6],
      [4.8, 0.6],
    ]) {
      this.round(scene, [0.012, 0.012, 1.4], [x, 4.7, z], frame).castShadow =
        false;
      const shade = new THREE.Mesh(
        new THREE.ConeGeometry(0.42, 0.34, 32, 1, true),
        new THREE.MeshStandardMaterial({
          color: "#33413e",
          side: THREE.DoubleSide,
        }),
      );
      shade.position.set(x, 3.95, z);
      const bulb = new THREE.Mesh(
        new THREE.SphereGeometry(0.13, 16, 12),
        this.bulbs,
      );
      bulb.position.set(x, 3.84, z);
      const lamp = new THREE.PointLight("#ffbe76", 0, 9, 1.6);
      lamp.position.set(x, 3.6, z);
      this.lamps.push(lamp);
      scene.add(shade, bulb, lamp);
    }
    this.sun.position.set(6, 11, 7);
    this.sun.castShadow = true;
    this.sun.shadow.mapSize.set(2048, 2048);
    this.sun.shadow.radius = 5;
    this.sun.shadow.normalBias = 0.03;
    Object.assign(this.sun.shadow.camera, {
      left: -10,
      right: 10,
      top: 9,
      bottom: -9,
      far: 30,
    });
    scene.add(this.sun, this.ambient);
  }

  private plant(x: number, z: number, size: number) {
    const plant = new THREE.Group();
    this.round(plant, [0.3, 0.22, 0.45], [0, 0.23, 0], paint("#c96f4a", 0.9));
    const leaf = paint("#3f7d55", 0.8);
    for (let i = 0; i < 9; i++) {
      const mesh = new THREE.Mesh(new THREE.SphereGeometry(0.17, 12, 10), leaf);
      const angle = i * 2.4;
      mesh.scale.set(0.55, 2.3, 0.3);
      mesh.position.set(
        Math.cos(angle) * 0.19,
        0.75 + (i % 3) * 0.13,
        Math.sin(angle) * 0.19,
      );
      mesh.rotation.set(Math.sin(angle) * 0.5, -angle, -Math.cos(angle) * 0.5);
      mesh.castShadow = true;
      plant.add(mesh);
    }
    plant.position.set(x, 0, z);
    plant.scale.setScalar(size);
    this.scene.add(plant);
  }

  private shelf() {
    const wood = paint("#7a5a43");
    const books = ["#c9563a", "#e9dcc3", "#48615c", "#f2b134", "#5b6f9c"].map(
      (c) => paint(c),
    );
    for (const x of [-2.95, 2.95]) {
      this.box(this.scene, [0.9, 1.5, 0.4], [x, 0.75, -5.35], wood, 0.03);
      for (let row = 0; row < 2; row++)
        for (let i = 0; i < 6; i++)
          this.box(
            this.scene,
            [0.1, 0.4 + ((i * 3 + row) % 4) * 0.04, 0.1],
            [x - 0.31 + i * 0.125, 0.42 + row * 0.66, -5.13],
            books[(i + row * 2) % 5],
            0.015,
          );
    }
  }

  private desk(agent: Agent) {
    const [x, y, z, turn] = places[agent.id];
    const director = agent.id === "director";
    const group = new THREE.Group();
    const color = new THREE.Color(agent.color);
    const top = paint(director ? "#6b4632" : "#e8dcc8", 0.5);
    const dark = paint("#2b2a31", 0.5);
    const width = director ? 2.5 : 1.9;
    this.box(group, [width, 0.09, 0.95], [0, 0.82, 0.5], top, 0.04);
    for (const side of [-1, 1])
      this.box(
        group,
        [0.09, 0.8, 0.8],
        [side * (width / 2 - 0.12), 0.4, 0.5],
        top,
        0.03,
      );
    // The screen faces the agent. Its back carries the agent's colour.
    const screen = new THREE.MeshStandardMaterial({
      color: agent.color,
      emissive: agent.color,
    });
    this.box(group, [0.07, 0.2, 0.07], [0.42, 0.95, 0.62], dark);
    this.box(group, [0.32, 0.03, 0.2], [0.42, 0.875, 0.62], dark, 0.01);
    const monitor = this.box(
      group,
      [0.88, 0.52, 0.05],
      [0.42, 1.27, 0.64],
      dark,
      0.03,
    );
    this.box(
      monitor,
      [0.26, 0.05, 0.02],
      [0, 0, 0.03],
      screen,
      0.01,
    ).castShadow = false;
    monitor.rotation.y = -0.22;
    this.box(group, [0.5, 0.025, 0.17], [-0.12, 0.88, 0.26], dark, 0.01);
    this.prop(group, agent.id);

    const seat = paint("#3d434e");
    this.round(group, [0.05, 0.05, 0.4], [0, 0.25, -0.42], dark);
    this.round(group, [0.3, 0.32, 0.05], [0, 0.04, -0.42], dark);
    this.box(group, [0.68, 0.12, 0.62], [0, 0.48, -0.42], seat, 0.06);
    this.box(
      group,
      [0.66, director ? 1.15 : 0.7, 0.1],
      [0, director ? 1.1 : 0.9, -0.76],
      seat,
      0.05,
    );

    const body = new THREE.MeshStandardMaterial({
      color: agent.color,
      roughness: 0.45,
    });
    const bot = new THREE.Group();
    const head = new THREE.Group();
    const torso = new THREE.Mesh(
      new THREE.CapsuleGeometry(0.27, 0.32, 8, 24),
      body,
    );
    torso.position.y = 0.95;
    torso.castShadow = true;
    const skull = this.box(head, [0.66, 0.52, 0.54], [0, 0.24, 0], body, 0.2);
    this.box(
      skull,
      [0.52, 0.31, 0.06],
      [0, -0.01, 0.255],
      paint("#15161b", 0.25),
      0.03,
    );
    const eyes = [-0.12, 0.12].map((side) => {
      const eye = new THREE.Mesh(
        new THREE.CapsuleGeometry(0.035, 0.05, 4, 12),
        new THREE.MeshBasicMaterial({ color: "#eafcff" }),
      );
      eye.position.set(side, 0.24, 0.29);
      head.add(eye);
      return eye;
    });
    if (director) {
      // Headset, so the coordinator reads at a glance.
      const band = new THREE.Mesh(
        new THREE.TorusGeometry(0.36, 0.035, 10, 32, Math.PI),
        dark,
      );
      band.position.y = 0.22;
      head.add(band);
      for (const side of [-0.36, 0.36])
        this.box(head, [0.08, 0.2, 0.2], [side, 0.22, 0], dark, 0.04);
    } else {
      this.round(head, [0.015, 0.015, 0.16], [0, 0.57, 0], dark);
      const tip = new THREE.Mesh(
        new THREE.SphereGeometry(0.05, 16, 12),
        screen,
      );
      tip.position.y = 0.67;
      head.add(tip);
    }
    head.position.y = 1.3;
    const arms = [-1, 1].map((side) => {
      const arm = new THREE.Group();
      const limb = new THREE.Mesh(
        new THREE.CapsuleGeometry(0.075, 0.34, 6, 14),
        body,
      );
      limb.position.y = -0.2;
      limb.castShadow = true;
      arm.add(limb);
      arm.position.set(side * 0.31, 1.13, 0);
      bot.add(arm);
      return arm;
    });
    bot.add(torso, head);
    bot.position.z = -0.36;
    group.add(bot);
    group.position.set(x, y, z);
    group.rotation.y = turn;
    this.scene.add(group);
    this.seats.set(agent.id, {
      group,
      bot,
      head,
      arms,
      eyes,
      body,
      screen,
      color,
      mood: "offline",
      seed: this.seats.size * 1.7,
    });
  }

  /** One object per desk that hints at the agent's job. */
  private prop(group: THREE.Group, id: string) {
    const y = 0.87;
    if (id === "antigravity") {
      ["#ea4335", "#fbbc04", "#34a853"].forEach((c, i) =>
        this.box(
          group,
          [0.2, 0.02, 0.28],
          [-0.62 + i * 0.05, y + 0.01 + i * 0.02, 0.5 + i * 0.07],
          paint(c),
          0.01,
        ),
      );
    } else if (id === "gemini" || id === "director") {
      for (let i = 0; i < 3; i++)
        this.box(
          group,
          [0.34, 0.06, 0.26],
          [-0.65, y + 0.03 + i * 0.06, 0.55],
          paint(["#5b6f9c", "#e9dcc3", "#c9563a"][i]),
          0.015,
        ).rotation.y = i * 0.2;
    } else if (id === "nemotron") {
      [0.14, 0.24, 0.34].forEach((h, i) =>
        this.box(
          group,
          [0.09, h, 0.09],
          [-0.75 + i * 0.13, y + h / 2, 0.55],
          paint("#76b900"),
          0.015,
        ),
      );
    } else if (id === "deepseek") {
      const glass = new THREE.Mesh(
        new THREE.TorusGeometry(0.13, 0.025, 10, 28),
        paint("#c7b8ff", 0.3),
      );
      glass.position.set(-0.62, y + 0.17, 0.55);
      group.add(glass);
      this.round(
        group,
        [0.02, 0.02, 0.06],
        [-0.62, y + 0.02, 0.55],
        paint("#2b2a31"),
      );
    } else if (id === "traction") {
      this.box(
        group,
        [0.34, 0.3, 0.05],
        [-0.62, y + 0.15, 0.55],
        paint("#fff8ea"),
        0.02,
      );
      this.box(
        group,
        [0.34, 0.08, 0.06],
        [-0.62, y + 0.27, 0.55],
        paint("#c9563a"),
        0.02,
      );
    } else {
      this.round(
        group,
        [0.08, 0.07, 0.17],
        [-0.62, y + 0.085, 0.5],
        paint("#f5efe4"),
      );
    }
  }

  update(moods: Record<string, Mood>, flights: Delivery[], dark: boolean) {
    this.renderer.toneMappingExposure = dark ? 0.95 : 1.05;
    this.sky.color.set(dark ? "#17264a" : "#a9d6f2");
    this.sun.color.set(dark ? "#8fa5e0" : "#fff1dc");
    this.sun.intensity = dark ? 0.9 : 2.6;
    this.ambient.color.set(dark ? "#8d9ad0" : "#ffffff");
    this.ambient.intensity = dark ? 0.75 : 1.5;
    this.bulbs.emissiveIntensity = dark ? 2.2 : 0.3;
    for (const lamp of this.lamps) lamp.intensity = dark ? 17 : 0;
    for (const [id, seat] of this.seats) {
      seat.mood = moods[id];
      const off = seat.mood === "offline";
      seat.body.color.copy(seat.color);
      if (off) seat.body.color.lerp(grey, 0.72);
      seat.screen.color.set(
        seat.mood === "waiting" ? "#ffb020" : off ? "#3a3b42" : seat.color,
      );
      seat.screen.emissive.copy(seat.screen.color);
      seat.screen.emissiveIntensity = off
        ? 0
        : seat.mood === "running"
          ? 1.8
          : 0.7;
    }
    this.drawBoard(moods);
    if (!this.still.matches) for (const flight of flights) this.send(flight);
    this.invalidate();
  }

  private drawBoard(moods: Record<string, Mood>) {
    const count = (...wanted: Mood[]) =>
      Object.values(moods).filter((m) => wanted.includes(m)).length;
    const pen = this.board.getContext("2d")!;
    pen.fillStyle = "#17161c";
    pen.fillRect(0, 0, 1024, 420);
    const columns: [string, number, string][] = [
      ["Ishlayapti", count("running"), "#7ee2a8"],
      ["Ruxsat kutadi", count("waiting"), "#ffc55c"],
      ["Bo‘sh", count("idle", "queued", "watching"), "#f3ede2"],
    ];
    pen.textAlign = "center";
    columns.forEach(([label, value, color], i) => {
      const x = 180 + i * 332;
      pen.fillStyle = color;
      pen.font = "700 190px Inter, system-ui, sans-serif";
      pen.fillText(String(value), x, 245);
      pen.fillStyle = "#b9b3a8";
      pen.font = "500 46px Inter, system-ui, sans-serif";
      pen.fillText(label, x, 335);
    });
    this.boardTexture.needsUpdate = true;
  }

  private send({ agent, back }: Delivery) {
    const from = this.seats.get("director")!.group.position;
    const to = this.seats.get(agent)?.group.position;
    if (!to) return;
    const ends = [from, to].map((p) => p.clone().setY(p.y + 1.7));
    if (back) ends.reverse();
    const middle = ends[0].clone().lerp(ends[1], 0.5).setY(4);
    const shape = new THREE.BufferGeometry();
    // Paper plane, nose along +z.
    shape.setAttribute(
      "position",
      new THREE.Float32BufferAttribute(
        [
          0, 0, 0.4, -0.26, 0.06, -0.25, 0, 0, -0.18, 0, 0, 0.4, 0, 0, -0.18,
          0.26, 0.06, -0.25, 0, 0, 0.4, 0, -0.14, -0.2, 0, 0, -0.18,
        ],
        3,
      ),
    );
    shape.computeVertexNormals();
    const mesh = new THREE.Mesh(
      shape,
      new THREE.MeshStandardMaterial({
        color: back ? this.seats.get(agent)!.color : "#ffffff",
        emissive: "#ffffff",
        emissiveIntensity: 0.25,
        side: THREE.DoubleSide,
      }),
    );
    mesh.visible = false;
    this.scene.add(mesh);
    this.papers.push({
      mesh,
      path: new THREE.QuadraticBezierCurve3(ends[0], middle, ends[1]),
      start: performance.now() + this.papers.length * 180,
    });
  }

  private resize() {
    const { clientWidth: width, clientHeight: height } =
      this.canvas.parentElement!;
    if (!width || !height) return;
    this.renderer.setSize(width, height, false);
    this.camera.aspect = width / height;
    // Keep the full width of the room in view on narrow screens.
    const distance = Math.max(15.5, 30.5 / this.camera.aspect);
    const direction = this.camera.position.clone().sub(this.controls.target);
    if (direction.lengthSq() < 1) direction.set(0.16, 0.62, 1);
    if (!this.camera.userData.placed) direction.set(0.16, 0.62, 1);
    this.camera.userData.placed = true;
    this.camera.position
      .copy(this.controls.target)
      .add(direction.setLength(distance));
    this.camera.updateProjectionMatrix();
    this.controls.update();
    this.invalidate();
  }

  private invalidate = () => {
    if (!this.frame && !document.hidden)
      this.frame = requestAnimationFrame(this.tick);
  };

  private tick = (now: number) => {
    this.frame = 0;
    const moving = !this.still.matches;
    if (moving) this.invalidate();
    if (moving && now - this.last < frameMs - 2) return;
    this.last = now;
    this.pose(moving ? now / 1000 : 0);
    this.fly(now);
    this.renderer.render(this.scene, this.camera);
    this.place();
  };

  private pose(time: number) {
    for (const { bot, head, arms, eyes, mood, seed } of this.seats.values()) {
      const t = time + seed;
      const off = mood === "offline";
      const busy = mood === "running";
      bot.position.y = off ? -0.05 : Math.sin(t * 1.8) * 0.012;
      bot.rotation.x = off ? 0.3 : busy ? 0.1 : 0;
      head.rotation.set(
        off
          ? 0.45
          : busy
            ? 0.16 + Math.sin(t * 5) * 0.03
            : Math.sin(t * 0.9) * 0.05,
        off
          ? 0.25
          : busy
            ? 0.18
            : Math.sin(t * 0.55) * (mood === "watching" ? 0.6 : 0.3),
        mood === "waiting" ? Math.sin(t * 2) * 0.1 : 0,
      );
      arms.forEach((arm, i) => {
        const raised = mood === "waiting" && i === 0;
        arm.rotation.x = raised
          ? Math.PI
          : busy
            ? -1.15 + Math.sin(t * 15 + i * 2.6) * 0.13
            : off
              ? -0.9
              : -0.75;
        arm.rotation.z = raised
          ? 0.25 + Math.sin(t * 5) * 0.18
          : i
            ? 0.14
            : -0.14;
      });
      const blink = !off && time && (t * 0.31) % 1 > 0.97 ? 0.1 : 1;
      for (const eye of eyes) eye.scale.y = off ? 0.12 : blink;
    }
  }

  private fly(now: number) {
    this.papers = this.papers.filter(({ mesh, path, start }) => {
      const part = (now - start) / flightMs;
      if (part < 0) return true;
      if (part >= 1) {
        this.scene.remove(mesh);
        mesh.geometry.dispose();
        (mesh.material as THREE.Material).dispose();
        return false;
      }
      const eased = part * part * (3 - 2 * part);
      mesh.visible = true;
      mesh.position.copy(path.getPoint(eased));
      mesh.lookAt(path.getPoint(Math.min(1, eased + 0.02)));
      return true;
    });
  }

  private place() {
    const { width, height } = this.canvas.getBoundingClientRect();
    const point = new THREE.Vector3();
    for (const [id, seat] of this.seats) {
      const label = this.labels.get(id);
      if (!label) continue;
      // A fixed point, so labels stay still while the agent moves.
      seat.group.localToWorld(point.set(0, 2.1, -0.36)).project(this.camera);
      const x = ((point.x + 1) / 2) * width;
      const half = label.offsetWidth / 2 + 4;
      label.style.transform = `translate(${Math.min(width - half, Math.max(half, x))}px, ${((1 - point.y) / 2) * height}px) translate(-50%, -100%)`;
    }
  }

  dispose() {
    cancelAnimationFrame(this.frame);
    this.frame = -1; // Later events must not schedule another frame.
    this.observer.disconnect();
    this.controls.dispose();
    document.removeEventListener("visibilitychange", this.invalidate);
    this.scene.traverse((item) => {
      if (!(item instanceof THREE.Mesh)) return;
      item.geometry.dispose();
      for (const material of [item.material].flat()) material.dispose();
    });
    this.boardTexture.dispose();
    this.renderer.dispose();
  }
}
