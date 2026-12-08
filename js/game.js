import * as THREE from "./three.module.min.js";

const APP_VERSION = "0.1.0";
const LS_SKILLS = "ms_skills_v1";
const LS_SETTINGS = "ms_settings_v1";
const LS_META = "meta.v1.magic-sandbox";

const ELEMENTS = [
  { id: "physical", name: "Físico", color: "#d9d9e6" },
  { id: "fire", name: "Fuego", color: "#ff6619" },
  { id: "water", name: "Agua", color: "#3380ff" },
  { id: "earth", name: "Tierra", color: "#8c6633" },
  { id: "air", name: "Aire", color: "#cce6ff" },
  { id: "lightning", name: "Rayo", color: "#ffff4d" },
  { id: "light", name: "Luz", color: "#fff2b3" },
  { id: "dark", name: "Oscuridad", color: "#733399" },
  { id: "arcane", name: "Arcano", color: "#bf59e6" }
];

function defaultMatrix() {
  const m = {};
  for (const a of ELEMENTS) { m[a.id] = {}; for (const b of ELEMENTS) m[a.id][b.id] = 1; }
  const set = (a, b, v) => { m[a][b] = v; };
  set("fire", "earth", 2); set("fire", "air", 0.5); set("fire", "water", 0.5);
  set("water", "fire", 2); set("water", "lightning", 0.5);
  set("earth", "lightning", 2); set("earth", "air", 0.5);
  set("air", "earth", 2); set("air", "fire", 2);
  set("lightning", "water", 2); set("lightning", "air", 2); set("lightning", "earth", 0.5);
  set("light", "dark", 2); set("dark", "light", 2);
  return m;
}

function defaultSettings() {
  return {
    maxStamina: 1000, regen: 50, comboFactor: 0.5,
    weights: { damage: 2, projectile: 10, push: 2, status: 6, selfMove: 6, buff: 6, mind: 10, illusion: 10, telekinesis: 40, zone: 12, shield: 8, heal: 8 },
    masses: { player: 70, rock5: 5, rock50: 50, rock300: 300, dummy: 80, monster: 400 },
    impactFactor: 0.04, parryWindow: 0.4,
    playerHP: 200, dummyHP: 100, monsterHP: 400,
    dummyElement: "earth", monsterElement: "earth",
    walkSpeed: 4, runSpeed: 7, jumpVel: 7, gravity: 20, turnSpeed: 2.2,
    meleeRange: 2.4, projectileSpeed: 14,
    ai: { think: 0.5, shortRange: 2.4, midRange: 10, shortCd: 1, midCd: 2.5, longCd: 4, defendChance: 0.25, defendTime: 0.8, speedDummy: 3, speedMonster: 2.2, dmgShort: 8, dmgMid: 12, dmgLong: 20 }
  };
}

const PIECE_TYPES = {
  damage: { label: "Daño", fields: [["amount", "Cantidad", "number"]] },
  projectile: { label: "Proyectil", fields: [["speed", "Velocidad", "number"], ["size", "Tamaño", "number"]] },
  push: { label: "Empuje", fields: [["force", "Fuerza", "number"]] },
  status: { label: "Estado", fields: [["status", "Estado", "select", ["burn", "freeze", "shock", "poison", "bleed", "stun", "immobilize", "slow"]], ["duration", "Duración (s)", "number"], ["dps", "Daño por segundo", "number"]] },
  selfMove: { label: "Movimiento propio", fields: [["kind", "Tipo", "select", ["walk", "run", "jump", "dash", "teleport"]], ["dir", "Dirección (0 adel,1 atrás,2 izq,3 der)", "number"], ["speed", "Velocidad", "number"], ["distance", "Distancia", "number"]] },
  buff: { label: "Mejora de stats", fields: [["stat", "Stat", "select", ["damage", "speed", "defense"]], ["mult", "Multiplicador", "number"], ["duration", "Duración (s)", "number"]] },
  mind: { label: "Control mental", fields: [["kind", "Tipo", "select", ["sleep", "confusion", "fear", "dominate"]], ["duration", "Duración (s)", "number"]] },
  illusion: { label: "Ilusión", fields: [["kind", "Tipo", "select", ["decoy", "invisible"]], ["duration", "Duración (s)", "number"]] },
  telekinesis: { label: "Telequinesis", fields: [["kind", "Tipo", "select", ["lift", "hold", "throw", "attract"]], ["speed", "Velocidad", "number"]] },
  zone: { label: "Zona", fields: [["kind", "Tipo", "select", ["fire", "gravity", "slow"]], ["radius", "Radio", "number"], ["duration", "Duración (s)", "number"], ["dps", "Daño por segundo", "number"]] },
  shield: { label: "Escudo y reflejo", fields: [["absorb", "Absorción", "number"], ["duration", "Duración (s)", "number"], ["reflect", "Reflejo %", "number"]] },
  heal: { label: "Curación y robo", fields: [["amount", "Curación", "number"], ["lifesteal", "Robo %", "number"]] }
};

const PIECE_DEFAULTS = {
  damage: { type: "damage", amount: 10 },
  projectile: { type: "projectile", speed: 14, size: 0.3 },
  push: { type: "push", force: 5 },
  status: { type: "status", status: "burn", duration: 3, dps: 3 },
  selfMove: { type: "selfMove", kind: "dash", dir: 0, speed: 12, distance: 6 },
  buff: { type: "buff", stat: "damage", mult: 1.5, duration: 6 },
  mind: { type: "mind", kind: "sleep", duration: 3 },
  illusion: { type: "illusion", kind: "decoy", duration: 6 },
  telekinesis: { type: "telekinesis", kind: "hold", speed: 10 },
  zone: { type: "zone", kind: "fire", radius: 3, duration: 5, dps: 5 },
  shield: { type: "shield", absorb: 30, duration: 4, reflect: 50 },
  heal: { type: "heal", amount: 20, lifesteal: 0 }
};

function defaultSkills() {
  const S = [];
  const add = (id, name, target, element, cooldown, key, touch, pieces) => S.push({ id, name, target, element, cooldown, key, touch, pieces });
  add("walk-n", "Adelante", "self", "physical", 0, "w", false, [{ type: "selfMove", kind: "walk", dir: 0, speed: 4, distance: 0 }]);
  add("walk-s", "Atrás", "self", "physical", 0, "s", false, [{ type: "selfMove", kind: "walk", dir: 1, speed: 4, distance: 0 }]);
  add("walk-w", "Izquierda", "self", "physical", 0, "a", false, [{ type: "selfMove", kind: "walk", dir: 2, speed: 4, distance: 0 }]);
  add("walk-e", "Derecha", "self", "physical", 0, "d", false, [{ type: "selfMove", kind: "walk", dir: 3, speed: 4, distance: 0 }]);
  add("run", "Correr", "self", "physical", 0, "shift", true, [{ type: "selfMove", kind: "run", dir: 0, speed: 7, distance: 0 }]);
  add("jump", "Saltar", "self", "physical", 0.3, " ", true, [{ type: "selfMove", kind: "jump", dir: 0, speed: 7, distance: 0 }]);
  add("jab", "Jab", "enemy", "physical", 0.4, "f", true, [{ type: "damage", amount: 6 }]);
  add("cross", "Cross", "enemy", "physical", 0.8, "g", true, [{ type: "damage", amount: 12 }, { type: "push", force: 4 }]);
  add("guard", "Guardia", "self", "physical", 1, "h", true, [{ type: "shield", absorb: 0, duration: 0.4, reflect: 0 }]);
  add("dodge", "Esquiva", "self", "physical", 1.2, "c", true, [{ type: "selfMove", kind: "dash", dir: 1, speed: 13, distance: 4 }]);
  add("counter", "Contraataque", "enemy", "physical", 0, "", false, [{ type: "damage", amount: 18 }, { type: "push", force: 6 }]);
  add("fireball", "Orbe Carmesí", "enemy", "fire", 2, "1", true, [{ type: "projectile", speed: 14, size: 0.35 }, { type: "damage", amount: 16 }, { type: "status", status: "burn", duration: 4, dps: 3 }]);
  add("rising", "Puño Ascendente", "enemy", "physical", 2, "2", false, [{ type: "selfMove", kind: "jump", dir: 0, speed: 9, distance: 0 }, { type: "damage", amount: 14 }, { type: "push", force: 5 }]);
  add("spiral", "Remolino", "enemy", "air", 2.5, "3", false, [{ type: "selfMove", kind: "dash", dir: 0, speed: 10, distance: 5 }, { type: "damage", amount: 12 }, { type: "push", force: 7 }]);
  add("beam", "Onda Total", "enemy", "arcane", 5, "4", true, [{ type: "projectile", speed: 10, size: 0.9 }, { type: "damage", amount: 45 }, { type: "push", force: 8 }]);
  add("blink", "Parpadeo", "self", "arcane", 3, "5", false, [{ type: "selfMove", kind: "teleport", dir: 0, speed: 0, distance: 8 }]);
  add("surge", "Empuje Vital", "self", "lightning", 8, "6", false, [{ type: "buff", stat: "damage", mult: 1.6, duration: 8 }, { type: "buff", stat: "speed", mult: 1.4, duration: 8 }]);
  add("flame", "Llama Viva", "enemy", "fire", 2, "7", false, [{ type: "damage", amount: 8 }, { type: "status", status: "burn", duration: 5, dps: 5 }]);
  add("frost", "Puño Helado", "enemy", "water", 3, "8", false, [{ type: "damage", amount: 10 }, { type: "status", status: "freeze", duration: 2, dps: 0 }]);
  add("earthhand", "Mano de Tierra", "enemy", "earth", 2, "9", false, [{ type: "damage", amount: 10 }, { type: "push", force: 14 }]);
  add("wind", "Viento Cortante", "enemy", "air", 2, "0", false, [{ type: "damage", amount: 8 }, { type: "push", force: 10 }, { type: "status", status: "slow", duration: 3, dps: 0 }]);
  add("orb", "Esfera Giratoria", "enemy", "arcane", 3, "q", true, [{ type: "projectile", speed: 9, size: 0.5 }, { type: "damage", amount: 22 }, { type: "push", force: 5 }]);
  add("heal", "Curación", "self", "light", 6, "e", false, [{ type: "heal", amount: 40, lifesteal: 0 }]);
  add("ward", "Escudo", "self", "light", 6, "r", false, [{ type: "shield", absorb: 40, duration: 5, reflect: 30 }]);
  add("tk", "Telequinesis", "aim", "arcane", 0.2, "t", true, [{ type: "telekinesis", kind: "hold", speed: 10 }]);
  add("vanish", "Invisibilidad", "self", "dark", 8, "y", true, [{ type: "illusion", kind: "invisible", duration: 6 }]);
  add("decoys", "Señuelos", "self", "dark", 8, "u", false, [{ type: "illusion", kind: "decoy", duration: 8 }]);
  add("firezone", "Suelo en Llamas", "floor", "fire", 5, "z", false, [{ type: "zone", kind: "fire", radius: 3, duration: 6, dps: 8 }]);
  add("gravzone", "Pozo de Gravedad", "floor", "dark", 5, "x", false, [{ type: "zone", kind: "gravity", radius: 4, duration: 6, dps: 0 }]);
  add("slowzone", "Campo Lento", "floor", "water", 5, "v", false, [{ type: "zone", kind: "slow", radius: 4, duration: 6, dps: 0 }]);
  add("sleep", "Dormir", "enemy", "dark", 5, "b", false, [{ type: "mind", kind: "sleep", duration: 4 }]);
  add("confuse", "Confusión", "enemy", "dark", 5, "n", false, [{ type: "mind", kind: "confusion", duration: 4 }]);
  return S;
}

