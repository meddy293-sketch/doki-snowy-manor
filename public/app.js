import { SFX } from "./sound.js";
import { iconSvg } from "./icons.js";

const canvas = document.getElementById("isoCanvas");
const ctx = canvas.getContext("2d");
const $ = (id) => document.getElementById(id);

// ==================== 三翼连通手绘庄园世界定义 ====================
const WORLD_W = 2912;
const WORLD_H = 1040;

const WING_ZONES = {
  study: { id: "study", name: "书房", x: 80, y: 80, w: 880, h: 880, cx: 520, cy: 565 },
  foyer: { id: "foyer", name: "门厅", x: 1016, y: 80, w: 880, h: 880, cx: 1456, cy: 590 },
  dining: { id: "dining", name: "餐厅", x: 1952, y: 80, w: 880, h: 880, cx: 2392, cy: 610 }
};

const CORRIDORS = [
  { x: 944, y: 495, w: 84, h: 185 },
  { x: 1880, y: 515, w: 84, h: 185 }
];

// 6 处可摸索家具（产出视觉物证图标或动作潜行道具，0长文弹窗！）
const WORLD_PROPS = {
  locked_drawer: { id: "locked_drawer", roomId: "study", name: "红木书桌", wx: 370, wy: 476, guarded: true },
  will_draft: { id: "will_draft", roomId: "study", name: "废稿纸篓", wx: 696, wy: 793, guarded: false },
  duty_book: { id: "duty_book", roomId: "foyer", name: "值班簿", wx: 1254, wy: 432, guarded: false },
  candlestick: { id: "candlestick", roomId: "foyer", name: "银烛台", wx: 1667, wy: 432, guarded: true },
  red_wine: { id: "red_wine", roomId: "dining", name: "醒酒器", wx: 2392, wy: 474, guarded: true },
  guest_menu: { id: "guest_menu", roomId: "dining", name: "座位卡", wx: 2577, wy: 740, guarded: false }
};

// 三厅战术藏身掩体（一键闪身躲追捕 / 蹲点伏击抓内鬼！）
const HIDE_SPOTS = {
  study_screen: { id: "study_screen", roomId: "study", name: "雕花屏风", wx: 220, wy: 725 },
  foyer_closet: { id: "foyer_closet", roomId: "foyer", name: "挂衣暗柜", wx: 1755, wy: 735 },
  dining_drape: { id: "dining_drape", roomId: "dining", name: "落地窗帷", wx: 2685, wy: 445 }
};

// 6 大视觉特征（每项恰好属于 2 人，任意 2 项唯一锁定真凶！）
const VISUAL_TRAITS = {
  watch: { id: "watch", icon: "⌚", label: "金怀表" },
  cigar: { id: "cigar", icon: "🚬", label: "雪茄灰" },
  key: { id: "key", icon: "🔑", label: "酒窖钥" },
  rose: { id: "rose", icon: "🌹", label: "玫瑰香" },
  glove: { id: "glove", icon: "🧤", label: "黑手套" },
  syringe: { id: "syringe", icon: "💉", label: "镇静针" }
};

const CHARACTERS = {
  player: {
    id: "player",
    name: "法宁",
    portrait: "/assets/web/portrait_faning.jpg",
    sprite: "/assets/web/sprite_faning.png"
  },
  butler: {
    id: "butler",
    name: "管家",
    traits: ["watch", "cigar", "key"],
    portrait: "/assets/web/portrait_butler.jpg",
    sprite: "/assets/web/sprite_butler.png",
    homeRoom: "foyer",
    wx: 1555,
    wy: 470
  },
  miss_irene: {
    id: "miss_irene",
    name: "大小姐",
    traits: ["watch", "rose", "glove"],
    portrait: "/assets/web/portrait_irene.jpg",
    sprite: "/assets/web/sprite_irene.png",
    homeRoom: "dining",
    wx: 2285,
    wy: 565
  },
  dr_zhou: {
    id: "dr_zhou",
    name: "周医生",
    traits: ["syringe", "cigar", "glove"],
    portrait: "/assets/web/portrait_zhou.jpg",
    sprite: "/assets/web/sprite_zhou.png",
    homeRoom: "study",
    wx: 515,
    wy: 545
  },
  clara: {
    id: "clara",
    name: "克拉拉",
    traits: ["syringe", "rose", "key"],
    portrait: "/assets/web/portrait_clara.jpg",
    sprite: "/assets/web/sprite_clara.png",
    homeRoom: "foyer",
    wx: 1315,
    wy: 685
  }
};

const SUSPECT_ORDER = ["butler", "miss_irene", "dr_zhou", "clara"];

// ==================== 美术预加载与手绘庄园烘焙 ====================
const portraitImages = new Map();
const spriteImages = new Map();
const wingMapImages = new Map();
let manorBakeCanvas = null;

function preloadVisualAssets() {
  for (const c of Object.values(CHARACTERS)) {
    const p = new Image();
    p.src = c.portrait;
    portraitImages.set(c.id, p);

    const s = new Image();
    s.src = c.sprite;
    spriteImages.set(c.id, s);
  }
  for (const [id, url] of [
    ["study", "/assets/web/topdown_study.jpg"],
    ["foyer", "/assets/web/topdown_foyer.jpg"],
    ["dining", "/assets/web/topdown_dining.jpg"]
  ]) {
    const wm = new Image();
    wm.onload = () => buildManorArchitecturalCanvas();
    wm.src = url;
    wingMapImages.set(id, wm);
  }
}

function buildManorArchitecturalCanvas() {
  const scale = 1.25;
  const off = document.createElement("canvas");
  off.width = Math.round(WORLD_W * scale);
  off.height = Math.round(WORLD_H * scale);
  const g = off.getContext("2d");
  g.scale(scale, scale);
  g.imageSmoothingEnabled = true;
  g.imageSmoothingQuality = "high";

  g.fillStyle = "#191411";
  g.fillRect(0, 0, WORLD_W, WORLD_H);

  for (const zone of Object.values(WING_ZONES)) {
    const img = wingMapImages.get(zone.id);
    if (img && img.complete && img.naturalWidth > 0) {
      g.drawImage(img, zone.x, zone.y, zone.w, zone.h);
    } else {
      g.fillStyle = "#3a2b20";
      g.fillRect(zone.x, zone.y, zone.w, zone.h);
    }
  }

  const drawArchDivider = (gapX, gapW, archY, archH) => {
    g.fillStyle = "#1f1814";
    g.fillRect(gapX, 80, gapW, archY - 80);
    g.fillRect(gapX, archY + archH, gapW, 960 - (archY + archH));
    g.strokeStyle = "rgba(155, 130, 98, 0.35)";
    g.lineWidth = 2;
    g.strokeRect(gapX + 4, 82, gapW - 8, archY - 86);
    g.strokeRect(gapX + 4, archY + archH + 4, gapW - 8, 954 - (archY + archH));

    const passGrad = g.createLinearGradient(gapX - 18, 0, gapX + gapW + 18, 0);
    passGrad.addColorStop(0, "rgba(28, 20, 15, 0.65)");
    passGrad.addColorStop(0.5, "#4c3828");
    passGrad.addColorStop(1, "rgba(28, 20, 15, 0.65)");
    g.fillStyle = passGrad;
    g.fillRect(gapX - 14, archY, gapW + 28, archH);

    g.fillStyle = "#6e3228";
    g.fillRect(gapX - 16, archY + 26, gapW + 32, archH - 52);
    g.strokeStyle = "#c7aa7c";
    g.lineWidth = 2;
    g.strokeRect(gapX - 12, archY + 32, gapW + 24, archH - 64);
  };

  drawArchDivider(960, 56, 505, 165);
  drawArchDivider(1896, 56, 525, 165);

  manorBakeCanvas = off;
}

// ==================== 几何与寻路辅助 ====================
function clamp(v, min, max) {
  return Math.max(min, Math.min(max, v));
}

function normalizeAngle(a) {
  let r = a;
  while (r > Math.PI) r -= Math.PI * 2;
  while (r < -Math.PI) r += Math.PI * 2;
  return r;
}

function detectRoomAt(wx) {
  if (wx < 988) return "study";
  if (wx > 1924) return "dining";
  return "foyer";
}

function isWalkable(wx, wy) {
  const padX = 52;
  const padTop = 215;
  const padBot = 36;
  for (const z of Object.values(WING_ZONES)) {
    if (wx >= z.x + padX && wx <= z.x + z.w - padX && wy >= z.y + padTop && wy <= z.y + z.h - padBot) {
      return true;
    }
  }
  for (const c of CORRIDORS) {
    if (wx >= c.x - 56 && wx <= c.x + c.w + 56 && wy >= c.y + 18 && wy <= c.y + c.h - 16) {
      return true;
    }
  }
  return false;
}

function buildWaypoints(fromX, fromY, toX, toY) {
  const rA = detectRoomAt(fromX);
  const rB = detectRoomAt(toX);
  if (rA === rB) return [{ x: toX, y: toY }];

  const westY = 588;
  const eastY = 608;
  const pts = [];
  if (rA === "study" && rB === "foyer") pts.push({ x: 890, y: westY }, { x: 1090, y: westY });
  else if (rA === "foyer" && rB === "study") pts.push({ x: 1090, y: westY }, { x: 890, y: westY });
  else if (rA === "foyer" && rB === "dining") pts.push({ x: 1825, y: eastY }, { x: 2025, y: eastY });
  else if (rA === "dining" && rB === "foyer") pts.push({ x: 2025, y: eastY }, { x: 1825, y: eastY });
  else if (rA === "study" && rB === "dining") {
    pts.push({ x: 890, y: westY }, { x: 1090, y: westY }, { x: 1825, y: eastY }, { x: 2025, y: eastY });
  } else if (rA === "dining" && rB === "study") {
    pts.push({ x: 2025, y: eastY }, { x: 1825, y: eastY }, { x: 1090, y: westY }, { x: 890, y: westY });
  }
  pts.push({ x: toX, y: toY });
  return pts;
}

// ==================== 全局核心状态 ====================
const state = {
  phase: "splash", // splash | comic_intro | playing | ending
  mode: "solo", // solo | pvp
  myRole: "detective", // detective | killer

  caseId: "",
  killerId: "miss_irene",
  confession: "",
  propDrops: {},
  sabotageOrder: [],

  timeLeft: 165,
  hearts: 2, // 神探飞扑容错次数
  trapCharges: 2, // 内鬼埋夹子次数
  traps: {}, // propId -> true

  foundTraits: new Set(), // 神探已找到的真凶视觉图标 ID
  heldGadget: null, // { gadgetId, icon, label }
  smokeUntil: 0, // 迷雾隐身截止时间
  pinnedUntil: 0, // 踩中捕兽夹定身截止时间

  propStates: {}, // intact | searched | burned
  burnedCount: 0,

  // 正在进行的动作读条（搜查 1.3s 或 内鬼毁证 2.1s）
  channel: null, // { kind: 'search'|'burn', propId, startMs, durationMs }

  // 狡猾 AI 内鬼（当玩家单人演神探时）
  aiSabotage: {
    activePropId: null,
    startedAt: 0,
    durationMs: 6500,
    nextAttemptAt: 0,
    nextTrapAt: 0
  },

  // 敏锐 AI 神探法宁（当玩家单人演伪装内鬼时！）
  aiDetective: {
    active: false,
    wx: 1456,
    wy: 650,
    facing: 1,
    animPhase: 0,
    waypoints: [],
    foundClues: 0,
    nextDecisionAt: 0,
    stunnedUntil: 0,
    bubble: "",
    bubbleUntil: 0
  },

  // 内鬼玩家的【伪装AI步态】开关（开启后自动像真 AI 一样巡逻晃悠骗过神探！）
  disguiseAutopilot: false,

  cam: { x: 1456, y: 520 },
  player: {
    wx: 1456,
    wy: 635,
    waypoints: [],
    facing: 1,
    lookAngle: 0,
    animPhase: 0,
    sprinting: false,
    hidingSpotId: null,
    pendingTarget: null,
    bubble: "",
    bubbleUntil: 0
  },

  npcs: {},
  soundWaves: [], // [{ x, y, maxR, born, alert }]
  floatingLoots: [], // [{ x, y, text, born }]

  joyVec: { dx: 0, dy: 0, mag: 0 },
  tapRipple: null,

  llmApiKey: localStorage.getItem("doki_gemini_key") || "",

  pvp: {
    active: false,
    roomCode: "8888",
    playerId: `u_${Math.random().toString(36).slice(2, 8)}`,
    isHost: false,
    onlineCount: 1,
    remoteDetectives: [],
    seenEventIds: new Set(),
    syncTimer: null,
    pendingActions: []
  }
};

