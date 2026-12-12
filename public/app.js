import { SFX } from "./sound.js";
import { iconSvg } from "./icons.js";

const canvas = document.getElementById("isoCanvas");
const ctx = canvas.getContext("2d");
const $ = (id) => document.getElementById(id);

// ==================== 连通三翼大庄园手绘世界坐标 ====================
const WORLD_W = 2912;
const WORLD_H = 1040;

const WING_ZONES = {
  study: { id: "study", name: "书房", x: 80, y: 80, w: 880, h: 880, cx: 520, cy: 565 },
  foyer: { id: "foyer", name: "门厅", x: 1016, y: 80, w: 880, h: 880, cx: 1456, cy: 590 },
  dining: { id: "dining", name: "餐厅", x: 1952, y: 80, w: 880, h: 880, cx: 2392, cy: 610 }
};

const CORRIDORS = [
  { x: 944, y: 495, w: 84, h: 185 }, // 西翼拱廊（书房 <-> 门厅）
  { x: 1880, y: 515, w: 84, h: 185 } // 东翼拱廊（门厅 <-> 餐厅）
];

// 6 处可搜查现场物件（3 处嫌犯盯防私密物 + 3 处公开物证）
const WORLD_PROPS = {
  locked_drawer: { id: "locked_drawer", roomId: "study", name: "红木书桌", wx: 370, wy: 476, guarded: true },
  will_draft: { id: "will_draft", roomId: "study", name: "废稿纸篓", wx: 696, wy: 793, guarded: false },
  duty_book: { id: "duty_book", roomId: "foyer", name: "值班簿", wx: 1254, wy: 432, guarded: false },
  candlestick: { id: "candlestick", roomId: "foyer", name: "银烛台", wx: 1667, wy: 432, guarded: true },
  red_wine: { id: "red_wine", roomId: "dining", name: "醒酒器", wx: 2392, wy: 474, guarded: true },
  guest_menu: { id: "guest_menu", roomId: "dining", name: "座位卡", wx: 2577, wy: 740, guarded: false }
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
    traitTag: "戴黄铜怀表 · 雪茄味 · 管酒窖账",
    portrait: "/assets/web/portrait_butler.jpg",
    sprite: "/assets/web/sprite_butler.png",
    homeRoom: "foyer",
    wx: 1555,
    wy: 470,
    greeting: "老爷刚中毒歇下，少爷若无要事，请勿随意翻动厅内器物。"
  },
  miss_irene: {
    id: "miss_irene",
    name: "大小姐",
    traitTag: "喷玫瑰香水 · 丝绒手套 · 欠巴黎赌债",
    portrait: "/assets/web/portrait_irene.jpg",
    sprite: "/assets/web/sprite_irene.png",
    homeRoom: "dining",
    wx: 2285,
    wy: 565,
    greeting: "法宁？老爷出事我也很心烦，你跑来餐厅盯着我做什么？"
  },
  dr_zhou: {
    id: "dr_zhou",
    name: "周医生",
    traitTag: "拎牛皮医箱 · 蓝黑墨渍 · 管镇静药剂",
    portrait: "/assets/web/portrait_zhou.jpg",
    sprite: "/assets/web/sprite_zhou.png",
    homeRoom: "study",
    wx: 515,
    wy: 545,
    greeting: "（推了推眼镜）我已经给老爷服了催吐剂……少爷来书房有事吗？"
  },
  clara: {
    id: "clara",
    name: "克拉拉",
    traitTag: "无辜目击女仆 · 可打听真凶行踪",
    portrait: "/assets/web/portrait_clara.jpg",
    sprite: "/assets/web/sprite_clara.png",
    homeRoom: "foyer",
    wx: 1315,
    wy: 685,
    greeting: "（小声）少爷！今晚宅子里气氛好吓人，我刚才端茶时可瞧见不少动静呢……"
  }
};

const QTE_QUICK_EXCUSES = [
  "我怀表刚才掉在这附近了，弯腰找找！",
  "我听见这边有老鼠抓挠声，怕咬坏老爷遗物！"
];

// ==================== 美术资源预加载与手绘底图烘焙 ====================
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

    const topSh = g.createLinearGradient(0, archY, 0, archY + 24);
    topSh.addColorStop(0, "rgba(10, 7, 5, 0.72)");
    topSh.addColorStop(1, "rgba(10, 7, 5, 0)");
    g.fillStyle = topSh;
    g.fillRect(gapX - 18, archY, gapW + 36, 24);
  };

  drawArchDivider(960, 56, 505, 165);
  drawArchDivider(1896, 56, 525, 165);

  manorBakeCanvas = off;
}

// ==================== 空间几何与跨厅自动寻路 ====================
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
  if (rA === "study" && rB === "foyer") {
    pts.push({ x: 890, y: westY }, { x: 1090, y: westY });
  } else if (rA === "foyer" && rB === "study") {
    pts.push({ x: 1090, y: westY }, { x: 890, y: westY });
  } else if (rA === "foyer" && rB === "dining") {
    pts.push({ x: 1825, y: eastY }, { x: 2025, y: eastY });
  } else if (rA === "dining" && rB === "foyer") {
    pts.push({ x: 2025, y: eastY }, { x: 1825, y: eastY });
  } else if (rA === "study" && rB === "dining") {
    pts.push({ x: 890, y: westY }, { x: 1090, y: westY }, { x: 1825, y: eastY }, { x: 2025, y: eastY });
  } else if (rA === "dining" && rB === "study") {
    pts.push({ x: 2025, y: eastY }, { x: 1825, y: eastY }, { x: 1090, y: westY }, { x: 890, y: westY });
  }
  pts.push({ x: toX, y: toY });
  return pts;
}

// ==================== 全局核心状态（极简纯粹：无废牌、无骰子、无杂乱槽位） ====================
const state = {
  phase: "splash", // splash | briefing | playing | qte | tribunal | ending
  caseId: "",
  killerId: "miss_irene",
  sabotageQueue: ["candlestick", "red_wine", "locked_drawer"],
  timeLeft: 180,

  // 玩家推理笔记本（物证 + 关键口供）
  notebook: [], // [{ id, text, core }]
  unreadNotes: false,
  discoveredKeywords: new Set(),

  // 现场家具状态: "intact" | "searched" | "burned"
  propStates: {},
  burnedCount: 0,
  caughtRedHanded: false,

  // 正在进行的 1.6s 现场搜查读条
  activeSearch: null, // { propId, startMs, durationMs }

  // 真凶后台猫鼠毁证状态
  sabotage: {
    activePropId: null,
    startedAt: 0,
    durationMs: 7500,
    nextAttemptAt: 0,
    soundHintShown: false
  },

  cam: { x: 1456, y: 520 },
  player: {
    wx: 1456,
    wy: 620,
    waypoints: [],
    facing: 1,
    animPhase: 0,
    pendingTarget: null,
    bubble: "",
    bubbleUntil: 0
  },

  npcs: {},
  npcSightings: { butler: "foyer", miss_irene: "dining", dr_zhou: "study" },
  activeNpcId: null,
  qteNpcId: null,
  qteSeconds: 10,
  selectedSuspectId: "butler",

  joyVec: { dx: 0, dy: 0 },
  tapRipple: null,
  footPuffs: [],

  llmApiKey: localStorage.getItem("doki_gemini_key") || "",
  hasEnvLlmKey: false,

  mp: {
    connected: false,
    roomCode: "8888",
    playerId: `p_${Math.random().toString(36).slice(2, 8)}`,
    selfName: "法宁",
    es: null,
    peers: new Map(),
    lastMoveSent: 0
  }
};

let timerHandle = null;
let npcAiHandle = null;
let qteHandle = null;
let stepSoundTick = 0;

function isBulletTimeActive() {
  if (state.phase !== "playing") return false;
  return (
    !$("avgOverlay").classList.contains("hidden") ||
    !$("notebookModal").classList.contains("hidden") ||
    !$("clueResultModal").classList.contains("hidden")
  );
}

function setBubble(entity, text, ms = 2600) {
  if (!entity || !text) return;
  entity.bubble = text;
  entity.bubbleUntil = Date.now() + ms;
}

function showFloatToast(msg, kind = "pos") {
  const layer = $("floatLayer");
  if (!layer) return;
  const el = document.createElement("div");
  el.className = `float-toast ${kind}`;
  el.textContent = msg;
  layer.appendChild(el);
  setTimeout(() => el.remove(), 2600);
}

function triggerScreenShake() {
  const frame = $("phoneFrame");
  if (!frame) return;
  frame.classList.remove("shake");
  void frame.offsetWidth;
  frame.classList.add("shake");
}

function addNotebookEntry(id, text, core = false) {
  if (!text) return;
  if (state.notebook.some((n) => n.id === id || n.text === text)) return;
  state.notebook.unshift({ id, text, core });
  state.unreadNotes = true;
  updateHud();
}

// ==================== 初始化角色与开局随机悬案 ====================