function loadJSON(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    const v = JSON.parse(raw);
    return v && typeof v === "object" ? v : fallback;
  } catch (e) { return fallback; }
}
function saveJSON(key, v) { try { localStorage.setItem(key, JSON.stringify(v)); } catch (e) {} }

let settings = Object.assign(defaultSettings(), loadJSON(LS_SETTINGS, {}));
if (!settings.weights || !settings.ai || !settings.masses) settings = defaultSettings();
let skills = loadJSON(LS_SKILLS, null);
if (!Array.isArray(skills) || !skills.length) skills = defaultSkills();

const P = { hp: settings.playerHP, maxHp: settings.playerHP, stamina: settings.maxStamina, pos: new THREE.Vector3(0, 0, 8), vel: new THREE.Vector3(), yaw: Math.PI, pitch: 0, vy: 0, grounded: true, iframes: 0, shield: 0, shieldReflect: 0, shieldT: 0, parryT: 0, invisibleT: 0, buffs: {}, statuses: {}, lastSeen: new THREE.Vector3(), confT: 0, slowT: 0, dashVel: new THREE.Vector3(), dashT: 0 };
const G = { paused: false, enemy: null, rocks: [], decoys: [], projectiles: [], zones: [], effects: [], cooldowns: {}, time: 0, editing: null, lastTested: null, keys: {}, joy: { x: 0, y: 0, active: false }, lookDrag: null, touchMode: false, held: null, heldSkill: null, winner: "" };

function el(id) { return document.getElementById(id); }
function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
function dist2d(a, b) { const dx = a.x - b.x, dz = a.z - b.z; return Math.sqrt(dx * dx + dz * dz); }
function elementName(id) { const e = ELEMENTS.find((x) => x.id === id); return e ? e.name : id; }
function elementColor(id) { const e = ELEMENTS.find((x) => x.id === id); return e ? e.color : "#ffffff"; }
function matrixMul(atk, def) { const row = settings.matrix && settings.matrix[atk]; if (!row) return 1; const v = row[def]; return typeof v === "number" ? v : 1; }
function skillById(id) { return skills.find((s) => s.id === id) || null; }
function skillCost(skill) {
  let sum = 0, cont = 0, n = 0;
  for (const p of skill.pieces) {
    const w = settings.weights[p.type] || 0;
    const isCont = (p.type === "telekinesis" && (p.kind === "hold" || p.kind === "lift" || p.kind === "attract")) || (p.type === "illusion" && p.kind === "invisible");
    if (isCont) cont += w; else sum += w;
    n++;
  }
  const combo = 1 + settings.comboFactor * Math.max(0, n - 1);
  let instant = sum * combo;
  let perSec = cont * combo;
  if (skill.target === "aim") {
    const m = aimMass(skill);
    if (m > 0) {
      instant *= (1 + m / 200);
      if (perSec > 0 && skill.pieces.some((p) => p.type === "telekinesis")) perSec *= m / 10;
    }
  }
  return { instant, perSec };
}
function tkRock() {
  const a = aimedObject();
  if (a && a.kind === "rock") return a;
  const sorted = G.rocks.slice().sort((x, y) => x.mesh.position.distanceTo(P.pos) - y.mesh.position.distanceTo(P.pos));
  return sorted[0] || null;
}
function aimMass(skill) {
  if (skill && skill.pieces && skill.pieces.some((p) => p.type === "telekinesis")) {
    const r = tkRock();
    if (r) return r.mass;
  }
  const a = aimedObject();
  if (a && a.mass) return a.mass;
  if (G.enemy) return G.enemy.mass;
  return 0;
}
function toast(msg) {
  const t = el("toast");
  t.textContent = msg;
  t.classList.add("show");
  clearTimeout(t._t);
  t._t = setTimeout(() => t.classList.remove("show"), 1400);
}
function beep(freq, dur) {
  try {
    if (!beep.ctx) beep.ctx = new (window.AudioContext || window.webkitAudioContext)();
    const o = beep.ctx.createOscillator(), g = beep.ctx.createGain();
    o.frequency.value = freq; g.gain.value = 0.06;
    o.connect(g); g.connect(beep.ctx.destination);
    o.start(); g.gain.exponentialRampToValueAtTime(0.001, beep.ctx.currentTime + dur);
    o.stop(beep.ctx.currentTime + dur);
  } catch (e) {}
}

const sceneHost = el("scene");
const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
sceneHost.appendChild(renderer.domElement);
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x87b5e5);
scene.fog = new THREE.Fog(0x87b5e5, 30, 90);
const camera = new THREE.PerspectiveCamera(72, 1, 0.1, 200);
scene.add(new THREE.AmbientLight(0xffffff, 0.75));
const sun = new THREE.DirectionalLight(0xffffff, 0.9);
sun.position.set(20, 30, 10);
scene.add(sun);

function resize() {
  const w = window.innerWidth, h = window.innerHeight;
  renderer.setSize(w, h);
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
}
window.addEventListener("resize", resize);
resize();

const floor = new THREE.Mesh(new THREE.CircleGeometry(26, 40), new THREE.MeshLambertMaterial({ color: 0x5f9e57 }));
floor.rotation.x = -Math.PI / 2;
scene.add(floor);
const rim = new THREE.Mesh(new THREE.RingGeometry(25.4, 26, 40), new THREE.MeshBasicMaterial({ color: 0x2e5c2a }));
rim.rotation.x = -Math.PI / 2;
rim.position.y = 0.02;
scene.add(rim);
const obstacles = [];
function addObstacle(x, z, r, color, h) {
  const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r * 1.2, h, 7), new THREE.MeshLambertMaterial({ color }));
  m.position.set(x, h / 2, z);
  scene.add(m);
  obstacles.push({ x, z, r });
}
addObstacle(-12, -8, 0.7, 0x6b4a2f, 5);
addObstacle(13, -6, 0.7, 0x6b4a2f, 6);
addObstacle(-9, 12, 0.9, 0x7a7a84, 2.2);
addObstacle(10, 13, 0.9, 0x7a7a84, 2.6);
addObstacle(0, -16, 0.7, 0x6b4a2f, 5);
const hand = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.24, 0.5), new THREE.MeshLambertMaterial({ color: 0xe8b98a }));
camera.add(hand);
scene.add(camera);

function makeRock(massKey, x, z, color) {
  const mass = settings.masses[massKey];
  const size = 0.35 + Math.cbrt(mass) * 0.22;
  const m = new THREE.Mesh(new THREE.IcosahedronGeometry(size, 0), new THREE.MeshLambertMaterial({ color }));
  m.position.set(x, size * 0.8, z);
  scene.add(m);
  const rock = { mesh: m, kind: "rock", name: "Roca " + mass + " kg", mass, vel: new THREE.Vector3(), held: false, interactable: true };
  G.rocks.push(rock);
  return rock;
}
makeRock("rock5", -4, -3, 0x9a9aa5);
makeRock("rock50", 4, -4, 0x8a8a95);
makeRock("rock300", 0, -10, 0x7d7d88);