let timerHandle = null;
let aiTickHandle = null;
let cutInTimer = null;
let lastSprintWaveAt = 0;
let stepTick = 0;

function setBubble(ent, text, ms = 2500) {
  if (!ent || !text) return;
  ent.bubble = text;
  ent.bubbleUntil = Date.now() + ms;
}

function showFloatToast(msg, kind = "pos") {
  const layer = $("floatLayer");
  if (!layer) return;
  const el = document.createElement("div");
  el.className = `float-toast ${kind}`;
  el.textContent = msg;
  layer.appendChild(el);
  setTimeout(() => el.remove(), 2300);
}

function triggerScreenShake() {
  const frame = $("phoneFrame");
  if (!frame) return;
  frame.classList.remove("shake");
  void frame.offsetWidth;
  frame.classList.add("shake");
}

// 漫画分镜横切高光条（Persona 5 / 弹丸式 1.4s 演出，绝不打断摇杆走位！）
function showComicCutIn(portraitUrl, kicker, headline) {
  const box = $("comicCutIn");
  if (!box) return;
  $("cutInImg").src = portraitUrl || CHARACTERS.player.portrait;
  $("cutInKicker").textContent = kicker;
  $("cutInLine").textContent = headline;
  box.classList.remove("hidden");
  box.style.animation = "none";
  void box.offsetWidth;
  box.style.animation = "";
  clearTimeout(cutInTimer);
  cutInTimer = setTimeout(() => box.classList.add("hidden"), 1450);
}

function emitSoundWave(x, y, maxR = 235, isAlert = false, attractGuards = true) {
  const now = Date.now();
  state.soundWaves.push({ x, y, maxR, born: now, isAlert });
  if (!attractGuards) return;

  const waveRoom = detectRoomAt(x);
  for (const npc of Object.values(state.npcs)) {
    // 若玩家正扮演该内鬼角色，不被声波强制拉走
    if (state.myRole === "killer" && npc.id === state.killerId) continue;
    if (npc.isHumanControlled) continue;
    if (npc.stunnedUntil > now || npc.chasingUntil > now) continue;

    const d = Math.hypot(npc.wx - x, npc.wy - y);
    if (d <= maxR && detectRoomAt(npc.wx) === waveRoom) {
      npc.lookAngle = Math.atan2(y - npc.wy, x - npc.wx);
      npc.waypoints = [{ x: clamp(x + (Math.random() - 0.5) * 40, 140, 2760), y: clamp(y, 300, 900) }];
      setBubble(npc, "? 什么响动", 1700);
    }
  }
}

// ==================== 4嫌犯初始化与开局流程 ====================

function initSuspectNpcs() {
  state.npcs = {};
  for (const id of SUSPECT_ORDER) {
    const cfg = CHARACTERS[id];
    state.npcs[id] = {
      ...cfg,
      wx: cfg.wx,
      wy: cfg.wy,
      waypoints: [],
      facing: cfg.wx > 1456 ? -1 : 1,
      lookAngle: cfg.wx > 1456 ? Math.PI : 0,
      animPhase: Math.random() * Math.PI * 2,
      chasingUntil: 0,
      luredUntil: 0,
      stunnedUntil: 0,
      sweatingUntil: 0, // 被嘴炮诈中心虚特征时冒冷汗发抖！
      sabotagingPropId: null,
      isHumanControlled: false,
      bubble: "",
      bubbleUntil: 0
    };
  }
}

function applyCasePayload(caseData) {
  state.caseId = caseData.caseId;
  state.killerId = caseData.killerId || "miss_irene";
  state.confession = caseData.confession || "";
  state.propDrops = caseData.propDrops || {};
  state.sabotageOrder = caseData.sabotageOrder || ["candlestick", "red_wine", "locked_drawer"];
}

async function startSoloMatch(role = "detective", skipComic = false) {
  SFX.init();
  SFX.playTap();
  SFX.startBgm();
  stopPvpSync();

  state.mode = "solo";
  state.myRole = role;
  resetMatchRuntime();

  try {
    const res = await fetch("/api/case/new", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ excludeKillerId: state.caseId ? state.killerId : null })
    });
    const data = await res.json();
    applyCasePayload(data);
  } catch {
    // local fallback
  }

  setupRolePositions();
  $("splashOverlay").classList.add("hidden");
  $("pvpLivePill").classList.add("hidden");

  if (skipComic) {
    enterPlayingPhase();
  } else {
    openComicIntro();
  }
}

function resetMatchRuntime() {
  state.timeLeft = 165;
  state.hearts = 2;
  state.trapCharges = 2;
  state.traps = {};
  state.foundTraits.clear();
  state.heldGadget = null;
  state.smokeUntil = 0;
  state.pinnedUntil = 0;
  state.burnedCount = 0;
  state.channel = null;
  state.disguiseAutopilot = false;
  state.soundWaves = [];
  state.floatingLoots = [];
  state.propStates = {};
  for (const pid of Object.keys(WORLD_PROPS)) state.propStates[pid] = "intact";

  const now = Date.now();
  state.aiSabotage = {
    activePropId: null,
    startedAt: 0,
    durationMs: 6500,
    nextAttemptAt: now + 16000,
    nextTrapAt: now + 10000
  };

  initSuspectNpcs();
}

function setupRolePositions() {
  if (state.myRole === "killer") {
    const meNpc = state.npcs[state.killerId];
    state.player.wx = meNpc ? meNpc.wx : 1550;
    state.player.wy = meNpc ? meNpc.wy : 480;
    state.aiDetective = {
      active: state.mode === "solo",
      wx: 1456,
      wy: 675,
      facing: 1,
      animPhase: 0,
      waypoints: [],
      foundClues: 0,
      nextDecisionAt: Date.now() + 2500,
      stunnedUntil: 0,
      bubble: "",
      bubbleUntil: 0
    };
  } else {
    state.player.wx = 1456;
    state.player.wy = 640;
    state.aiDetective.active = false;
  }
  state.player.hidingSpotId = null;
  state.player.waypoints = [];
  state.player.pendingTarget = null;
  state.cam.x = state.player.wx;
  state.cam.y = clamp(state.player.wy - 20, 420, 620);
  renderSuspectMatrix();
  renderShoutQuickChips();
  updateHud();
}

function openComicIntro() {
  state.phase = "comic_intro";
  hideAllModals();
  if (state.myRole === "killer") {
    const kChar = CHARACTERS[state.killerId];
    const icons = kChar.traits.map((t) => VISUAL_TRAITS[t].icon).join("");
    $("comicRoleKicker").textContent = `本局身份 · 你是内鬼【${kChar.name} ${icons}】`;
    $("comicCaptionsGrid").innerHTML = `
      <div><strong>① 混入AI宾客</strong><span>开【伪装漫步】骗过神探</span></div>
      <div><strong>② 埋夹阴神探</strong><span>在未搜家具装暗夹定住他</span></div>
      <div><strong>③ 偷毁3处证</strong><span>毁满3处或诱他扑错即胜</span></div>
    `;
  } else {
    $("comicRoleKicker").textContent = "本局身份 · 潜行神探法宁";
    $("comicCaptionsGrid").innerHTML = `
      <div><strong>① 轻推猫步潜行</strong><span>重推疾跑发声可勾引守卫</span></div>
      <div><strong>② 摸2枚物证图</strong><span>顶部自动排除锁定真凶</span></div>
      <div><strong>③ 躲屏风+飞扑</strong><span>贴近真凶一击飞扑绝杀</span></div>
    `;
  }
  $("comicIntroModal").classList.remove("hidden");
}

function enterPlayingPhase() {
  hideAllModals();
  state.phase = "playing";
  const now = Date.now();
  state.aiSabotage.nextAttemptAt = now + 15000;
  updateHud();

  if (state.myRole === "killer") {
    const kChar = CHARACTERS[state.killerId];
    showComicCutIn(kChar.portrait, "伪装潜伏开始", `你已化身【${kChar.name}】· 毁掉3处铁证！`);
  } else {
    showComicCutIn(CHARACTERS.player.portrait, "雪夜猎凶开始", "搜2枚物证锁真凶 · 飞扑一击必杀！");
  }

  clearInterval(timerHandle);
  timerHandle = setInterval(() => {
    if (state.phase !== "playing") return;
    state.timeLeft -= 1;
    updateHud();
    if (state.timeLeft <= 0) {
      clearInterval(timerHandle);
      finishMatch("killer", `时限耗尽！真凶【${CHARACTERS[state.killerId]?.name}】趁风雪夜全身而退！`);
    }
  }, 1000);
}

function hideAllModals() {
  for (const id of [
    "comicIntroModal",
    "pvpLobbyModal",
    "endingModal",
    "llmConfigModal",
    "minimapPopover",
    "shoutDrawer"
  ]) {
    $(id)?.classList.add("hidden");
  }
}

// ==================== 顶部零阅读 4 嫌犯视觉排除矩阵 ====================

function getMatchingSuspectIds() {
  if (state.foundTraits.size === 0) return [...SUSPECT_ORDER];
  return SUSPECT_ORDER.filter((sid) => {
    const sTraits = CHARACTERS[sid].traits;
    for (const ft of state.foundTraits) {
      if (!sTraits.includes(ft)) return false;
    }
    return true;
  });
}

function renderSuspectMatrix() {
  const strip = $("suspectMatrixStrip");
  if (!strip) return;
  const candidates = getMatchingSuspectIds();
  const lockedId = state.foundTraits.size >= 2 && candidates.length === 1 ? candidates[0] : null;

  strip.innerHTML = SUSPECT_ORDER.map((sid) => {
    const c = CHARACTERS[sid];
    const isElim = state.myRole === "detective" && !candidates.includes(sid);
    const isLocked =
      (state.myRole === "detective" && lockedId === sid) || (state.myRole === "killer" && state.killerId === sid);

    const traitSpans = c.traits
      .map((tid) => {
        const vt = VISUAL_TRAITS[tid];
        const matched = state.foundTraits.has(tid) || (state.myRole === "killer" && state.killerId === sid);
        return `<span class="t-icon${matched ? " matched" : ""}" title="${vt.label}">${vt.icon}</span>`;
      })
      .join("");

    return `
      <div class="s-chip${isElim ? " eliminated" : ""}${isLocked ? " locked" : ""}">
        <div class="s-chip-top">
          <img src="${c.portrait}" alt="${c.name}" />
          <span class="s-chip-name">${c.name}${state.myRole === "killer" && state.killerId === sid ? "(我)" : ""}</span>
        </div>
        <div class="s-chip-traits">${traitSpans}</div>
      </div>
    `;
  }).join("");
}

// ==================== AI 巡逻、狡猾内鬼 AI & 单人演内鬼时的神探法宁 AI ====================

function isInsideVisionCone(guard, px, py) {
  const now = Date.now();
  if (guard.stunnedUntil > now || guard.sabotagingPropId) return false;
  if (detectRoomAt(guard.wx) !== detectRoomAt(px)) return false;
  const dx = px - guard.wx;
  const dy = py - guard.wy;
  const dist = Math.hypot(dx, dy);
  if (dist < 68) return true;
  if (dist > 240) return false;
  const ang = Math.atan2(dy, dx);
  return Math.abs(normalizeAngle(ang - guard.lookAngle)) <= 0.58;
}