function initNpcs() {
  state.npcs = {};
  for (const id of ["butler", "miss_irene", "dr_zhou", "clara"]) {
    const cfg = CHARACTERS[id];
    state.npcs[id] = {
      ...cfg,
      wx: cfg.wx,
      wy: cfg.wy,
      waypoints: [],
      facing: cfg.wx > 1456 ? -1 : 1,
      lookAngle: cfg.wx > 1456 ? Math.PI : 0, // 扇形视线朝向角
      animPhase: Math.random() * Math.PI * 2,
      chasingUntil: 0,
      luredUntil: 0,
      quarrelUntil: 0,
      sabotagingPropId: null,
      bubble: "",
      bubbleUntil: 0,
      chatHistory: [{ sender: "npc", text: cfg.greeting }]
    };
    state.npcSightings[id] = cfg.homeRoom;
  }
}

async function startNewInvestigation(skipBriefing = false) {
  SFX.init();
  SFX.playTap();
  SFX.startBgm();

  state.timeLeft = 180;
  state.notebook = [];
  state.unreadNotes = false;
  state.discoveredKeywords.clear();
  state.propStates = {};
  for (const pid of Object.keys(WORLD_PROPS)) state.propStates[pid] = "intact";
  state.burnedCount = 0;
  state.caughtRedHanded = false;
  state.activeSearch = null;
  state.sabotage = {
    activePropId: null,
    startedAt: 0,
    durationMs: 7500,
    nextAttemptAt: Date.now() + 22000,
    soundHintShown: false
  };

  state.player.wx = 1456;
  state.player.wy = 625;
  state.player.waypoints = [];
  state.player.pendingTarget = null;
  state.cam.x = 1456;
  state.cam.y = 520;

  initNpcs();

  if (!state.mp.connected) {
    try {
      const res = await fetch("/api/case/new", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ excludeKillerId: state.caseId ? state.killerId : null })
      });
      const data = await res.json();
      state.caseId = data.caseId;
      state.killerId = data.killerId || "miss_irene";
      state.sabotageQueue = data.sabotageQueue || ["candlestick", "red_wine", "locked_drawer"];
    } catch {
      state.caseId = `local_${Date.now()}`;
    }
  }

  hideAllModals();
  $("splashOverlay").classList.add("hidden");
  updateHud();

  if (skipBriefing) {
    beginRealtimeLoop();
  } else {
    state.phase = "briefing";
    $("briefingModal").classList.remove("hidden");
  }
}

function beginRealtimeLoop() {
  hideAllModals();
  state.phase = "playing";
  state.sabotage.nextAttemptAt = Date.now() + 20000;
  updateHud();

  clearInterval(timerHandle);
  timerHandle = setInterval(() => {
    if (state.phase !== "playing") return;
    const bt = isBulletTimeActive();
    $("bulletTimePill")?.classList.toggle("hidden", !bt);
    if (bt) return;

    state.timeLeft -= 1;
    updateHud();

    if (state.timeLeft <= 0) {
      clearInterval(timerHandle);
      showFloatToast("时间耗尽！召集全员最后指认凶手！", "neg");
      openTribunalModal(true);
    }
  }, 1000);
}

function hideAllModals() {
  for (const id of [
    "briefingModal",
    "clueResultModal",
    "notebookModal",
    "avgOverlay",
    "qteModal",
    "tribunalModal",
    "endingModal",
    "llmConfigModal",
    "minimapPopover"
  ]) {
    $(id)?.classList.add("hidden");
  }
  $("bulletTimePill")?.classList.add("hidden");
}

// ==================== 猫鼠视线判定、守卫追捕与真凶偷毁证据 AI ====================

function isPointInsideNpcVisionCone(npc, px, py) {
  if (npc.id === "clara") return false; // 女仆是友好证人，不抓捕玩家
  const now = Date.now();
  if (npc.quarrelUntil > now || npc.sabotagingPropId) return false;
  if (detectRoomAt(npc.wx) !== detectRoomAt(px)) return false;

  const dx = px - npc.wx;
  const dy = py - npc.wy;
  const dist = Math.hypot(dx, dy);
  if (dist < 76) return true; // 贴脸当面硬翻必被发现
  if (dist > 250) return false;

  const angleToPlayer = Math.atan2(dy, dx);
  const diff = Math.abs(normalizeAngle(angleToPlayer - npc.lookAngle));
  return diff <= 0.62; // 约 71 度扇形视野张角
}

function findWatchingGuardForProp(prop) {
  if (!prop.guarded) return null;
  for (const npc of Object.values(state.npcs)) {
    if (npc.id === "clara") continue;
    if (isPointInsideNpcVisionCone(npc, state.player.wx, state.player.wy)) {
      return npc;
    }
  }
  return null;
}

function startNpcChasePlayer(guard, propName) {
  const now = Date.now();
  state.activeSearch = null;
  guard.chasingUntil = now + 5200;
  guard.sabotagingPropId = null;
  guard.waypoints = [];
  SFX.playAlert();
  triggerScreenShake();
  setBubble(guard, `住手！别乱翻${propName}！`, 3000);
  showFloatToast(`被${guard.name}看见偷翻${propName}！快往门廊跑或准备圆谎！`, "neg");
}

function startNpcPatrolAndSabotageLoop() {
  clearInterval(npcAiHandle);
  npcAiHandle = setInterval(() => {
    if (state.phase !== "playing" || isBulletTimeActive()) return;
    const now = Date.now();

    // 1. 驱动本局真凶每隔 ~24s 偷偷溜去一处完好家具毁证！
    const killer = state.npcs[state.killerId];
    if (
      killer &&
      !state.sabotage.activePropId &&
      now >= state.sabotage.nextAttemptAt &&
      killer.chasingUntil < now &&
      killer.quarrelUntil < now &&
      state.activeNpcId !== killer.id
    ) {
      const targetPropId =
        state.sabotageQueue.find((pid) => state.propStates[pid] === "intact") ||
        Object.keys(WORLD_PROPS).find((pid) => state.propStates[pid] === "intact");

      if (targetPropId) {
        const prop = WORLD_PROPS[targetPropId];
        const distToProp = Math.hypot(killer.wx - prop.wx, killer.wy - prop.wy);
        if (distToProp > 72) {
          // 真凶悄悄走向目标证据家具
          if (killer.waypoints.length === 0) {
            killer.waypoints = buildWaypoints(killer.wx, killer.wy, prop.wx - 18, prop.wy + 26);
          }
        } else {
          // 抵达家具旁：如果玩家就在眼前 140px 内直勾勾盯着，真凶心虚假装没事推迟作案！
          const playerDist = Math.hypot(state.player.wx - killer.wx, state.player.wy - killer.wy);
          if (playerDist < 140) {
            setBubble(killer, "咳…我只是擦擦灰尘", 2200);
            state.sabotage.nextAttemptAt = now + 11000;
          } else {
            // 开始 7.5 秒偷偷弯腰毁证！
            state.sabotage.activePropId = targetPropId;
            state.sabotage.startedAt = now;
            state.sabotage.soundHintShown = false;
            killer.sabotagingPropId = targetPropId;
            killer.waypoints = [];
          }
        }
      }
    }

    // 2. 其他角色自然巡逻与回归领地
    for (const npc of Object.values(state.npcs)) {
      state.npcSightings[npc.id] = detectRoomAt(npc.wx);
      if (npc.id === state.activeNpcId) continue;
      if (npc.chasingUntil > now || npc.quarrelUntil > now || npc.sabotagingPropId) continue;
      if (npc.waypoints.length > 0) continue;

      // 女仆克拉拉在三厅之间悠闲巡走，给玩家提供偶遇套话机会
      if (npc.id === "clara" && Math.random() < 0.34) {
        const rooms = ["study", "foyer", "dining"];
        const nextR = rooms[Math.floor(Math.random() * rooms.length)];
        const z = WING_ZONES[nextR];
        npc.waypoints = buildWaypoints(npc.wx, npc.wy, z.cx + (Math.random() - 0.5) * 200, z.cy + 60);
        continue;
      }

      // 若嫌犯之前被玩家编借口支去了别的房间，待够时间后回自己领地
      const curRoom = detectRoomAt(npc.wx);
      if (npc.id !== "clara" && curRoom !== npc.homeRoom && now > npc.luredUntil && npc.id !== state.killerId) {
        const hz = WING_ZONES[npc.homeRoom];
        npc.waypoints = buildWaypoints(npc.wx, npc.wy, hz.cx + 30, hz.cy - 40);
        setBubble(npc, `那边没事，回${hz.name}盯着`, 2200);
        continue;
      }

      // 在当前大厅内换个巡逻观察点（让视线扇形自然扫动，制造潜行空窗！）
      const z = WING_ZONES[curRoom];
      const tx = z.x + 125 + Math.random() * (z.w - 250);
      const ty = z.y + 265 + Math.random() * (z.h - 340);
      npc.waypoints = [{ x: tx, y: ty }];
    }
  }, 2800);
}

// ==================== 每帧移动、视线扫描、搜查读条与毁证结算 ====================