function makeDummyMesh() {
  const g = new THREE.Group();
  const body = new THREE.Mesh(new THREE.BoxGeometry(0.7, 1.1, 0.4), new THREE.MeshLambertMaterial({ color: 0xd9a066 }));
  body.position.y = 1.05;
  const head = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.45, 0.45), new THREE.MeshLambertMaterial({ color: 0xe8b98a }));
  head.position.y = 1.85;
  const armL = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.8, 0.22), new THREE.MeshLambertMaterial({ color: 0xd9a066 }));
  armL.position.set(-0.5, 1.15, 0);
  const armR = armL.clone();
  armR.position.x = 0.5;
  g.add(body, head, armL, armR);
  return g;
}
function makeMonsterMesh() {
  const g = new THREE.Group();
  const body = new THREE.Mesh(new THREE.IcosahedronGeometry(1.5, 0), new THREE.MeshLambertMaterial({ color: 0x8a6a4a }));
  body.position.y = 1.5;
  const core = new THREE.Mesh(new THREE.IcosahedronGeometry(0.5, 0), new THREE.MeshBasicMaterial({ color: 0xffaa33 }));
  core.position.set(0, 1.6, 1.1);
  const legL = new THREE.Mesh(new THREE.BoxGeometry(0.6, 1, 0.6), new THREE.MeshLambertMaterial({ color: 0x6b5238 }));
  legL.position.set(-0.7, 0.5, 0);
  const legR = legL.clone();
  legR.position.x = 0.7;
  g.add(body, core, legL, legR);
  return g;
}

function spawnEnemy(kind) {
  despawnEnemy();
  if (!kind) { refreshHUD(); return; }
  const isMonster = kind === "monster";
  const mesh = isMonster ? makeMonsterMesh() : makeDummyMesh();
  mesh.position.set(0, 0, -6);
  scene.add(mesh);
  const hp = isMonster ? settings.monsterHP : settings.dummyHP;
  G.enemy = {
    mesh, kind: isMonster ? "monster" : "dummy", name: isMonster ? "Rock monster" : "Dummy",
    mass: isMonster ? settings.masses.monster : settings.masses.dummy,
    element: isMonster ? settings.monsterElement : settings.dummyElement,
    hp, maxHp: hp, vel: new THREE.Vector3(), statuses: {}, mind: null, mindT: 0,
    thinkT: 1, atkCd: 1, guardT: 0, dead: false, radius: isMonster ? 1.8 : 0.7,
    slamT: 0
  };
  P.lastSeen.copy(mesh.position);
  refreshHUD();
}
function despawnEnemy() {
  if (G.enemy) { scene.remove(G.enemy.mesh); G.enemy = null; }
  refreshHUD();
}
function clearDecoys() {
  for (const d of G.decoys) scene.remove(d.mesh);
  G.decoys = [];
}
function aimedObject() {
  const dir = new THREE.Vector3(-Math.sin(P.yaw) * Math.cos(P.pitch), Math.sin(P.pitch), -Math.cos(P.yaw) * Math.cos(P.pitch));
  let best = null, bestScore = 0.98;
  for (const r of G.rocks.filter((x) => x.interactable)) {
    const to = r.mesh.position.clone().sub(P.pos);
    const d = to.length();
    if (d < 1 || d > 16) continue;
    to.normalize();
    const dot = to.dot(dir);
    if (dot > bestScore) { bestScore = dot; best = r; }
  }
  if (best) return best;
  if (G.enemy && !G.enemy.dead) {
    const to = G.enemy.mesh.position.clone().add(new THREE.Vector3(0, 1, 0)).sub(P.pos);
    const d = to.length();
    if (d < 16) {
      to.normalize();
      const dot = to.dot(dir);
      if (dot > 0.98) best = G.enemy;
    }
  }
  return best;
}
function forwardVec() { return new THREE.Vector3(-Math.sin(P.yaw), 0, -Math.cos(P.yaw)); }
function rightVec() { return new THREE.Vector3(Math.cos(P.yaw), 0, -Math.sin(P.yaw)); }
function buffMult(stat) {
  let m = 1;
  for (const k in P.buffs) { const b = P.buffs[k]; if (b.stat === stat) m *= b.mult; }
  return m;
}
function dealDamageToEnemy(amount, element, sourcePos) {
  const e = G.enemy;
  if (!e || e.dead) return 0;
  let dmg = amount * matrixMul(element, e.element);
  if (e.guardT > 0 && dmg > 0) dmg *= 0.25;
  e.hp -= dmg;
  e.mind = e.mind || null;
  if (e.mindT > 0 && e.mind === "sleep") e.mindT = 0;
  flashEnemy();
  if (e.hp <= 0) {
    e.dead = true;
    toast("Enemigo derrotado");
    beep(880, 0.25);
    setTimeout(() => { if (G.enemy === e) despawnEnemy(); }, 800);
  }
  refreshHUD();
  return dmg;
}
function flashEnemy() {
  if (!G.enemy) return;
  G.enemy._flash = 0.12;
}
function dealDamageToPlayer(amount, element, fromPos) {
  if (P.iframes > 0) return 0;
  let dmg = amount * matrixMul(element, "physical");
  dmg *= 1 / Math.max(0.2, buffMult("defense"));
  if (P.parryT > 0) {
    P.parryT = 0;
    toast("Parry");
    beep(1200, 0.15);
    const c = skillById("counter");
    if (c && G.enemy) {
      const d = c.pieces.find((p) => p.type === "damage");
      dealDamageToEnemy((d ? d.amount : 18) * buffMult("damage"), c.element, P.pos);
      pushEnemy(c.pieces.find((p) => p.type === "push")?.force || 6, fromPos || P.pos);
    }
    return 0;
  }
  if (P.shield > 0) {
    const absorbed = Math.min(P.shield, dmg);
    P.shield -= absorbed;
    dmg -= absorbed;
    if (P.shieldReflect > 0 && G.enemy) dealDamageToEnemy(dmg * P.shieldReflect / 100 + absorbed * P.shieldReflect / 100, element, P.pos);
  }
  P.hp -= dmg;
  beep(200, 0.2);
  if (P.hp <= 0) {
    P.hp = P.maxHp;
    P.pos.set(0, 0, 8);
    if (G.enemy) { G.enemy.hp = G.enemy.maxHp; }
    toast("Caíste, de nuevo");
  }
  refreshHUD();
  return dmg;
}
function pushEnemy(force, fromPos) {
  const e = G.enemy;
  if (!e) return;
  const dir = e.mesh.position.clone().sub(fromPos || P.pos);
  dir.y = 0;
  if (dir.lengthSq() < 0.01) dir.copy(forwardVec());
  dir.normalize();
  e.vel.add(dir.multiplyScalar(force * 30 / Math.max(1, e.mass)));
}
function pushRock(rock, force, fromPos) {
  const dir = rock.mesh.position.clone().sub(fromPos || P.pos);
  dir.y = 0;
  if (dir.lengthSq() < 0.01) dir.copy(forwardVec());
  dir.normalize();
  rock.vel.add(dir.multiplyScalar(force * 30 / Math.max(1, rock.mass)));
}
function addStatus(target, st) {
  if (!target || !target.statuses) return;
  target.statuses[st.status] = { t: st.duration || 3, dps: st.dps || 0 };
}
function tryLifesteal(skill, dmg) {
  if (dmg <= 0) return;
  for (const p of skill.pieces) {
    if (p.type === "heal" && p.lifesteal > 0) P.hp = clamp(P.hp + dmg * p.lifesteal / 100, 0, P.maxHp);
  }
}