function startAiLoop() {
  clearInterval(aiTickHandle);
  aiTickHandle = setInterval(() => {
    if (state.phase !== "playing") return;
    if (state.pvp.active && !state.pvp.isHost) return; // PvP 非房主直接消费房主同步的权威 NPC 坐标
    const now = Date.now();

    // A. 单人演神探时：高智商狡猾内鬼 AI（会先埋夹子、看周围没人再偷烧物证！）
    if (state.mode === "solo" && state.myRole === "detective") {
      const killer = state.npcs[state.killerId];
      if (killer && killer.stunnedUntil < now && killer.chasingUntil < now) {
        // 定期偷偷给完好家具装一个暗夹阴玩家！
        if (now >= state.aiSabotage.nextTrapAt && Object.keys(state.traps).length < 2) {
          const intactHere = Object.values(WORLD_PROPS).find(
            (p) => p.roomId === detectRoomAt(killer.wx) && state.propStates[p.id] === "intact" && !state.traps[p.id]
          );
          if (intactHere && Math.hypot(state.player.wx - killer.wx, state.player.wy - killer.wy) > 220) {
            state.traps[intactHere.id] = true;
            state.aiSabotage.nextTrapAt = now + 26000;
          }
        }

        if (!state.aiSabotage.activePropId && now >= state.aiSabotage.nextAttemptAt) {
          const targetPid =
            state.sabotageOrder.find((id) => state.propStates[id] === "intact") ||
            Object.keys(WORLD_PROPS).find((id) => state.propStates[id] === "intact");

          if (targetPid) {
            const prop = WORLD_PROPS[targetPid];
            const dProp = Math.hypot(killer.wx - prop.wx, killer.wy - prop.wy);
            if (dProp > 68) {
              if (killer.waypoints.length === 0) {
                killer.waypoints = buildWaypoints(killer.wx, killer.wy, prop.wx - 16, prop.wy + 24);
              }
            } else {
              const playerVisible =
                !state.player.hidingSpotId &&
                now > state.smokeUntil &&
                Math.hypot(state.player.wx - killer.wx, state.player.wy - killer.wy) < 155;
              if (playerVisible) {
                // 玩家正盯着，狡猾内鬼立刻装成正常散步！
                setBubble(killer, "今晚风雪真大…", 1800);
                state.aiSabotage.nextAttemptAt = now + 8000;
              } else {
                state.aiSabotage.activePropId = targetPid;
                state.aiSabotage.startedAt = now;
                killer.sabotagingPropId = targetPid;
                killer.waypoints = [];
                const rName = WING_ZONES[prop.roomId].name;
                showFloatToast(`🔥 警报：${rName}传来划火柴毁证的动静！`, "neg");
              }
            }
          }
        }
      }
    }

    // B. 单人演伪装内鬼时：驱动敏锐的 AI 少年神探【法宁】四处搜查并抓捕你！
    if (state.mode === "solo" && state.myRole === "killer" && state.aiDetective.active) {
      const det = state.aiDetective;
      if (det.stunnedUntil < now && det.waypoints.length === 0 && now >= det.nextDecisionAt) {
        if (det.foundClues >= 2) {
          // AI 法宁已集齐 2 枚物证锁定了你，朝你所在大厅追来！
          det.waypoints = buildWaypoints(det.wx, det.wy, state.player.wx, state.player.wy);
          setBubble(det, "物证齐了，别想跑！", 2200);
        } else {
          const intactList = Object.values(WORLD_PROPS).filter((p) => state.propStates[p.id] === "intact");
          if (intactList.length > 0) {
            const pick = intactList[Math.floor(Math.random() * intactList.length)];
            det.waypoints = buildWaypoints(det.wx, det.wy, pick.wx, pick.wy + 28);
          }
        }
      }
    }

    // C. 场上其余 AI 角色自然巡逻扫视
    for (const npc of Object.values(state.npcs)) {
      if (state.myRole === "killer" && npc.id === state.killerId) continue;
      if (npc.isHumanControlled) continue;
      if (npc.chasingUntil > now || npc.stunnedUntil > now || npc.sabotagingPropId) continue;
      if (npc.waypoints.length > 0) continue;

      const curRoom = detectRoomAt(npc.wx);
      if (Math.random() < 0.24) {
        const rooms = ["study", "foyer", "dining"];
        const nr = rooms[Math.floor(Math.random() * rooms.length)];
        const z = WING_ZONES[nr];
        npc.waypoints = buildWaypoints(npc.wx, npc.wy, z.cx + (Math.random() - 0.5) * 220, z.cy + 40);
      } else {
        const z = WING_ZONES[curRoom];
        npc.waypoints = [
          {
            x: z.x + 115 + Math.random() * (z.w - 230),
            y: z.y + 255 + Math.random() * (z.h - 330)
          }
        ];
      }
    }
  }, 2100);
}

// ==================== 每帧动作物理循环 ====================

function tickWorldFrame() {
  if (state.phase !== "playing") return;
  const now = Date.now();
  const isPinned = now < state.pinnedUntil;

  // 1. 玩家移动（猫步 vs 疾跑声波圈 / 内鬼伪装AI自动漫步）
  let moved = false;
  if (!isPinned && !state.player.hidingSpotId) {
    if (state.joyVec.mag > 0.08) {
      // 玩家手动推摇杆时自动解除内鬼伪装托管
      if (state.disguiseAutopilot) state.disguiseAutopilot = false;
      state.player.waypoints = [];
      state.player.pendingTarget = null;

      const sprinting = state.joyVec.mag >= 0.68;
      state.player.sprinting = sprinting;
      const speed = sprinting ? 5.35 : 3.15;

      const nx = state.player.wx + state.joyVec.dx * speed;
      const ny = state.player.wy + state.joyVec.dy * speed;
      if (isWalkable(nx, ny)) {
        state.player.wx = nx;
        state.player.wy = ny;
        moved = true;
      } else if (isWalkable(nx, state.player.wy)) {
        state.player.wx = nx;
        moved = true;
      } else if (isWalkable(state.player.wx, ny)) {
        state.player.wy = ny;
        moved = true;
      }
      state.player.lookAngle = Math.atan2(state.joyVec.dy, state.joyVec.dx);
      if (Math.abs(state.joyVec.dx) > 0.1) state.player.facing = state.joyVec.dx < 0 ? -1 : 1;

      // 疾跑时脚下扩散声波圆环（可故意勾引守卫回头！）
      if (moved && sprinting && now - lastSprintWaveAt > 360) {
        lastSprintWaveAt = now;
        emitSoundWave(state.player.wx, state.player.wy, 225, false, state.myRole === "detective");
      }
    } else if (state.myRole === "killer" && state.disguiseAutopilot) {
      // 内鬼开启【伪装AI步态】：完全以 1.95px/帧 的 AI 速度与环顾节奏自然巡走！
      state.player.sprinting = false;
      if (state.player.waypoints.length === 0) {
        const z = WING_ZONES[detectRoomAt(state.player.wx)];
        state.player.waypoints = [
          { x: z.x + 125 + Math.random() * (z.w - 250), y: z.y + 260 + Math.random() * (z.h - 330) }
        ];
      }
      moved = stepAlongWaypoints(state.player, 1.95);
    } else if (state.player.waypoints.length > 0) {
      state.player.sprinting = false;
      moved = stepAlongWaypoints(state.player, 4.35, () => {
        if (state.player.pendingTarget) {
          const pt = state.player.pendingTarget;
          state.player.pendingTarget = null;
          executeContextAction(pt);
        }
      });
    } else {
      state.player.sprinting = false;
      if (state.myRole === "killer") {
        state.player.lookAngle += Math.sin(now / 1100) * 0.012;
      }
    }
  }

  if (moved) {
    state.player.animPhase += state.player.sprinting ? 0.34 : 0.2;
    stepTick += 1;
    if (stepTick % (state.player.sprinting ? 10 : 18) === 0) SFX.playStep();
    if (state.channel) {
      const cp = WORLD_PROPS[state.channel.propId];
      if (cp && Math.hypot(state.player.wx - cp.wx, state.player.wy - cp.wy) > 108) {
        state.channel = null;
      }
    }
  }

  // 若玩家演内鬼，把玩家坐标同步到对应嫌犯精灵上
  if (state.myRole === "killer" && state.npcs[state.killerId]) {
    const meNpc = state.npcs[state.killerId];
    meNpc.wx = state.player.wx;
    meNpc.wy = state.player.wy;
    meNpc.facing = state.player.facing;
    meNpc.lookAngle = state.player.lookAngle;
    meNpc.animPhase = state.player.animPhase;
    meNpc.sabotagingPropId = state.channel?.kind === "burn" ? state.channel.propId : null;
  }

  // 2. 动作读条结算（神探 1.3s 摸物证 / 内鬼 2.1s 烧物证）
  if (state.channel) {
    const prop = WORLD_PROPS[state.channel.propId];
    if (state.channel.kind === "search" && prop?.guarded && now > state.smokeUntil) {
      const watcher = findGuardSeeingDetective();
      if (watcher) {
        state.channel = null;
        triggerGuardChaseDetective(watcher, `乱翻${prop.name}`);
      }
    }
    if (state.channel && now - state.channel.startMs >= state.channel.durationMs) {
      const done = state.channel;
      state.channel = null;
      if (done.kind === "search") completeDetectiveSearch(done.propId);
      else if (done.kind === "burn") completeKillerBurn(done.propId);
    }
  }

  // 3. 单人狡猾 AI 内鬼烧证结算
  if (state.mode === "solo" && state.myRole === "detective" && state.aiSabotage.activePropId) {
    const killer = state.npcs[state.killerId];
    const prop = WORLD_PROPS[state.aiSabotage.activePropId];
    if (now - state.aiSabotage.startedAt >= state.aiSabotage.durationMs) {
      state.propStates[prop.id] = "burned";
      state.burnedCount += 1;
      killer.sabotagingPropId = null;
      state.aiSabotage.activePropId = null;
      state.aiSabotage.nextAttemptAt = now + 18000;
      SFX.playAlert();
      triggerScreenShake();
      showComicCutIn(killer.portrait, "证据化为灰烬", `${WING_ZONES[prop.roomId].name}【${prop.name}】已被烧毁 (${state.burnedCount}/3)！`);
      if (state.burnedCount >= 3) {
        finishMatch("killer", `三处物证全部被真凶【${killer.name}】烧光，死无对证！`);
        return;
      }
    }
  }

  // 4. 单人演内鬼时：AI 少年神探法宁的移动、搜证与抓捕判定！
  if (state.mode === "solo" && state.myRole === "killer" && state.aiDetective.active) {
    tickAiDetective(now);
  }

  // 5. 更新场上 NPC 巡逻与追捕神探
  if (!state.pvp.active || state.pvp.isHost) {
    for (const npc of Object.values(state.npcs)) {
      if (state.myRole === "killer" && npc.id === state.killerId) continue;
      if (npc.isHumanControlled) continue;
      if (npc.stunnedUntil > now || npc.sabotagingPropId) {
        npc.animPhase += 0.18;
        continue;
      }

      if (npc.chasingUntil > now && state.myRole === "detective") {
        // 若神探躲进了屏风衣柜、开了迷雾或跑去了隔壁厅，立即甩掉追兵！
        if (
          state.player.hidingSpotId ||
          now < state.smokeUntil ||
          detectRoomAt(npc.wx) !== detectRoomAt(state.player.wx)
        ) {
          npc.chasingUntil = 0;
          setBubble(npc, "? 人躲哪去了", 2000);
        } else {
          const dx = state.player.wx - npc.wx;
          const dy = state.player.wy - npc.wy;
          const dist = Math.hypot(dx, dy);
          npc.lookAngle = Math.atan2(dy, dx);
          npc.facing = dx < 0 ? -1 : 1;
          if (dist < 52) {
            // 被守卫抓到：撞掉 8 秒时间 + 定身震退，刺激但不弹窗打断节奏！
            npc.chasingUntil = 0;
            state.timeLeft = Math.max(5, state.timeLeft - 10);
            state.pinnedUntil = now + 1300;
            SFX.playProbDown();
            triggerScreenShake();
            setBubble(npc, "少爷别乱翻！罚退门厅", 2400);
            showFloatToast(`被${npc.name}按住训斥！损失 10 秒（下次快拉摇杆冲刺或躲进屏风暗柜！）`, "neg");
            const z = WING_ZONES[detectRoomAt(npc.wx)];
            npc.waypoints = [{ x: z.cx, y: z.cy - 80 }];
            continue;
          }
          npc.wx += (dx / dist) * 4.15;
          npc.wy += (dy / dist) * 4.15;
          npc.animPhase += 0.28;
          continue;
        }
      }

      if (npc.waypoints.length > 0) {
        stepAlongWaypoints(npc, npc.luredUntil > now ? 3.3 : 1.95);
      } else {
        npc.lookAngle += Math.sin(now / 1100 + npc.wx) * 0.012;
        npc.facing = Math.cos(npc.lookAngle) < 0 ? -1 : 1;
      }
    }
  }

  updateHud();
}

function stepAlongWaypoints(entity, speed, onArrive) {
  if (!entity.waypoints || entity.waypoints.length === 0) return false;
  const wp = entity.waypoints[0];
  const dx = wp.x - entity.wx;
  const dy = wp.y - entity.wy;
  const dist = Math.hypot(dx, dy);
  if (dist <= speed) {
    entity.wx = wp.x;
    entity.wy = wp.y;
    entity.waypoints.shift();
    if (entity.waypoints.length === 0 && onArrive) onArrive();
    return true;
  }
  entity.wx += (dx / dist) * speed;
  entity.wy += (dy / dist) * speed;
  const ang = Math.atan2(dy, dx);
  entity.lookAngle = (entity.lookAngle ?? ang) + normalizeAngle(ang - (entity.lookAngle ?? ang)) * 0.18;
  if (Math.abs(dx) > 0.4) entity.facing = dx < 0 ? -1 : 1;
  entity.animPhase = (entity.animPhase || 0) + 0.16;
  return true;
}