function tickWorldFrame() {
  if (state.phase !== "playing" || isBulletTimeActive()) return;
  const now = Date.now();
  let moved = false;

  // 1. 主角摇杆 / 点地寻路移动
  if (Math.hypot(state.joyVec.dx, state.joyVec.dy) > 0.08) {
    state.player.waypoints = [];
    state.player.pendingTarget = null;
    const speed = 4.35;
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
    if (Math.abs(state.joyVec.dx) > 0.12) state.player.facing = state.joyVec.dx < 0 ? -1 : 1;
  } else if (state.player.waypoints.length > 0) {
    const wp = state.player.waypoints[0];
    const dx = wp.x - state.player.wx;
    const dy = wp.y - state.player.wy;
    const dist = Math.hypot(dx, dy);
    const speed = 4.6;
    if (dist <= speed) {
      state.player.wx = wp.x;
      state.player.wy = wp.y;
      state.player.waypoints.shift();
      if (state.player.waypoints.length === 0 && state.player.pendingTarget) {
        const pt = state.player.pendingTarget;
        state.player.pendingTarget = null;
        triggerContextInteraction(pt);
      }
    } else {
      state.player.wx += (dx / dist) * speed;
      state.player.wy += (dy / dist) * speed;
      if (Math.abs(dx) > 0.6) state.player.facing = dx < 0 ? -1 : 1;
      moved = true;
    }
  }

  if (moved) {
    state.player.animPhase += 0.24;
    // 走开超过距离则自动中断当前搜查读条
    if (state.activeSearch) {
      const sp = WORLD_PROPS[state.activeSearch.propId];
      if (sp && Math.hypot(state.player.wx - sp.wx, state.player.wy - sp.wy) > 105) {
        state.activeSearch = null;
      }
    }
    stepSoundTick += 1;
    if (stepSoundTick % 16 === 0) {
      SFX.playStep();
      state.footPuffs.push({ x: state.player.wx, y: state.player.wy + 4, born: now });
    }
    broadcastMpMove();
  }

  // 2. 正在进行的 1.6s 家具搜查读条 & 守卫扇形视线实时抓捕检测！
  if (state.activeSearch) {
    const prop = WORLD_PROPS[state.activeSearch.propId];
    const watcher = prop ? findWatchingGuardForProp(prop) : null;
    if (watcher) {
      startNpcChasePlayer(watcher, prop.name);
    } else if (now - state.activeSearch.startMs >= state.activeSearch.durationMs) {
      const donePropId = state.activeSearch.propId;
      state.activeSearch = null;
      completePropSearch(donePropId);
    }
  }

  // 3. 真凶正在进行的 7.5s 偷偷毁证进度检测
  if (state.sabotage.activePropId) {
    const killer = state.npcs[state.killerId];
    const prop = WORLD_PROPS[state.sabotage.activePropId];
    const elapsed = now - state.sabotage.startedAt;

    if (!state.sabotage.soundHintShown && elapsed > 2600) {
      state.sabotage.soundHintShown = true;
      const kRoom = detectRoomAt(killer.wx);
      if (detectRoomAt(state.player.wx) !== kRoom) {
        showFloatToast(`异响警报：${WING_ZONES[kRoom].name}方向传来偷偷翻动与划火柴声！`, "neg");
      } else {
        showFloatToast(`当心！${killer.name}正在家具旁鬼鬼祟祟毁灭证据！快冲过去抓现行！`, "neg");
      }
    }

    if (elapsed >= state.sabotage.durationMs) {
      // 真凶成功烧毁 1 处证据！
      state.propStates[prop.id] = "burned";
      state.burnedCount += 1;
      killer.sabotagingPropId = null;
      state.sabotage.activePropId = null;
      state.sabotage.nextAttemptAt = now + 23000;
      SFX.playAlert();
      triggerScreenShake();
      setBubble(killer, "（不动声色拍掉灰烬）", 2000);
      showFloatToast(`糟糕！【${WING_ZONES[prop.roomId].name}·${prop.name}】的证据被真凶销毁了 (${state.burnedCount}/3)！`, "neg");
      updateHud();

      if (state.burnedCount >= 3) {
        clearInterval(timerHandle);
        triggerBurnDefeatEnding();
        return;
      }
    }
  }

  // 4. 更新所有 NPC 巡逻、视线扫动与追捕冲刺
  for (const npc of Object.values(state.npcs)) {
    state.npcSightings[npc.id] = detectRoomAt(npc.wx);

    if (npc.chasingUntil > now) {
      // 追捕模式：只要玩家还在同一大厅，守卫快步追上来抓人！
      if (detectRoomAt(npc.wx) !== detectRoomAt(state.player.wx)) {
        npc.chasingUntil = 0;
        setBubble(npc, "哼，算你溜得快！", 2200);
      } else {
        const dx = state.player.wx - npc.wx;
        const dy = state.player.wy - npc.wy;
        const dist = Math.hypot(dx, dy);
        npc.lookAngle = Math.atan2(dy, dx);
        npc.facing = dx < 0 ? -1 : 1;
        if (dist < 56) {
          npc.chasingUntil = 0;
          triggerCaughtQte(npc);
          return;
        }
        const cSpeed = 3.95;
        npc.wx += (dx / dist) * cSpeed;
        npc.wy += (dy / dist) * cSpeed;
        npc.animPhase += 0.28;
        continue;
      }
    }

    if (npc.sabotagingPropId) {
      npc.animPhase += 0.22;
      continue;
    }

    if (npc.quarrelUntil > now) {
      npc.animPhase += 0.16;
      continue;
    }

    if (npc.waypoints.length > 0 && npc.id !== state.activeNpcId) {
      const wp = npc.waypoints[0];
      const dx = wp.x - npc.wx;
      const dy = wp.y - npc.wy;
      const dist = Math.hypot(dx, dy);
      const nSpeed = npc.luredUntil > now ? 3.2 : 1.95;
      if (dist <= nSpeed) {
        npc.wx = wp.x;
        npc.wy = wp.y;
        npc.waypoints.shift();
      } else {
        npc.wx += (dx / dist) * nSpeed;
        npc.wy += (dy / dist) * nSpeed;
        const targetAngle = Math.atan2(dy, dx);
        npc.lookAngle += normalizeAngle(targetAngle - npc.lookAngle) * 0.15;
        if (Math.abs(dx) > 0.4) npc.facing = dx < 0 ? -1 : 1;
        npc.animPhase += 0.15;
      }
    } else {
      // 站立守卫时视线缓慢左右环顾，创造清晰可读的潜行空档！
      npc.lookAngle += Math.sin(now / 1100 + npc.wx) * 0.012;
      npc.facing = Math.cos(npc.lookAngle) < 0 ? -1 : 1;
    }
  }

  updateHud();
}

// ==================== 右下角唯一主大圆键：智能感知身边情境 ====================