function castSkill(skill, opts) {
  if (!skill || G.paused) return false;
  opts = opts || {};
  const now = G.time;
  if (!opts.free && (G.cooldowns[skill.id] || 0) > now) return false;
  const cost = skillCost(skill);
  if (!opts.free && cost.instant > P.stamina) { beep(140, 0.1); return false; }
  if (!opts.free) P.stamina = Math.max(0, P.stamina - cost.instant);
  G.cooldowns[skill.id] = now + (skill.cooldown || 0);
  beep(440, 0.08);
  const target = resolveTarget(skill);
  if (!opts.quiet) G.lastTested = skill.id;
  for (const p of skill.pieces) applyPiece(skill, p, target);
  if (cost.perSec > 0) startContinuous(skill, cost.perSec, target);
  refreshTouchBtns();
  return true;
}
function resolveTarget(skill) {
  if (skill.target === "self") return { kind: "player" };
  if (skill.target === "enemy") return G.enemy ? { kind: "enemy", ref: G.enemy } : { kind: "none" };
  if (skill.target === "aim") { const a = aimedObject(); return a ? { kind: a.kind || "object", ref: a } : { kind: "none" }; }
  if (skill.target === "floor") {
    const pos = P.pos.clone().add(forwardVec().multiplyScalar(3));
    return { kind: "floor", pos };
  }
  return { kind: "none" };
}
function applyPiece(skill, p, target) {
  if (p.type === "damage") {
    const dmg = (p.amount || 0) * (skill.target === "enemy" ? buffMult("damage") : 1);
    if (target.kind === "enemy") {
      const d = dist2d(P.pos, target.ref.mesh.position);
      if (d <= settings.meleeRange + 1.5) { const done = dealDamageToEnemy(dmg, skill.element, P.pos); tryLifesteal(skill, done); }
    } else if (target.kind === "player") {
      dealDamageToPlayer(dmg, skill.element);
    } else if (target.kind === "rock") {
      pushRock(target.ref, (p.amount || 1) * 0.5, P.pos);
    }
  } else if (p.type === "projectile") {
    spawnProjectile(skill, p);
  } else if (p.type === "push") {
    if (target.kind === "enemy") pushEnemy(p.force || 0, P.pos);
    else if (target.kind === "rock") pushRock(target.ref, p.force || 0, P.pos);
    else if (target.kind === "player") { P.vel.add(forwardVec().multiplyScalar(-(p.force || 0) * 0.5)); }
  } else if (p.type === "status") {
    if (target.kind === "enemy") addStatus(target.ref, p);
    else if (target.kind === "player") addStatus(P, p);
  } else if (p.type === "selfMove") {
    applySelfMove(p);
  } else if (p.type === "buff") {
    if (target.kind === "enemy") { target.ref._buff = { stat: p.stat, mult: p.mult, t: p.duration }; }
    else P.buffs[p.stat + "_" + Math.random()] = { stat: p.stat, mult: p.mult, t: p.duration };
  } else if (p.type === "mind") {
    if (target.kind === "enemy" && target.ref) { target.ref.mind = p.kind; target.ref.mindT = p.duration || 3; }
    else if (target.kind === "player") { P.confT = Math.max(P.confT, p.duration || 2); }
  } else if (p.type === "illusion") {
    if (p.kind === "decoy") spawnDecoys(p.duration || 6);
    else if (p.kind === "invisible") P.invisibleT = Math.max(P.invisibleT, p.duration || 4);
  } else if (p.type === "telekinesis") {
    applyTelekinesis(p, target, skill);
  } else if (p.type === "zone") {
    spawnZone(p, target);
  } else if (p.type === "shield") {
    if (target.kind === "player" || skill.target === "self") {
      const isParry = (p.absorb || 0) <= 0 && (p.duration || 0) <= settings.parryWindow + 0.05;
      if (isParry) P.parryT = settings.parryWindow;
      else { P.shield += p.absorb || 0; P.shieldReflect = p.reflect || 0; P.shieldT = p.duration || 3; }
    } else if (target.kind === "enemy") { target.ref.guardT = Math.max(target.ref.guardT, p.duration || 1); }
  } else if (p.type === "heal") {
    if (target.kind === "player" || skill.target === "self") P.hp = clamp(P.hp + (p.amount || 0), 0, P.maxHp);
    else if (target.kind === "enemy") target.ref.hp = clamp(target.ref.hp + (p.amount || 0), 0, target.ref.maxHp);
    refreshHUD();
  }
}
function applySelfMove(p) {
  if (p.kind === "jump") {
    if (P.grounded) { P.vy = p.speed || settings.jumpVel; P.grounded = false; }
  } else if (p.kind === "dash") {
    const dirMap = [forwardVec(), forwardVec().multiplyScalar(-1), rightVec().multiplyScalar(-1), rightVec()];
    const d = dirMap[p.dir] || forwardVec();
    P.dashVel.copy(d).multiplyScalar(p.speed || 12);
    P.dashT = Math.max(0.15, (p.distance || 4) / Math.max(1, p.speed || 12));
    P.iframes = Math.max(P.iframes, 0.3);
    P.vy = Math.max(P.vy, 2);
  } else if (p.kind === "teleport") {
    P.pos.add(forwardVec().multiplyScalar(p.distance || 8));
    P.pos.x = clamp(P.pos.x, -24, 24);
    P.pos.z = clamp(P.pos.z, -24, 24);
    beep(900, 0.15);
  }
}
function spawnProjectile(skill, p) {
  const dir = new THREE.Vector3(-Math.sin(P.yaw) * Math.cos(P.pitch), Math.sin(P.pitch), -Math.cos(P.yaw) * Math.cos(P.pitch));
  const m = new THREE.Mesh(
    new THREE.SphereGeometry(p.size || 0.3, 10, 8),
    new THREE.MeshBasicMaterial({ color: new THREE.Color(elementColor(skill.element)) })
  );
  m.position.copy(P.pos).add(new THREE.Vector3(0, 1.5, 0)).add(dir.clone().multiplyScalar(0.8));
  scene.add(m);
  G.projectiles.push({ mesh: m, vel: dir.multiplyScalar(p.speed || settings.projectileSpeed), skill, life: 4, from: "player", size: p.size || 0.3 });
}
function launchEnemyProjectile(e, speed, dmg, element, size) {
  const dir = e.mesh.position.clone().add(new THREE.Vector3(0, 1.3, 0)).sub(P.pos.clone().add(new THREE.Vector3(0, 1.4, 0)));
  dir.normalize();
  const m = new THREE.Mesh(new THREE.SphereGeometry(size || 0.4, 10, 8), new THREE.MeshBasicMaterial({ color: 0xff6633 }));
  m.position.copy(e.mesh.position).add(new THREE.Vector3(0, 1.3, 0));
  scene.add(m);
  G.projectiles.push({ mesh: m, vel: dir.multiplyScalar(speed), skill: { element, pieces: [{ type: "damage", amount: dmg }] }, life: 4, from: "enemy", size: size || 0.4 });
}
function spawnDecoys(dur) {
  clearDecoys();
  for (let i = 0; i < 2; i++) {
    const mesh = makeDummyMesh();
    mesh.position.copy(P.pos).add(new THREE.Vector3(i === 0 ? -2 : 2, 0, 2));
    scene.add(mesh);
    G.decoys.push({ mesh, t: dur, pos: mesh.position });
  }
}
function applyTelekinesis(p, target, skill) {
  if (p.kind === "throw") {
    const rock = target.kind === "rock" ? target.ref : tkRock();
    if (!rock) return;
    const dir = new THREE.Vector3(-Math.sin(P.yaw) * Math.cos(P.pitch), Math.sin(P.pitch), -Math.cos(P.yaw) * Math.cos(P.pitch));
    rock.vel.copy(dir.multiplyScalar(p.speed || 10));
    rock.held = false;
    if (rock._tk) rock._tk = null;
    beep(300, 0.2);
  } else if (p.kind === "attract") {
    const rock = target.kind === "rock" ? target.ref : tkRock();
    if (rock) startContinuous(skill, skillCost(skill).perSec, { kind: "attract", ref: rock });
  }
}
function startContinuous(skill, perSec, target) {
  const tk = skill.pieces.find((p) => p.type === "telekinesis");
  if (target.kind === "attract" && target.ref) {
    G.effects.push({ kind: "attract", rock: target.ref, perSec, t: 999 });
    return;
  }
  if (tk) {
    const rock = target.kind === "rock" ? target.ref : tkRock();
    if (rock) {
      rock.held = true;
      G.effects.push({ kind: "hold", rock, perSec, t: 999, speed: tk.speed || 10 });
    }
    return;
  }
  const ill = skill.pieces.find((p) => p.type === "illusion" && p.kind === "invisible");
  if (ill) G.effects.push({ kind: "invisible", perSec, t: ill.duration || 4 });
}
function spawnZone(p, target) {
  const pos = target.pos || P.pos.clone().add(forwardVec().multiplyScalar(3));
  const colors = { fire: 0xff5511, gravity: 0x5522aa, slow: 0x3380ff };
  const m = new THREE.Mesh(new THREE.CylinderGeometry(p.radius || 3, p.radius || 3, 0.15, 24), new THREE.MeshBasicMaterial({ color: colors[p.kind] || 0xffffff, transparent: true, opacity: 0.5 }));
  m.position.set(pos.x, 0.08, pos.z);
  scene.add(m);
  G.zones.push({ mesh: m, kind: p.kind, radius: p.radius || 3, t: p.duration || 5, dps: p.dps || 0, pos: new THREE.Vector3(pos.x, 0, pos.z) });
}