function tickAiDetective(now) {
  const det = state.aiDetective;
  if (det.stunnedUntil > now) return;

  // 若亲眼撞见内鬼玩家正在烧证据（同一房间且 < 240px），直接冲过来飞扑抓捕！
  const sameRoom = detectRoomAt(det.wx) === detectRoomAt(state.player.wx);
  const distToKiller = Math.hypot(det.wx - state.player.wx, det.wy - state.player.wy);
  if (sameRoom && ((state.channel?.kind === "burn" && distToKiller < 260) || det.foundClues >= 2)) {
    const dx = state.player.wx - det.wx;
    const dy = state.player.wy - det.wy;
    det.facing = dx < 0 ? -1 : 1;
    det.wx += (dx / Math.max(1, distToKiller)) * 4.25;
    det.wy += (dy / Math.max(1, distToKiller)) * 4.25;
    det.animPhase += 0.26;
    if (distToKiller < 54) {
      finishMatch("detective", "神探法宁识破了你的伪装，一记飞扑将你当场按倒！");
      return;
    }
    return;
  }

  if (det.waypoints.length > 0) {
    stepAlongWaypoints(det, 3.6, () => {
      // 抵达家具旁尝试搜证
      for (const prop of Object.values(WORLD_PROPS)) {
        if (state.propStates[prop.id] === "intact" && Math.hypot(det.wx - prop.wx, det.wy - prop.wy) < 70) {
          if (state.traps[prop.id]) {
            delete state.traps[prop.id];
            det.stunnedUntil = now + 4000;
            SFX.playFanfare();
            setBubble(det, "啊！踩中暗夹了！", 3000);
            showComicCutIn(CHARACTERS.player.portrait, "诡计得逞", `神探法宁踩中了你在【${prop.name}】埋的暗夹！`);
          } else {
            state.propStates[prop.id] = "searched";
            const drop = state.propDrops[prop.id];
            if (drop?.kind === "clue") {
              det.foundClues += 1;
              setBubble(det, `找到物证 ${drop.icon}！(${det.foundClues}/2)`, 2600);
              showFloatToast(`⚠️ 神探法宁搜到了你的物证 ${drop.icon}${drop.label} (${det.foundClues}/2)！`, "neg");
            } else {
              setBubble(det, "这里没凶器…", 1600);
            }
          }
          det.nextDecisionAt = now + 2200;
          break;
        }
      }
    });
  }
}

// ==================== 核心动作结算：摸视觉图标、踩暗夹、躲衣柜、一击飞扑！ ====================

function findGuardSeeingDetective() {
  for (const npc of Object.values(state.npcs)) {
    if (isInsideVisionCone(npc, state.player.wx, state.player.wy)) return npc;
  }
  return null;
}

function triggerGuardChaseDetective(guard, reasonText) {
  const now = Date.now();
  guard.chasingUntil = now + 5000;
  guard.sabotagingPropId = null;
  if (state.aiSabotage.activePropId && guard.id === state.killerId) {
    state.aiSabotage.activePropId = null;
  }
  guard.waypoints = [];
  SFX.playAlert();
  triggerScreenShake();
  setBubble(guard, `站住！${reasonText}！`, 2600);
  showFloatToast(`${guard.name}发现你了！快拉满摇杆冲进屏风/暗柜或跑去隔壁！`, "neg");
}

function completeDetectiveSearch(propId) {
  const prop = WORLD_PROPS[propId];
  if (!prop || state.propStates[propId] !== "intact") return;

  // 检测是否踩中内鬼埋的捕兽暗夹！
  if (state.traps[propId]) {
    delete state.traps[propId];
    if (state.pvp.active) queuePvpAction({ type: "search_prop", propId });
    triggerTrapOnSelf(prop);
    return;
  }

  state.propStates[propId] = "searched";
  if (state.pvp.active) queuePvpAction({ type: "search_prop", propId });

  const drop = state.propDrops[propId] || { kind: "gadget", gadgetId: "decoy_bell", icon: "🔔", label: "诱敌铜铃" };
  SFX.playLoot();

  // 飘起大号视觉图标特效（0弹窗，行云流水！）
  state.floatingLoots.push({
    x: prop.wx,
    y: prop.wy - 30,
    text: `${drop.icon} ${drop.label}`,
    born: Date.now()
  });

  if (drop.kind === "clue") {
    state.foundTraits.add(drop.traitId);
    renderSuspectMatrix();
    const remain = getMatchingSuspectIds();
    if (remain.length === 1) {
      const targetChar = CHARACTERS[remain[0]];
      SFX.playFanfare();
      showComicCutIn(targetChar.portrait, "两项物证吻合", `真凶已锁定：【${targetChar.name}】· 快去飞扑抓捕！`);
    } else {
      showFloatToast(`获视觉铁证 ${drop.icon}${drop.label}！顶部已自动划掉 2 名无辜者！`, "loot");
    }
  } else {
    state.heldGadget = drop;
    showFloatToast(`摸到动作道具：${drop.icon}${drop.label}（点右下角副键释放）`, "pos");
  }
  updateHud();
}

function triggerTrapOnSelf(prop) {
  const now = Date.now();
  state.pinnedUntil = now + 2400;
  SFX.playAlert();
  triggerScreenShake();
  emitSoundWave(prop.wx, prop.wy, 360, true, true);
  showComicCutIn(CHARACTERS.player.portrait, "中计被夹住", `啪！踩中内鬼埋在【${prop.name}】的捕兽夹！`);
}

function completeKillerBurn(propId) {
  const prop = WORLD_PROPS[propId];
  if (!prop || state.propStates[propId] !== "intact") return;
  state.propStates[propId] = "burned";
  state.burnedCount += 1;
  SFX.playFanfare();
  triggerScreenShake();

  if (state.pvp.active) {
    queuePvpAction({ type: "burn_prop", propId });
  }

  const meChar = CHARACTERS[state.killerId];
  showComicCutIn(meChar.portrait, "毁灭罪证成功", `已烧毁【${prop.name}】物证 (${state.burnedCount}/3)！`);

  if (!state.pvp.active && state.burnedCount >= 3) {
    finishMatch("killer", `你神不知鬼不觉烧光了全部 3 处铁证，完美脱罪！`);
  }
  updateHud();
}

function performDetectiveTackle(targetNpcId) {
  const npc = state.npcs[targetNpcId];
  if (!npc || state.phase !== "playing") return;

  // 破柜飞扑冲刺位移！
  state.player.hidingSpotId = null;
  state.player.wx = npc.wx - (npc.wx > state.player.wx ? 24 : -24);
  state.player.wy = npc.wy + 6;
  SFX.playTap();
  triggerScreenShake();

  const isTrueKiller = targetNpcId === state.killerId;
  if (isTrueKiller) {
    if (state.pvp.active) {
      queuePvpAction({ type: "tackle", targetNpcId, outOfHearts: false });
    } else {
      finishMatch("detective", `你精准识破破绽，一记飞扑将真凶【${npc.name}】当场按倒人赃俱获！`);
    }
  } else {
    state.hearts = Math.max(0, state.hearts - 1);
    const outOfHearts = state.hearts <= 0;
    state.pinnedUntil = Date.now() + 1600;
    SFX.playProbDown();
    emitSoundWave(state.player.wx, state.player.wy, 320, true, true);
    setBubble(npc, "抓错人啦！我是无辜的！", 2800);

    if (state.pvp.active) {
      queuePvpAction({ type: "tackle", targetNpcId, outOfHearts });
    }

    if (outOfHearts && !state.pvp.active) {
      finishMatch(
        "killer",
        `连续两次扑错无辜宾客！真正的凶手【${CHARACTERS[state.killerId]?.name}】在人群中冷笑脱罪！`
      );
    } else if (!outOfHearts) {
      showComicCutIn(npc.portrait, "扑错无辜宾客", `【${npc.name}】不是凶手！剩余飞扑机会 ❤️×${state.hearts}`);
    }
  }
  updateHud();
}

function toggleWardrobeHide(spot) {
  SFX.playTap();
  if (state.player.hidingSpotId) {
    state.player.hidingSpotId = null;
    showFloatToast("闪身跃出掩体！", "pos");
  } else if (spot) {
    state.channel = null;
    state.player.waypoints = [];
    state.player.wx = spot.wx;
    state.player.wy = spot.wy + 10;
    state.player.hidingSpotId = spot.id;
    showFloatToast(`已隐入【${spot.name}】暗影，外侧视线已丢失你！`, "loot");
  }
  updateHud();
}

function useHeldGadget() {
  if (!state.heldGadget || state.phase !== "playing") return;
  const g = state.heldGadget;
  state.heldGadget = null;
  SFX.playLoot();

  if (g.gadgetId === "decoy_bell") {
    // 往远处滚出铜铃发出大范围 390px 声波把全厅守卫吸过去！
    const bx = clamp(state.player.wx + state.player.facing * 165, 140, 2760);
    const by = clamp(state.player.wy - 60, 310, 900);
    emitSoundWave(bx, by, 410, false, true);
    showFloatToast("🔔 掷出诱敌铜铃！附近守卫已被声响吸引过去！", "loot");
  } else if (g.gadgetId === "smoke_cloak") {
    state.smokeUntil = Date.now() + 5000;
    showFloatToast("💨 迷雾斗篷生效 5 秒：守卫视线无法锁定你！", "loot");
  }
  updateHud();
}

function plantKillerTrap(propId) {
  if (state.myRole !== "killer" || state.trapCharges <= 0 || !propId) return;
  if (state.traps[propId] || state.propStates[propId] !== "intact") return;
  state.trapCharges -= 1;
  state.traps[propId] = true;
  SFX.playLoot();
  if (state.pvp.active) queuePvpAction({ type: "plant_trap", propId });
  showFloatToast(`🪤 已在【${WORLD_PROPS[propId].name}】埋下捕兽暗夹！神探一摸就会被夹住报警！`, "loot");
  updateHud();
}

// ==================== Doki 场上实时嘴炮控场（不暂停对局，台词即控制技！） ====================

function renderShoutQuickChips() {
  const row = $("shoutQuickChips");
  if (!row) return;
  row.innerHTML = "";

  const presets =
    state.myRole === "killer"
      ? [
          "抓贼啊！少爷在偷东西！",
          "快去餐厅！酒柜着火了！",
          "谁戴着黑手套？出来对质！"
        ]
      : [
          "快去隔壁！那边着火冒烟了！",
          "黑手套露馅了！凶手在发抖！",
          "金怀表是谁掉在毒杯旁的？！",
          "镇静针管我都搜出来了！"
        ];

  for (const line of presets) {
    const b = document.createElement("button");
    b.type = "button";
    b.className = "chip";
    b.textContent = line;
    b.addEventListener("click", () => sendFieldShout(line));
    row.appendChild(b);
  }
}

async function sendFieldShout(rawLine) {
  const text = (rawLine ?? $("shoutInput").value).trim();
  if (!text || state.phase !== "playing") return;
  $("shoutInput").value = "";
  $("shoutDrawer").classList.add("hidden");
  SFX.playTap();

  const curRoom = detectRoomAt(state.player.wx);
  const speakerChar = state.myRole === "killer" ? CHARACTERS[state.killerId] : CHARACTERS.player;

  setBubble(state.myRole === "killer" ? state.npcs[state.killerId] : state.player, text, 3200);
  emitSoundWave(state.player.wx, state.player.wy, 290, false, false);

  try {
    const res = await fetch("/api/shout", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        apiKey: state.llmApiKey,
        caseId: state.caseId,
        role: state.myRole,
        speakerName: speakerChar.name,
        curRoom,
        text
      })
    });
    const data = await res.json();
    applyShoutEffectOnWorld(data, curRoom, speakerChar.portrait);
    if (state.pvp.active) {
      queuePvpAction({ type: "shout", shoutData: { ...data, curRoom } });
    }
  } catch {
    showFloatToast("喊话已传遍大厅！", "pos");
  }
}