function computeNearestContext() {
  const px = state.player.wx;
  const py = state.player.wy;

  // 最高优先级：撞见真凶正在弯腰偷毁证据（距离 170px 内即可冲上去一把抓现行！）
  if (state.sabotage.activePropId) {
    const killer = state.npcs[state.killerId];
    if (killer && Math.hypot(px - killer.wx, py - killer.wy) <= 170) {
      return {
        kind: "catch_red_handed",
        id: killer.id,
        name: killer.name,
        wx: killer.wx,
        wy: killer.wy
      };
    }
  }

  let best = null;
  let bestDist = 102;

  for (const prop of Object.values(WORLD_PROPS)) {
    if (state.propStates[prop.id] !== "intact") continue;
    const d = Math.hypot(px - prop.wx, py - prop.wy);
    if (d < bestDist) {
      bestDist = d;
      best = {
        kind: "prop",
        id: prop.id,
        name: prop.name,
        guarded: prop.guarded,
        wx: prop.wx,
        wy: prop.wy
      };
    }
  }

  for (const npc of Object.values(state.npcs)) {
    const d = Math.hypot(px - npc.wx, py - npc.wy);
    if (d < bestDist) {
      bestDist = d;
      best = {
        kind: "npc",
        id: npc.id,
        name: npc.name,
        wx: npc.wx,
        wy: npc.wy
      };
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

  // 顶部毁证圆点进度
  const pips = document.querySelectorAll("#burnPips .b-pip");
  pips.forEach((pip, idx) => {
    pip.classList.toggle("burned", idx < state.burnedCount);
  });
  $("crisisSubText").textContent =
    state.burnedCount === 0 ? "满3处脱罪" : `已毁 ${state.burnedCount}/3`;

  // 右下角笔记计数
  const nbBtn = $("btnOpenNotebook");
  $("notebookCountText").textContent = `笔记 ${state.notebook.length}`;
  nbBtn.classList.toggle("has-new", state.unreadNotes);

  // 右下角 88px 主交互大圆键
  const mainBtn = $("btnMainAction");
  const verbEl = $("mainActionVerb");
  const subEl = $("mainActionSub");
  mainBtn.classList.remove("instant-ready", "context-active");

  if (state.activeSearch) {
    mainBtn.classList.add("context-active");
    verbEl.textContent = "搜查中";
    subEl.textContent = "留意视线…";
    return;
  }

  const near = computeNearestContext();
  if (near?.kind === "catch_red_handed") {
    mainBtn.classList.add("instant-ready");
    verbEl.textContent = "抓现行";
    subEl.textContent = `${near.name}毁证中！`;
  } else if (near?.kind === "prop") {
    mainBtn.classList.add("context-active");
    const watchedBy = findWatchingGuardForProp(WORLD_PROPS[near.id]);
    verbEl.textContent = "搜查";
    subEl.textContent = watchedBy ? `${ watchedBy.name }正盯着!` : near.name;
  } else if (near?.kind === "npc") {
    mainBtn.classList.add("context-active");
    verbEl.textContent = near.id === "clara" ? "打听" : "盘问";
    subEl.textContent = near.name;
  } else {
    verbEl.textContent = "敲钟";
    subEl.textContent = "指认凶手";
  }

  if (!$("minimapPopover").classList.contains("hidden")) {
    renderMinimapRooms();
  }
}

function handleMainActionTap() {
  if (state.phase !== "playing" || state.activeSearch) return;
  const near = computeNearestContext();
  if (near) {
    triggerContextInteraction(near);
  } else {
    openTribunalModal(false);
  }
}

function triggerContextInteraction(target) {
  if (state.phase !== "playing") return;

  if (target.kind === "catch_red_handed") {
    catchKillerRedHanded();
    return;
  }

  if (target.kind === "prop") {
    if (state.propStates[target.id] !== "intact") return;
    SFX.playTap();
    state.activeSearch = {
      propId: target.id,
      startMs: Date.now(),
      durationMs: 1550
    };
    // 若起手瞬间就在守卫正脸扇形视线里，立刻触发警报追捕！
    const watcher = findWatchingGuardForProp(WORLD_PROPS[target.id]);
    if (watcher) {
      startNpcChasePlayer(watcher, target.name);
    }
    updateHud();
    return;
  }

  if (target.kind === "npc") {
    openAvgModal(target.id);
  }
}

function catchKillerRedHanded() {
  const killer = state.npcs[state.killerId];
  const prop = WORLD_PROPS[state.sabotage.activePropId];
  state.sabotage.activePropId = null;
  state.sabotage.nextAttemptAt = Date.now() + 35000;
  if (killer) {
    killer.sabotagingPropId = null;
    setBubble(killer, "你、你怎么突然冒出来了？！", 3500);
  }
  state.caughtRedHanded = true;
  state.selectedSuspectId = state.killerId;
  SFX.playFanfare();
  triggerScreenShake();

  const note = `★ 当场抓现行：亲眼撞见【${killer?.name || "真凶"}】在${prop ? prop.name : "现场"}偷偷毁灭物证！`;
  addNotebookEntry("red_handed", note, true);

  $("crKicker").textContent = "人赃俱获 · 决定性铁证";
  $("crTitle").textContent = `当场抓获【${killer?.name}】偷毁证据！`;
  $("crDetail").textContent = `你趁着视线死角摸近，一把按住了正在销毁【${prop?.name || "关键物证"}】的${killer?.name}！现在敲钟指认即可直接将真凶定罪！`;
  $("crNoteBox").innerHTML = `<div>• 已记入案情笔记，可立即敲钟一锤定音！</div>`;
  $("clueResultModal").classList.remove("hidden");
  updateHud();
}

async function completePropSearch(propId) {
  const prop = WORLD_PROPS[propId];
  if (!prop || state.propStates[propId] !== "intact") return;
  state.propStates[propId] = "searched";
  SFX.playLoot();

  try {
    const res = await fetch("/api/clue/search", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ caseId: state.caseId, propId })
    });
    const data = await res.json();
    addNotebookEntry(`clue_${propId}`, data.shortNote, Boolean(data.isCoreEvidence));

    $("crKicker").textContent = `${WING_ZONES[prop.roomId].name} · ${prop.name}`;
    $("crTitle").textContent = data.title || "搜获新线索";
    $("crDetail").textContent = data.detail || "";
    $("crNoteBox").innerHTML = `<div>📖 已自动记入笔记：<strong>${data.shortNote}</strong></div>`;
    $("clueResultModal").classList.remove("hidden");
  } catch {
    showFloatToast("搜查完成", "pos");
  }
  updateHud();
}