function heldDir() {
  let f = 0, s = 0;
  const k = G.keys;
  if (k["w"]) f += 1;
  if (k["s"]) f -= 1;
  if (k["d"]) s += 1;
  if (k["a"]) s -= 1;
  if (G.joy.active) { f += -G.joy.y; s += G.joy.x; }
  if (P.confT > 0) { f = -f; s = -s; }
  return { f: clamp(f, -1, 1), s: clamp(s, -1, 1) };
}
function isRunning() { return !!G.keys["shift"] || (G.joy.active && Math.hypot(G.joy.x, G.joy.y) > 0.92); }
function updatePlayer(dt) {
  const hd = heldDir();
  const speed = (isRunning() ? settings.runSpeed : settings.walkSpeed) * buffMult("speed");
  const move = forwardVec().multiplyScalar(hd.f).add(rightVec().multiplyScalar(hd.s));
  if (move.lengthSq() > 0.001) move.normalize().multiplyScalar(speed);
  if (P.dashT > 0) {
    P.dashT -= dt;
    P.vel.copy(P.dashVel);
  } else {
    P.vel.lerp(move, 1 - Math.exp(-12 * dt));
  }
  if (P.statuses.stun || P.statuses.freeze || P.statuses.immobilize) P.vel.multiplyScalar(0);
  if (P.statuses.slow) P.vel.multiplyScalar(0.4);
  P.pos.add(P.vel.clone().multiplyScalar(dt));
  P.vy -= settings.gravity * dt;
  P.pos.y += P.vy * dt;
  if (P.pos.y <= 0) { P.pos.y = 0; P.vy = 0; P.grounded = true; }
  const r = Math.hypot(P.pos.x, P.pos.z);
  if (r > 24) { P.pos.x *= 24 / r; P.pos.z *= 24 / r; }
  for (const o of obstacles) {
    const d = dist2d(P.pos, o);
    if (d < o.r + 0.5 && d > 0.001) {
      const push = o.r + 0.5 - d;
      P.pos.x += (P.pos.x - o.x) / d * push;
      P.pos.z += (P.pos.z - o.z) / d * push;
    }
  }
  P.lastSeen.copy(P.pos);
  if (P.invisibleT <= 0) P.lastSeen.copy(P.pos);
}
function updateStatuses(dt) {
  for (const k in P.statuses) {
    const s = P.statuses[k];
    s.t -= dt;
    if (s.dps > 0) P.hp -= s.dps * dt;
    if (s.t <= 0) delete P.statuses[k];
  }
  for (const k in P.buffs) {
    P.buffs[k].t -= dt;
    if (P.buffs[k].t <= 0) delete P.buffs[k];
  }
  if (P.shieldT > 0) { P.shieldT -= dt; if (P.shieldT <= 0) { P.shield = 0; P.shieldReflect = 0; } }
  if (P.parryT > 0) P.parryT -= dt;
  if (P.invisibleT > 0) P.invisibleT -= dt;
  if (P.confT > 0) P.confT -= dt;
  if (P.iframes > 0) P.iframes -= dt;
  P.stamina = clamp(P.stamina + settings.regen * dt, 0, settings.maxStamina);
  if (P.hp <= 0) { P.hp = P.maxHp; P.pos.set(0, 0, 8); if (G.enemy) G.enemy.hp = G.enemy.maxHp; toast("Caíste, de nuevo"); }
}
function enemyTargetPos() {
  if (G.decoys.length && !G.enemy._conf) return G.decoys[0].pos.clone();
  if (P.invisibleT > 0) return P.lastSeen.clone();
  return P.pos.clone();
}
function updateEnemy(dt) {
  const e = G.enemy;
  if (!e || e.dead) return;
  if (e._flash > 0) { e._flash -= dt; e.mesh.traverse((o) => { if (o.material && o.material.emissive) o.material.emissive.setHex(e._flash > 0 ? 0x555555 : 0x000000); }); }
  if (e.guardT > 0) e.guardT -= dt;
  for (const k in e.statuses) {
    e.statuses[k].t -= dt;
    if (e.statuses[k].dps > 0) e.hp -= e.statuses[k].dps * dt;
    if (e.statuses[k].t <= 0) delete e.statuses[k];
  }
  if (e.hp <= 0) { e.dead = true; toast("Enemigo derrotado"); setTimeout(() => { if (G.enemy === e) despawnEnemy(); }, 800); return; }
  if (e.mindT > 0) { e.mindT -= dt; if (e.mindT <= 0) e.mind = null; }
  if (e.mind === "sleep" || e.statuses.sleep || e.statuses.stun || e.statuses.freeze || e.mind === "dominate") { e.vel.multiplyScalar(0.8); integrateEnemy(dt); return; }
  if (e.mind === "fear") {
    const away = e.mesh.position.clone().sub(P.pos); away.y = 0; away.normalize();
    e.vel.lerp(away.multiplyScalar(4), 1 - Math.exp(-4 * dt));
    integrateEnemy(dt);
    return;
  }
  e.thinkT -= dt;
  e.atkCd -= dt;
  const tgt = enemyTargetPos();
  const d = dist2d(e.mesh.position, tgt);
  let wish = new THREE.Vector3();
  if (e.mind === "confusion") {
    const opts = [P.pos.clone(), e.mesh.position.clone().add(new THREE.Vector3(4, 0, 0)), e.mesh.position.clone().add(new THREE.Vector3(-4, 0, 3))];
    if (G.decoys.length) opts.push(G.decoys[0].pos.clone());
    const t2 = opts[Math.floor(Math.random() * opts.length)];
    const to = t2.sub(e.mesh.position); to.y = 0;
    if (to.lengthSq() > 0.5) { to.normalize().multiplyScalar(3); wish = to; }
    if (e.atkCd <= 0 && d < settings.ai.shortRange) { enemyMelee(e); e.atkCd = settings.ai.shortCd; }
  } else if (d > settings.ai.midRange) {
    const to = tgt.clone().sub(e.mesh.position); to.y = 0; to.normalize();
    wish = to.multiplyScalar(e.kind === "monster" ? settings.ai.speedMonster : settings.ai.speedDummy);
    if (e.atkCd <= 0) { launchEnemyProjectile(e, settings.projectileSpeed, settings.ai.dmgLong, e.element, 0.55); e.atkCd = settings.ai.longCd; }
  } else if (d > settings.ai.shortRange) {
    const orbit = new THREE.Vector3(-(tgt.z - e.mesh.position.z), 0, tgt.x - e.mesh.position.x).normalize();
    wish = orbit.multiplyScalar(1.6);
    if (e.atkCd <= 0) { launchEnemyProjectile(e, settings.projectileSpeed, settings.ai.dmgMid, e.element, 0.4); e.atkCd = settings.ai.midCd; }
  } else {
    if (e.thinkT <= 0) {
      e.thinkT = settings.ai.think;
      if (Math.random() < settings.ai.defendChance) { e.guardT = settings.ai.defendTime; }
      else if (e.atkCd <= 0) { enemyMelee(e); e.atkCd = settings.ai.shortCd; }
    }
    const away = e.mesh.position.clone().sub(tgt); away.y = 0;
    if (away.lengthSq() > 0.1) wish = away.normalize().multiplyScalar(0.8);
  }
  if (e.statuses.slow) wish.multiplyScalar(0.4);
  if (e.statuses.immobilize) wish.multiplyScalar(0);
  e.vel.lerp(wish, 1 - Math.exp(-5 * dt));
  integrateEnemy(dt);
  e.mesh.lookAt(tgt.x, e.mesh.position.y, tgt.z);
}
function integrateEnemy(dt) {
  const e = G.enemy;
  e.mesh.position.add(e.vel.clone().multiplyScalar(dt));
  e.mesh.position.y = 0;
  const r = Math.hypot(e.mesh.position.x, e.mesh.position.z);
  if (r > 24) { e.mesh.position.x *= 24 / r; e.mesh.position.z *= 24 / r; }
  for (const o of obstacles) {
    const d = dist2d(e.mesh.position, o);
    if (d < o.r + e.radius && d > 0.001) {
      const push = o.r + e.radius - d;
      e.mesh.position.x += (e.mesh.position.x - o.x) / d * push;
      e.mesh.position.z += (e.mesh.position.z - o.z) / d * push;
    }
  }
}
function enemyMelee(e) {
  const d = dist2d(e.mesh.position, P.pos);
  if (d < settings.ai.shortRange + 0.4) dealDamageToPlayer(settings.ai.dmgShort, e.element, e.mesh.position);
}
function updateProjectiles(dt) {
  for (let i = G.projectiles.length - 1; i >= 0; i--) {
    const pr = G.projectiles[i];
    pr.life -= dt;
    pr.mesh.position.add(pr.vel.clone().multiplyScalar(dt));
    const pos = pr.mesh.position;
    let hit = false;
    if (pr.from === "player") {
      if (G.enemy && !G.enemy.dead && pos.distanceTo(G.enemy.mesh.position.clone().add(new THREE.Vector3(0, 1.2, 0))) < G.enemy.radius + pr.size + 0.4) {
        const dmgP = pr.skill.pieces.find((p) => p.type === "damage");
        const done = dealDamageToEnemy(((dmgP ? dmgP.amount : 0) * buffMult("damage")), pr.skill.element, P.pos);
        tryLifesteal(pr.skill, done);
        for (const p of pr.skill.pieces) if (p.type === "status") addStatus(G.enemy, p);
        hit = true;
      } else {
        for (const rock of G.rocks) {
          if (pos.distanceTo(rock.mesh.position) < rock.mesh.geometry.parameters.radius + pr.size) {
            rock.vel.add(pr.vel.clone().normalize().multiplyScalar(4));
            hit = true;
            break;
          }
        }
      }
    } else {
      if (pos.distanceTo(P.pos.clone().add(new THREE.Vector3(0, 1.4, 0))) < 0.7 + pr.size) {
        const dmgP = pr.skill.pieces.find((p) => p.type === "damage");
        dealDamageToPlayer(dmgP ? dmgP.amount : 0, pr.skill.element, pos);
        hit = true;
      }
    }
    if (hit || pr.life <= 0 || pos.y < 0 || Math.hypot(pos.x, pos.z) > 30) {
      scene.remove(pr.mesh);
      G.projectiles.splice(i, 1);
    }
  }
}
function updateZones(dt) {
  for (let i = G.zones.length - 1; i >= 0; i--) {
    const z = G.zones[i];
    z.t -= dt;
    if (z.t <= 0) { scene.remove(z.mesh); G.zones.splice(i, 1); continue; }
    if (z.kind === "fire") {
      if (G.enemy && !G.enemy.dead && dist2d(G.enemy.mesh.position, z.pos) < z.radius) G.enemy.hp -= z.dps * dt;
      if (dist2d(P.pos, z.pos) < z.radius) P.hp -= z.dps * dt;
    } else if (z.kind === "gravity") {
      if (G.enemy && !G.enemy.dead) {
        const to = z.pos.clone().sub(G.enemy.mesh.position); to.y = 0;
        if (to.lengthSq() > 0.3) G.enemy.vel.add(to.normalize().multiplyScalar(6 * dt));
      }
      for (const rock of G.rocks) {
        const to = z.pos.clone().sub(rock.mesh.position); to.y = 0;
        if (to.lengthSq() > 0.3) rock.vel.add(to.normalize().multiplyScalar(6 * dt));
      }
    } else if (z.kind === "slow") {
      if (G.enemy && !G.enemy.dead && dist2d(G.enemy.mesh.position, z.pos) < z.radius) addStatus(G.enemy, { status: "slow", duration: 0.5, dps: 0 });
    }
  }
}
function updateEffects(dt) {
  for (let i = G.effects.length - 1; i >= 0; i--) {
    const ef = G.effects[i];
    if (ef.kind === "hold" && ef.rock) {
      const cost = ef.perSec * dt;
      if (P.stamina < cost) { ef.rock.held = false; G.effects.splice(i, 1); continue; }
      P.stamina -= cost;
      const targetPos = P.pos.clone().add(forwardVec().multiplyScalar(2.5)).add(new THREE.Vector3(0, 1.6, 0));
      ef.rock.mesh.position.lerp(targetPos, 1 - Math.exp(-8 * dt));
      ef.rock.vel.set(0, 0, 0);
    } else if (ef.kind === "attract" && ef.rock) {
      const cost = ef.perSec * dt;
      if (P.stamina < cost) { G.effects.splice(i, 1); continue; }
      P.stamina -= cost;
      const to = P.pos.clone().add(new THREE.Vector3(0, 1, 0)).sub(ef.rock.mesh.position);
      if (to.length() > 1.5) ef.rock.vel.add(to.normalize().multiplyScalar(20 * dt));
    } else if (ef.kind === "invisible") {
      const cost = ef.perSec * dt;
      if (P.stamina < cost) { P.invisibleT = 0; G.effects.splice(i, 1); continue; }
      P.stamina -= cost;
      ef.t -= dt;
      if (ef.t <= 0) { P.invisibleT = 0; G.effects.splice(i, 1); }
    }
  }
}
function updateRocks(dt) {
  for (const rock of G.rocks) {
    if (rock.held) continue;
    rock.mesh.position.add(rock.vel.clone().multiplyScalar(dt));
    rock.vel.multiplyScalar(Math.exp(-2.2 * dt));
    const expectY = rock.mesh.geometry.parameters.radius * 0.8;
    if (rock.mesh.position.y < expectY) { rock.mesh.position.y = expectY; rock.vel.y = 0; }
    if (rock.mesh.position.y > 10) rock.vel.y -= settings.gravity * dt;
    const rr = Math.hypot(rock.mesh.position.x, rock.mesh.position.z);
    if (rr > 24) { rock.mesh.position.x *= 24 / rr; rock.mesh.position.z *= 24 / rr; }
    if (G.enemy && !G.enemy.dead && rock.vel.length() > 3 && dist2d(rock.mesh.position, G.enemy.mesh.position) < G.enemy.radius + 0.5) {
      const spd = rock.vel.length();
      const dmg = rock.mass * spd * settings.impactFactor * matrixMul("physical", G.enemy.element);
      dealDamageToEnemy(dmg, "physical", rock.mesh.position);
      rock.vel.multiplyScalar(0.2);
    }
    if (rock.vel.length() > 3 && dist2d(rock.mesh.position, P.pos) < 0.8) {
      const spd = rock.vel.length();
      dealDamageToPlayer(rock.mass * spd * settings.impactFactor, "physical", rock.mesh.position);
      rock.vel.multiplyScalar(0.2);
    }
  }
}
function updateCamera(dt) {
  if (G.enemy && !G.enemy.dead) {
    const to = G.enemy.mesh.position.clone().sub(P.pos);
    const targetYaw = Math.atan2(-to.x, -to.z);
    let diff = targetYaw - P.yaw;
    while (diff > Math.PI) diff -= Math.PI * 2;
    while (diff < -Math.PI) diff += Math.PI * 2;
    P.yaw += diff * Math.min(1, dt * 6);
  }
  camera.position.copy(P.pos).add(new THREE.Vector3(0, 1.6 + P.pos.y, 0));
  camera.rotation.order = "YXZ";
  camera.rotation.y = P.yaw;
  camera.rotation.x = P.pitch;
  const aimed = aimedObject();
  for (const rock of G.rocks) rock.mesh.material.emissive = rock.mesh.material.emissive || new THREE.Color(0);
  if (aimed && aimed.kind === "rock") aimed.mesh.material.emissive.setHex(0x333333);
}
function tick(now) {
  requestAnimationFrame(tick);
  const dt = Math.min(0.05, clock.getDelta());
  if (!G.paused) {
    G.time += dt;
    updatePlayer(dt);
    updateStatuses(dt);
    updateEnemy(dt);
    updateProjectiles(dt);
    updateZones(dt);
    updateEffects(dt);
    updateRocks(dt);
    for (let i = G.decoys.length - 1; i >= 0; i--) { G.decoys[i].t -= dt; if (G.decoys[i].t <= 0) { scene.remove(G.decoys[i].mesh); G.decoys.splice(i, 1); } }
    updateCamera(dt);
    refreshHUD();
  }
  renderer.render(scene, camera);
}
const clock = new THREE.Clock();