function applyShoutEffectOnWorld(data, shoutRoom, portraitUrl) {
  const now = Date.now();
  if (data.cutInTag) {
    showComicCutIn(portraitUrl || CHARACTERS.player.portrait, "嘴炮控场生效", data.cutInTag);
  }

  if (data.effect === "expose_trait" && data.traitId) {
    // 场上凡是带有该特征的嫌犯（哪怕是正在伪装的真人内鬼！）都会心虚冒冷汗抖动 3.2 秒！
    for (const npc of Object.values(state.npcs)) {
      if (npc.traits?.includes(data.traitId)) {
        npc.sweatingUntil = now + 3400;
        setBubble(npc, "💦（心头一惊）", 2400);
      }
    }
  } else if (data.effect === "lure_room" && data.lureRoom && WING_ZONES[data.lureRoom]) {
    const dest = WING_ZONES[data.lureRoom];
    for (const npc of Object.values(state.npcs)) {
      if (state.myRole === "killer" && npc.id === state.killerId) continue;
      if (npc.isHumanControlled) continue;
      if (detectRoomAt(npc.wx) === shoutRoom) {
        npc.chasingUntil = 0;
        npc.luredUntil = now + 18000;
        npc.waypoints = buildWaypoints(npc.wx, npc.wy, dest.cx, dest.cy);
        setBubble(npc, `去${dest.name}看看！`, 2200);
      }
    }
  } else if (data.effect === "sic_guards_on_detective") {
    // 内鬼恶人先告状：把同房 AI 守卫引去追捕神探！
    for (const npc of Object.values(state.npcs)) {
      if (npc.id === state.killerId) continue;
      if (detectRoomAt(npc.wx) === shoutRoom) {
        if (state.myRole === "detective") {
          npc.chasingUntil = now + 5000;
          setBubble(npc, "哪来的毛贼！站住！", 2400);
        } else if (state.aiDetective.active) {
          state.aiDetective.stunnedUntil = now + 3200;
          setBubble(state.aiDetective, "糟了被守卫缠住！", 2400);
        }
      }
    }
  } else if (data.effect === "stun_nearby") {
    for (const npc of Object.values(state.npcs)) {
      if (state.myRole === "killer" && npc.id === state.killerId) continue;
      if (detectRoomAt(npc.wx) === shoutRoom) {
        npc.stunnedUntil = now + 2600;
        npc.chasingUntil = 0;
        setBubble(npc, "（愣住2.5秒）", 2200);
      }
    }
  }
}

// ==================== 右下角动态情境主副键计算 ====================

function computeNearestActionContext() {
  const px = state.player.wx;
  const py = state.player.wy;

  if (state.myRole === "killer") {
    // 内鬼主动作：靠近完好家具 = 毁证！
    let bestProp = null;
    let bestD = 104;
    for (const prop of Object.values(WORLD_PROPS)) {
      if (state.propStates[prop.id] !== "intact") continue;
      const d = Math.hypot(px - prop.wx, py - prop.wy);
      if (d < bestD) {
        bestD = d;
        bestProp = prop;
      }
    }
    if (bestProp) return { kind: "killer_burn", id: bestProp.id, name: bestProp.name, prop: bestProp };
    return null;
  }

  // 神探动作优先级：
  // 1. 若正躲在衣柜屏风里：周围有嫌犯靠近可【破柜飞扑】，否则【跃出掩体】
  if (state.player.hidingSpotId) {
    const ambushTarget = findClosestSuspect(px, py, 145);
    if (ambushTarget) {
      return { kind: "tackle", id: ambushTarget.id, name: ambushTarget.name, ambush: true };
    }
    return { kind: "unhide", id: state.player.hidingSpotId, name: "跃出掩体" };
  }

  // 2. 撞见正在烧毁证据的真凶（175px 内优先高亮绝杀飞扑！）
  for (const npc of Object.values(state.npcs)) {
    if (npc.sabotagingPropId && Math.hypot(px - npc.wx, py - npc.wy) <= 175) {
      return { kind: "tackle", id: npc.id, name: npc.name, redHanded: true };
    }
  }

  // 3. 靠近未搜查的家具（96px 内优先搜物证，避免路过嫌犯误飞扑！）
  const lockedCandidates = getMatchingSuspectIds();
  const lockedKillerId = state.foundTraits.size >= 2 && lockedCandidates.length === 1 ? lockedCandidates[0] : null;

  // 若已 100% 锁定唯一真凶且就在身边 125px 内，优先提示绝杀飞扑！
  if (lockedKillerId && state.npcs[lockedKillerId]) {
    const kn = state.npcs[lockedKillerId];
    if (Math.hypot(px - kn.wx, py - kn.wy) <= 128) {
      return { kind: "tackle", id: kn.id, name: kn.name, locked: true };
    }
  }

  let bestProp = null;
  let bestPropDist = 96;
  for (const prop of Object.values(WORLD_PROPS)) {
    if (state.propStates[prop.id] !== "intact") continue;
    const d = Math.hypot(px - prop.wx, py - prop.wy);
    if (d < bestPropDist) {
      bestPropDist = d;
      bestProp = prop;
    }
  }
  if (bestProp) return { kind: "search_prop", id: bestProp.id, name: bestProp.name, prop: bestProp };

  // 4. 靠近任意嫌犯（112px 内可飞扑抓捕！）
  const nearSuspect = findClosestSuspect(px, py, 112);
  if (nearSuspect) {
    return { kind: "tackle", id: nearSuspect.id, name: nearSuspect.name, locked: lockedKillerId === nearSuspect.id };
  }

  // 5. 靠近屏风/衣柜掩体（105px）
  const nearSpot = findClosestHideSpot(px, py, 105);
  if (nearSpot) {
    return { kind: "hide", id: nearSpot.id, name: nearSpot.name, spot: nearSpot };
  }

  return null;
}

function findClosestSuspect(px, py, maxD) {
  let best = null;
  let bd = maxD;
  for (const npc of Object.values(state.npcs)) {
    const d = Math.hypot(px - npc.wx, py - npc.wy);
    if (d < bd) {
      bd = d;
      best = npc;
    }
  }
  return best;
}

function findClosestHideSpot(px, py, maxD) {
  let best = null;
  let bd = maxD;
  for (const sp of Object.values(HIDE_SPOTS)) {
    const d = Math.hypot(px - sp.wx, py - sp.wy);
    if (d < bd) {
      bd = d;
      best = sp;
    }
  }
  return best;
}

function updateHud() {
  const curRoom = detectRoomAt(state.player.wx);
  $("roomTitle").textContent = WING_ZONES[curRoom]?.name || "门厅";

  const m = String(Math.floor(Math.max(0, state.timeLeft) / 60)).padStart(2, "0");
  const s = String(Math.max(0, state.timeLeft) % 60).padStart(2, "0");
  $("timerText").textContent = `${m}:${s}`;

  document.querySelectorAll("#burnInline .b-pip").forEach((pip, idx) => {
    pip.classList.toggle("burned", idx < state.burnedCount);
  });

  if (state.myRole === "killer") {
    $("roleBadgeInline").textContent = "🎭内鬼";
  } else {
    $("roleBadgeInline").textContent = "❤️".repeat(Math.max(0, state.hearts)) || "💔";
  }

  const pvpPill = $("pvpLivePill");
  if (state.pvp.active) {
    pvpPill.classList.remove("hidden");
    pvpPill.textContent = `#${state.pvp.roomCode}·${state.pvp.onlineCount}人`;
  } else {
    pvpPill.classList.add("hidden");
  }

  // 右下副按钮与道具按钮
  const subBtn = $("btnSubAction");
  const gadBtn = $("btnGadgetAction");

  if (state.myRole === "killer") {
    subBtn.classList.remove("hidden");
    subBtn.classList.toggle("active-disguise", state.disguiseAutopilot);
    subBtn.textContent = state.disguiseAutopilot ? "🎭 伪装漫步中" : "🎭 伪装AI步态";

    const nearCtx = computeNearestActionContext();
    if (nearCtx?.kind === "killer_burn" && state.trapCharges > 0 && !state.traps[nearCtx.id]) {
      gadBtn.classList.remove("hidden");
      gadBtn.textContent = `🪤 埋暗夹 (${state.trapCharges})`;
    } else {
      gadBtn.classList.add("hidden");
    }
  } else {
    subBtn.classList.remove("active-disguise");
    const nearSpot = findClosestHideSpot(state.player.wx, state.player.wy, 108);
    if (state.player.hidingSpotId) {
      subBtn.classList.remove("hidden");
      subBtn.textContent = "🚪 跃出掩体";
    } else if (nearSpot) {
      subBtn.classList.remove("hidden");
      subBtn.textContent = `🚪 躲进${nearSpot.name}`;
    } else {
      subBtn.classList.add("hidden");
    }

    if (state.heldGadget) {
      gadBtn.classList.remove("hidden");
      gadBtn.textContent = `${state.heldGadget.icon} 用${state.heldGadget.label}`;
    } else {
      gadBtn.classList.add("hidden");
    }
  }

  // 右下 88px 主大圆键
  const mainBtn = $("btnMainAction");
  const verbEl = $("mainActionVerb");
  const subEl = $("mainActionSub");
  mainBtn.classList.remove("instant-ready", "context-active");

  if (Date.now() < state.pinnedUntil) {
    verbEl.textContent = "被夹住";
    subEl.textContent = "挣脱中…";
    return;
  }

  if (state.channel) {
    mainBtn.classList.add("context-active");
    verbEl.textContent = state.channel.kind === "burn" ? "毁证中" : "摸索中";
    subEl.textContent = "保持别动…";
    return;
  }

  const ctxAct = computeNearestActionContext();
  if (!ctxAct) {
    if (state.myRole === "killer") {
      verbEl.textContent = state.player.sprinting ? "疾跑" : "潜伏";
      subEl.textContent = `再毁${3 - state.burnedCount}处即胜`;
    } else {
      verbEl.textContent = state.player.sprinting ? "疾跑!" : "猫步";
      subEl.textContent = state.player.sprinting ? "发出脚步声波" : "静音潜行中";
    }
    return;
  }

  if (ctxAct.kind === "killer_burn") {
    mainBtn.classList.add("instant-ready");
    verbEl.textContent = "毁证";
    subEl.textContent = ctxAct.name;
  } else if (ctxAct.kind === "search_prop") {
    mainBtn.classList.add("context-active");
    const watched = ctxAct.prop.guarded && findGuardSeeingDetective();
    verbEl.textContent = "搜查";
    subEl.textContent = watched ? `${watched.name}盯着!` : ctxAct.name;
  } else if (ctxAct.kind === "tackle") {
    if (ctxAct.redHanded || ctxAct.locked || ctxAct.ambush) mainBtn.classList.add("instant-ready");
    else mainBtn.classList.add("context-active");
    verbEl.textContent = ctxAct.ambush ? "破柜扑" : "飞扑!";
    subEl.textContent = ctxAct.redHanded ? `${ctxAct.name}毁证中` : `抓【${ctxAct.name}】`;
  } else if (ctxAct.kind === "hide" || ctxAct.kind === "unhide") {
    mainBtn.classList.add("context-active");
    verbEl.textContent = ctxAct.kind === "unhide" ? "跃出" : "躲藏";
    subEl.textContent = ctxAct.name;
  }
}

function handleMainActionTap() {
  if (state.phase !== "playing" || Date.now() < state.pinnedUntil || state.channel) return;
  const ctxAct = computeNearestActionContext();
  if (ctxAct) executeContextAction(ctxAct);
}

function executeContextAction(ctxAct) {
  if (!ctxAct || state.phase !== "playing") return;

  if (ctxAct.kind === "killer_burn") {
    SFX.playTap();
    state.disguiseAutopilot = false;
    state.channel = { kind: "burn", propId: ctxAct.id, startMs: Date.now(), durationMs: 2100 };
    updateHud();
  } else if (ctxAct.kind === "search_prop") {
    SFX.playTap();
    state.channel = { kind: "search", propId: ctxAct.id, startMs: Date.now(), durationMs: 1300 };
    if (ctxAct.prop.guarded && Date.now() > state.smokeUntil) {
      const watcher = findGuardSeeingDetective();
      if (watcher) {
        state.channel = null;
        triggerGuardChaseDetective(watcher, `偷翻${ctxAct.name}`);
      }
    }
    updateHud();
  } else if (ctxAct.kind === "tackle") {
    performDetectiveTackle(ctxAct.id);
  } else if (ctxAct.kind === "hide") {
    toggleWardrobeHide(ctxAct.spot);
  } else if (ctxAct.kind === "unhide") {
    toggleWardrobeHide(null);
  }
}

// ==================== 实时非对称 PvP 房间联机同步 ====================

