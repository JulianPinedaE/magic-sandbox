import * as THREE from "./three.module.min.js";

const APP_VERSION = "0.2.0";
const LS_SKILLS = "ms_skills_v2";
const LS_SETTINGS = "ms_settings_v2";
const LS_SKILLS_V1 = "ms_skills_v1";
const LS_SETTINGS_V1 = "ms_settings_v1";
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

const TARGETS = [
  { id: "self", label: "Uno mismo" },
  { id: "locked", label: "Objetivo fijado" },
  { id: "floor", label: "Punto o zona del piso" }
];
const STATUS_OPTS = ["burn", "freeze", "shock", "poison", "bleed", "stun", "immobilize", "slow"];
const PROPS = [
  { id: "hp", label: "Vida" },
  { id: "stamina", label: "Aguante" },
  { id: "mass", label: "Masa" },
  { id: "speed", label: "Velocidad" },
  { id: "damage", label: "Daño" },
  { id: "defense", label: "Defensa" },
  { id: "regen", label: "Regeneración" },
  { id: "states", label: "Estados" }
];
const PROP_FACTOR = { hp: 1, stamina: 0.5, mass: 0.4, speed: 0.6, damage: 0.8, defense: 0.7, regen: 0.5, states: 1 };

function defaultSettings() {
  return {
    maxStamina: 1000, regen: 50, comboFactor: 0.5,
    weights: { damage: 2, projectile: 10, push: 2, status: 6, selfMove: 6, camera: 0, telekinesis: 40, mind: 10, illusion: 10, zone: 12, shield: 8, properties: 6, createMass: 10, element: 0 },
    masses: { player: 70, rock5: 5, rock50: 50, rock300: 300, dummy: 80, monster: 400 },
    impactFactor: 0.04, parryWindow: 0.4,
    playerHP: 200, dummyHP: 100, monsterHP: 400, hpRegen: 5,
    dummyElement: "earth", monsterElement: "earth",
    walkSpeed: 4, runSpeed: 7, jumpVel: 7, gravity: 20, turnSpeed: 2.2,
    camSpeed: 1.8, sensitivity: 1, deadZone: 0.15,
    meleeRange: 2.4, projectileSpeed: 14,
    lockRange: 16, lockAngle: 45, lockEnemyPriority: true, lockEnemyBoost: 5, lockPerSec: 15,
    propCost: { base: 5, perValue: 0.3, perMass: 0.05 },
    createCost: { massFactor: 0.5, durationFactor: 2, aiCost: 30 },
    minion: { speed: 3, damage: 10, range: 2.4, hp: 60 },
    ai: { think: 0.5, shortRange: 2.4, midRange: 10, shortCd: 1, midCd: 2.5, longCd: 4, defendChance: 0.25, defendTime: 0.8, speedDummy: 3, speedMonster: 2.2, dmgShort: 8, dmgMid: 12, dmgLong: 20 },
    matrix: defaultMatrix()
  };
}

const PIECE_GROUPS = [
  { id: "ataque", label: "Ataque" },
  { id: "movimiento", label: "Movimiento" },
  { id: "control", label: "Control" },
  { id: "propiedades", label: "Propiedades" },
  { id: "creacion", label: "Creación de masa" }
];

const PIECE_TYPES = {
  damage: { label: "Daño", group: "ataque", fields: [["cooldown", "Enfriamiento (s)", "number"], ["amount", "Cantidad", "number"]] },
  projectile: { label: "Proyectil", group: "ataque", fields: [["cooldown", "Enfriamiento (s)", "number"], ["speed", "Velocidad", "number"], ["size", "Tamaño", "number"]] },
  push: { label: "Empuje", group: "ataque", fields: [["cooldown", "Enfriamiento (s)", "number"], ["force", "Fuerza", "number"]] },
  status: { label: "Estado", group: "ataque", fields: [["cooldown", "Enfriamiento (s)", "number"], ["status", "Estado", "select", STATUS_OPTS], ["duration", "Duración (s)", "number"], ["dps", "Daño por segundo", "number"]] },
  selfMove: { label: "Movimiento propio", group: "movimiento", fields: [["cooldown", "Enfriamiento (s)", "number"], ["kind", "Tipo", "select", ["walk", "run", "jump", "dash", "teleport"]], ["dir", "Dirección (0 adel,1 atrás,2 izq,3 der)", "number"], ["speed", "Velocidad", "number"], ["distance", "Distancia", "number"]] },
  camera: { label: "Cámara", group: "movimiento", fields: [["cooldown", "Enfriamiento (s)", "number"], ["speed", "Giro yaw", "number"], ["pitch", "Giro pitch", "number"]] },
  telekinesis: { label: "Telequinesis", group: "movimiento", fields: [["cooldown", "Enfriamiento (s)", "number"], ["kind", "Tipo", "select", ["lift", "hold", "throw", "attract"]], ["speed", "Velocidad", "number"]] },
  mind: { label: "Control mental", group: "control", fields: [["cooldown", "Enfriamiento (s)", "number"], ["kind", "Tipo", "select", ["sleep", "confusion", "fear", "dominate"]], ["duration", "Duración (s)", "number"]] },
  illusion: { label: "Ilusión", group: "control", fields: [["cooldown", "Enfriamiento (s)", "number"], ["kind", "Tipo", "select", ["decoy", "invisible"]], ["duration", "Duración (s)", "number"]] },
  zone: { label: "Zona", group: "control", fields: [["cooldown", "Enfriamiento (s)", "number"], ["kind", "Tipo", "select", ["fire", "gravity", "slow"]], ["radius", "Radio", "number"], ["duration", "Duración (s)", "number"], ["dps", "Daño por segundo", "number"]] },
  shield: { label: "Escudo y reflejo", group: "control", fields: [["cooldown", "Enfriamiento (s)", "number"], ["absorb", "Absorción", "number"], ["duration", "Duración (s)", "number"], ["reflect", "Reflejo %", "number"]] },
  properties: { label: "Propiedades", group: "propiedades", fields: [["cooldown", "Enfriamiento (s)", "number"], ["property", "Propiedad", "select", PROPS.map(function (p) { return p.id; })], ["op", "Operación", "select", ["read", "add", "sub"]], ["mode", "Modo", "select", ["value", "pct"]], ["timing", "Momento", "select", ["instant", "persec"]], ["value", "Valor", "number"], ["duration", "Duración (s)", "number"], ["state", "Estado (para estados)", "select", STATUS_OPTS]] },
  createMass: { label: "Creación de masa", group: "creacion", fields: [["cooldown", "Enfriamiento (s)", "number"], ["form", "Forma", "select", ["rock", "wall", "platform", "minion"]], ["mass", "Masa (kg)", "number"], ["duration", "Duración (s)", "number"]] },
  element: { label: "Elemento", group: "creacion", fields: [["cooldown", "Enfriamiento (s)", "number"], ["element", "Elemento", "select", ELEMENTS.map(function (e) { return e.id; })]] }
};

const PIECE_DEFAULTS = {
  damage: { type: "damage", cooldown: 0.4, amount: 10 },
  projectile: { type: "projectile", cooldown: 1, speed: 14, size: 0.3 },
  push: { type: "push", cooldown: 0.5, force: 5 },
  status: { type: "status", cooldown: 2, status: "burn", duration: 3, dps: 3 },
  selfMove: { type: "selfMove", cooldown: 0.5, kind: "dash", dir: 0, speed: 12, distance: 6 },
  camera: { type: "camera", cooldown: 0, speed: 1, pitch: 1 },
  telekinesis: { type: "telekinesis", cooldown: 0.2, kind: "hold", speed: 10 },
  mind: { type: "mind", cooldown: 5, kind: "sleep", duration: 3 },
  illusion: { type: "illusion", cooldown: 8, kind: "decoy", duration: 6 },
  zone: { type: "zone", cooldown: 5, kind: "fire", radius: 3, duration: 6, dps: 5 },
  shield: { type: "shield", cooldown: 6, absorb: 40, duration: 5, reflect: 30 },
  properties: { type: "properties", cooldown: 3, property: "hp", op: "add", mode: "value", timing: "instant", value: 10, duration: 6, state: "burn" },
  createMass: { type: "createMass", cooldown: 2, form: "rock", mass: 50, duration: 10 },
  element: { type: "element", cooldown: 0, element: "fire" }
};

function dp(type, target, over) {
  const p = JSON.parse(JSON.stringify(PIECE_DEFAULTS[type]));
  p.target = target || "self";
  if (over) for (const k in over) p[k] = over[k];
  return p;
}