function refreshHUD() {
  el("hpFill").style.width = clamp(P.hp / P.maxHp * 100, 0, 100) + "%";
  el("stFill").style.width = clamp(P.stamina / settings.maxStamina * 100, 0, 100) + "%";
  const bar = el("enemyBar");
  if (G.enemy) {
    bar.style.display = "block";
    el("enemyName").textContent = G.enemy.name + " · " + Math.max(0, Math.ceil(G.enemy.hp)) + " / " + G.enemy.maxHp;
    el("enemyFill").style.width = clamp(G.enemy.hp / G.enemy.maxHp * 100, 0, 100) + "%";
  } else bar.style.display = "none";
  refreshTouchBtns();
}
function refreshTouchBtns() {
  const host = el("touchBtns");
  if (!host) return;
  const want = skills.filter((s) => s.touch && s.key !== "");
  const ids = want.map((s) => s.id).join(",");
  if (host._ids !== ids) {
    host._ids = ids;
    host.innerHTML = "";
    for (const s of want) {
      const b = document.createElement("button");
      b.className = "tbtn";
      b.dataset.skill = s.id;
      b.textContent = s.name;
      b.innerHTML = s.name + "<span class='cd'></span>";
      (function (sk) {
        const press = (ev) => { ev.preventDefault(); castSkill(sk); };
        b.addEventListener("pointerdown", press);
        b.addEventListener("touchstart", press, { passive: false });
      })(s);
      host.appendChild(b);
    }
  }
  for (const b of host.querySelectorAll(".tbtn")) {
    const s = skillById(b.dataset.skill);
    const cd = s ? (G.cooldowns[s.id] || 0) - G.time : 0;
    b.classList.toggle("cooling", cd > 0);
    const cdEl = b.querySelector(".cd");
    if (cdEl) cdEl.textContent = cd > 0 ? cd.toFixed(1) : "";
  }
}
function setPaused(v) {
  G.paused = v;
  el("panelPause").classList.toggle("open", v);
  if (v) renderPause();
}
function closePanels() {
  for (const id of ["panelPause", "panelEnemy", "panelEditor", "panelSettings"]) el(id).classList.remove("open");
  G.paused = false;
}
function openPanel(id) {
  closePanels();
  el(id).classList.add("open");
  G.paused = true;
}
function renderPause() {
  const b = el("pauseBody");
  b.innerHTML = "";
  const items = [["Continuar", () => closePanels()], ["Editor de skills", openEditor], ["Elegir enemigo", openEnemyPanel], ["Ajustes", openSettings]];
  for (const [label, fn] of items) {
    const btn = document.createElement("button");
    btn.className = "btn";
    btn.textContent = label;
    btn.addEventListener("click", fn);
    b.appendChild(btn);
  }
  const p = document.createElement("p");
  p.className = "mini";
  p.textContent = "Magic Sandbox v" + APP_VERSION;
  b.appendChild(p);
}
function openEnemyPanel() {
  openPanel("panelEnemy");
  const b = el("enemyBody");
  b.innerHTML = "";
  const opts = [["none", "Sin enemigo"], ["dummy", "Dummy (80 kg)"], ["monster", "Rock monster (400 kg)"]];
  for (const [kind, label] of opts) {
    const btn = document.createElement("button");
    btn.className = "btn";
    btn.textContent = label;
    btn.addEventListener("click", () => { spawnEnemy(kind === "none" ? null : kind); closePanels(); });
    b.appendChild(btn);
  }
}
function fieldRow(label, input) {
  const row = document.createElement("div");
  row.className = "field";
  const l = document.createElement("label");
  l.textContent = label;
  row.appendChild(l);
  row.appendChild(input);
  return row;
}
function numInput(value, onChange) {
  const i = document.createElement("input");
  i.type = "number";
  i.step = "any";
  i.value = value;
  i.addEventListener("change", () => onChange(parseFloat(i.value)));
  return i;
}
function selectInput(options, value, onChange) {
  const i = document.createElement("select");
  for (const o of options) {
    const op = document.createElement("option");
    op.value = o;
    op.textContent = typeof o === "string" ? o : o;
    i.appendChild(op);
  }
  i.value = value;
  i.addEventListener("change", () => onChange(i.value));
  return i;
}
function openEditor() {
  openPanel("panelEditor");
  G.editing = G.lastTested || (skills.find((s) => s.key !== "") || skills[0]).id;
  renderEditor();
}
function renderEditor() {
  const b = el("editorBody");
  b.innerHTML = "";
  const list = document.createElement("div");
  for (const s of skills) {
    const row = document.createElement("div");
    row.className = "row";
    const nm = document.createElement("div");
    nm.className = "nm";
    nm.innerHTML = s.name + "<div class='sub'>" + s.target + " · " + elementName(s.element) + " · " + (s.key === " " ? "Espacio" : s.key || "sin tecla") + "</div>";
    const chip = document.createElement("button");
    chip.className = "chip" + (s.id === G.editing ? " on" : "");
    chip.textContent = s.id === G.editing ? "Editando" : "Editar";
    chip.addEventListener("click", () => { G.editing = s.id; renderEditor(); const pb = el("editorBody"); const d = el("editorDetail"); if (pb && d) pb.scrollTop = d.offsetTop; });
    row.appendChild(nm);
    row.appendChild(chip);
    list.appendChild(row);
  }
  b.appendChild(list);
  const s = skillById(G.editing);
  if (!s) return;
  const detail = document.createElement("div");
  detail.id = "editorDetail";
  b.appendChild(detail);
  detail.appendChild(fieldRow("Nombre", (() => { const i = document.createElement("input"); i.type = "text"; i.value = s.name; i.addEventListener("change", () => { s.name = i.value || s.name; saveSkills(); renderEditor(); }); return i; })()));
  detail.appendChild(fieldRow("Objetivo", selectInput(["self", "enemy", "aim", "floor"], s.target, (v) => { s.target = v; saveSkills(); renderEditor(); })));
  detail.appendChild(fieldRow("Elemento", selectInput(ELEMENTS.map((e) => e.id), s.element, (v) => { s.element = v; saveSkills(); renderEditor(); })));
  detail.appendChild(fieldRow("Enfriamiento (s)", numInput(s.cooldown, (v) => { s.cooldown = isNaN(v) ? 0 : v; saveSkills(); })));
  const keyBtn = document.createElement("button");
  keyBtn.className = "btn";
  keyBtn.textContent = "Tecla: " + (s.key || "ninguna") + " (pulsar y luego una tecla)";
  keyBtn.addEventListener("click", () => {
    keyBtn.textContent = "Pulsa una tecla...";
    const handler = (ev) => {
      ev.preventDefault();
      if (ev.key === "Escape") { renderEditor(); return; }
      s.key = ev.key.toLowerCase() === " " ? " " : ev.key.toLowerCase();
      saveSkills();
      window.removeEventListener("keydown", handler, true);
      renderEditor();
    };
    window.addEventListener("keydown", handler, true);
  });
  detail.appendChild(keyBtn);
  const touchRow = document.createElement("label");
  touchRow.className = "check";
  const cb = document.createElement("input");
  cb.type = "checkbox";
  cb.checked = !!s.touch;
  cb.addEventListener("change", () => { s.touch = cb.checked; saveSkills(); refreshTouchBtns(); });
  touchRow.appendChild(cb);
  touchRow.appendChild(document.createTextNode("Botón táctil"));
  detail.appendChild(touchRow);
  const cost = skillCost(s);
  const ci = document.createElement("p");
  ci.className = "mini";
  ci.textContent = "Costo: " + cost.instant.toFixed(1) + " instantáneo, " + cost.perSec.toFixed(1) + " por segundo";
  detail.appendChild(ci);
  detail.appendChild(document.createElement("hr"));
  const addSel = selectInput(Object.keys(PIECE_TYPES), "damage", () => {});
  addSel.id = "newPieceType";
  const addBtn = document.createElement("button");
  addBtn.className = "btn";
  addBtn.textContent = "+ Agregar pieza";
  addBtn.addEventListener("click", () => {
    s.pieces.push(JSON.parse(JSON.stringify(PIECE_DEFAULTS[addSel.value])));
    saveSkills();
    renderEditor();
  });
  detail.appendChild(addSel);
  detail.appendChild(addBtn);
  for (let idx = 0; idx < s.pieces.length; idx++) renderPiece(detail, s, idx);
  const testBtn = document.createElement("button");
  testBtn.className = "btn";
  testBtn.textContent = "Probar ahora";
  testBtn.addEventListener("click", () => { closePanels(); castSkill(s); });
  detail.appendChild(testBtn);
  const delBtn = document.createElement("button");
  delBtn.className = "btn danger";
  delBtn.textContent = "Eliminar skill";
  delBtn.addEventListener("click", () => {
    skills = skills.filter((x) => x.id !== s.id);
    G.editing = skills[0] ? skills[0].id : null;
    saveSkills();
    renderEditor();
  });
  detail.appendChild(delBtn);
  const newBtn = document.createElement("button");
  newBtn.className = "btn";
  newBtn.textContent = "Nueva skill";
  newBtn.addEventListener("click", () => {
    const id = "s_" + Date.now().toString(36);
    skills.push({ id, name: "Nueva skill", target: "enemy", element: "fire", cooldown: 1, key: "", touch: false, pieces: [{ type: "damage", amount: 10 }] });
    G.editing = id;
    saveSkills();
    renderEditor();
  });
  detail.appendChild(newBtn);
}
function renderPiece(host, skill, idx) {
  const p = skill.pieces[idx];
  const spec = PIECE_TYPES[p.type] || PIECE_TYPES.damage;
  const box = document.createElement("div");
  box.className = "pieceBox";
  const head = document.createElement("div");
  head.className = "row";
  const nm = document.createElement("div");
  nm.className = "nm";
  nm.textContent = spec.label;
  const del = document.createElement("button");
  del.className = "chip";
  del.textContent = "Quitar";
  del.addEventListener("click", () => { skill.pieces.splice(idx, 1); saveSkills(); renderEditor(); });
  head.appendChild(nm);
  head.appendChild(del);
  box.appendChild(head);
  box.appendChild(fieldRow("Tipo", selectInput(Object.keys(PIECE_TYPES), p.type, (v) => {
    skill.pieces[idx] = JSON.parse(JSON.stringify(PIECE_DEFAULTS[v]));
    saveSkills();
    renderEditor();
  })));
  for (const [key, label, kind, opts] of spec.fields) {
    if (kind === "select") box.appendChild(fieldRow(label, selectInput(opts, p[key], (v) => { p[key] = v; saveSkills(); })));
    else box.appendChild(fieldRow(label, numInput(p[key], (v) => { p[key] = isNaN(v) ? 0 : v; saveSkills(); })));
  }
  host.appendChild(box);
}
function saveSkills() { saveJSON(LS_SKILLS, skills); }
function openSettings() {
  openPanel("panelSettings");
  const b = el("settingsBody");
  b.innerHTML = "";
  const num = (label, get, set) => b.appendChild(fieldRow(label, numInput(get(), (v) => { set(isNaN(v) ? get() : v); saveSettings(); applySettings(); })));
  num("Aguante máximo", () => settings.maxStamina, (v) => { settings.maxStamina = v; P.stamina = Math.min(P.stamina, v); });
  num("Regeneración por segundo", () => settings.regen, (v) => settings.regen = v);
  num("Factor de combinación", () => settings.comboFactor, (v) => settings.comboFactor = v);
  num("Factor de impacto", () => settings.impactFactor, (v) => settings.impactFactor = v);
  num("Ventana de parry (s)", () => settings.parryWindow, (v) => settings.parryWindow = v);
  num("Vida del jugador", () => settings.playerHP, (v) => { settings.playerHP = v; P.maxHp = v; P.hp = Math.min(P.hp, v); });
  num("Vida del Dummy", () => settings.dummyHP, (v) => settings.dummyHP = v);
  num("Vida del Rock monster", () => settings.monsterHP, (v) => settings.monsterHP = v);
  num("Velocidad de caminar", () => settings.walkSpeed, (v) => settings.walkSpeed = v);
  num("Velocidad de correr", () => settings.runSpeed, (v) => settings.runSpeed = v);
  num("Fuerza de salto", () => settings.jumpVel, (v) => settings.jumpVel = v);
  num("Gravedad", () => settings.gravity, (v) => settings.gravity = v);
  num("Velocidad de giro", () => settings.turnSpeed, (v) => settings.turnSpeed = v);
  num("Alcance cuerpo a cuerpo", () => settings.meleeRange, (v) => settings.meleeRange = v);
  num("Velocidad de proyectil", () => settings.projectileSpeed, (v) => settings.projectileSpeed = v);
  const h = document.createElement("p");
  h.className = "mini";
  h.textContent = "Pesos de las piezas (aguante)";
  b.appendChild(h);
  for (const t of Object.keys(PIECE_TYPES)) num(PIECE_TYPES[t].label, () => settings.weights[t], (v) => settings.weights[t] = v);
  const h2 = document.createElement("p");
  h2.className = "mini";
  h2.textContent = "Masas (kg)";
  b.appendChild(h2);
  num("Jugador", () => settings.masses.player, (v) => settings.masses.player = v);
  num("Roca 5 kg", () => settings.masses.rock5, (v) => settings.masses.rock5 = v);
  num("Roca 50 kg", () => settings.masses.rock50, (v) => settings.masses.rock50 = v);
  num("Roca 300 kg", () => settings.masses.rock300, (v) => settings.masses.rock300 = v);
  num("Dummy", () => settings.masses.dummy, (v) => settings.masses.dummy = v);
  num("Rock monster", () => settings.masses.monster, (v) => settings.masses.monster = v);
  const h3 = document.createElement("p");
  h3.className = "mini";
  h3.textContent = "Tiempos de la IA";
  b.appendChild(h3);
  const aiNum = (label, key) => num(label, () => settings.ai[key], (v) => settings.ai[key] = v);
  aiNum("Intervalo de decisión (s)", "think");
  aiNum("Alcance corto", "shortRange");
  aiNum("Alcance medio", "midRange");
  aiNum("Espera ataque corto (s)", "shortCd");
  aiNum("Espera ataque medio (s)", "midCd");
  aiNum("Espera ataque largo (s)", "longCd");
  aiNum("Probabilidad de defensa", "defendChance");
  aiNum("Duración de defensa (s)", "defendTime");
  aiNum("Velocidad Dummy", "speedDummy");
  aiNum("Velocidad Rock monster", "speedMonster");
  aiNum("Daño corto", "dmgShort");
  aiNum("Daño medio", "dmgMid");
  aiNum("Daño largo", "dmgLong");
  b.appendChild(fieldRow("Elemento del Dummy", selectInput(ELEMENTS.map((e) => e.id), settings.dummyElement, (v) => { settings.dummyElement = v; saveSettings(); })));
  b.appendChild(fieldRow("Elemento del Rock monster", selectInput(ELEMENTS.map((e) => e.id), settings.monsterElement, (v) => { settings.monsterElement = v; saveSettings(); })));
  const h4 = document.createElement("p");
  h4.className = "mini";
  h4.textContent = "Matriz de elementos (filas = ataque, columnas = defensa)";
  b.appendChild(h4);
  const wrap = document.createElement("div");
  wrap.className = "matrixWrap";
  const tbl = document.createElement("table");
  tbl.className = "mx";
  const thead = document.createElement("tr");
  thead.appendChild(document.createElement("th"));
  for (const e of ELEMENTS) { const th = document.createElement("th"); th.textContent = e.name.slice(0, 3); thead.appendChild(th); }
  tbl.appendChild(thead);
  for (const a of ELEMENTS) {
    const tr = document.createElement("tr");
    const th = document.createElement("th");
    th.textContent = a.name.slice(0, 3);
    tr.appendChild(th);
    for (const d of ELEMENTS) {
      const td = document.createElement("td");
      const inp = document.createElement("input");
      inp.type = "number";
      inp.step = "any";
      inp.value = matrixMul(a.id, d.id);
      (function (aa, dd) {
        inp.addEventListener("change", () => {
          const v = parseFloat(inp.value);
          if (!isNaN(v)) { if (!settings.matrix) settings.matrix = defaultMatrix(); settings.matrix[aa][dd] = v; saveSettings(); }
        });
      })(a.id, d.id);
      td.appendChild(inp);
      tr.appendChild(td);
    }
    tbl.appendChild(tr);
  }
  wrap.appendChild(tbl);
  b.appendChild(wrap);
  const reset = document.createElement("button");
  reset.className = "btn danger";
  reset.textContent = "Restaurar valores por defecto";
  reset.addEventListener("click", () => {
    settings = defaultSettings();
    saveSettings();
    applySettings();
    openSettings();
  });
  b.appendChild(reset);
}
function saveSettings() { saveJSON(LS_SETTINGS, settings); }
function applySettings() {
  P.maxHp = settings.playerHP;
  P.hp = clamp(P.hp, 0, P.maxHp);
  P.stamina = clamp(P.stamina, 0, settings.maxStamina);
}