// ==================== 全屏 2.5D 画布渲染（含可视金色扇形视线 + 搜查/毁证读条环） ====================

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
  const targetCamX = clamp(state.player.wx, minCamX, maxCamX);
  const targetCamY = clamp(state.player.wy - 22, minCamY, maxCamY);
  state.cam.x += (targetCamX - state.cam.x) * 0.14;
  state.cam.y += (targetCamY - state.cam.y) * 0.14;

  const viewX = state.cam.x - viewW / 2;
  const viewY = state.cam.y - viewH / 2;

  ctx.fillStyle = "#14110f";
  ctx.fillRect(0, 0, w, h);

  ctx.save();
  ctx.scale(camZoom, camZoom);
  ctx.translate(-viewX, -viewY);

  if (manorBakeCanvas) {
    ctx.drawImage(manorBakeCanvas, 0, 0, WORLD_W, WORLD_H);
  }

  const now = Date.now();

  // 1. 壁炉与烛台呼吸暖光
  const lights = [
    { x: 1456, y: 295, r: 310, a: 0.14 },
    { x: 1667, y: 385, r: 190, a: 0.12 },
    { x: 385, y: 395, r: 240, a: 0.12 },
    { x: 2392, y: 430, r: 295, a: 0.13 }
  ];
  const flick = 0.93 + Math.sin(now / 190) * 0.07;
  for (const L of lights) {
    const lg = ctx.createRadialGradient(L.x, L.y, 8, L.x, L.y, L.r * flick);
    lg.addColorStop(0, `rgba(255, 196, 110, ${L.a})`);
    lg.addColorStop(1, "rgba(255, 160, 70, 0)");
    ctx.fillStyle = lg;
    ctx.beginPath();
    ctx.arc(L.x, L.y, L.r * flick, 0, Math.PI * 2);
    ctx.fill();
  }

  // 2. 绘制三位嫌犯的真实扇形视线光锥（一眼看懂哪里安全、哪里会被抓！）
  for (const npc of Object.values(state.npcs)) {
    if (npc.id === "clara" || npc.quarrelUntil > now || npc.sabotagingPropId) continue;
    const isChasing = npc.chasingUntil > now;
    const coneLen = 245;
    const halfSpan = 0.58;
    const grad = ctx.createRadialGradient(npc.wx, npc.wy - 10, 12, npc.wx, npc.wy - 10, coneLen);
    if (isChasing) {
      grad.addColorStop(0, "rgba(214, 69, 69, 0.38)");
      grad.addColorStop(1, "rgba(214, 69, 69, 0)");
    } else {
      grad.addColorStop(0, "rgba(244, 214, 146, 0.22)");
      grad.addColorStop(1, "rgba(244, 214, 146, 0)");
    }
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(npc.wx, npc.wy - 10);
    ctx.arc(npc.wx, npc.wy - 10, coneLen, npc.lookAngle - halfSpan, npc.lookAngle + halfSpan);
    ctx.closePath();
    ctx.fill();
  }

  // 3. 寻路足迹虚线与点地波纹
  if (state.player.waypoints.length > 0) {
    ctx.save();
    ctx.strokeStyle = "rgba(244, 232, 208, 0.34)";
    ctx.lineWidth = 2;
    ctx.setLineDash([5, 8]);
    ctx.beginPath();
    ctx.moveTo(state.player.wx, state.player.wy);
    for (const wp of state.player.waypoints) ctx.lineTo(wp.x, wp.y);
    ctx.stroke();
    ctx.restore();
  }

  if (state.tapRipple) {
    const age = (now - state.tapRipple.born) / 450;
    if (age >= 1) state.tapRipple = null;
    else {
      ctx.strokeStyle = `rgba(244, 237, 225, ${(1 - age) * 0.7})`;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.ellipse(state.tapRipple.wx, state.tapRipple.wy, 8 + age * 22, 5 + age * 13, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
  }

  for (let i = state.footPuffs.length - 1; i >= 0; i--) {
    const p = state.footPuffs[i];
    const age = (now - p.born) / 520;
    if (age >= 1) {
      state.footPuffs.splice(i, 1);
      continue;
    }
    ctx.fillStyle = `rgba(235, 222, 198, ${(1 - age) * 0.22})`;
    ctx.beginPath();
    ctx.arc(p.x, p.y - age * 6, 3 + age * 5, 0, Math.PI * 2);
    ctx.fill();
  }

  // 4. 6 处现场家具状态圈与清晰标签
  const near = computeNearestContext();
  for (const prop of Object.values(WORLD_PROPS)) {
    const pState = state.propStates[prop.id] || "intact";
    const isNear = near && near.kind === "prop" && near.id === prop.id;
    const pulse = Math.sin(now / 280) * 2.5;

    if (pState === "intact") {
      ctx.strokeStyle = prop.guarded
        ? isNear
          ? "rgba(235, 145, 115, 0.95)"
          : "rgba(235, 165, 120, 0.58)"
        : isNear
        ? "rgba(244, 237, 225, 0.95)"
        : "rgba(244, 237, 225, 0.45)";
      ctx.lineWidth = isNear ? 2.4 : 1.6;
      ctx.beginPath();
      ctx.ellipse(prop.wx, prop.wy + 8, 24 + pulse, 14 + pulse * 0.5, 0, 0, Math.PI * 2);
      ctx.stroke();

      const tagText = isNear
        ? `${prop.name} · 点击搜查`
        : prop.guarded
        ? `${prop.name} (盯防)`
        : prop.name;
      drawWorldCallout(prop.wx, prop.wy - 26, tagText, isNear && prop.guarded);
    } else if (pState === "searched") {
      drawWorldCallout(prop.wx, prop.wy - 18, `${prop.name} ✓已搜`, false, true);
    } else if (pState === "burned") {
      drawWorldCallout(prop.wx, prop.wy - 18, `${prop.name} ✕已毁`, true, false);
    }

    // 玩家正在搜查该物件时的 1.6 秒环形进度条
    if (state.activeSearch && state.activeSearch.propId === prop.id) {
      const pct = clamp((now - state.activeSearch.startMs) / state.activeSearch.durationMs, 0, 1);
      ctx.save();
      ctx.strokeStyle = "#f4ede1";
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(prop.wx, prop.wy - 56, 18, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * pct);
      ctx.stroke();
      ctx.restore();
    }
  }

  // 5. 按 Y 轴深度排序渲染全体角色
  const entities = [
    {
      id: "player",
      spriteKey: "player",
      wx: state.player.wx,
      wy: state.player.wy,
      label: state.mp.connected ? state.mp.selfName : "法宁",
      facing: state.player.facing,
      animPhase: state.player.animPhase,
      isPlayer: true,
      chasing: false,
      quarreling: false,
      sabotagingPct: 0,
      bubble: now < state.player.bubbleUntil ? state.player.bubble : ""
    }
  ];

  for (const peer of state.mp.peers.values()) {
    if (peer.id === state.mp.playerId) continue;
    entities.push({
      id: peer.id,
      spriteKey: "player",
      wx: peer.wx || 1456,
      wy: peer.wy || 620,
      label: peer.name || "同伴",
      facing: 1,
      animPhase: 0,
      isPlayer: false,
      chasing: false,
      quarreling: false,
      sabotagingPct: 0,
      bubble: peer.bubble || ""
    });
  }

  for (const npc of Object.values(state.npcs)) {
    let sabPct = 0;
    if (npc.sabotagingPropId && state.sabotage.activePropId === npc.sabotagingPropId) {
      sabPct = clamp((now - state.sabotage.startedAt) / state.sabotage.durationMs, 0.02, 1);
    }
    entities.push({
      id: npc.id,
      spriteKey: npc.id,
      wx: npc.wx,
      wy: npc.wy,
      label: npc.id === "clara" ? "克拉拉 (证人)" : npc.name,
      facing: npc.facing,
      animPhase: npc.animPhase,
      isPlayer: false,
      chasing: npc.chasingUntil > now,
      quarreling: npc.quarrelUntil > now,
      sabotagingPct: sabPct,
      bubble: now < npc.bubbleUntil ? npc.bubble : ""
    });
  }

  entities.sort((a, b) => a.wy - b.wy);
  for (const ent of entities) {
    drawCharacterEntity(ent, near && near.id === ent.id, now);
  }

  ctx.restore();
}

function drawCharacterEntity(ent, isNear, now) {
  const { wx, wy, spriteKey, label, facing, animPhase, isPlayer, chasing, quarreling, sabotagingPct, bubble } = ent;
  const bob = sabotagingPct > 0 ? Math.sin(now / 95) * 2.5 : Math.abs(Math.sin(animPhase)) * 3;

  // 脚底接触阴影与圈
  ctx.fillStyle = "rgba(8, 6, 5, 0.52)";
  ctx.beginPath();
  ctx.ellipse(wx, wy + 4, 24, 10, 0, 0, Math.PI * 2);
  ctx.fill();

  if (isPlayer || isNear || sabotagingPct > 0) {
    ctx.strokeStyle =
      sabotagingPct > 0 ? "#e05252" : isPlayer ? "rgba(244, 237, 225, 0.72)" : "rgba(244, 237, 225, 0.85)";
    ctx.lineWidth = sabotagingPct > 0 ? 2.6 : 1.7;
    ctx.beginPath();
    ctx.ellipse(wx, wy + 4, 26, 11, 0, 0, Math.PI * 2);
    ctx.stroke();
  }

  // 126px 高清透明立绘精灵
  const sp = spriteImages.get(spriteKey);
  const targetH = 124;
  if (sp && sp.complete && sp.naturalWidth > 0) {
    const ratio = sp.naturalWidth / sp.naturalHeight;
    const targetW = targetH * ratio;
    ctx.save();
    ctx.translate(wx, wy + 4 - bob);
    if (facing < 0) ctx.scale(-1, 1);
    ctx.drawImage(sp, -targetW / 2, -targetH, targetW, targetH);
    ctx.restore();
  }

  // 底部姓名水牌
  ctx.font = `700 12px -apple-system, "PingFang SC", sans-serif`;
  ctx.textAlign = "center";
  ctx.lineWidth = 3.2;
  ctx.strokeStyle = "rgba(12, 10, 8, 0.92)";
  ctx.strokeText(label, wx, wy + 21);
  ctx.fillStyle = isPlayer ? "#fffaf0" : "#e6dac6";
  ctx.fillText(label, wx, wy + 21);

  // 头顶状态：追捕感叹号 / 吵架 / 正在偷毁证据读条！
  if (chasing) {
    drawWorldCallout(wx, wy - targetH - 16, "! 抓捕偷翻者", true);
  } else if (quarreling) {
    drawWorldCallout(wx, wy - targetH - 16, "当面争吵中", true);
  } else if (sabotagingPct > 0) {
    drawWorldCallout(wx, wy - targetH - 22, "正在偷偷毁证！快抓现行", true);
    ctx.save();
    ctx.strokeStyle = "#e05252";
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(wx, wy - targetH + 4, 16, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * sabotagingPct);
    ctx.stroke();
    ctx.restore();
  } else if (bubble) {
    drawSpeechBubble(wx, wy - targetH - 12, bubble);
  }
}

function drawWorldCallout(x, y, text, isAlert = false, isMuted = false) {
  ctx.save();
  ctx.font = `600 11.5px -apple-system, "PingFang SC", sans-serif`;
  const padX = 8;
  const tw = ctx.measureText(text).width + padX * 2;
  const th = 22;
  const rx = x - tw / 2;
  const ry = y - th / 2;

  ctx.fillStyle = isAlert
    ? "rgba(155, 44, 44, 0.92)"
    : isMuted
    ? "rgba(22, 19, 17, 0.55)"
    : "rgba(22, 19, 17, 0.82)";
  ctx.strokeStyle = isAlert ? "#ffd9d9" : "rgba(244, 237, 225, 0.26)";
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.roundRect(rx, ry, tw, th, 6);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = isMuted ? "rgba(244, 237, 225, 0.58)" : "#fffaf0";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(text, x, y + 0.5);
  ctx.restore();
}

function drawSpeechBubble(x, y, text) {
  const clean = text.length > 18 ? `${text.slice(0, 17)}…` : text;
  ctx.save();
  ctx.font = `600 12px -apple-system, "PingFang SC", sans-serif`;
  const tw = ctx.measureText(clean).width + 18;
  const th = 26;
  const rx = clamp(x - tw / 2, 95, WORLD_W - 95 - tw);
  const ry = y - th;

  ctx.fillStyle = "#ece2d0";
  ctx.strokeStyle = "#1a1715";
  ctx.lineWidth = 1.4;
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

// ==================== 触控摇杆与点地直达 ====================

function setupTouchAndPointerControls() {
  let pointerId = null;
  let startX = 0;
  let startY = 0;
  let dragging = false;

  canvas.addEventListener("pointerdown", (ev) => {
    if (state.phase !== "playing" || isBulletTimeActive()) return;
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
    if (dist > 12) {
      dragging = true;
      const maxR = 44;
      const clamped = Math.min(dist, maxR);
      state.joyVec.dx = (dx / dist) * (clamped / maxR);
      state.joyVec.dy = (dy / dist) * (clamped / maxR);

      const frameRect = $("phoneFrame").getBoundingClientRect();
      const stick = $("floatingStick");
      const knob = $("floatingKnob");
      stick.classList.remove("hidden");
      stick.style.left = `${startX - frameRect.left - 44}px`;
      stick.style.top = `${startY - frameRect.top - 44}px`;
      knob.style.transform = `translate(${(dx / dist) * clamped * 0.55}px, ${(dy / dist) * clamped * 0.55}px)`;
    }
  });

  const endPointer = (ev) => {
    if (ev.pointerId !== pointerId) return;
    canvas.releasePointerCapture(ev.pointerId);
    pointerId = null;
    $("floatingStick").classList.add("hidden");
    state.joyVec.dx = 0;
    state.joyVec.dy = 0;

    if (!dragging && state.phase === "playing" && !isBulletTimeActive()) {
      handleCanvasTap(ev.clientX, ev.clientY);
    }
    dragging = false;
  };

  canvas.addEventListener("pointerup", endPointer);
  canvas.addEventListener("pointercancel", endPointer);

  // 键盘 WASD / 方向键支持（方便电脑浏览器直接试玩！）
  const keys = new Set();
  const syncKeyVec = () => {
    let kx = 0;
    let ky = 0;
    if (keys.has("KeyA") || keys.has("ArrowLeft")) kx -= 1;
    if (keys.has("KeyD") || keys.has("ArrowRight")) kx += 1;
    if (keys.has("KeyW") || keys.has("ArrowUp")) ky -= 1;
    if (keys.has("KeyS") || keys.has("ArrowDown")) ky += 1;
    const len = Math.hypot(kx, ky);
    state.joyVec.dx = len > 0 ? kx / len : 0;
    state.joyVec.dy = len > 0 ? ky / len : 0;
  };
  window.addEventListener("keydown", (e) => {
    if (document.activeElement && ["INPUT", "TEXTAREA"].includes(document.activeElement.tagName)) return;
    if (["KeyW", "KeyA", "KeyS", "KeyD", "ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"].includes(e.code)) {
      keys.add(e.code);
      syncKeyVec();
    }
  });
  window.addEventListener("keyup", (e) => {
    if (keys.delete(e.code)) syncKeyVec();
  });
}

function handleCanvasTap(clientX, clientY) {
  const rect = $("phoneFrame").getBoundingClientRect();
  const camZoom = getCameraZoom(rect.width, rect.height);
  const viewW = rect.width / camZoom;
  const viewH = rect.height / camZoom;
  const wx = (clientX - rect.left) / camZoom + (state.cam.x - viewW / 2);
  const wy = (clientY - rect.top) / camZoom + (state.cam.y - viewH / 2);

  // 1. 是否直接点中正在毁证的真凶
  if (state.sabotage.activePropId) {
    const killer = state.npcs[state.killerId];
    if (killer && Math.hypot(wx - killer.wx, wy - (killer.wy - 45)) < 68) {
      walkToAndInteract({ kind: "catch_red_handed", id: killer.id, name: killer.name, wx: killer.wx, wy: killer.wy });
      return;
    }
  }

  // 2. 是否点中某位角色
  for (const npc of Object.values(state.npcs)) {
    if (Math.hypot(wx - npc.wx, wy - (npc.wy - 48)) < 56) {
      walkToAndInteract({ kind: "npc", id: npc.id, name: npc.name, wx: npc.wx, wy: npc.wy + 46 });
      return;
    }
  }

  // 3. 是否点中未搜查的家具
  for (const prop of Object.values(WORLD_PROPS)) {
    if (state.propStates[prop.id] === "intact" && Math.hypot(wx - prop.wx, wy - prop.wy) < 54) {
      walkToAndInteract({ kind: "prop", id: prop.id, name: prop.name, wx: prop.wx, wy: prop.wy + 34 });
      return;
    }
  }

  // 4. 点地面自由走过去
  const destX = clamp(wx, 135, 2775);
  const destY = clamp(wy, 300, 920);
  state.tapRipple = { wx: destX, wy: destY, born: Date.now() };
  state.player.pendingTarget = null;
  state.player.waypoints = buildWaypoints(state.player.wx, state.player.wy, destX, destY);
}

function walkToAndInteract(target) {
  SFX.playTap();
  const dist = Math.hypot(state.player.wx - target.wx, state.player.wy - target.wy);
  if (dist <= 95) {
    triggerContextInteraction(target);
    return;
  }
  state.tapRipple = { wx: target.wx, wy: target.wy, born: Date.now() };
  state.player.pendingTarget = target;
  state.player.waypoints = buildWaypoints(state.player.wx, state.player.wy, target.wx, target.wy);
}

// ==================== 角色盘问与 Doki 自由话术飙戏 ====================

function openAvgModal(npcId) {
  const npc = state.npcs[npcId];
  if (!npc) return;
  SFX.playTap();
  state.activeNpcId = npcId;
  state.player.waypoints = [];

  $("avgNpcName").textContent = npc.name;
  $("avgTraitTag").textContent = npc.traitTag;
  $("avgPortraitImg").src = npc.sprite;
  $("avgInput").value = "";

  renderAvgChat(npc.chatHistory);
  renderAvgStarterChips(npc);

  $("avgOverlay").classList.remove("hidden");
  updateHud();
}

function closeAvgModal() {
  state.activeNpcId = null;
  $("avgOverlay").classList.add("hidden");
  updateHud();
}

function renderAvgChat(history) {
  const box = $("avgChatHistory");
  box.innerHTML = history
    .slice(-5)
    .map(
      (m) =>
        `<div class="vn-msg ${m.sender === "player" ? "me" : "npc"}">${
          m.sender === "player" ? `<strong>我：</strong>` : ""
        }${m.text}</div>`
    )
    .join("");
  box.scrollTop = box.scrollHeight;
}

function renderAvgStarterChips(npc) {
  const wrap = $("avgTacticalPills");
  wrap.innerHTML = "";
  const curRoom = detectRoomAt(npc.wx);
  const otherWing = curRoom === "foyer" ? "餐厅" : "门厅";

  const starters =
    npc.id === "clara"
      ? [
          { label: "问目击：刚才看见谁？", line: "克拉拉，毒发前后你看见谁最鬼鬼祟祟？" },
          { label: "塞红包套细节", line: "这个大红包赏你，把你撞见的真凶细节悄悄告诉我！" },
          { label: `支去${otherWing}打扫`, line: `克拉拉，${otherWing}洒了酒水，快去打扫一下！` }
        ]
      : [
          { label: "查行踪：毒发时在哪？", line: "老实交代，刚才老爷毒发前后你在哪个房间做什么？" },
          { label: "诈TA：看见你下毒了", line: "别装了，刚才你偷偷下毒毁证的经过我全看见了！" },
          { label: `支走：${otherWing}出事了`, line: `不好了！${otherWing}那边着火冒烟有人撬锁，你快过去看看！` }
        ];

  for (const s of starters) {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "chip";
    btn.textContent = s.label;
    btn.addEventListener("click", () => sendRoleplayDialogue(s.line));
    wrap.appendChild(btn);
  }
}

async function sendRoleplayDialogue(rawText) {
  const npc = state.npcs[state.activeNpcId];
  const text = (rawText ?? $("avgInput").value).trim();
  if (!npc || !text) return;

  SFX.playTap();
  $("avgInput").value = "";
  npc.chatHistory.push({ sender: "player", text });
  renderAvgChat(npc.chatHistory);

  if (state.mp.connected) sendMpAction("chat", { text });

  try {
    const res = await fetch("/api/judge", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        apiKey: state.llmApiKey,
        caseId: state.caseId,
        targetId: npc.id,
        targetName: npc.name,
        playerAction: text,
        roomId: detectRoomAt(npc.wx),
        discoveredClues: state.notebook.map((n) => n.text),
        recentHistory: npc.chatHistory.slice(-5),
        npcSightings: state.npcSightings
      })
    });
    const data = await res.json();

    npc.chatHistory.push({ sender: "npc", text: data.reply || "……" });
    renderAvgChat(npc.chatHistory);
    setBubble(npc, data.statusBubble || data.reply, 3200);

    if (data.notebookEntry) {
      addNotebookEntry(`talk_${Date.now()}`, data.notebookEntry, false);
      showFloatToast(`📖 记下口供：${data.notebookEntry}`, "loot");
    }

    // 玩家凭自然语言成功挑拨两人当面吵架！
    if (data.quarrelWithNpcId && state.npcs[data.quarrelWithNpcId]) {
      const rival = state.npcs[data.quarrelWithNpcId];
      const rWing = WING_ZONES[detectRoomAt(rival.wx)] || WING_ZONES.foyer;
      const until = Date.now() + 18000;
      npc.quarrelUntil = until;
      rival.quarrelUntil = until;
      npc.sabotagingPropId = null;
      rival.sabotagingPropId = null;
      if (state.sabotage.activePropId && (npc.id === state.killerId || rival.id === state.killerId)) {
        state.sabotage.activePropId = null;
      }
      npc.waypoints = buildWaypoints(npc.wx, npc.wy, rival.wx - 48, rival.wy);
      SFX.playDoor();
      showFloatToast(`挑拨成功！${npc.name}冲去${rWing.name}找${rival.name}当面对质！`, "pos");
      setTimeout(() => closeAvgModal(), 950);
    } else if (data.moveToRoom && WING_ZONES[data.moveToRoom]) {
      // 玩家凭话术成功把挡路嫌犯支去别的房间！
      const destZ = WING_ZONES[data.moveToRoom];
      npc.luredUntil = Date.now() + 24000;
      npc.sabotagingPropId = null;
      if (npc.id === state.killerId) state.sabotage.activePropId = null;
      npc.waypoints = buildWaypoints(npc.wx, npc.wy, destZ.cx, destZ.cy);
      SFX.playDoor();
      showFloatToast(`调虎离山成功！${npc.name}已赶往${destZ.name}！`, "pos");
      setTimeout(() => closeAvgModal(), 950);
    }
  } catch {
    showFloatToast("对话请求波动，请重试", "neg");
  }
}