async function joinPvpRoom(preferredRole = "auto") {
  SFX.init();
  SFX.playTap();
  SFX.startBgm();
  const code = ($("pvpRoomCodeInput").value || "8888").trim() || "8888";

  try {
    const res = await fetch("/api/pvp/join", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        roomCode: code,
        playerId: state.pvp.playerId,
        preferredRole,
        resetIfEnded: true
      })
    });
    const data = await res.json();

    state.mode = "pvp";
    state.pvp.active = true;
    state.pvp.roomCode = code;
    state.pvp.seenEventIds.clear();
    state.pvp.pendingActions = [];
    state.myRole = data.self.role;

    resetMatchRuntime();
    applyCasePayload(data.caseData);
    applyPvpRoomSnapshot(data.room);
    setupRolePositions();

    $("splashOverlay").classList.add("hidden");
    $("pvpLobbyModal").classList.add("hidden");

    startPvpHeartbeatLoop();
    openComicIntro();
  } catch {
    showFloatToast("连接对战房间失败，请重试", "neg");
  }
}

function queuePvpAction(act) {
  if (!state.pvp.active) return;
  state.pvp.pendingActions.push(act);
}

function startPvpHeartbeatLoop() {
  if (state.pvp.syncTimer) {
    clearInterval(state.pvp.syncTimer);
    state.pvp.syncTimer = null;
  }
  state.pvp.active = true;
  state.pvp.syncTimer = setInterval(async () => {
    if (!state.pvp.active) return;
    const nextAction = state.pvp.pendingActions.shift() || null;

    // 房主打包上传场上 AI 角色坐标，确保神探与内鬼手机上看到的 4 个嫌犯坐标 100% 同步！
    let hostNpcsPayload = null;
    if (state.pvp.isHost) {
      hostNpcsPayload = {};
      for (const [id, n] of Object.entries(state.npcs)) {
        hostNpcsPayload[id] = {
          wx: Math.round(n.wx),
          wy: Math.round(n.wy),
          facing: n.facing,
          lookAngle: Number((n.lookAngle || 0).toFixed(2))
        };
      }
    }

    try {
      const res = await fetch("/api/pvp/sync", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          roomCode: state.pvp.roomCode,
          playerId: state.pvp.playerId,
          wx: Math.round(state.player.wx),
          wy: Math.round(state.player.wy),
          facing: state.player.facing,
          hiding: Boolean(state.player.hidingSpotId),
          sprinting: state.player.sprinting,
          npcs: hostNpcsPayload,
          action: nextAction
        })
      });
      if (!res.ok) return;
      const snap = await res.json();
      applyPvpRoomSnapshot(snap);
    } catch {
      // ignore transient network jitter
    }
  }, 260);
}

function stopPvpSync() {
  state.pvp.active = false;
  if (state.pvp.syncTimer) {
    clearInterval(state.pvp.syncTimer);
    state.pvp.syncTimer = null;
  }
}

function applyPvpRoomSnapshot(room) {
  if (!room) return;
  state.pvp.isHost = room.hostPlayerId === state.pvp.playerId;
  state.pvp.onlineCount = (room.players || []).length;
  state.burnedCount = room.burnedCount ?? state.burnedCount;

  // 若房间发生再来一局洗牌（caseId 变化）
  if (room.caseId && room.caseId !== state.caseId) {
    const meInRoom = (room.players || []).find((p) => p.id === state.pvp.playerId);
    if (meInRoom) state.myRole = meInRoom.role;
    resetMatchRuntime();
    state.caseId = room.caseId;
    state.killerId = room.killerId;
    state.propDrops = room.propDrops || state.propDrops;
    setupRolePositions();
    enterPlayingPhase();
    return;
  }

  if (room.propStates) {
    for (const [pid, st] of Object.entries(room.propStates)) {
      state.propStates[pid] = st;
    }
  }

  // 同步嫌犯坐标（内鬼玩家操控的那名嫌犯坐标已由服务端无缝融合进 room.npcs！）
  if (room.npcs) {
    for (const [id, remoteNpc] of Object.entries(room.npcs)) {
      if (state.myRole === "killer" && id === state.killerId) continue;
      const localNpc = state.npcs[id];
      if (!localNpc) continue;
      localNpc.isHumanControlled = Boolean(remoteNpc.isHumanControlled);
      if (!state.pvp.isHost || remoteNpc.isHumanControlled) {
        const movedDist = Math.hypot((remoteNpc.wx || localNpc.wx) - localNpc.wx, (remoteNpc.wy || localNpc.wy) - localNpc.wy);
        localNpc.wx += ((remoteNpc.wx || localNpc.wx) - localNpc.wx) * 0.55;
        localNpc.wy += ((remoteNpc.wy || localNpc.wy) - localNpc.wy) * 0.55;
        localNpc.facing = remoteNpc.facing ?? localNpc.facing;
        if (remoteNpc.lookAngle !== undefined) localNpc.lookAngle = remoteNpc.lookAngle;
        if (movedDist > 1.2) localNpc.animPhase += 0.25;
      }
    }
  }

  // 同步其他神探玩家（供内鬼玩家观察神探动向，或双神探合作！）
  state.pvp.remoteDetectives = (room.players || []).filter(
    (p) => p.role === "detective" && p.id !== state.pvp.playerId && typeof p.wx === "number"
  );

  // 消费房间事件广播
  for (const ev of room.events || []) {
    if (state.pvp.seenEventIds.has(ev.id)) continue;
    state.pvp.seenEventIds.add(ev.id);
    if (ev.type === "join" && ev.actorId !== state.pvp.playerId) {
      showFloatToast(ev.text, "loot");
    } else if (ev.type === "burn") {
      SFX.playAlert();
      showFloatToast(ev.text, "neg");
    } else if (ev.type === "trap_sprung") {
      if (ev.victimId === state.pvp.playerId) {
        triggerTrapOnSelf(WORLD_PROPS[ev.propId] || { wx: state.player.wx, wy: state.player.wy, name: "家具" });
      } else {
        SFX.playFanfare();
        showFloatToast(ev.text, "loot");
      }
    } else if (ev.type === "shout" && ev.actorId !== state.pvp.playerId) {
      applyShoutEffectOnWorld(ev, ev.curRoom || "foyer", CHARACTERS.player.portrait);
    } else if (ev.type === "wrong_tackle" && ev.actorId !== state.pvp.playerId) {
      showFloatToast(ev.text, "loot");
    }
  }

  if (room.winner && state.phase === "playing") {
    state.confession = room.winner.confession || state.confession;
    state.killerId = room.winner.killerId || state.killerId;
    finishMatch(room.winner.side, room.winner.reason);
  }
}

// ==================== 胜负揭晓与阵营互换再战 ====================

function finishMatch(winnerSide, reasonText) {
  if (state.phase === "ending") return;
  state.phase = "ending";
  clearInterval(timerHandle);

  const playerWon = state.myRole === winnerSide;
  if (playerWon) SFX.playFanfare();
  else SFX.playProbDown();

  const kChar = CHARACTERS[state.killerId] || CHARACTERS.miss_irene;
  const kIcons = kChar.traits.map((t) => `${VISUAL_TRAITS[t].icon}${VISUAL_TRAITS[t].label}`).join(" · ");

  $("endingRankTag").textContent = playerWon
    ? state.myRole === "killer"
      ? "S · 完美伪装内鬼获胜"
      : "S · 神探一击必杀获胜"
    : "惜败 · 对手技高一筹";
  $("endingTitle").textContent =
    winnerSide === "detective" ? `真凶【${kChar.name}】落网！` : `内鬼【${kChar.name}】完美脱罪！`;
  $("endingDialogue").textContent = reasonText;
  $("endingTruthBox").innerHTML = `
    <div><strong>本局真凶特征：</strong>${kChar.name}（${kIcons}）</div>
    ${state.confession ? `<div>${state.confession}</div>` : ""}
  `;
  $("endingModal").classList.remove("hidden");
}

// ==================== 2.5D 全屏动作渲染（声波圆环 + 屏风掩体 + 冷汗抖动 + 锁定准星） ====================

function getCameraZoom(w, h) {
  const desiredZoom = Math.min(1, w / 496);
  const minNoBorderZoom = h / 876;
  return clamp(Math.max(desiredZoom, minNoBorderZoom), 0.76, 1);
}