function defaultSkills() {
  const S = [];
  const add = (id, name, key, touch, pieces) => S.push({ id, name, key, touch, pieces });
  add("walk", "Caminar", "", false, [dp("selfMove", "self", { kind: "walk", cooldown: 0, speed: 4, distance: 0 })]);
  add("camera", "Cámara", "", false, [dp("camera", "self", { speed: 1, pitch: 1 })]);
  add("run", "Correr", "shift", true, [dp("selfMove", "self", { kind: "run", cooldown: 0, speed: 7, distance: 0 })]);
  add("jump", "Saltar", " ", true, [dp("selfMove", "self", { kind: "jump", cooldown: 0.3, speed: 7, distance: 0 })]);
  add("jab", "Jab", "f", true, [dp("damage", "locked", { amount: 6, cooldown: 0.4 })]);
  add("cross", "Cross", "g", true, [dp("damage", "locked", { amount: 12, cooldown: 0.4 }), dp("push", "locked", { force: 4, cooldown: 0.4 })]);
  add("guard", "Guardia", "h", true, [dp("shield", "self", { absorb: 0, duration: 0.4, reflect: 0, cooldown: 1 })]);
  add("dodge", "Esquiva", "c", true, [dp("selfMove", "self", { kind: "dash", dir: 1, speed: 13, distance: 4, cooldown: 1.2 })]);
  add("counter", "Contraataque", "", false, [dp("damage", "locked", { amount: 18, cooldown: 0 }), dp("push", "locked", { force: 6, cooldown: 0 })]);
  add("fireball", "Orbe Carmesí", "1", true, [dp("element", "floor", { element: "fire" }), dp("projectile", "floor", { speed: 14, size: 0.35, cooldown: 2 }), dp("damage", "locked", { amount: 16, cooldown: 0.4 }), dp("status", "locked", { status: "burn", duration: 4, dps: 3, cooldown: 2 })]);
  add("rising", "Puño Ascendente", "2", false, [dp("selfMove", "self", { kind: "jump", speed: 9, cooldown: 2 }), dp("damage", "locked", { amount: 14, cooldown: 0.4 }), dp("push", "locked", { force: 5, cooldown: 0.5 })]);
  add("spiral", "Remolino", "3", false, [dp("selfMove", "self", { kind: "dash", speed: 10, distance: 5, cooldown: 2.5 }), dp("damage", "locked", { amount: 12, cooldown: 0.4 }), dp("push", "locked", { force: 7, cooldown: 0.5 })]);
  add("beam", "Onda Total", "4", true, [dp("element", "floor", { element: "arcane" }), dp("projectile", "floor", { speed: 10, size: 0.9, cooldown: 5 }), dp("damage", "locked", { amount: 45, cooldown: 0.5 }), dp("push", "locked", { force: 8, cooldown: 0.5 })]);
  add("blink", "Parpadeo", "5", false, [dp("selfMove", "self", { kind: "teleport", speed: 0, distance: 8, cooldown: 3 })]);
  add("surge", "Empuje Vital", "6", false, [dp("properties", "self", { property: "damage", op: "add", mode: "pct", timing: "instant", value: 60, duration: 8, cooldown: 8 }), dp("properties", "self", { property: "speed", op: "add", mode: "pct", timing: "instant", value: 40, duration: 8, cooldown: 0 })]);
  add("flame", "Llama Viva", "7", false, [dp("element", "floor", { element: "fire" }), dp("damage", "locked", { amount: 8, cooldown: 0.4 }), dp("status", "locked", { status: "burn", duration: 5, dps: 5, cooldown: 2 })]);
  add("frost", "Puño Helado", "8", false, [dp("element", "floor", { element: "water" }), dp("damage", "locked", { amount: 10, cooldown: 0.4 }), dp("status", "locked", { status: "freeze", duration: 2, dps: 0, cooldown: 3 })]);
  add("earthhand", "Mano de Tierra", "9", false, [dp("element", "floor", { element: "earth" }), dp("damage", "locked", { amount: 10, cooldown: 0.4 }), dp("push", "locked", { force: 14, cooldown: 0.5 })]);
  add("wind", "Viento Cortante", "0", false, [dp("element", "floor", { element: "air" }), dp("damage", "locked", { amount: 8, cooldown: 0.4 }), dp("push", "locked", { force: 10, cooldown: 0.5 }), dp("status", "locked", { status: "slow", duration: 3, dps: 0, cooldown: 2 })]);
  add("orb", "Esfera Giratoria", "q", true, [dp("element", "floor", { element: "arcane" }), dp("projectile", "floor", { speed: 9, size: 0.5, cooldown: 3 }), dp("damage", "locked", { amount: 22, cooldown: 0.5 }), dp("push", "locked", { force: 5, cooldown: 0.5 })]);
  add("heal", "Curación", "e", false, [dp("properties", "self", { property: "hp", op: "add", mode: "value", timing: "instant", value: 40, duration: 0, cooldown: 6 })]);
  add("ward", "Escudo", "r", false, [dp("shield", "self", { absorb: 40, duration: 5, reflect: 30, cooldown: 6 })]);
  add("tk", "Telequinesis", "t", true, [dp("telekinesis", "locked", { kind: "hold", speed: 10, cooldown: 0.2 })]);
  add("vanish", "Invisibilidad", "y", true, [dp("illusion", "self", { kind: "invisible", duration: 6, cooldown: 8 })]);
  add("decoys", "Señuelos", "u", false, [dp("illusion", "self", { kind: "decoy", duration: 8, cooldown: 8 })]);
  add("firezone", "Suelo en Llamas", "z", false, [dp("zone", "floor", { kind: "fire", radius: 3, duration: 6, dps: 8, cooldown: 5 })]);
  add("gravzone", "Pozo de Gravedad", "x", false, [dp("zone", "floor", { kind: "gravity", radius: 4, duration: 6, dps: 0, cooldown: 5 })]);
  add("slowzone", "Campo Lento", "v", false, [dp("zone", "floor", { kind: "slow", radius: 4, duration: 6, dps: 0, cooldown: 5 })]);
  add("sleep", "Dormir", "b", false, [dp("mind", "locked", { kind: "sleep", duration: 4, cooldown: 5 })]);
  add("confuse", "Confusión", "n", false, [dp("mind", "locked", { kind: "confusion", duration: 4, cooldown: 5 })]);
  add("lock", "Fijar objetivo", "l", true, []);
  add("steal", "Robar vida", "k", true, [dp("properties", "locked", { property: "hp", op: "sub", mode: "value", timing: "instant", value: 10, duration: 0, cooldown: 2 }), dp("properties", "self", { property: "hp", op: "add", mode: "value", timing: "instant", value: 10, duration: 0, cooldown: 0 })]);
  add("createrock", "Crear roca", "i", false, [dp("createMass", "floor", { form: "rock", mass: 50, duration: 10, cooldown: 2 }), dp("element", "floor", { element: "earth" })]);
  add("minion", "Invocar minion", "j", false, [dp("createMass", "floor", { form: "minion", mass: 30, duration: 12, cooldown: 2 }), dp("element", "floor", { element: "arcane" })]);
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

function migrateSettings(old) {
  const d = defaultSettings();
  if (!old || typeof old !== "object") return d;
  const out = Object.assign(d, old);
  out.weights = Object.assign(defaultSettings().weights, old.weights || {});
  out.masses = Object.assign(defaultSettings().masses, old.masses || {});
  out.ai = Object.assign(defaultSettings().ai, old.ai || {});
  out.matrix = old.matrix || defaultMatrix();
  if (typeof out.lockEnemyPriority !== "boolean") out.lockEnemyPriority = true;
  return out;
}

function migrateSkills(old) {
  if (!Array.isArray(old) || !old.length) return defaultSkills();
  const tmap = { self: "self", enemy: "locked", aim: "floor", floor: "floor" };
  const out = [];
  for (const s of old) {
    if (!s || typeof s !== "object" || !s.id) continue;
    const t = tmap[s.target] || "self";
    const pieces = [];
    if (s.element && s.element !== "physical" && s.element !== "") {
      pieces.push(dp("element", "floor", { element: s.element }));
    }
    const n = Array.isArray(s.pieces) ? s.pieces.length : 0;
    const perCd = n > 0 ? (s.cooldown || 0) / n : 0;
    for (const p of (s.pieces || [])) {
      if (!p || !p.type) continue;
      if (p.type === "buff") {
        const prop = p.stat === "damage" ? "damage" : p.stat === "speed" ? "speed" : "defense";
        const mult = p.mult || 1;
        const pct = Math.round((mult - 1) * 100);
        pieces.push(dp("properties", t, { property: prop, op: "add", mode: "pct", timing: "instant", value: pct, duration: p.duration || 0, cooldown: perCd }));
        continue;
      }
      if (p.type === "heal") {
        if ((p.amount || 0) > 0) pieces.push(dp("properties", t, { property: "hp", op: "add", mode: "value", timing: "instant", value: p.amount, duration: 0, cooldown: perCd }));
        if ((p.lifesteal || 0) > 0) {
          pieces.push(dp("properties", t === "self" ? "locked" : t, { property: "hp", op: "sub", mode: "value", timing: "instant", value: p.lifesteal, duration: 0, cooldown: 0 }));
          if (t === "self") pieces.push(dp("properties", "self", { property: "hp", op: "add", mode: "value", timing: "instant", value: p.lifesteal, duration: 0, cooldown: 0 }));
        }
        continue;
      }
      if (!PIECE_DEFAULTS[p.type]) continue;
      const np = dp(p.type, p.target || t, {});
      for (const k in p) if (k !== "type" && k !== "target") np[k] = p[k];
      if (np.cooldown === undefined) np.cooldown = perCd;
      pieces.push(np);
    }
    out.push({ id: s.id, name: s.name || "Skill", key: s.key || "", touch: !!s.touch, pieces });
  }
  const defs = defaultSkills();
  const ids = new Set(out.map((s) => s.id));
  for (const d of defs) if (!ids.has(d.id)) out.push(d);
  if (!out.length) return defs;
  return out;
}

let settings = migrateSettings(loadJSON(LS_SETTINGS, loadJSON(LS_SETTINGS_V1, null)));
let skills = loadJSON(LS_SKILLS, null);
if (!Array.isArray(skills) || !skills.length) {
  skills = migrateSkills(loadJSON(LS_SKILLS_V1, null));
  saveJSON(LS_SKILLS, skills);
}
saveJSON(LS_SETTINGS, settings);

const P = { hp: settings.playerHP, maxHp: settings.playerHP, stamina: settings.maxStamina, pos: new THREE.Vector3(0, 0, 8), vel: new THREE.Vector3(), yaw: Math.PI, pitch: 0, vy: 0, grounded: true, iframes: 0, shield: 0, shieldReflect: 0, shieldT: 0, parryT: 0, invisibleT: 0, statuses: {}, lastSeen: new THREE.Vector3(), confT: 0, dashVel: new THREE.Vector3(), dashT: 0, propMods: [] };
const G = { paused: false, enemy: null, rocks: [], minions: [], decoys: [], projectiles: [], zones: [], effects: [], active: {}, cooldowns: {}, time: 0, editing: null, lastTested: null, keys: {}, joy: { x: 0, y: 0, active: false }, joyCam: { x: 0, y: 0, active: false }, touchMode: false, winner: "", lockOn: false, lockTarget: null, lockSkillId: null, editorCollapsed: false, listOpen: true, detailOpen: true, readT: 0 };

function el(id) { return document.getElementById(id); }
function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
function dist2d(a, b) { const dx = a.x - b.x, dz = a.z - b.z; return Math.sqrt(dx * dx + dz * dz); }
function elementName(id) { const e = ELEMENTS.find((x) => x.id === id); return e ? e.name : id; }
function elementColor(id) { const e = ELEMENTS.find((x) => x.id === id); return e ? e.color : "#ffffff"; }
function matrixMul(atk, def) { const row = settings.matrix && settings.matrix[atk]; if (!row) return 1; const v = row[def]; return typeof v === "number" ? v : 1; }
function skillById(id) { return skills.find((s) => s.id === id) || null; }
function skillElement(skill) {
  if (!skill) return "physical";
  const p = (skill.pieces || []).find((x) => x.type === "element");
  return p ? (p.element || "physical") : "physical";
}
function pieceCooldown(skill) {
  let s = 0;
  for (const p of (skill.pieces || [])) s += p.cooldown || 0;
  return s;
}
function isParryPiece(p) { return p.type === "shield" && (p.absorb || 0) <= 0 && (p.duration || 0) <= settings.parryWindow + 0.05; }
function isContinuousPiece(p) {
  if (p.type === "telekinesis" && (p.kind === "hold" || p.kind === "lift" || p.kind === "attract")) return true;
  if (p.type === "illusion" && p.kind === "invisible") return true;
  if (p.type === "zone") return true;
  if (p.type === "shield" && !isParryPiece(p)) return true;
  if (p.type === "properties" && (p.op === "read" || p.timing === "persec")) return true;
  return false;
}
function isToggleSkill(skill) {
  if (!skill) return false;
  if (skill.id === "lock") return true;
  return (skill.pieces || []).some(isContinuousPiece);
}
function propCostFor(piece, targetMass) {
  const pc = settings.propCost || { base: 5, perValue: 0.3, perMass: 0.05 };
  const f = PROP_FACTOR[piece.property] || 1;
  const v = Math.abs(piece.value || 0);
  return (pc.base + v * pc.perValue + (targetMass || 0) * pc.perMass) * f;
}
function createCostFor(piece) {
  const cc = settings.createCost || { massFactor: 0.5, durationFactor: 2, aiCost: 30 };
  return (piece.mass || 0) * cc.massFactor + (piece.duration || 0) * cc.durationFactor + (piece.form === "minion" ? cc.aiCost : 0);
}
function targetMassFor(piece) {
  const tg = resolvePieceTarget(piece);
  if (tg.kind === "player") return settings.masses.player;
  if (tg.ref) return tg.ref.mass || 0;
  return 0;
}
function skillCost(skill) {
  if (!skill) return { instant: 0, perSec: 0, cooldown: 0 };
  if (skill.id === "lock") return { instant: 0, perSec: settings.lockPerSec || 15, cooldown: 0 };
  let instant = 0, perSec = 0, n = 0;
  for (const p of (skill.pieces || [])) {
    if (p.type === "element" || p.type === "camera") continue;
    n++;
    if (p.type === "properties") {
      const c = propCostFor(p, targetMassFor(p));
      if (isContinuousPiece(p)) perSec += c; else instant += c;
      continue;
    }
    if (p.type === "createMass") { instant += createCostFor(p); continue; }
    let w = settings.weights[p.type] || 0;
    if (isContinuousPiece(p)) {
      let c = w;
      if (p.type === "telekinesis") {
        const m = targetMassFor(p);
        if (m > 0) c *= m / 10;
      }
      perSec += c;
    } else instant += w;
  }
  const combo = 1 + (settings.comboFactor || 0.5) * Math.max(0, n - 1);
  return { instant: instant * combo, perSec: perSec * combo, cooldown: pieceCooldown(skill) };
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
  const rock = { mesh: m, kind: "rock", name: "Roca " + mass + " kg", mass, vel: new THREE.Vector3(), held: false, interactable: true, size, expectY: size * 0.8, ttl: 0, propMods: [], statuses: {}, element: "earth" };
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
    slamT: 0, propMods: []
  };
  P.lastSeen.copy(mesh.position);
  refreshHUD();
}
function despawnEnemy() {
  if (G.enemy) { scene.remove(G.enemy.mesh); G.enemy = null; }
  if (G.lockTarget && G.lockTarget.kind === "enemy") G.lockTarget = null;
  refreshHUD();
}
function clearDecoys() {
  for (const d of G.decoys) scene.remove(d.mesh);
  G.decoys = [];
}
function forwardVec() { return new THREE.Vector3(-Math.sin(P.yaw), 0, -Math.cos(P.yaw)); }
function rightVec() { return new THREE.Vector3(Math.cos(P.yaw), 0, -Math.sin(P.yaw)); }
function viewDir() { return new THREE.Vector3(-Math.sin(P.yaw) * Math.cos(P.pitch), Math.sin(P.pitch), -Math.cos(P.yaw) * Math.cos(P.pitch)); }
function entityPos(ref) {
  if (!ref) return new THREE.Vector3();
  if (ref.mesh) return ref.mesh.position;
  if (ref.kind === "player") return P.pos;
  return new THREE.Vector3();
}
function entityWorld(ref) {
  const p = entityPos(ref);
  return p.clone().add(new THREE.Vector3(0, 1, 0));
}
function candidates() {
  const out = [];
  if (G.enemy && !G.enemy.dead) out.push({ kind: "enemy", ref: G.enemy });
  for (const r of G.rocks) if (r.interactable) out.push({ kind: "rock", ref: r });
  for (const m of G.minions) if (!m.dead) out.push({ kind: "minion", ref: m });
  return out;
}
function scoreLock(c) {
  const to = entityWorld(c.ref).sub(P.pos.clone().add(new THREE.Vector3(0, 1.4, 0)));
  const d = to.length();
  to.normalize();
  const dot = to.dot(viewDir());
  const maxDot = Math.cos((settings.lockAngle || 45) * Math.PI / 180);
  return { d, dot, ok: d <= (settings.lockRange || 16) && dot >= maxDot };
}
function findLock() {
  const scored = [];
  for (const c of candidates()) {
    const s = scoreLock(c);
    if (s.ok) scored.push({ c, d: s.d, dot: s.dot });
  }
  if (!scored.length) return null;
  scored.sort((a, b) => {
    if (b.dot - a.dot > 0.18) return b.dot - a.dot;
    const ea = a.d - (settings.lockEnemyPriority && a.c.kind === "enemy" ? (settings.lockEnemyBoost || 0) : 0);
    const eb = b.d - (settings.lockEnemyPriority && b.c.kind === "enemy" ? (settings.lockEnemyBoost || 0) : 0);
    return ea - eb;
  });
  return scored[0].c;
}
function lockValid() {
  if (!G.lockTarget) return false;
  if (G.lockTarget.kind === "enemy") return !!(G.enemy && !G.enemy.dead && G.lockTarget.ref === G.enemy);
  if (G.lockTarget.kind === "rock") return G.rocks.indexOf(G.lockTarget.ref) !== -1;
  if (G.lockTarget.kind === "minion") return !G.lockTarget.ref.dead && G.minions.indexOf(G.lockTarget.ref) !== -1;
  return false;
}
function targetName(tg) {
  if (!tg) return "";
  if (tg.kind === "player") return "Uno mismo";
  if (tg.ref && tg.ref.name) return tg.ref.name;
  return tg.kind;
}
function ensureMods(e) {
  if (!e) return [];
  if (!e.propMods) e.propMods = [];
  return e.propMods;
}
function modsFor(e, prop, kind) {
  let add = 0, mult = 1, found = false;
  for (const m of ensureMods(e)) {
    if (m.prop !== prop) continue;
    if (m.t <= 0) continue;
    found = true;
    if (m.kind === "add") add += m.value;
    else mult *= m.value;
  }
  return { add, mult, found };
}
function playerStats() {
  const d = modsFor(P, "damage", ""); const s = modsFor(P, "speed", ""); const def = modsFor(P, "defense", ""); const rg = modsFor(P, "regen", "");
  return { d, s, def, rg };
}
function effectiveDamage() { const d = modsFor(P, "damage", ""); return { add: d.add, mult: Math.max(0.1, d.mult) }; }
function defenseDivisor(entity) {
  const m = modsFor(entity, "defense", "");
  return Math.max(0.2, (1 + m.add) * (m.mult || 1));
}
function dealDamageToEnemy(amount, element) {
  const e = G.enemy;
  if (!e || e.dead) return 0;
  let dmg = amount * matrixMul(element, e.element) / defenseDivisor(e);
  if (e.guardT > 0 && dmg > 0) dmg *= 0.25;
  e.hp -= dmg;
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
function dealDamageToMinion(m, amount, element) {
  if (!m || m.dead) return 0;
  let dmg = amount * matrixMul(element, m.element || "physical") / defenseDivisor(m);
  m.hp -= dmg;
  if (m.hp <= 0) { m.dead = true; toast("Minion caído"); }
  return dmg;
}
function flashEnemy() { if (G.enemy) G.enemy._flash = 0.12; }
function dealDamageToPlayer(amount, element, fromPos) {
  if (P.iframes > 0) return 0;
  let dmg = amount * matrixMul(element, "physical") / defenseDivisor(P);
  if (P.parryT > 0) {
    P.parryT = 0;
    toast("Parry");
    beep(1200, 0.15);
    const c = skillById("counter");
    if (c && G.enemy) {
      const d = c.pieces.find((p) => p.type === "damage");
      const ff = c.pieces.find((p) => p.type === "push");
      const ed = effectiveDamage();
      dealDamageToEnemy((d ? d.amount : 18) * ed.mult + ed.add, skillElement(c));
      pushRef({ kind: "enemy", ref: G.enemy }, ff ? ff.force : 6, fromPos || P.pos);
    }
    return 0;
  }
  if (P.shield > 0) {
    const absorbed = Math.min(P.shield, dmg);
    P.shield -= absorbed;
    dmg -= absorbed;
    if (P.shieldReflect > 0 && G.enemy) {
      const ret = (dmg * P.shieldReflect / 100 + absorbed * P.shieldReflect / 100);
      dealDamageToEnemy(ret, element);
    }
  }
  P.hp -= dmg;
  beep(200, 0.2);
  if (P.hp <= 0) {
    P.hp = P.maxHp;
    P.pos.set(0, 0, 8);
    if (G.enemy) G.enemy.hp = G.enemy.maxHp;
    toast("Caíste, de nuevo");
  }
  refreshHUD();
  return dmg;
}
function pushRef(tg, force, fromPos) {
  if (!tg || !tg.ref) return;
  const pos = entityPos(tg.ref);
  const dir = pos.clone().sub(fromPos || P.pos);
  dir.y = 0;
  if (dir.lengthSq() < 0.01) dir.copy(forwardVec());
  dir.normalize();
  const mass = Math.max(1, tg.ref.mass || 70);
  const imp = force * 30 / mass;
  if (tg.kind === "enemy") tg.ref.vel.add(dir.multiplyScalar(imp));
  else if (tg.kind === "rock" || tg.kind === "minion") tg.ref.vel.add(dir.multiplyScalar(imp));
  else if (tg.kind === "player") P.vel.add(forwardVec().multiplyScalar(-force * 0.5));
}
function addStatus(target, st) {
  if (!target || !target.statuses) return;
  target.statuses[st.status] = { t: st.duration || 3, dps: st.dps || 0 };
}
function statusDps(name) { return (name === "burn" || name === "poison" || name === "bleed") ? 3 : 0; }
function getPropValue(ref, kind, prop) {
  const e = kind === "player" ? P : ref;
  if (!e) return 0;
  if (prop === "hp") return typeof e.hp === "number" ? Math.max(0, Math.ceil(e.hp)) : 0;
  if (prop === "stamina") return kind === "player" ? Math.max(0, Math.ceil(P.stamina)) : 0;
  if (prop === "mass") return Math.round(e.mass || 0);
  if (prop === "speed") {
    const s = modsFor(e, "speed", "");
    return Math.round((4 + s.add) * s.mult * 100) / 100;
  }
  if (prop === "damage") { const d = modsFor(e, "damage", ""); return Math.round(d.add * 100) / 100; }
  if (prop === "defense") return Math.round(defenseDivisor(e) * 100) / 100;
  if (prop === "regen") { const r = modsFor(e, "regen", ""); return Math.round((settings.hpRegen + r.add) * r.mult * 100) / 100; }
  if (prop === "states") {
    const keys = e.statuses ? Object.keys(e.statuses) : [];
    return keys.length ? keys.join(",") : "sin estados";
  }
  return 0;
}
function propLabel(prop) { const p = PROPS.find((x) => x.id === prop); return p ? p.label : prop; }
function applyProperties(piece, tg, dt) {
  const prop = piece.property;
  const ref = tg.ref;
  const e = tg.kind === "player" ? P : ref;
  if (!e && tg.kind !== "player") return;
  if (!e) return;
  if (piece.op === "read") return;
  const sign = piece.op === "sub" ? -1 : 1;
  const mag = piece.timing === "persec" && dt !== null ? (piece.value || 0) * dt : (piece.value || 0);
  if (piece.timing === "persec" && dt === null) return;
  if (prop === "hp") {
    if (typeof e.hp !== "number" || typeof e.maxHp !== "number") return;
    const base = e.maxHp;
    const delta = piece.mode === "pct" ? sign * (mag / 100 * base) : sign * mag;
    e.hp = clamp(e.hp + delta, 0, e.maxHp);
    refreshHUD();
    return;
  }
  if (prop === "stamina") {
    if (tg.kind !== "player") return;
    const delta = piece.mode === "pct" ? sign * (mag / 100 * settings.maxStamina) : sign * mag;
    P.stamina = clamp(P.stamina + delta, 0, settings.maxStamina);
    return;
  }
  if (prop === "mass") {
    if (typeof e.mass !== "number") return;
    const base = e.mass;
    const delta = piece.mode === "pct" ? sign * (mag / 100 * base) : sign * mag;
    e.mass = Math.max(1, e.mass + delta);
    return;
  }
  if (prop === "states") {
    if (!e.statuses) return;
    if (piece.op === "add") addStatus(e, { status: piece.state || "slow", duration: piece.duration || 2, dps: statusDps(piece.state || "slow") });
    else if (piece.op === "sub") {
      if (piece.state) delete e.statuses[piece.state];
    }
    return;
  }
  const mods = ensureMods(e);
  if (piece.mode === "pct") {
    let mult = 1 + sign * (piece.value || 0) / 100;
    if (piece.timing === "persec") mult = 1 + sign * ((piece.value || 0) * dt / 100);
    mult = Math.max(0.1, mult);
    mods.push({ prop, kind: "mult", value: mult, t: piece.duration && piece.duration > 0 ? piece.duration : 999 });
  } else {
    const v = sign * mag;
    mods.push({ prop, kind: "add", value: v, t: piece.duration && piece.duration > 0 ? piece.duration : 999 });
  }
}
function resolvePieceTarget(piece) {
  if (!piece || !piece.target) piece = piece || {};
  const t = piece.target || "self";
  if (t === "self") return { kind: "player", ref: P };
  if (t === "locked") {
    if (G.lockTarget && lockValid()) return G.lockTarget;
    return { kind: "none" };
  }
  if (t === "floor") {
    const pos = P.pos.clone().add(forwardVec().multiplyScalar(3));
    return { kind: "floor", pos };
  }
  return { kind: "none" };
}
function floorPoint() { return P.pos.clone().add(forwardVec().multiplyScalar(3)); }
function applyPiece(skill, p, tg) {
  if (p.type === "damage") {
    const ed = effectiveDamage();
    const dmg = (p.amount || 0) * ed.mult + ed.add;
    const el = skillElement(skill);
    if (tg.kind === "enemy") {
      const d = dist2d(P.pos, tg.ref.mesh.position);
      if (d <= settings.meleeRange + 1.5) dealDamageToEnemy(dmg, el);
    } else if (tg.kind === "player") {
      dealDamageToPlayer(dmg, el);
    } else if (tg.kind === "rock" || tg.kind === "minion") {
      pushRef(tg, (p.amount || 1) * 0.5, P.pos);
    }
  } else if (p.type === "projectile") {
    spawnProjectile(skill, p);
  } else if (p.type === "push") {
    if (tg.kind === "enemy" || tg.kind === "rock" || tg.kind === "minion") pushRef(tg, p.force || 0, P.pos);
    else if (tg.kind === "player") pushRef(tg, p.force || 0, P.pos);
  } else if (p.type === "status") {
    if (tg.kind === "enemy" || tg.kind === "minion") addStatus(tg.ref, p);
    else if (tg.kind === "player") addStatus(P, p);
  } else if (p.type === "selfMove") {
    applySelfMove(p);
  } else if (p.type === "camera") {
  } else if (p.type === "properties") {
    if (tg.kind === "player" || tg.ref) applyProperties(p, tg, null);
  } else if (p.type === "mind") {
    applyMind(p, tg);
  } else if (p.type === "illusion") {
    if (p.kind === "decoy") spawnDecoys(p.duration || 6);
    else if (p.kind === "invisible") P.invisibleT = Math.max(P.invisibleT, p.duration || 4);
  } else if (p.type === "telekinesis") {
    if (p.kind === "throw") {
      const rock = tg.ref && tg.ref.vel ? tg.ref : null;
      if (rock) {
        const dir = viewDir();
        rock.vel.copy(dir.multiplyScalar(p.speed || 10));
        rock.held = false;
        beep(300, 0.2);
      }
    }
  } else if (p.type === "zone" || p.type === "shield" || p.type === "createMass" || p.type === "element") {
  }
}
function applyMind(p, tg) {
  if (tg.kind === "enemy" || tg.kind === "minion") {
    tg.ref.mind = p.kind;
    tg.ref.mindT = p.duration || 3;
    if (p.kind === "confusion" && tg.kind === "enemy") tg.ref._conf = true;
  } else if (tg.kind === "player") {
    P.confT = Math.max(P.confT, p.duration || 2);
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
  const dir = viewDir();
  const el = skillElement(skill);
  const m = new THREE.Mesh(
    new THREE.SphereGeometry(p.size || 0.3, 10, 8),
    new THREE.MeshBasicMaterial({ color: new THREE.Color(elementColor(el)) })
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
function spawnZone(p, tg, skillId) {
  const pos = tg.pos || floorPoint();
  const colors = { fire: 0xff5511, gravity: 0x5522aa, slow: 0x3380ff };
  const m = new THREE.Mesh(new THREE.CylinderGeometry(p.radius || 3, p.radius || 3, 0.15, 24), new THREE.MeshBasicMaterial({ color: colors[p.kind] || 0xffffff, transparent: true, opacity: 0.5 }));
  m.position.set(pos.x, 0.08, pos.z);
  scene.add(m);
  const z = { mesh: m, kind: p.kind, radius: p.radius || 3, t: p.duration || 5, dps: p.dps || 0, pos: new THREE.Vector3(pos.x, 0, pos.z), skillId: skillId || null };
  G.zones.push(z);
  return z;
}
function spawnCreated(p, tg, element) {
  const pos = tg.pos || floorPoint();
  const mass = Math.max(1, p.mass || 50);
  const el = element || "earth";
  if (p.form === "minion") {
    const mesh = makeDummyMesh();
    mesh.scale.setScalar(0.7);
    mesh.position.set(pos.x, 0, pos.z);
    scene.add(mesh);
    const m = { mesh, kind: "minion", name: "Minion", mass, element: el, hp: settings.minion.hp, maxHp: settings.minion.hp, vel: new THREE.Vector3(), statuses: {}, mind: null, mindT: 0, propMods: [], radius: 0.6, dead: false, ttl: p.duration || 12, thinkT: 0.5 };
    G.minions.push(m);
    return m;
  }
  let mesh;
  const sz = 0.35 + Math.cbrt(mass) * 0.22;
  if (p.form === "wall") {
    mesh = new THREE.Mesh(new THREE.BoxGeometry(sz * 2.4, sz * 2.2, 0.6), new THREE.MeshLambertMaterial({ color: 0x8a7a66 }));
    mesh.position.set(pos.x, sz * 1.1, pos.z);
  } else if (p.form === "platform") {
    mesh = new THREE.Mesh(new THREE.BoxGeometry(sz * 3, 0.35, sz * 3), new THREE.MeshLambertMaterial({ color: 0x7a8a99 }));
    mesh.position.set(pos.x, 0.35, pos.z);
  } else {
    mesh = new THREE.Mesh(new THREE.IcosahedronGeometry(sz, 0), new THREE.MeshLambertMaterial({ color: 0x99a0b0 }));
    mesh.position.set(pos.x, sz * 0.8, pos.z);
  }
  scene.add(mesh);
  const r = { mesh, kind: "rock", name: p.form === "wall" ? "Muro " + Math.round(mass) + " kg" : p.form === "platform" ? "Plataforma " + Math.round(mass) + " kg" : "Roca " + Math.round(mass) + " kg", mass, vel: new THREE.Vector3(), held: false, interactable: true, size: sz, expectY: mesh.position.y, ttl: p.duration || 10, propMods: [], statuses: {}, element: el };
  G.rocks.push(r);
  return r;
}
function cleanupActive(skillId, act) {
  if (!act) return;
  if (act.zone) {
    const idx = G.zones.indexOf(act.zone);
    if (idx !== -1) { scene.remove(act.zone.mesh); G.zones.splice(idx, 1); }
  }
  if (act.rock) act.rock.held = false;
  const s = skillById(skillId);
  if (s) {
    for (const p of s.pieces) {
      if (p.type === "shield" && !isParryPiece(p)) { P.shield = 0; P.shieldReflect = 0; }
      if (p.type === "illusion" && p.kind === "invisible") P.invisibleT = 0;
    }
  }
  if (skillId === "lock") { G.lockOn = false; }
  delete G.active[skillId];
  refreshHUD();
}
function deactivate(skillId) { cleanupActive(skillId, G.active[skillId]); }
function activateToggle(skill, cost) {
  const act = { perSec: cost.perSec || 0, t: 9999, rock: null, zone: null, skillId: skill.id };
  for (const p of skill.pieces) {
    const tg = resolvePieceTarget(p);
    if (p.type === "telekinesis" && (p.kind === "hold" || p.kind === "lift")) {
      const rock = tg.ref && tg.ref.vel ? tg.ref : null;
      if (rock) { rock.held = true; act.rock = rock; }
      act.t = 9999;
    } else if (p.type === "telekinesis" && p.kind === "attract") {
      const rock = tg.ref && tg.ref.vel ? tg.ref : null;
      if (rock) act.rock = rock;
      act.kind = "attract";
      act.t = 9999;
    } else if (p.type === "zone") {
      act.zone = spawnZone(p, tg, skill.id);
      act.t = p.duration || 6;
    } else if (p.type === "shield") {
      if (isParryPiece(p)) { P.parryT = settings.parryWindow; }
      else { P.shield += p.absorb || 0; P.shieldReflect = p.reflect || 0; P.shieldT = p.duration || 3; act.t = p.duration || 3; }
    } else if (p.type === "illusion" && p.kind === "invisible") {
      P.invisibleT = p.duration || 6;
      act.t = p.duration || 6;
    } else if (p.type === "properties") {
      if (p.op === "read") act.t = p.duration || 6;
      else if (p.timing === "persec") act.t = p.duration && p.duration > 0 ? p.duration : 9999;
    }
  }
  G.active[skill.id] = act;
}
function castSkill(skill, opts) {
  if (!skill || G.paused) return false;
  opts = opts || {};
  if (skill.id === "walk" || skill.id === "camera") return false;
  if (skill.id === "lock") return toggleLock();
  if (isToggleSkill(skill) && G.active[skill.id]) { deactivate(skill.id); refreshTouchBtns(); return true; }
  const now = G.time;
  const cost = skillCost(skill);
  if (!opts.free && (G.cooldowns[skill.id] || 0) > now) return false;
  if (!opts.free && cost.instant > P.stamina) { beep(140, 0.1); return false; }
  if (!opts.free) P.stamina = Math.max(0, P.stamina - cost.instant);
  G.cooldowns[skill.id] = now + cost.cooldown;
  beep(440, 0.08);
  if (!opts.quiet) G.lastTested = skill.id;
  const toggle = isToggleSkill(skill);
  for (const p of skill.pieces) {
    if (toggle && isContinuousPiece(p)) continue;
    if (p.type === "createMass") { spawnCreated(p, resolvePieceTarget(p), skillElement(skill)); continue; }
    if (p.type === "zone" || p.type === "shield" || p.type === "element") continue;
    if (p.type === "telekinesis" && (p.kind === "hold" || p.kind === "lift" || p.kind === "attract")) continue;
    if (p.type === "illusion" && p.kind === "invisible") continue;
    const tg = resolvePieceTarget(p);
    applyPiece(skill, p, tg);
  }
  if (toggle) activateToggle(skill, cost);
  else {
    for (const p of skill.pieces) {
      if (p.type === "zone") spawnZone(p, resolvePieceTarget(p), null);
      if (p.type === "shield") {
        const tg = resolvePieceTarget(p);
        if (tg.kind === "enemy" || tg.kind === "minion") tg.ref.guardT = Math.max(tg.ref.guardT || 0, p.duration || 1);
        else if (isParryPiece(p)) P.parryT = settings.parryWindow;
        else { P.shield += p.absorb || 0; P.shieldReflect = p.reflect || 0; P.shieldT = p.duration || 3; }
      }
    }
  }
  refreshTouchBtns();
  return true;
}
function toggleLock() {
  if (G.lockOn) { deactivate(G.lockSkillId || "lock"); G.lockTarget = null; refreshTouchBtns(); return true; }
  const cost = skillCost(skillById("lock") || { id: "lock", pieces: [] });
  G.lockOn = true;
  G.lockSkillId = "lock";
  G.active["lock"] = { perSec: cost.perSec || settings.lockPerSec || 15, t: 9999, skillId: "lock" };
  G.lockTarget = findLock();
  G.cooldowns["lock"] = G.time + 0.2;
  beep(660, 0.08);
  G.lastTested = "lock";
  refreshTouchBtns();
  return true;
}
function analogAxes() {
  let f = 0, s = 0, cf = 0, cs = 0;
  const sens = settings.sensitivity || 1;
  const dz = settings.deadZone || 0.15;
  const apply = (v) => Math.abs(v) < dz ? 0 : clamp(v * sens, -1, 1);
  const k = G.keys;
  if (k["w"]) f += 1;
  if (k["s"]) f -= 1;
  if (k["d"]) s += 1;
  if (k["a"]) s -= 1;
  if (G.joy.active) { f += apply(-G.joy.y); s += apply(G.joy.x); }
  if (G.joyCam.active) { cs += apply(G.joyCam.x); cf += apply(-G.joyCam.y); }
  const pads = navigator.getGamepads ? navigator.getGamepads() : [];
  for (const gp of pads) {
    if (!gp || !gp.axes || gp.axes.length < 4) continue;
    f += apply(-(gp.axes[1] || 0)); s += apply(gp.axes[0] || 0);
    cs += apply(gp.axes[2] || 0); cf += apply(-(gp.axes[3] || 0));
  }
  if (P.confT > 0) { f = -f; s = -s; }
  return { f: clamp(f, -1, 1), s: clamp(s, -1, 1), cf: clamp(cf, -1, 1), cs: clamp(cs, -1, 1) };
}
function isRunning() { return !!G.keys["shift"] || (G.joy.active && Math.hypot(G.joy.x, G.joy.y) > 0.92); }
function updatePlayer(dt) {
  const ax = analogAxes();
  const mag = Math.min(1, Math.hypot(ax.f, ax.s));
  const st = playerStats();
  const base = (isRunning() ? settings.runSpeed : settings.walkSpeed);
  const speed = Math.max(0, (base + st.s.add) * st.s.mult) * (mag > 0.001 ? Math.max(0.15, mag) : 0);
  const move = forwardVec().multiplyScalar(ax.f).add(rightVec().multiplyScalar(ax.s));
  if (move.lengthSq() > 0.001) move.normalize().multiplyScalar(speed);
  if (G.lockOn && G.lockTarget && lockValid() && Math.abs(ax.s) > 0.02) {
    const to = P.pos.clone().sub(entityPos(G.lockTarget.ref));
    to.y = 0;
    const r = to.length();
    if (r > 0.5) {
      const ang = ax.s * 1.6 * dt;
      const cos = Math.cos(ang), sin = Math.sin(ang);
      const nx = (to.x * cos - to.z * sin) + entityPos(G.lockTarget.ref).x;
      const nz = (to.x * sin + to.z * cos) + entityPos(G.lockTarget.ref).z;
      P.pos.x = nx; P.pos.z = nz;
    }
  }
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
  for (let i = P.propMods.length - 1; i >= 0; i--) {
    P.propMods[i].t -= dt;
    if (P.propMods[i].t <= 0) P.propMods.splice(i, 1);
  }
  const rg = modsFor(P, "regen", "");
  if (rg.found) P.hp = clamp(P.hp + (settings.hpRegen + rg.add) * rg.mult * dt, 0, P.maxHp);
  if (P.shieldT > 0) { P.shieldT -= dt; if (P.shieldT <= 0 && !G.active["ward"]) { P.shield = 0; P.shieldReflect = 0; } }
  if (P.parryT > 0) P.parryT -= dt;
  if (P.invisibleT > 0) P.invisibleT -= dt;
  if (P.confT > 0) P.confT -= dt;
  if (P.iframes > 0) P.iframes -= dt;
  if (Object.keys(G.active).length === 0) P.stamina = clamp(P.stamina + settings.regen * dt, 0, settings.maxStamina);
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
  for (let i = e.propMods.length - 1; i >= 0; i--) { e.propMods[i].t -= dt; if (e.propMods[i].t <= 0) e.propMods.splice(i, 1); }
  const erg = modsFor(e, "regen", "");
  if (erg.found) e.hp = clamp(e.hp + (settings.hpRegen + erg.add) * erg.mult * dt, 0, e.maxHp);
  if (e.hp <= 0) { e.dead = true; toast("Enemigo derrotado"); setTimeout(() => { if (G.enemy === e) despawnEnemy(); }, 800); return; }
  if (e.mindT > 0) { e.mindT -= dt; if (e.mindT <= 0) { e.mind = null; e._conf = false; } }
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
      if (Math.random() < settings.ai.defendChance) e.guardT = settings.ai.defendTime;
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
function updateMinions(dt) {
  for (let i = G.minions.length - 1; i >= 0; i--) {
    const m = G.minions[i];
    if (m.dead) { scene.remove(m.mesh); G.minions.splice(i, 1); if (G.lockTarget && G.lockTarget.ref === m) G.lockTarget = null; continue; }
    if (m.ttl !== undefined) { m.ttl -= dt; if (m.ttl <= 0) { m.dead = true; continue; } }
    for (const k in m.statuses) { m.statuses[k].t -= dt; if (m.statuses[k].dps > 0) m.hp -= m.statuses[k].dps * dt; if (m.statuses[k].t <= 0) delete m.statuses[k]; }
    for (let j = m.propMods.length - 1; j >= 0; j--) { m.propMods[j].t -= dt; if (m.propMods[j].t <= 0) m.propMods.splice(j, 1); }
    if (m.hp <= 0) { m.dead = true; continue; }
    if (m.mindT > 0) { m.mindT -= dt; if (m.mindT <= 0) m.mind = null; }
    let tgt = null, tgKind = "";
    if (G.lockTarget && lockValid()) { tgt = G.lockTarget; tgKind = G.lockTarget.kind; }
    else if (G.enemy && !G.enemy.dead) tgt = { kind: "enemy", ref: G.enemy };
    if (!tgt) { m.vel.multiplyScalar(0.9); continue; }
    if (m.mind === "sleep" || m.mind === "dominate" || m.statuses.stun || m.statuses.freeze) { m.vel.multiplyScalar(0.8); continue; }
    const tp = entityPos(tgt.ref);
    const d = dist2d(m.mesh.position, tp);
    const to = tp.clone().sub(m.mesh.position); to.y = 0;
    if (to.lengthSq() > 0.01) to.normalize();
    const sp = settings.minion.speed * modsFor(m, "speed", "").mult;
    m.thinkT -= dt;
    if (d > settings.minion.range * 0.6) m.vel.lerp(to.multiplyScalar(sp), 1 - Math.exp(-5 * dt));
    else {
      m.vel.multiplyScalar(0.9);
      if (m.thinkT <= 0) {
        m.thinkT = 1;
        const dmg = settings.minion.damage * modsFor(m, "damage", "").mult + modsFor(m, "damage", "").add;
        if (tgKind === "enemy") dealDamageToEnemy(dmg, m.element || "physical");
        else if (tgKind === "rock" || tgKind === "minion") pushRef({ kind: tgKind, ref: tgt.ref }, 4, m.mesh.position);
      }
    }
    m.mesh.position.add(m.vel.clone().multiplyScalar(dt));
    const r = Math.hypot(m.mesh.position.x, m.mesh.position.z);
    if (r > 24) { m.mesh.position.x *= 24 / r; m.mesh.position.z *= 24 / r; }
    m.mesh.lookAt(tp.x, 0, tp.z);
  }
}
function updateProjectiles(dt) {
  for (let i = G.projectiles.length - 1; i >= 0; i--) {
    const pr = G.projectiles[i];
    pr.life -= dt;
    pr.mesh.position.add(pr.vel.clone().multiplyScalar(dt));
    const pos = pr.mesh.position;
    let hit = false;
    if (pr.from === "player") {
      const ed = effectiveDamage();
      if (G.enemy && !G.enemy.dead && pos.distanceTo(G.enemy.mesh.position.clone().add(new THREE.Vector3(0, 1.2, 0))) < G.enemy.radius + pr.size + 0.4) {
        const dmgP = pr.skill.pieces ? pr.skill.pieces.find((p) => p.type === "damage") : null;
        const base = dmgP ? dmgP.amount : 0;
        dealDamageToEnemy(base * ed.mult + ed.add, skillElement(pr.skill));
        for (const p of (pr.skill.pieces || [])) if (p.type === "status") addStatus(G.enemy, p);
        hit = true;
      } else {
        let hitMin = null;
        for (const m of G.minions) if (!m.dead && pos.distanceTo(m.mesh.position.clone().add(new THREE.Vector3(0, 0.8, 0))) < 0.6 + pr.size) { hitMin = m; break; }
        if (hitMin) {
          const dmgP = pr.skill.pieces ? pr.skill.pieces.find((p) => p.type === "damage") : null;
          dealDamageToMinion(hitMin, dmgP ? dmgP.amount : 0, skillElement(pr.skill));
          hit = true;
        } else {
          for (const rock of G.rocks) {
            if (pos.distanceTo(rock.mesh.position) < rock.size + pr.size) {
              rock.vel.add(pr.vel.clone().normalize().multiplyScalar(4));
              hit = true;
              break;
            }
          }
        }
      }
    } else {
      if (pos.distanceTo(P.pos.clone().add(new THREE.Vector3(0, 1.4, 0))) < 0.7 + pr.size) {
        const dmgP = pr.skill.pieces ? pr.skill.pieces.find((p) => p.type === "damage") : null;
        dealDamageToPlayer(dmgP ? dmgP.amount : 0, pr.skill.element || "physical", pos);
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
    if (z.skillId && G.active[z.skillId]) {} else {
      z.t -= dt;
      if (z.t <= 0) { scene.remove(z.mesh); G.zones.splice(i, 1); continue; }
    }
    if (z.kind === "fire") {
      if (G.enemy && !G.enemy.dead && dist2d(G.enemy.mesh.position, z.pos) < z.radius) G.enemy.hp -= z.dps * dt;
      if (dist2d(P.pos, z.pos) < z.radius) P.hp -= z.dps * dt;
      for (const m of G.minions) if (!m.dead && dist2d(m.mesh.position, z.pos) < z.radius) m.hp -= z.dps * dt;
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
  const ids = Object.keys(G.active);
  for (const id of ids) {
    const ef = G.active[id];
    if (!ef) continue;
    const cost = (ef.perSec || 0) * dt;
    if (P.stamina < cost) { P.stamina = 0; deactivate(id); continue; }
    P.stamina -= cost;
    ef.t -= dt;
    if (id === "lock") {
      if (!lockValid()) { G.lockTarget = findLock(); }
      if (ef.t <= 0) { deactivate(id); continue; }
    }
    const s = skillById(id);
    if (s) {
      for (const p of s.pieces) {
        if (p.type === "telekinesis" && ef.rock) {
          if (p.kind === "attract") {
            const to = P.pos.clone().add(new THREE.Vector3(0, 1, 0)).sub(ef.rock.mesh.position);
            if (to.length() > 1.5) ef.rock.vel.add(to.normalize().multiplyScalar(20 * dt));
          } else {
            const targetPos = P.pos.clone().add(forwardVec().multiplyScalar(2.5)).add(new THREE.Vector3(0, 1.6, 0));
            ef.rock.mesh.position.lerp(targetPos, 1 - Math.exp(-8 * dt));
            ef.rock.vel.set(0, 0, 0);
          }
        }
        if (p.type === "properties" && p.timing === "persec" && p.op !== "read") {
          const tg = resolvePieceTarget(p);
          if (tg.kind === "player" || tg.ref) applyProperties(p, tg, dt);
        }
        if (p.type === "properties" && p.op === "read") {
          G.readT = Math.max(G.readT, 0.2);
        }
      }
    }
    if (ef.t <= 0) deactivate(id);
  }
  if (G.readT > 0) G.readT -= dt;
}
function updateRocks(dt) {
  for (let i = G.rocks.length - 1; i >= 0; i--) {
    const rock = G.rocks[i];
    if (rock.ttl) { rock.ttl -= dt; if (rock.ttl <= 0) { scene.remove(rock.mesh); G.rocks.splice(i, 1); if (G.lockTarget && G.lockTarget.ref === rock) G.lockTarget = null; continue; } }
    for (let j = rock.propMods.length - 1; j >= 0; j--) { rock.propMods[j].t -= dt; if (rock.propMods[j].t <= 0) rock.propMods.splice(j, 1); }
    if (rock.held) continue;
    rock.mesh.position.add(rock.vel.clone().multiplyScalar(dt));
    rock.vel.multiplyScalar(Math.exp(-2.2 * dt));
    if (rock.mesh.position.y < rock.expectY) { rock.mesh.position.y = rock.expectY; rock.vel.y = 0; }
    if (rock.mesh.position.y > 10) rock.vel.y -= settings.gravity * dt;
    const rr = Math.hypot(rock.mesh.position.x, rock.mesh.position.z);
    if (rr > 24) { rock.mesh.position.x *= 24 / rr; rock.mesh.position.z *= 24 / rr; }
    if (G.enemy && !G.enemy.dead && rock.vel.length() > 3 && dist2d(rock.mesh.position, G.enemy.mesh.position) < G.enemy.radius + 0.5) {
      const spd = rock.vel.length();
      const dmg = rock.mass * spd * settings.impactFactor * matrixMul(rock.element || "physical", G.enemy.element);
      dealDamageToEnemy(dmg, rock.element || "physical");
      rock.vel.multiplyScalar(0.2);
    }
    if (rock.vel.length() > 3 && dist2d(rock.mesh.position, P.pos) < 0.8) {
      const spd = rock.vel.length();
      dealDamageToPlayer(rock.mass * spd * settings.impactFactor, rock.element || "physical", rock.mesh.position);
      rock.vel.multiplyScalar(0.2);
    }
  }
}
function updateCamera(dt) {
  if (G.lockOn && G.lockTarget && lockValid()) {
    const to = entityPos(G.lockTarget.ref).clone().sub(P.pos);
    const targetYaw = Math.atan2(-to.x, -to.z);
    let diff = targetYaw - P.yaw;
    while (diff > Math.PI) diff -= Math.PI * 2;
    while (diff < -Math.PI) diff += Math.PI * 2;
    P.yaw += diff * Math.min(1, dt * 6);
  } else {
    const ax = analogAxes();
    const camSkill = skillById("camera");
    let mult = 1;
    if (camSkill) { const p = camSkill.pieces.find((x) => x.type === "camera"); if (p) mult = p.speed || 1; }
    const rate = (settings.camSpeed || 1.8) * mult;
    P.yaw -= ax.cs * rate * dt;
    P.pitch = clamp(P.pitch - ax.cf * rate * 0.7 * dt, -1.2, 1.2);
    if (G.keys["arrowleft"]) P.yaw -= (settings.turnSpeed || 2.2) * 0.35 * dt;
    if (G.keys["arrowright"]) P.yaw += (settings.turnSpeed || 2.2) * 0.35 * dt;
    if (G.keys["arrowup"]) P.pitch = clamp(P.pitch + 0.35 * dt, -1.2, 1.2);
    if (G.keys["arrowdown"]) P.pitch = clamp(P.pitch - 0.35 * dt, -1.2, 1.2);
  }
  camera.position.copy(P.pos).add(new THREE.Vector3(0, 1.6 + P.pos.y, 0));
  camera.rotation.order = "YXZ";
  camera.rotation.y = P.yaw;
  camera.rotation.x = P.pitch;
  const aimed = (() => {
    const fl = findLock();
    return fl ? fl.ref : null;
  })();
  for (const rock of G.rocks) if (rock.mesh.material && rock.mesh.material.emissive !== undefined) rock.mesh.material.emissive.setHex(rock === aimed ? 0x333333 : 0x000000);
}
function updateMarker() {
  const mk = el("lockMarker");
  if (!G.lockOn || !G.lockTarget || !lockValid()) { mk.style.display = "none"; return; }
  mk.style.display = "block";
  let text = targetName(G.lockTarget);
  let reading = "";
  for (const id of Object.keys(G.active)) {
    const s = skillById(id);
    if (!s) continue;
    for (const p of s.pieces) if (p.type === "properties" && p.op === "read") {
      const tg = resolvePieceTarget(p);
      if (tg.ref) reading = propLabel(p.property) + ": " + getPropValue(tg.ref, tg.kind, p.property);
    }
  }
  if (reading) text += " · " + reading;
  mk.textContent = text;
  const wp = entityWorld(G.lockTarget.ref);
  const v = wp.project(camera);
  if (v.z < 1) {
    mk.style.left = ((v.x * 0.5 + 0.5) * window.innerWidth) + "px";
    mk.style.top = ((-v.y * 0.5 + 0.5) * window.innerHeight) + "px";
  }
}
function tick(now) {
  requestAnimationFrame(tick);
  const dt = Math.min(0.05, clock.getDelta());
  if (!G.paused) {
    G.time += dt;
    updatePlayer(dt);
    updateStatuses(dt);
    updateEnemy(dt);
    updateMinions(dt);
    updateProjectiles(dt);
    updateZones(dt);
    updateEffects(dt);
    updateRocks(dt);
    for (let i = G.decoys.length - 1; i >= 0; i--) { G.decoys[i].t -= dt; if (G.decoys[i].t <= 0) { scene.remove(G.decoys[i].mesh); G.decoys.splice(i, 1); } }
    updateCamera(dt);
    updateMarker();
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
      b.innerHTML = s.name + "<span class='cd'></span>";
      (function (sk) {
        b.addEventListener("pointerdown", (ev) => { ev.preventDefault(); castSkill(sk); });
      })(s);
      host.appendChild(b);
    }
  }
  for (const b of host.querySelectorAll(".tbtn")) {
    const s = skillById(b.dataset.skill);
    const cd = s ? (G.cooldowns[s.id] || 0) - G.time : 0;
    const isAct = !!G.active[b.dataset.skill];
    b.classList.toggle("cooling", cd > 0 && !isAct);
    b.classList.toggle("active", isAct);
    const cdEl = b.querySelector(".cd");
    if (cdEl) cdEl.textContent = cd > 0 && !isAct ? cd.toFixed(1) : "";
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
    btn.dataset.act = label;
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
function labelFor(kind, v) {
  if (kind === "property") { const p = PROPS.find((x) => x.id === v); return p ? p.label : v; }
  if (kind === "element") return elementName(v);
  if (kind === "target") { const t = TARGETS.find((x) => x.id === v); return t ? t.label : v; }
  if (v === "read") return "Leer";
  if (v === "add") return "Sumar";
  if (v === "sub") return "Restar";
  if (v === "value") return "Valor";
  if (v === "pct") return "Porcentaje";
  if (v === "instant") return "Instantáneo";
  if (v === "persec") return "Por segundo";
  return v;
}
function selectLabeled(kind, options, value, onChange) {
  const i = document.createElement("select");
  for (const o of options) {
    const op = document.createElement("option");
    op.value = o;
    op.textContent = labelFor(kind, o);
    i.appendChild(op);
  }
  i.value = value;
  i.addEventListener("change", () => onChange(i.value));
  return i;
}
function openEditor() {
  openPanel("panelEditor");
  el("editorBody").style.display = G.editorCollapsed ? "none" : "block";
  el("editorCollapseBtn").textContent = G.editorCollapsed ? ">" : "v";
  G.editing = G.lastTested || (skills.find((s) => s.key !== "") || skills[0]).id;
  renderEditor();
}
function renderEditor() {
  const b = el("editorBody");
  b.innerHTML = "";
  const listHead = document.createElement("button");
  listHead.className = "secHead";
  listHead.id = "skillListToggle";
  listHead.textContent = (G.listOpen ? "▾ Lista de skills" : "▸ Lista de skills");
  listHead.addEventListener("click", () => { G.listOpen = !G.listOpen; renderEditor(); });
  b.appendChild(listHead);
  const listWrap = document.createElement("div");
  listWrap.id = "skillListWrap";
  listWrap.style.display = G.listOpen ? "block" : "none";
  b.appendChild(listWrap);
  for (const s of skills) {
    const row = document.createElement("div");
    row.className = "row";
    const nm = document.createElement("div");
    nm.className = "nm";
    const summary = s.pieces.map((p) => (PIECE_TYPES[p.type] ? PIECE_TYPES[p.type].label : p.type)).join(", ") || "sin piezas";
    nm.innerHTML = s.name + "<div class='sub'>" + summary + " · " + (s.key === " " ? "Espacio" : s.key || "sin tecla") + "</div>";
    const chip = document.createElement("button");
    chip.className = "chip skillEditBtn" + (s.id === G.editing ? " on" : "");
    chip.dataset.skill = s.id;
    chip.textContent = s.id === G.editing ? "Editando" : "Editar";
    chip.addEventListener("click", () => { G.editing = s.id; G.listOpen = false; G.detailOpen = true; renderEditor(); });
    row.appendChild(nm);
    row.appendChild(chip);
    listWrap.appendChild(row);
  }
  const detailHead = document.createElement("button");
  detailHead.className = "secHead";
  detailHead.id = "skillDetailToggle";
  detailHead.textContent = (G.detailOpen ? "▾ Detalle de skill" : "▸ Detalle de skill");
  detailHead.addEventListener("click", () => { G.detailOpen = !G.detailOpen; renderEditor(); });
  b.appendChild(detailHead);
  const detail = document.createElement("div");
  detail.id = "skillDetailWrap";
  detail.style.display = G.detailOpen ? "block" : "none";
  b.appendChild(detail);
  const s = skillById(G.editing);
  if (!s) return;
  if (s.id === "walk") {
    const p = document.createElement("p"); p.className = "mini"; p.textContent = "Skill analógica: joystick izquierdo o WASD.";
    detail.appendChild(p);
  }
  if (s.id === "camera") {
    const p = document.createElement("p"); p.className = "mini"; p.textContent = "Skill analógica: joystick derecho o flechas.";
    detail.appendChild(p);
  }
  if (s.id === "lock") {
    const p = document.createElement("p"); p.className = "mini"; p.textContent = "Interruptor: fija el objetivo con masa más cercano al centro. Regula alcance y costo en Ajustes.";
    detail.appendChild(p);
  }
  detail.appendChild(fieldRow("Nombre", (() => { const i = document.createElement("input"); i.type = "text"; i.value = s.name; i.addEventListener("change", () => { s.name = i.value || s.name; saveSkills(); renderEditor(); }); return i; })()));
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
  ci.textContent = "Costo: " + cost.instant.toFixed(1) + " instantáneo, " + cost.perSec.toFixed(1) + " por segundo · Enfriamiento: " + cost.cooldown.toFixed(1) + " s";
  detail.appendChild(ci);
  detail.appendChild(document.createElement("hr"));
  const palTitle = document.createElement("p");
  palTitle.className = "mini";
  palTitle.textContent = "Agregar pieza";
  detail.appendChild(palTitle);
  const pal = document.createElement("div");
  pal.className = "piecePalette";
  pal.id = "piecePalette";
  detail.appendChild(pal);
  for (const g of PIECE_GROUPS) {
    const gh = document.createElement("div");
    gh.className = "pieceGroup";
    gh.textContent = g.label;
    pal.appendChild(gh);
    for (const t of Object.keys(PIECE_TYPES)) {
      if (PIECE_TYPES[t].group !== g.id) continue;
      const btn = document.createElement("button");
      btn.className = "piecePick";
      btn.dataset.piece = t;
      btn.textContent = PIECE_TYPES[t].label;
      btn.addEventListener("click", () => {
        const np = dp(t, t === "createMass" || t === "element" ? "floor" : "self", {});
        s.pieces.push(np);
        saveSkills();
        renderEditor();
        const d2 = el("skillDetailWrap");
        if (d2) {
          d2.style.display = "block";
          G.detailOpen = true;
        }
      });
      pal.appendChild(btn);
    }
  }
  for (let idx = 0; idx < s.pieces.length; idx++) renderPiece(detail, s, idx);
  const testBtn = document.createElement("button");
  testBtn.className = "btn";
  testBtn.textContent = "Probar ahora";
  testBtn.addEventListener("click", () => { closePanels(); castSkill(s); });
  detail.appendChild(testBtn);
  const newBtn = document.createElement("button");
  newBtn.className = "btn";
  newBtn.textContent = "Nueva skill";
  newBtn.addEventListener("click", () => {
    const id = "s_" + Date.now().toString(36);
    skills.push({ id, name: "Nueva skill", key: "", touch: false, pieces: [dp("damage", "locked", { amount: 10, cooldown: 0.4 })] });
    G.editing = id;
    G.listOpen = false; G.detailOpen = true;
    saveSkills();
    renderEditor();
  });
  detail.appendChild(newBtn);
  const delBtn = document.createElement("button");
  delBtn.className = "btn danger";
  delBtn.textContent = "Eliminar skill";
  delBtn.addEventListener("click", () => {
    if (s.id === "walk" || s.id === "camera" || s.id === "lock") return;
    skills = skills.filter((x) => x.id !== s.id);
    G.editing = skills[0] ? skills[0].id : null;
    saveSkills();
    renderEditor();
  });
  detail.appendChild(delBtn);
}
function renderPiece(host, skill, idx) {
  const p = skill.pieces[idx];
  const spec = PIECE_TYPES[p.type] || PIECE_TYPES.damage;
  const box = document.createElement("div");
  box.className = "pieceBox";
  box.dataset.index = idx;
  const head = document.createElement("div");
  head.className = "row";
  const tog = document.createElement("button");
  tog.className = "pieceToggle";
  tog.textContent = "▾";
  const nm = document.createElement("div");
  nm.className = "nm";
  nm.textContent = spec.label;
  const del = document.createElement("button");
  del.className = "chip";
  del.textContent = "Quitar";
  del.addEventListener("click", () => { skill.pieces.splice(idx, 1); saveSkills(); renderEditor(); });
  head.appendChild(tog);
  head.appendChild(nm);
  head.appendChild(del);
  box.appendChild(head);
  const fields = document.createElement("div");
  fields.className = "pieceFields";
  box.appendChild(fields);
  tog.addEventListener("click", () => {
    const open = fields.style.display !== "none";
    fields.style.display = open ? "none" : "block";
    tog.textContent = open ? "▸" : "▾";
  });
  fields.appendChild(fieldRow("Tipo", (() => {
    const sel = document.createElement("select");
    for (const t of Object.keys(PIECE_TYPES)) {
      const op = document.createElement("option");
      op.value = t; op.textContent = PIECE_TYPES[t].label; sel.appendChild(op);
    }
    sel.value = p.type;
    sel.addEventListener("change", () => {
      const nt = dp(sel.value, p.target, {});
      skill.pieces[idx] = nt;
      saveSkills();
      renderEditor();
    });
    return sel;
  })()));
  fields.appendChild(fieldRow("Objetivo", selectLabeled("target", TARGETS.map((t) => t.id), p.target, (v) => { p.target = v; saveSkills(); })));
  for (const [key, label, kind, opts] of spec.fields) {
    if (kind === "select") {
      if (key === "property") fields.appendChild(fieldRow(label, selectLabeled("property", opts, p[key], (v) => { p[key] = v; saveSkills(); })));
      else if (key === "element") fields.appendChild(fieldRow(label, selectLabeled("element", opts, p[key], (v) => { p[key] = v; saveSkills(); })));
      else fields.appendChild(fieldRow(label, selectInput(opts, p[key], (v) => { p[key] = v; saveSkills(); })));
    } else fields.appendChild(fieldRow(label, numInput(p[key], (v) => { p[key] = isNaN(v) ? 0 : v; saveSkills(); })));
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
  num("Velocidad de cámara", () => settings.camSpeed, (v) => settings.camSpeed = v);
  num("Sensibilidad", () => settings.sensitivity, (v) => settings.sensitivity = v);
  num("Zona muerta", () => settings.deadZone, (v) => settings.deadZone = v);
  num("Alcance cuerpo a cuerpo", () => settings.meleeRange, (v) => settings.meleeRange = v);
  num("Velocidad de proyectil", () => settings.projectileSpeed, (v) => settings.projectileSpeed = v);
  const hLock = document.createElement("p"); hLock.className = "mini"; hLock.textContent = "Fijación (interruptor)"; b.appendChild(hLock);
  num("Alcance de fijación", () => settings.lockRange, (v) => settings.lockRange = v);
  num("Ángulo de selección (grados)", () => settings.lockAngle, (v) => settings.lockAngle = v);
  num("Ventaja del enemigo en fijación", () => settings.lockEnemyBoost, (v) => settings.lockEnemyBoost = v);
  num("Costo de fijación por segundo", () => settings.lockPerSec, (v) => settings.lockPerSec = v);
  const priRow = document.createElement("label"); priRow.className = "check";
  const priCb = document.createElement("input"); priCb.type = "checkbox"; priCb.checked = !!settings.lockEnemyPriority;
  priCb.addEventListener("change", () => { settings.lockEnemyPriority = priCb.checked; saveSettings(); });
  priRow.appendChild(priCb); priRow.appendChild(document.createTextNode("Prioridad del enemigo"));
  b.appendChild(priRow);
  const h = document.createElement("p"); h.className = "mini"; h.textContent = "Pesos de las piezas (aguante)"; b.appendChild(h);
  for (const t of Object.keys(PIECE_TYPES)) num(PIECE_TYPES[t].label, () => settings.weights[t], (v) => settings.weights[t] = v);
  const hProp = document.createElement("p"); hProp.className = "mini"; hProp.textContent = "Costo de propiedades"; b.appendChild(hProp);
  num("Propiedades base", () => settings.propCost.base, (v) => settings.propCost.base = v);
  num("Propiedades por valor", () => settings.propCost.perValue, (v) => settings.propCost.perValue = v);
  num("Propiedades por masa", () => settings.propCost.perMass, (v) => settings.propCost.perMass = v);
  const hCr = document.createElement("p"); hCr.className = "mini"; hCr.textContent = "Costo de creación de masa"; b.appendChild(hCr);
  num("Creación por masa", () => settings.createCost.massFactor, (v) => settings.createCost.massFactor = v);
  num("Creación por duración", () => settings.createCost.durationFactor, (v) => settings.createCost.durationFactor = v);
  num("Creación con IA", () => settings.createCost.aiCost, (v) => settings.createCost.aiCost = v);
  const hMin = document.createElement("p"); hMin.className = "mini"; hMin.textContent = "IA de minions"; b.appendChild(hMin);
  num("Minion velocidad", () => settings.minion.speed, (v) => settings.minion.speed = v);
  num("Minion daño", () => settings.minion.damage, (v) => settings.minion.damage = v);
  num("Minion alcance", () => settings.minion.range, (v) => settings.minion.range = v);
  num("Minion vida", () => settings.minion.hp, (v) => settings.minion.hp = v);
  const h2 = document.createElement("p"); h2.className = "mini"; h2.textContent = "Masas (kg)"; b.appendChild(h2);
  num("Jugador", () => settings.masses.player, (v) => settings.masses.player = v);
  num("Roca 5 kg", () => settings.masses.rock5, (v) => settings.masses.rock5 = v);
  num("Roca 50 kg", () => settings.masses.rock50, (v) => settings.masses.rock50 = v);
  num("Roca 300 kg", () => settings.masses.rock300, (v) => settings.masses.rock300 = v);
  num("Dummy", () => settings.masses.dummy, (v) => settings.masses.dummy = v);
  num("Rock monster", () => settings.masses.monster, (v) => settings.masses.monster = v);
  const h3 = document.createElement("p"); h3.className = "mini"; h3.textContent = "Tiempos de la IA"; b.appendChild(h3);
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
  const h4 = document.createElement("p"); h4.className = "mini"; h4.textContent = "Matriz de elementos (filas = ataque, columnas = defensa)"; b.appendChild(h4);
  const wrap = document.createElement("div"); wrap.className = "matrixWrap";
  const tbl = document.createElement("table"); tbl.className = "mx";
  const thead = document.createElement("tr");
  thead.appendChild(document.createElement("th"));
  for (const e of ELEMENTS) { const th = document.createElement("th"); th.textContent = e.name.slice(0, 3); thead.appendChild(th); }
  tbl.appendChild(thead);
  for (const a of ELEMENTS) {
    const tr = document.createElement("tr");
    const th = document.createElement("th"); th.textContent = a.name.slice(0, 3); tr.appendChild(th);
    for (const d of ELEMENTS) {
      const td = document.createElement("td");
      const inp = document.createElement("input"); inp.type = "number"; inp.step = "any"; inp.value = matrixMul(a.id, d.id);
      (function (aa, dd) {
        inp.addEventListener("change", () => {
          const v = parseFloat(inp.value);
          if (!isNaN(v)) { if (!settings.matrix) settings.matrix = defaultMatrix(); settings.matrix[aa][dd] = v; saveSettings(); }
        });
      })(a.id, d.id);
      td.appendChild(inp); tr.appendChild(td);
    }
    tbl.appendChild(tr);
  }
  wrap.appendChild(tbl); b.appendChild(wrap);
  const reset = document.createElement("button"); reset.className = "btn danger"; reset.textContent = "Restaurar valores por defecto";
  reset.addEventListener("click", () => { settings = defaultSettings(); saveSettings(); applySettings(); openSettings(); });
  b.appendChild(reset);
}
function saveSettings() { saveJSON(LS_SETTINGS, settings); }
function applySettings() {
  P.maxHp = settings.playerHP;
  P.hp = clamp(P.hp, 0, P.maxHp);
  P.stamina = clamp(P.stamina, 0, settings.maxStamina);
}

function pressSkillByKey(key) {
  const s = skills.find((x) => x.key === key && x.id !== "walk" && x.id !== "camera" && x.id !== "run");
  if (s) castSkill(s);
}
window.addEventListener("keydown", (ev) => {
  const tag = (ev.target && ev.target.tagName) || "";
  if (tag === "INPUT" || tag === "SELECT" || tag === "TEXTAREA") return;
  const key = ev.key.toLowerCase();
  if (key === "p" || key === "escape") {
    if (el("panelEditor").classList.contains("open") && key === "escape") {
      const wasEd = true;
      closePanels();
      if (wasEd) { const s = skillById(G.editing); if (s && s.id !== "walk" && s.id !== "camera" && s.id !== "lock") castSkill(s); }
      return;
    }
    if (G.paused) closePanels(); else setPaused(true);
    return;
  }
  G.keys[key] = true;
  if (key === " ") ev.preventDefault();
  if (["arrowleft", "arrowright", "arrowup", "arrowdown"].indexOf(key) !== -1) ev.preventDefault();
  if (!ev.repeat) pressSkillByKey(key === " " ? " " : key);
});
window.addEventListener("keyup", (ev) => { G.keys[ev.key.toLowerCase()] = false; });
function setupTouch() {
  const joy = el("joy"), knob = el("joyKnob"), joyCam = el("joyCam"), knobCam = el("joyCamKnob");
  const isTouch = () => window.matchMedia && window.matchMedia("(pointer: coarse)").matches;
  function showTouch() {
    G.touchMode = true;
    joy.style.display = "block";
    joyCam.style.display = "block";
    el("touchBtns").style.display = "grid";
  }
  if (isTouch()) showTouch();
  window.addEventListener("touchstart", showTouch, { once: true, passive: true });
  let joyId = null, camId = null;
  function bindStick(hostEl, knobEl, idName, onSet) {
    let sid = null;
    const setKnob = (dx, dy) => { knobEl.style.transform = "translate(" + dx + "px," + dy + "px)"; };
    function handle(t) {
      const r = hostEl.getBoundingClientRect();
      let dx = (t.clientX - (r.left + r.width / 2)) / (r.width / 2);
      let dy = (t.clientY - (r.top + r.height / 2)) / (r.height / 2);
      const len = Math.hypot(dx, dy);
      if (len > 1) { dx /= len; dy /= len; }
      onSet({ x: dx, y: dy, active: true });
      setKnob(dx * 34, dy * 34);
    }
    hostEl.addEventListener("touchstart", (ev) => { ev.preventDefault(); const t = ev.changedTouches[0]; sid = t.identifier; handle(t); }, { passive: false });
    hostEl.addEventListener("touchmove", (ev) => { ev.preventDefault(); for (const t of ev.changedTouches) if (t.identifier === sid) handle(t); }, { passive: false });
    const end = (ev) => { for (const t of ev.changedTouches) if (t.identifier === sid) { sid = null; onSet({ x: 0, y: 0, active: false }); setKnob(0, 0); } };
    hostEl.addEventListener("touchend", end);
    hostEl.addEventListener("touchcancel", end);
  }
  bindStick(joy, knob, "joy", (v) => { G.joy = v; });
  bindStick(joyCam, knobCam, "joyCam", (v) => { G.joyCam = v; });
}
el("pauseBtn").addEventListener("click", () => { if (G.paused) closePanels(); else setPaused(true); });
el("editorCollapseBtn").addEventListener("click", () => {
  G.editorCollapsed = !G.editorCollapsed;
  el("editorBody").style.display = G.editorCollapsed ? "none" : "block";
  el("editorCollapseBtn").textContent = G.editorCollapsed ? ">" : "v";
  el("editorCollapseBtn").setAttribute("aria-label", G.editorCollapsed ? "Expandir editor" : "Colapsar editor");
});
for (const id of ["panelPause", "panelEnemy", "panelEditor", "panelSettings"]) {
  el(id).addEventListener("click", (ev) => {
    if (ev.target === el(id)) {
      const wasEditor = id === "panelEditor";
      closePanels();
      if (wasEditor) { const s = skillById(G.editing); if (s && s.id !== "walk" && s.id !== "camera" && s.id !== "lock") castSkill(s); }
    }
  });
  el(id).querySelector("[data-close]").addEventListener("click", () => {
    const wasEditor = id === "panelEditor";
    closePanels();
    if (wasEditor) { const s = skillById(G.editing); if (s && s.id !== "walk" && s.id !== "camera" && s.id !== "lock") castSkill(s); }
  });
}
function publishMeta() {
  try {
    if (window.Meta && typeof window.Meta.metaDeclararProyecto === "function") window.Meta.metaDeclararProyecto("magic-sandbox", APP_VERSION);
  } catch (e) {}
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
  setYaw: (y, p) => { P.yaw = y; if (p !== undefined) P.pitch = p; },
  setPos: (x, z) => { P.pos.x = x; P.pos.z = z; },
  setTouch: (v) => { G.touchMode = v; el("joy").style.display = v ? "block" : "none"; el("joyCam").style.display = v ? "block" : "none"; el("touchBtns").style.display = v ? "grid" : "none"; },
  state: () => ({
    version: APP_VERSION,
    hp: P.hp, maxHp: P.maxHp, stamina: P.stamina,
    pos: { x: P.pos.x, y: P.pos.y, z: P.pos.z }, yaw: P.yaw,
    enemy: G.enemy ? { kind: G.enemy.kind, hp: G.enemy.hp, maxHp: G.enemy.maxHp, name: G.enemy.name, mass: G.enemy.mass, element: G.enemy.element } : null,
    rocks: G.rocks.map((r) => ({ name: r.name, mass: r.mass, x: r.mesh.position.x, y: r.mesh.position.y, z: r.mesh.position.z, held: r.held })),
    minions: G.minions.map((m) => ({ name: m.name, hp: m.hp, mass: m.mass, x: m.mesh.position.x, z: m.mesh.position.z })),
    lockOn: G.lockOn, lockKind: G.lockTarget ? G.lockTarget.kind : null,
    active: Object.keys(G.active),
    skills: skills.map((s) => ({ id: s.id, name: s.name, key: s.key, touch: s.touch, cooldown: pieceCooldown(s), pieces: s.pieces.length })),
    settingsMaxStamina: settings.maxStamina, settingsRegen: settings.regen,
    projectiles: G.projectiles.length, zones: G.zones.length, decoys: G.decoys.length,
    skillsCount: skills.length
  })
};
init();