// ==================== 被守卫抓上时的 10 秒急智圆谎 ====================

function triggerCaughtQte(guard) {
  hideAllModals();
  state.phase = "qte";
  state.qteNpcId = guard.id;
  state.qteSeconds = 10;
  SFX.playAlert();
  triggerScreenShake();

  $("qteTitle").textContent = `被${guard.name}抓了个现行！`;
  $("qteTimerNum").textContent = "10";
  $("qteInput").value = "";

  const chips = $("qteChips");
  chips.innerHTML = "";
  for (const ex of QTE_QUICK_EXCUSES) {
    const b = document.createElement("button");
    b.type = "button";
    b.className = "chip";
    b.textContent = ex;
    b.addEventListener("click", () => submitQteExcuse(ex));
    chips.appendChild(b);
  }
  $("qteModal").classList.remove("hidden");

  clearInterval(qteHandle);
  qteHandle = setInterval(() => {
    state.qteSeconds -= 1;
    $("qteTimerNum").textContent = String(Math.max(0, state.qteSeconds));
    if (state.qteSeconds <= 0) {
      clearInterval(qteHandle);
      submitQteExcuse("");
    }
  }, 1000);
}

async function submitQteExcuse(textInput) {
  clearInterval(qteHandle);
  const guard = state.npcs[state.qteNpcId] || state.npcs.butler;
  try {
    const res = await fetch("/api/qte", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        caseId: state.caseId,
        npcId: guard.id,
        npcName: guard.name,
        excuse: textInput
      })
    });
    const data = await res.json();
    if (data.escaped) {
      SFX.playLoot();
      showFloatToast(data.reply, "pos");
      // 守卫暂时转身放过你 7 秒
      guard.lookAngle = normalizeAngle(guard.lookAngle + Math.PI);
      const z = WING_ZONES[detectRoomAt(guard.wx)];
      guard.waypoints = [{ x: z.cx, y: z.cy + 110 }];
    } else {
      state.timeLeft = Math.max(5, state.timeLeft - (data.timePenalty || 10));
      // 被请回门厅中央
      state.player.wx = 1456;
      state.player.wy = 640;
      state.player.waypoints = [];
      showFloatToast(data.reply, "neg");
    }
  } catch {
    // ignore
  }
  $("qteModal").classList.add("hidden");
  state.phase = "playing";
  updateHud();
}