function drawScene() {
  const frame = $("phoneFrame");
  if (!frame) return;
  const rect = frame.getBoundingClientRect();
  const w = Math.max(320, Math.round(rect.width));
  const h = Math.max(300, Math.round(rect.height));
  const dpr = Math.min(window.devicePixelRatio || 2, 3);

  if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
  }
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = "high";

  const camZoom = getCameraZoom(w, h);
  const viewW = w / camZoom;
  const viewH = h / camZoom;

  const minCamX = Math.min(WORLD_W / 2, 80 + viewW / 2);
  const maxCamX = Math.max(WORLD_W / 2, 2832 - viewW / 2);
  const minCamY = Math.min(WORLD_H / 2, 80 + viewH / 2);
  const maxCamY = Math.max(WORLD_H / 2, 960 - viewH / 2);
  state.cam.x += (clamp(state.player.wx, minCamX, maxCamX) - state.cam.x) * 0.15;
  state.cam.y += (clamp(state.player.wy - 18, minCamY, maxCamY) - state.cam.y) * 0.15;

  const viewX = state.cam.x - viewW / 2;
  const viewY = state.cam.y - viewH / 2;

  ctx.fillStyle = "#14110f";
  ctx.fillRect(0, 0, w, h);

  ctx.save();
  ctx.scale(camZoom, camZoom);
  ctx.translate(-viewX, -viewY);

  if (manorBakeCanvas) ctx.drawImage(manorBakeCanvas, 0, 0, WORLD_W, WORLD_H);

  const now = Date.now();

  // 1. 壁炉与烛台呼吸暖光
  const flick = 0.93 + Math.sin(now / 190) * 0.07;
  for (const L of [
    { x: 1456, y: 295, r: 300, a: 0.13 },
    { x: 1667, y: 385, r: 185, a: 0.11 },
    { x: 385, y: 395, r: 235, a: 0.11 },
    { x: 2392, y: 430, r: 285, a: 0.12 }
  ]) {
    const lg = ctx.createRadialGradient(L.x, L.y, 8, L.x, L.y, L.r * flick);
    lg.addColorStop(0, `rgba(255, 196, 110, ${L.a})`);
    lg.addColorStop(1, "rgba(255, 160, 70, 0)");
    ctx.fillStyle = lg;
    ctx.beginPath();
    ctx.arc(L.x, L.y, L.r * flick, 0, Math.PI * 2);
    ctx.fill();
  }

  // 2. 扇形视线光锥（含内鬼开启伪装时的逼真光锥）
  for (const npc of Object.values(state.npcs)) {
    if (npc.stunnedUntil > now || npc.sabotagingPropId) continue;
    const isChasing = npc.chasingUntil > now;
    const coneLen = 238;
    const grad = ctx.createRadialGradient(npc.wx, npc.wy - 10, 12, npc.wx, npc.wy - 10, coneLen);
    grad.addColorStop(0, isChasing ? "rgba(214, 69, 69, 0.4)" : "rgba(244, 214, 146, 0.2)");
    grad.addColorStop(1, "rgba(0, 0, 0, 0)");
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(npc.wx, npc.wy - 10);
    ctx.arc(npc.wx, npc.wy - 10, coneLen, npc.lookAngle - 0.56, npc.lookAngle + 0.56);
    ctx.closePath();
    ctx.fill();
  }

  // 3. 疾跑 / 铜铃 / 踩夹子 扩散水墨声波圈！
  for (let i = state.soundWaves.length - 1; i >= 0; i--) {
    const sw = state.soundWaves[i];
    const age = (now - sw.born) / 680;
    if (age >= 1) {
      state.soundWaves.splice(i, 1);
      continue;
    }
    const r = 16 + sw.maxR * age;
    ctx.save();
    ctx.strokeStyle = sw.isAlert
      ? `rgba(224, 82, 82, ${(1 - age) * 0.85})`
      : `rgba(244, 237, 225, ${(1 - age) * 0.58})`;
    ctx.lineWidth = sw.isAlert ? 3 : 2;
    ctx.setLineDash([8, 6]);
    ctx.beginPath();
    ctx.ellipse(sw.x, sw.y, r, r * 0.62, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  // 4. 三厅藏身屏风 / 暗柜掩体绘制
  for (const sp of Object.values(HIDE_SPOTS)) {
    const isHidingHere = state.player.hidingSpotId === sp.id;
    ctx.save();
    ctx.fillStyle = isHidingHere ? "rgba(45, 106, 79, 0.45)" : "rgba(20, 16, 14, 0.45)";
    ctx.strokeStyle = isHidingHere ? "#95d5b2" : "rgba(244, 237, 225, 0.38)";
    ctx.lineWidth = isHidingHere ? 2.4 : 1.4;
    ctx.setLineDash([5, 4]);
    ctx.beginPath();
    ctx.ellipse(sp.wx, sp.wy + 6, 30, 16, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
    drawWorldCallout(sp.wx, sp.wy - 22, isHidingHere ? `🚪 藏身中 (${sp.name})` : `🚪 ${sp.name}`, false, !isHidingHere);
  }

  // 5. 6 处现场家具状态与读条环
  const ctxAct = computeNearestActionContext();
  for (const prop of Object.values(WORLD_PROPS)) {
    const pState = state.propStates[prop.id] || "intact";
    const isNear = ctxAct && (ctxAct.id === prop.id || ctxAct.prop?.id === prop.id);
    const hasMyTrap = state.myRole === "killer" && state.traps[prop.id];

    if (pState === "intact") {
      ctx.strokeStyle = hasMyTrap
        ? "#e05252"
        : prop.guarded
        ? "rgba(235, 165, 120, 0.72)"
        : "rgba(244, 237, 225, 0.55)";
      ctx.lineWidth = isNear ? 2.5 : 1.6;
      ctx.beginPath();
      ctx.ellipse(prop.wx, prop.wy + 8, 24, 14, 0, 0, Math.PI * 2);
      ctx.stroke();

      const tag = hasMyTrap
        ? `🪤 ${prop.name} (已设夹)`
        : state.myRole === "killer"
        ? `${prop.name} · 可毁证`
        : prop.guarded
        ? `${prop.name} (盯防)`
        : prop.name;
      drawWorldCallout(prop.wx, prop.wy - 24, tag, hasMyTrap);
    } else if (pState === "searched") {
      drawWorldCallout(prop.wx, prop.wy - 18, `${prop.name} ✓已摸`, false, true);
    } else if (pState === "burned") {
      drawWorldCallout(prop.wx, prop.wy - 18, `${prop.name} 🔥已毁`, true, false);
    }

    if (state.channel && state.channel.propId === prop.id) {
      const pct = clamp((now - state.channel.startMs) / state.channel.durationMs, 0, 1);
      ctx.save();
      ctx.strokeStyle = state.channel.kind === "burn" ? "#e05252" : "#f4ede1";
      ctx.lineWidth = 4.5;
      ctx.beginPath();
      ctx.arc(prop.wx, prop.wy - 52, 18, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * pct);
      ctx.stroke();
      ctx.restore();
    }
  }

  // 6. 收集并按 Y 轴深度排序渲染全部角色
  const entities = [];
  const candidates = getMatchingSuspectIds();
  const lockedKillerId =
    state.myRole === "detective" && state.foundTraits.size >= 2 && candidates.length === 1 ? candidates[0] : null;

  // 神探主角（玩家演神探且未缩进衣柜时；若缩在衣柜里则绘制半透明潜伏剪影）
  if (state.myRole === "detective") {
    entities.push({
      id: "player",
      spriteKey: "player",
      wx: state.player.wx,
      wy: state.player.wy,
      label: state.player.sprinting ? "法宁 (疾跑)" : "法宁",
      facing: state.player.facing,
      animPhase: state.player.animPhase,
      alpha: state.player.hidingSpotId ? 0.35 : now < state.smokeUntil ? 0.48 : 1,
      isPlayer: true,
      pinned: now < state.pinnedUntil,
      bubble: now < state.player.bubbleUntil ? state.player.bubble : ""
    });
  } else if (state.aiDetective.active) {
    entities.push({
      id: "ai_detective",
      spriteKey: "player",
      wx: state.aiDetective.wx,
      wy: state.aiDetective.wy,
      label: "神探法宁",
      facing: state.aiDetective.facing,
      animPhase: state.aiDetective.animPhase,
      alpha: 1,
      isPlayer: false,
      pinned: now < state.aiDetective.stunnedUntil,
      bubble: now < state.aiDetective.bubbleUntil ? state.aiDetective.bubble : ""
    });
  }

  // PvP 同房远程神探玩家
  for (const rd of state.pvp.remoteDetectives) {
    if (rd.hiding && state.myRole === "killer") continue; // 神探躲进屏风暗柜时，真人内鬼也看不见他！
    entities.push({
      id: rd.id,
      spriteKey: "player",
      wx: rd.wx,
      wy: rd.wy,
      label: rd.name || "神探玩家",
      facing: rd.facing || 1,
      animPhase: now / 120,
      alpha: rd.hiding ? 0.35 : 1,
      isPlayer: false,
      bubble: ""
    });
  }

  // 4 名庄园嫌犯（内鬼玩家与 3 名 AI 外观完全一致！）
  for (const npc of Object.values(state.npcs)) {
    const isMeKiller = state.myRole === "killer" && npc.id === state.killerId;
    let sabPct = 0;
    if (npc.sabotagingPropId && state.aiSabotage.activePropId === npc.sabotagingPropId) {
      sabPct = clamp((now - state.aiSabotage.startedAt) / state.aiSabotage.durationMs, 0.05, 1);
    }
    const traitIcons = npc.traits.map((t) => VISUAL_TRAITS[t].icon).join("");
    entities.push({
      id: npc.id,
      spriteKey: npc.id,
      wx: npc.wx,
      wy: npc.wy,
      label: isMeKiller ? `${npc.name} (我·内鬼)` : `${npc.name} ${traitIcons}`,
      facing: npc.facing,
      animPhase: npc.animPhase,
      alpha: state.myRole === "detective" && !candidates.includes(npc.id) ? 0.52 : 1,
      isPlayer: isMeKiller,
      lockedTarget: lockedKillerId === npc.id,
      chasing: npc.chasingUntil > now,
      stunned: npc.stunnedUntil > now,
      sweating: npc.sweatingUntil > now,
      sabotagingPct: sabPct,
      bubble: now < npc.bubbleUntil ? npc.bubble : ""
    });
  }

  entities.sort((a, b) => a.wy - b.wy);
  for (const ent of entities) {
    drawEntity(ent, now);
  }

  // 7. 飞出的大号视觉物证飘字
  for (let i = state.floatingLoots.length - 1; i >= 0; i--) {
    const fl = state.floatingLoots[i];
    const age = (now - fl.born) / 1500;
    if (age >= 1) {
      state.floatingLoots.splice(i, 1);
      continue;
    }
    ctx.save();
    ctx.globalAlpha = 1 - age * 0.85;
    drawWorldCallout(fl.x, fl.y - age * 46, fl.text, true);
    ctx.restore();
  }

  ctx.restore();

  // 若正缩在屏风暗柜里偷窥，绘制柔和暗角窥视框感
  if (state.player.hidingSpotId) {
    const vg = ctx.createRadialGradient(w / 2, h / 2, w * 0.26, w / 2, h / 2, h * 0.65);
    vg.addColorStop(0, "rgba(0,0,0,0)");
    vg.addColorStop(1, "rgba(8,6,5,0.62)");
    ctx.fillStyle = vg;
    ctx.fillRect(0, 0, w, h);
  }
}

function drawEntity(ent, now) {
  const {
    wx,
    wy,
    spriteKey,
    label,
    facing,
    animPhase,
    alpha = 1,
    isPlayer,
    lockedTarget,
    chasing,
    stunned,
    sweating,
    pinned,
    sabotagingPct = 0,
    bubble
  } = ent;

  const shakeX = sweating ? Math.sin(now / 32) * 3.5 : 0;
  const bob = Math.abs(Math.sin(animPhase || 0)) * 3;

  ctx.save();
  ctx.globalAlpha = alpha;

  ctx.fillStyle = "rgba(8, 6, 5, 0.52)";
  ctx.beginPath();
  ctx.ellipse(wx, wy + 4, 24, 10, 0, 0, Math.PI * 2);
  ctx.fill();

  if (lockedTarget || sabotagingPct > 0) {
    ctx.strokeStyle = "#e05252";
    ctx.lineWidth = 2.8;
    ctx.beginPath();
    ctx.ellipse(wx, wy + 4, 30 + Math.sin(now / 150) * 3, 13, 0, 0, Math.PI * 2);
    ctx.stroke();
  } else if (isPlayer) {
    ctx.strokeStyle = "rgba(244, 237, 225, 0.78)";
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.ellipse(wx, wy + 4, 26, 11, 0, 0, Math.PI * 2);
    ctx.stroke();
  }

  const sp = spriteImages.get(spriteKey);
  const targetH = 122;
  if (sp && sp.complete && sp.naturalWidth > 0) {
    const targetW = targetH * (sp.naturalWidth / sp.naturalHeight);
    ctx.save();
    ctx.translate(wx + shakeX, wy + 4 - bob);
    if (facing < 0) ctx.scale(-1, 1);
    ctx.drawImage(sp, -targetW / 2, -targetH, targetW, targetH);
    ctx.restore();
  }

  ctx.font = `700 11.5px -apple-system, "PingFang SC", sans-serif`;
  ctx.textAlign = "center";
  ctx.lineWidth = 3.2;
  ctx.strokeStyle = "rgba(12, 10, 8, 0.92)";
  ctx.strokeText(label, wx, wy + 21);
  ctx.fillStyle = lockedTarget ? "#ff9b9b" : isPlayer ? "#fffaf0" : "#e6dac6";
  ctx.fillText(label, wx, wy + 21);

  if (pinned) {
    drawWorldCallout(wx, wy - targetH - 14, "🪤 被夹定身！", true);
  } else if (sabotagingPct > 0) {
    drawWorldCallout(wx, wy - targetH - 18, "🔥 正在毁证！快飞扑！", true);
  } else if (lockedTarget) {
    drawWorldCallout(wx, wy - targetH - 16, "🎯 真凶锁定 · 贴近飞扑！", true);
  } else if (sweating) {
    drawWorldCallout(wx, wy - targetH - 16, "💦 心虚发抖！", true);
  } else if (chasing) {
    drawWorldCallout(wx, wy - targetH - 16, "! 追捕中", true);
  } else if (stunned) {
    drawWorldCallout(wx, wy - targetH - 16, "💫 震慑定身", false);
  } else if (bubble) {
    drawSpeechBubble(wx, wy - targetH - 12, bubble);
  }

  ctx.restore();
}

function drawWorldCallout(x, y, text, isAlert = false, isMuted = false) {
  ctx.save();
  ctx.font = `600 11px -apple-system, "PingFang SC", sans-serif`;
  const tw = ctx.measureText(text).width + 14;
  const th = 21;
  const rx = x - tw / 2;
  const ry = y - th / 2;

  ctx.fillStyle = isAlert
    ? "rgba(155, 44, 44, 0.94)"
    : isMuted
    ? "rgba(22, 19, 17, 0.52)"
    : "rgba(22, 19, 17, 0.84)";
  ctx.strokeStyle = isAlert ? "#ffd9d9" : "rgba(244, 237, 225, 0.25)";
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.roundRect(rx, ry, tw, th, 6);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = isMuted ? "rgba(244, 237, 225, 0.56)" : "#fffaf0";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(text, x, y + 0.5);
  ctx.restore();
}

function drawSpeechBubble(x, y, text) {
  const clean = text.length > 18 ? `${text.slice(0, 17)}…` : text;
  ctx.save();
  ctx.font = `700 12px -apple-system, "PingFang SC", sans-serif`;
  const tw = ctx.measureText(clean).width + 16;
  const th = 25;
  const rx = clamp(x - tw / 2, 95, WORLD_W - 95 - tw);
  const ry = y - th;

  ctx.fillStyle = "#ece2d0";
  ctx.strokeStyle = "#1a1715";
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.roundRect(rx, ry, tw, th, 8);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = "#1a1715";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(clean, rx + tw / 2, ry + th / 2 + 0.5);
  ctx.restore();
}

// ==================== 双速触控摇杆 & 点地交互 ====================

function setupControls() {
  let pointerId = null;
  let startX = 0;
  let startY = 0;
  let dragging = false;

  canvas.addEventListener("pointerdown", (ev) => {
    if (state.phase !== "playing") return;
    SFX.init();
    pointerId = ev.pointerId;
    startX = ev.clientX;
    startY = ev.clientY;
    dragging = false;
    canvas.setPointerCapture(ev.pointerId);
  });

  canvas.addEventListener("pointermove", (ev) => {
    if (ev.pointerId !== pointerId || state.phase !== "playing") return;
    const dx = ev.clientX - startX;
    const dy = ev.clientY - startY;
    const dist = Math.hypot(dx, dy);
    if (dist > 10) {
      dragging = true;
      if (state.player.hidingSpotId && dist > 24) {
        // 推摇杆直接破柜冲出！
        state.player.hidingSpotId = null;
      }
      const maxR = 46;
      const clamped = Math.min(dist, maxR);
      const mag = clamped / maxR;
      state.joyVec = { dx: dx / dist, dy: dy / dist, mag };

      const frameRect = $("phoneFrame").getBoundingClientRect();
      const stick = $("floatingStick");
      const knob = $("floatingKnob");
      stick.classList.remove("hidden");
      stick.style.left = `${startX - frameRect.left}px`;
      stick.style.top = `${startY - frameRect.top}px`;
      stick.style.borderColor = mag >= 0.68 ? "#e5989b" : "rgba(244, 237, 225, 0.42)";
      knob.style.transform = `translate(${(dx / dist) * clamped * 0.55}px, ${(dy / dist) * clamped * 0.55}px)`;
    }
  });

  const endPtr = (ev) => {
    if (ev.pointerId !== pointerId) return;
    canvas.releasePointerCapture(ev.pointerId);
    pointerId = null;
    $("floatingStick").classList.add("hidden");
    state.joyVec = { dx: 0, dy: 0, mag: 0 };
    if (!dragging && state.phase === "playing") {
      handleCanvasTap(ev.clientX, ev.clientY);
    }
    dragging = false;
  };
  canvas.addEventListener("pointerup", endPtr);
  canvas.addEventListener("pointercancel", endPtr);

  // PC 键盘：WASD 猫步，按住 Shift 疾跑发声波
  const keys = new Set();
  const syncKeys = () => {
    let kx = 0;
    let ky = 0;
    if (keys.has("KeyA") || keys.has("ArrowLeft")) kx -= 1;
    if (keys.has("KeyD") || keys.has("ArrowRight")) kx += 1;
    if (keys.has("KeyW") || keys.has("ArrowUp")) ky -= 1;
    if (keys.has("KeyS") || keys.has("ArrowDown")) ky += 1;
    const len = Math.hypot(kx, ky);
    const sprint = keys.has("ShiftLeft") || keys.has("ShiftRight");
    if (len > 0 && state.player.hidingSpotId) state.player.hidingSpotId = null;
    state.joyVec = len > 0 ? { dx: kx / len, dy: ky / len, mag: sprint ? 0.95 : 0.48 } : { dx: 0, dy: 0, mag: 0 };
  };
  window.addEventListener("keydown", (e) => {
    if (document.activeElement && ["INPUT", "TEXTAREA"].includes(document.activeElement.tagName)) return;
    keys.add(e.code);
    syncKeys();
  });
  window.addEventListener("keyup", (e) => {
    if (keys.delete(e.code)) syncKeys();
  });
}

function handleCanvasTap(clientX, clientY) {
  const rect = $("phoneFrame").getBoundingClientRect();
  const camZoom = getCameraZoom(rect.width, rect.height);
  const viewW = rect.width / camZoom;
  const viewH = rect.height / camZoom;
  const wx = (clientX - rect.left) / camZoom + (state.cam.x - viewW / 2);
  const wy = (clientY - rect.top) / camZoom + (state.cam.y - viewH / 2);

  if (state.player.hidingSpotId) state.player.hidingSpotId = null;

  // 点中屏风暗柜：走过去闪身躲藏
  if (state.myRole === "detective") {
    for (const sp of Object.values(HIDE_SPOTS)) {
      if (Math.hypot(wx - sp.wx, wy - sp.wy) < 52) {
        walkToTarget(sp.wx, sp.wy + 10, { kind: "hide", id: sp.id, name: sp.name, spot: sp });
        return;
      }
    }
  }

  // 点中未搜/未毁家具
  for (const prop of Object.values(WORLD_PROPS)) {
    if (state.propStates[prop.id] === "intact" && Math.hypot(wx - prop.wx, wy - prop.wy) < 56) {
      const actKind = state.myRole === "killer" ? "killer_burn" : "search_prop";
      walkToTarget(prop.wx, prop.wy + 32, { kind: actKind, id: prop.id, name: prop.name, prop });
      return;
    }
  }

  // 神探点中嫌犯：走近飞扑
  if (state.myRole === "detective") {
    for (const npc of Object.values(state.npcs)) {
      if (Math.hypot(wx - npc.wx, wy - (npc.wy - 44)) < 54) {
        walkToTarget(npc.wx, npc.wy + 24, { kind: "tackle", id: npc.id, name: npc.name });
        return;
      }
    }
  }

  const destX = clamp(wx, 135, 2775);
  const destY = clamp(wy, 300, 920);
  state.disguiseAutopilot = false;
  state.player.pendingTarget = null;
  state.player.waypoints = buildWaypoints(state.player.wx, state.player.wy, destX, destY);
}

function walkToTarget(tx, ty, ctxAct) {
  SFX.playTap();
  state.disguiseAutopilot = false;
  if (Math.hypot(state.player.wx - tx, state.player.wy - ty) <= 95) {
    executeContextAction(ctxAct);
    return;
  }
  state.player.pendingTarget = ctxAct;
  state.player.waypoints = buildWaypoints(state.player.wx, state.player.wy, tx, ty);
}

// ==================== 平面图、语音、视口锁定与按钮绑定 ====================

function renderMinimapRooms() {
  const strip = $("radarStrip");
  if (!strip) return;
  const curRoom = detectRoomAt(state.player.wx);
  strip.innerHTML = "";
  for (const z of [WING_ZONES.study, WING_ZONES.foyer, WING_ZONES.dining]) {
    const occ = Object.values(state.npcs).filter((n) => detectRoomAt(n.wx) === z.id);
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = `radar-pill${curRoom === z.id ? " active" : ""}`;
    btn.innerHTML = `
      <span>${z.name}</span>
      <span class="radar-icons">
        ${occ.map((o) => `<img class="radar-ava" src="${o.portrait}" title="${o.name}" />`).join("")}
      </span>
    `;
    btn.addEventListener("click", () => {
      SFX.playTap();
      $("minimapPopover").classList.add("hidden");
      if (state.player.hidingSpotId) state.player.hidingSpotId = null;
      state.disguiseAutopilot = false;
      state.player.pendingTarget = null;
      state.player.waypoints = buildWaypoints(state.player.wx, state.player.wy, z.cx, z.cy + 20);
    });
    strip.appendChild(btn);
  }
}

function setupMobileVisualViewportSync() {
  const syncViewport = () => {
    const vv = window.visualViewport;
    const h = Math.round(vv ? vv.height : window.innerHeight);
    const top = Math.round(vv ? vv.offsetTop : 0);
    document.documentElement.style.setProperty("--app-h", `${h}px`);
    document.documentElement.style.setProperty("--vv-top", `${top}px`);
    if (window.scrollY !== 0) window.scrollTo(0, 0);
  };
  syncViewport();
  window.addEventListener("resize", syncViewport);
  window.addEventListener("orientationchange", () => setTimeout(syncViewport, 120));
  if (window.visualViewport) {
    window.visualViewport.addEventListener("resize", syncViewport);
    window.visualViewport.addEventListener("scroll", syncViewport);
  }
}

function bindEvents() {
  $("btnSoloDetective").addEventListener("click", () => startSoloMatch("detective", false));
  $("btnSoloKiller").addEventListener("click", () => startSoloMatch("killer", false));
  $("btnEnterFromComic").addEventListener("click", () => {
    SFX.playTap();
    enterPlayingPhase();
  });

  $("btnOpenPvpModal").addEventListener("click", () => {
    SFX.playTap();
    $("pvpLobbyModal").classList.remove("hidden");
  });
  $("btnClosePvpModal").addEventListener("click", () => $("pvpLobbyModal").classList.add("hidden"));
  $("btnJoinPvpAuto").addEventListener("click", () => joinPvpRoom("auto"));
  $("btnJoinPvpDetective").addEventListener("click", () => joinPvpRoom("detective"));
  $("btnJoinPvpKiller").addEventListener("click", () => joinPvpRoom("killer"));

  $("btnToggleMap").addEventListener("click", () => {
    SFX.playTap();
    const pop = $("minimapPopover");
    pop.classList.toggle("hidden");
    if (!pop.classList.contains("hidden")) renderMinimapRooms();
  });

  $("btnSoundToggle").addEventListener("click", () => {
    SFX.init();
    const en = SFX.toggle();
    $("btnSoundToggle").innerHTML = iconSvg(en ? "sound_on" : "sound_off", 16);
  });

  $("btnMainAction").addEventListener("click", handleMainActionTap);

  $("btnSubAction").addEventListener("click", () => {
    if (state.phase !== "playing") return;
    if (state.myRole === "killer") {
      SFX.playTap();
      state.disguiseAutopilot = !state.disguiseAutopilot;
      state.player.waypoints = [];
      showFloatToast(
        state.disguiseAutopilot ? "🎭 已开启 AI 伪装漫步（推摇杆随时接管）" : "已切回手动潜行操控",
        "loot"
      );
      updateHud();
    } else {
      const spot = findClosestHideSpot(state.player.wx, state.player.wy, 110);
      toggleWardrobeHide(spot);
    }
  });

  $("btnGadgetAction").addEventListener("click", () => {
    if (state.phase !== "playing") return;
    if (state.myRole === "killer") {
      const nearCtx = computeNearestActionContext();
      if (nearCtx?.kind === "killer_burn") plantKillerTrap(nearCtx.id);
    } else {
      useHeldGadget();
    }
  });

  $("btnToggleShout").addEventListener("click", () => {
    if (state.phase !== "playing") return;
    SFX.playTap();
    renderShoutQuickChips();
    $("shoutDrawer").classList.toggle("hidden");
  });
  $("btnCloseShout").addEventListener("click", () => $("shoutDrawer").classList.add("hidden"));
  $("btnShoutSend").addEventListener("click", () => sendFieldShout($("shoutInput").value));
  $("shoutInput").addEventListener("keydown", (e) => {
    if (e.key === "Enter") sendFieldShout($("shoutInput").value);
  });

  const SpeechRec = window.SpeechRecognition || window.webkitSpeechRecognition;
  $("btnShoutVoice").addEventListener("click", () => {
    SFX.playTap();
    if (!SpeechRec) {
      $("shoutInput").value =
        state.myRole === "killer" ? "抓贼啊！少爷在偷东西！" : "黑手套露馅了！凶手在发抖！";
      return;
    }
    const rec = new SpeechRec();
    rec.lang = "zh-CN";
    rec.onresult = (e) => {
      const t = e.results?.[0]?.[0]?.transcript || "";
      if (t) sendFieldShout(t);
    };
    rec.start();
  });

  $("btnBackSplash").addEventListener("click", () => {
    stopPvpSync();
    hideAllModals();
    state.phase = "splash";
    $("splashOverlay").classList.remove("hidden");
  });

  $("btnPlayAgain").addEventListener("click", () => {
    if (state.pvp.active) {
      queuePvpAction({ type: "rematch" });
      hideAllModals();
      showFloatToast("正在与同房好友互换阵营开新局…", "loot");
    } else {
      // 单人再来一局自动切换体验另一阵营（神探 <-> 伪装内鬼）！
      const nextRole = state.myRole === "detective" ? "killer" : "detective";
      startSoloMatch(nextRole, false);
    }
  });

  $("btnOpenLlmConfig").addEventListener("click", () => {
    SFX.playTap();
    $("llmKeyInput").value = state.llmApiKey;
    $("llmConfigModal").classList.remove("hidden");
  });
  $("btnCloseLlmConfig").addEventListener("click", () => $("llmConfigModal").classList.add("hidden"));
  $("btnSaveLlmKey").addEventListener("click", () => {
    state.llmApiKey = $("llmKeyInput").value.trim();
    localStorage.setItem("doki_gemini_key", state.llmApiKey);
    $("llmStatusNote").textContent = state.llmApiKey ? "✓ 已保存 Gemini API Key" : "已恢复内置极速裁判";
    setTimeout(() => $("llmConfigModal").classList.add("hidden"), 700);
  });
}

function gameLoop() {
  tickWorldFrame();
  drawScene();
  requestAnimationFrame(gameLoop);
}

function init() {
  setupMobileVisualViewportSync();
  preloadVisualAssets();
  buildManorArchitecturalCanvas();
  initSuspectNpcs();
  renderSuspectMatrix();
  setupControls();
  bindEvents();
  startAiLoop();
  updateHud();
  requestAnimationFrame(gameLoop);
}

init();