function pressSkillByKey(key) {
  const s = skills.find((x) => x.key === key && x.id !== "walk-n" && x.id !== "walk-s" && x.id !== "walk-w" && x.id !== "walk-e" && x.id !== "run");
  if (s) castSkill(s);
}
window.addEventListener("keydown", (ev) => {
  const tag = (ev.target && ev.target.tagName) || "";
  if (tag === "INPUT" || tag === "SELECT" || tag === "TEXTAREA") return;
  const key = ev.key.toLowerCase();
  if (key === "p" || key === "escape") {
    if (el("panelEditor").classList.contains("open") && key === "escape") { closePanels(); const s = skillById(G.editing); if (s) castSkill(s); return; }
    if (G.paused) closePanels(); else setPaused(true);
    return;
  }
  if (key === "arrowleft") { P.yaw -= settings.turnSpeed * 0.12; ev.preventDefault(); return; }
  if (key === "arrowright") { P.yaw += settings.turnSpeed * 0.12; ev.preventDefault(); return; }
  if (key === "arrowup") { P.pitch = clamp(P.pitch + 0.08, -1.2, 1.2); ev.preventDefault(); return; }
  if (key === "arrowdown") { P.pitch = clamp(P.pitch - 0.08, -1.2, 1.2); ev.preventDefault(); return; }
  G.keys[key] = true;
  if (key === " ") ev.preventDefault();
  if (!ev.repeat) pressSkillByKey(key === " " ? " " : key);
});
window.addEventListener("keyup", (ev) => { G.keys[ev.key.toLowerCase()] = false; });
function setupTouch() {
  const joy = el("joy"), knob = el("joyKnob");
  const isTouch = () => window.matchMedia && window.matchMedia("(pointer: coarse)").matches;
  function showTouch() {
    G.touchMode = true;
    joy.style.display = "block";
    el("touchBtns").style.display = "grid";
  }
  if (isTouch()) showTouch();
  window.addEventListener("touchstart", showTouch, { once: true, passive: true });
  let joyId = null;
  function setKnob(dx, dy) { knob.style.transform = "translate(" + dx + "px," + dy + "px)"; }
  joy.addEventListener("touchstart", (ev) => {
    ev.preventDefault();
    const t = ev.changedTouches[0];
    joyId = t.identifier;
    handleJoy(t);
  }, { passive: false });
  joy.addEventListener("touchmove", (ev) => {
    ev.preventDefault();
    for (const t of ev.changedTouches) if (t.identifier === joyId) handleJoy(t);
  }, { passive: false });
  const endJoy = (ev) => {
    for (const t of ev.changedTouches) if (t.identifier === joyId) {
      joyId = null;
      G.joy = { x: 0, y: 0, active: false };
      setKnob(0, 0);
    }
  };
  joy.addEventListener("touchend", endJoy);
  joy.addEventListener("touchcancel", endJoy);
  function handleJoy(t) {
    const r = joy.getBoundingClientRect();
    let dx = (t.clientX - (r.left + r.width / 2)) / (r.width / 2);
    let dy = (t.clientY - (r.top + r.height / 2)) / (r.height / 2);
    const len = Math.hypot(dx, dy);
    if (len > 1) { dx /= len; dy /= len; }
    G.joy = { x: dx, y: dy, active: true };
    setKnob(dx * 34, dy * 34);
  }
  let lookId = null, lastX = 0, lastY = 0;
  const sceneEl = el("scene");
  sceneEl.addEventListener("touchstart", (ev) => {
    for (const t of ev.changedTouches) {
      if (lookId === null && t.clientX > window.innerWidth * 0.35) { lookId = t.identifier; lastX = t.clientX; lastY = t.clientY; }
    }
  }, { passive: true });
  sceneEl.addEventListener("touchmove", (ev) => {
    for (const t of ev.changedTouches) {
      if (t.identifier === lookId) {
        P.yaw += (t.clientX - lastX) * 0.005;
        P.pitch = clamp(P.pitch - (t.clientY - lastY) * 0.004, -1.2, 1.2);
        lastX = t.clientX;
        lastY = t.clientY;
      }
    }
  }, { passive: true });
  const endLook = (ev) => { for (const t of ev.changedTouches) if (t.identifier === lookId) lookId = null; };
  sceneEl.addEventListener("touchend", endLook);
  sceneEl.addEventListener("touchcancel", endLook);
}
el("pauseBtn").addEventListener("click", () => { if (G.paused) closePanels(); else setPaused(true); });
for (const id of ["panelPause", "panelEnemy", "panelEditor", "panelSettings"]) {
  el(id).addEventListener("click", (ev) => {
    if (ev.target === el(id)) {
      const wasEditor = id === "panelEditor";
      closePanels();
      if (wasEditor) { const s = skillById(G.editing); if (s) castSkill(s); }
    }
  });
  el(id).querySelector("[data-close]").addEventListener("click", () => {
    const wasEditor = id === "panelEditor";
    closePanels();
    if (wasEditor) { const s = skillById(G.editing); if (s) castSkill(s); }
  });
}
function publishMeta() {
  const row = {
    objetivo: "Sandbox 3D de combate: arma magias combinando piezas y prueba contra el Dummy o el Rock monster.",
    fase: 5, fase_estado: 1, fases_completadas: 4, tipo: "proyecto",
    aportes: [
      { stat: "Programación", exp: 40, fuente: "creacion" },
      { stat: "Diseño", exp: 15, fuente: "creacion" },
      { stat: "Arte", exp: 3, fuente: "creacion" }
    ]
  };
  try { localStorage.setItem(LS_META, JSON.stringify(row)); } catch (e) {}
}
function init() {
  applySettings();
  setupTouch();
  refreshHUD();
  publishMeta();
  spawnEnemy("dummy");
  requestAnimationFrame(tick);
}
window.__MS = {
  version: APP_VERSION,
  settings, skills, G, P,
  cast: (id) => { const s = skillById(id); return s ? castSkill(s) : false; },
  cost: (id) => { const s = skillById(id); return s ? skillCost(s) : null; },
  enemy: (kind) => spawnEnemy(kind),
  state: () => ({
    version: APP_VERSION,
    hp: P.hp, maxHp: P.maxHp, stamina: P.stamina,
    pos: { x: P.pos.x, y: P.pos.y, z: P.pos.z }, yaw: P.yaw,
    enemy: G.enemy ? { kind: G.enemy.kind, hp: G.enemy.hp, maxHp: G.enemy.maxHp, name: G.enemy.name, mass: G.enemy.mass, element: G.enemy.element } : null,
    rocks: G.rocks.map((r) => ({ name: r.name, mass: r.mass, x: r.mesh.position.x, y: r.mesh.position.y, z: r.mesh.position.z, held: r.held })),
    skills: skills.map((s) => ({ id: s.id, name: s.name, target: s.target, element: s.element, key: s.key, touch: s.touch, cooldown: s.cooldown, pieces: s.pieces.length })),
    settingsMaxStamina: settings.maxStamina, settingsRegen: settings.regen,
    projectiles: G.projectiles.length, zones: G.zones.length, decoys: G.decoys.length,
    skillsCount: skills.length
  })
};
init();