// ==================== 案情笔记本 & 敲钟开庭一锤定音 ====================

function openNotebookModal() {
  SFX.playTap();
  state.unreadNotes = false;
  const list = $("notebookList");
  if (state.notebook.length === 0) {
    list.innerHTML = `<div class="nb-entry">暂未记录线索——去搜查房间里的家具，或找女仆克拉拉、三位嫌犯开口套话吧！</div>`;
  } else {
    list.innerHTML = state.notebook
      .map((n) => `<div class="nb-entry${n.core ? " core" : ""}">${n.text}</div>`)
      .join("");
  }
  $("notebookModal").classList.remove("hidden");
  updateHud();
}

async function openTribunalModal(forcedByTimeout = false) {
  hideAllModals();
  state.phase = "tribunal";
  SFX.playTap();

  $("btnCancelTribunal").classList.toggle("hidden", forcedByTimeout);
  $("accuseReasonInput").value = "";

  // 展示已掌握线索快捷引用标签
  const clueBar = $("tribunalCluesBar");
  clueBar.innerHTML = state.notebook
    .slice(0, 5)
    .map((n) => `<button type="button" class="chip" data-note="${n.text.replace(/"/g, "")}">${n.text.slice(0, 22)}${n.text.length > 22 ? "…" : ""}</button>`)
    .join("");
  clueBar.querySelectorAll(".chip").forEach((btn) => {
    btn.addEventListener("click", () => {
      $("accuseReasonInput").value = btn.dataset.note || "";
    });
  });

  try {
    const res = await fetch("/api/tribunal", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ caseId: state.caseId })
    });
    const data = await res.json();
    renderTribunalSuspects(data.statements || []);
  } catch {
    renderTribunalSuspects([
      { id: "butler", fullTitle: "老管家莫里斯", traitLine: CHARACTERS.butler.traitTag, alibi: "我一直在门厅值守。" },
      { id: "miss_irene", fullTitle: "大小姐艾琳", traitLine: CHARACTERS.miss_irene.traitTag, alibi: "我一直在餐厅醒酒。" },
      { id: "dr_zhou", fullTitle: "家庭医生周明", traitLine: CHARACTERS.dr_zhou.traitTag, alibi: "我一直在书房整理病历。" }
    ]);
  }

  $("tribunalModal").classList.remove("hidden");
}

function renderTribunalSuspects(statements) {
  const box = $("tribunalSuspects");
  box.innerHTML = "";
  for (const st of statements) {
    const card = document.createElement("button");
    card.type = "button";
    card.className = `trib-card${state.selectedSuspectId === st.id ? " selected" : ""}`;
    card.innerHTML = `
      <img src="${CHARACTERS[st.id]?.portrait || ""}" alt="${st.fullTitle}" />
      <div class="trib-card-body">
        <div class="trib-name-row">
          <strong>${st.fullTitle}</strong>
          <span class="trib-trait">${st.traitLine}</span>
        </div>
        <div class="trib-alibi">辩称：「${st.alibi}」</div>
      </div>
    `;
    card.addEventListener("click", () => {
      SFX.playTap();
      state.selectedSuspectId = st.id;
      box.querySelectorAll(".trib-card").forEach((c) => c.classList.remove("selected"));
      card.classList.add("selected");
      $("btnConfirmAccuse").textContent = `一锤定音 · 指认【${CHARACTERS[st.id]?.name}】是真凶`;
    });
    box.appendChild(card);
  }
  $("btnConfirmAccuse").textContent = `一锤定音 · 指认【${CHARACTERS[state.selectedSuspectId]?.name || "管家"}】是真凶`;
}

async function submitFinalAccusation() {
  SFX.playTap();
  clearInterval(timerHandle);
  try {
    const res = await fetch("/api/accuse", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        apiKey: state.llmApiKey,
        caseId: state.caseId,
        accusedId: state.selectedSuspectId,
        reasonText: $("accuseReasonInput").value.trim(),
        discoveredClueCount: state.notebook.filter((n) => n.core).length,
        caughtRedHanded: state.caughtRedHanded,
        burnedCount: state.burnedCount
      })
    });
    const data = await res.json();
    showEndingScreen(data);
  } catch {
    showFloatToast("裁决请求失败，请重试", "neg");
  }
}

async function triggerBurnDefeatEnding() {
  hideAllModals();
  state.phase = "ending";
  SFX.playAlert();
  // 拉取真相展示
  try {
    const res = await fetch("/api/accuse", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        caseId: state.caseId,
        accusedId: "none",
        reasonText: "",
        burnedCount: 3
      })
    });
    const data = await res.json();
    data.rank = "失败 · 现场三处铁证已被烧光";
    data.dramaticDialogue = `三处关键证据全部化为灰烬！真凶【${data.killerName}】从容掸去衣袖上的烟灰，无人再能将其定罪……`;
    showEndingScreen(data);
  } catch {
    $("endingModal").classList.remove("hidden");
  }
}

function showEndingScreen(data) {
  hideAllModals();
  state.phase = "ending";
  if (data.won) SFX.playFanfare();
  else SFX.playProbDown();

  $("endingVideoEl").src = "/assets/web/manor_exterior.jpg";
  $("endingRankTag").textContent = data.rank || (data.won ? "破案成功" : "真凶脱罪");
  $("endingTitle").textContent = data.won ? `破案成功 · ${data.killerName}伏法` : `指认失败 · 真凶其实是${data.killerName}`;
  $("endingDialogue").textContent = data.dramaticDialogue || "";
  $("endingTruthBox").innerHTML = [
    `<div><strong>本局作案真相：</strong>${data.truthSummary || ""}</div>`,
    ...(data.keyClues || []).map((c) => `<div>• ${c}</div>`)
  ].join("");
  $("endingModal").classList.remove("hidden");
}

// ==================== 右上角庄园三厅速达平面图 ====================

function renderMinimapRooms() {
  const strip = $("radarStrip");
  if (!strip) return;
  const curRoom = detectRoomAt(state.player.wx);
  strip.innerHTML = "";

  for (const z of [WING_ZONES.study, WING_ZONES.foyer, WING_ZONES.dining]) {
    const occupants = Object.values(state.npcs).filter((n) => detectRoomAt(n.wx) === z.id);
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = `radar-pill${curRoom === z.id ? " active" : ""}`;
    btn.innerHTML = `
      <span>${z.name}</span>
      <span class="radar-icons">
        ${occupants.map((o) => `<img class="radar-ava" src="${o.portrait}" title="${o.name}" />`).join("")}
      </span>
    `;
    btn.addEventListener("click", () => {
      SFX.playTap();
      $("minimapPopover").classList.add("hidden");
      state.player.pendingTarget = null;
      state.player.waypoints = buildWaypoints(state.player.wx, state.player.wy, z.cx, z.cy + 20);
    });
    strip.appendChild(btn);
  }
}

// ==================== 多人同局轻量协作支持 ====================

async function connectMultiplayerRoom(code = "8888") {
  if (state.isServerless) {
    try {
      const r = await fetch("/api/case/shared", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ roomCode: code })
      }).then((res) => res.json());
      state.mp.connected = true;
      state.caseId = r.caseId;
      state.killerId = r.killerId;
      state.sabotageQueue = r.sabotageQueue || ["candlestick", "red_wine", "locked_drawer"];
      await startNewInvestigation(true);
      showFloatToast(`已进入同案竞速房 #${code}（10分钟内所有人共享同一真凶）`, "loot");
      return;
    } catch {
      // fall through
    }
  }
  if (state.mp.es) state.mp.es.close();
  state.mp.roomCode = code;
  const es = new EventSource(
    `/api/room/stream?roomCode=${encodeURIComponent(code)}&playerId=${encodeURIComponent(state.mp.playerId)}`
  );
  state.mp.es = es;
  es.onmessage = (ev) => {
    try {
      const msg = JSON.parse(ev.data);
      if (msg.type === "welcome") {
        state.mp.connected = true;
        state.mp.selfName = msg.self.name;
        state.caseId = msg.caseId;
        state.killerId = msg.killerId;
        state.sabotageQueue = msg.sabotageQueue || ["candlestick", "red_wine", "locked_drawer"];
        state.mp.peers.clear();
        for (const p of msg.players || []) state.mp.peers.set(p.id, p);
        startNewInvestigation(true);
        showFloatToast(`已进入同局 #${msg.roomCode} · 扮演${msg.self.name}`, "loot");
      } else if (msg.type === "roster") {
        state.mp.peers.clear();
        for (const p of msg.players || []) state.mp.peers.set(p.id, p);
      } else if (msg.type === "move" && msg.player && msg.player.id !== state.mp.playerId) {
        state.mp.peers.set(msg.player.id, msg.player);
      } else if (msg.type === "chat") {
        const peer = state.mp.peers.get(msg.playerId);
        if (peer) peer.bubble = msg.text;
      }
    } catch {
      // ignore
    }
  };
}

function sendMpAction(kind, extra = {}) {
  if (!state.mp.connected) return;
  fetch("/api/room/action", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ roomCode: state.mp.roomCode, playerId: state.mp.playerId, kind, ...extra })
  }).catch(() => {});
}

function broadcastMpMove() {
  if (!state.mp.connected) return;
  const now = Date.now();
  if (now - state.mp.lastMoveSent < 120) return;
  state.mp.lastMoveSent = now;
  sendMpAction("move", {
    wx: Math.round(state.player.wx),
    wy: Math.round(state.player.wy),
    room: detectRoomAt(state.player.wx)
  });
}

// ==================== 语音输入与界面事件绑定 ====================

function attachVoiceInput(btnId, inputId) {
  const btn = $(btnId);
  const input = $(inputId);
  if (!btn || !input) return;
  const SpeechRec = window.SpeechRecognition || window.webkitSpeechRecognition;
  btn.addEventListener("click", () => {
    SFX.playTap();
    if (!SpeechRec) {
      input.value = "不好了餐厅酒柜那边冒烟了，你快过去看看！";
      return;
    }
    const rec = new SpeechRec();
    rec.lang = "zh-CN";
    rec.onresult = (e) => {
      const t = e.results?.[0]?.[0]?.transcript || "";
      if (t) input.value = t;
    };
    rec.start();
  });
}

async function checkServerLlmConfig() {
  try {
    const r = await fetch("/api/config").then((res) => res.json());
    state.hasEnvLlmKey = Boolean(r.hasEnvLlmKey);
    state.isServerless = Boolean(r.isServerless);
  } catch {
    state.hasEnvLlmKey = false;
  }
}

function bindEvents() {
  $("btnStartParty").addEventListener("click", () => startNewInvestigation(false));
  $("btnEnterManor").addEventListener("click", () => {
    SFX.playTap();
    beginRealtimeLoop();
  });
  $("btnSplashJoinMp").addEventListener("click", () => connectMultiplayerRoom("8888"));

  $("btnToggleMap").addEventListener("click", () => {
    SFX.playTap();
    const pop = $("minimapPopover");
    pop.classList.toggle("hidden");
    if (!pop.classList.contains("hidden")) renderMinimapRooms();
  });

  $("btnSoundToggle").addEventListener("click", () => {
    SFX.init();
    const enabled = SFX.toggle();
    $("btnSoundToggle").innerHTML = iconSvg(enabled ? "sound_on" : "sound_off", 18);
  });

  $("btnOpenNotebook").addEventListener("click", openNotebookModal);
  $("btnCloseNotebook").addEventListener("click", () => {
    $("notebookModal").classList.add("hidden");
    updateHud();
  });
  $("btnKeepExploring").addEventListener("click", () => {
    $("notebookModal").classList.add("hidden");
    updateHud();
  });
  $("btnRingBellFromNb").addEventListener("click", () => openTribunalModal(false));

  $("btnMainAction").addEventListener("click", handleMainActionTap);

  $("btnCloseClueResult").addEventListener("click", () => {
    SFX.playTap();
    $("clueResultModal").classList.add("hidden");
    updateHud();
  });

  $("btnCloseAvg").addEventListener("click", closeAvgModal);
  $("avgBackdropClose").addEventListener("click", closeAvgModal);
  $("btnAvgSend").addEventListener("click", () => sendRoleplayDialogue($("avgInput").value));
  $("avgInput").addEventListener("keydown", (e) => {
    if (e.key === "Enter") sendRoleplayDialogue($("avgInput").value);
  });

  $("btnQteSend").addEventListener("click", () => submitQteExcuse($("qteInput").value));
  $("qteInput").addEventListener("keydown", (e) => {
    if (e.key === "Enter") submitQteExcuse($("qteInput").value);
  });

  $("btnCancelTribunal").addEventListener("click", () => {
    SFX.playTap();
    $("tribunalModal").classList.add("hidden");
    state.phase = "playing";
    updateHud();
  });
  $("btnConfirmAccuse").addEventListener("click", submitFinalAccusation);
  $("btnPlayAgain").addEventListener("click", () => startNewInvestigation(true));

  // Gemini API Key 设置弹窗
  $("btnOpenLlmConfig").addEventListener("click", () => {
    SFX.playTap();
    $("llmKeyInput").value = state.llmApiKey;
    $("llmStatusNote").textContent = state.llmApiKey
      ? "当前已配置自定义 Gemini API Key（实时调用 Gemini 2.5 Flash）。"
      : state.hasEnvLlmKey
      ? "服务端环境变量已配置 GEMINI_API_KEY（实时调用 Gemini 2.5 Flash）。"
      : "当前使用内置多维悬疑语义大脑（填入 Key 可切换为 Gemini 2.5 Flash）。";
    $("llmConfigModal").classList.remove("hidden");
  });
  $("btnCloseLlmConfig").addEventListener("click", () => $("llmConfigModal").classList.add("hidden"));
  $("btnSaveLlmKey").addEventListener("click", () => {
    state.llmApiKey = $("llmKeyInput").value.trim();
    localStorage.setItem("doki_gemini_key", state.llmApiKey);
    $("llmStatusNote").textContent = state.llmApiKey
      ? "✓ 已保存！所有角色对话与终局对质已切换为 Gemini 2.5 Flash 实时生成。"
      : "已清空自定义 Key，恢复内置多维悬疑语义大脑。";
    setTimeout(() => $("llmConfigModal").classList.add("hidden"), 800);
  });

  attachVoiceInput("btnAvgVoice", "avgInput");
}

function gameLoop() {
  tickWorldFrame();
  drawScene();
  requestAnimationFrame(gameLoop);
}

// 实时贴合 iOS Chrome 可视视口（扣除地址栏、底部工具栏以及弹起的软键盘！）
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

function init() {
  setupMobileVisualViewportSync();
  preloadVisualAssets();
  buildManorArchitecturalCanvas();
  initNpcs();
  checkServerLlmConfig();
  setupTouchAndPointerControls();
  bindEvents();
  startNpcPatrolAndSabotageLoop();
  updateHud();
  requestAnimationFrame(gameLoop);
}

init();
