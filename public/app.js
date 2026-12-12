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

const WORLD_PROPS = {
  locked_drawer: { id: "locked_drawer", roomId: "study", name: "红木书桌", wx: 370, wy: 476 },
  will_draft: { id: "will_draft", roomId: "study", name: "废稿纸篓", wx: 696, wy: 793 },
  duty_book: { id: "duty_book", roomId: "foyer", name: "值班簿", wx: 1254, wy: 432 },
  candlestick: { id: "candlestick", roomId: "foyer", name: "银烛台", wx: 1667, wy: 432 },
  red_wine: { id: "red_wine", roomId: "dining", name: "醒酒器", wx: 2392, wy: 474 },
  guest_menu: { id: "guest_menu", roomId: "dining", name: "座位卡", wx: 2577, wy: 740 }
};

// 轻潜行窃听掩体：躲在屏风/暗柜里偷听路过嫌犯自言自语，直接白嫖私隐把柄！
const HIDE_SPOTS = {
  study_screen: { id: "study_screen", roomId: "study", name: "雕花屏风", wx: 220, wy: 725 },
  foyer_closet: { id: "foyer_closet", roomId: "foyer", name: "挂衣暗柜", wx: 1755, wy: 735 },
  dining_drape: { id: "dining_drape", roomId: "dining", name: "落地窗帷", wx: 2685, wy: 445 }
};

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

// ==================== 几何与轻快跨厅自动寻路 ====================
function clamp(v, min, max) {
  return Math.max(min, Math.min(max, v));
}

function detectRoomAt(wx) {
  if (wx < 988) return "study";
  if (wx > 1924) return "dining";
  return "foyer";
}

function isWalkable(wx, wy) {
  const padX = 50;
  const padTop = 210;
  const padBot = 36;
  for (const z of Object.values(WING_ZONES)) {
    if (wx >= z.x + padX && wx <= z.x + z.w - padX && wy >= z.y + padTop && wy <= z.y + z.h - padBot) {
      return true;
    }
  }
  for (const c of CORRIDORS) {
    if (wx >= c.x - 58 && wx <= c.x + c.w + 58 && wy >= c.y + 16 && wy <= c.y + c.h - 14) {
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
  whisperClue: "",
  fatalFlaw: "",
  npcAgendas: {},
  propDrops: {},
  sabotageOrder: [],

  timeLeft: 180,
  hearts: 2,
  trapCharges: 2,
  traps: {},

  foundTraits: new Set(),
  foundWhispers: [], // [{ label, text, keyword }]
  caughtBlackmail: new Set(), // 已抓获干私活把柄的角色 ID
  clearedWitnesses: new Set(), // 已诈出真言、洗清杀人嫌疑的无辜证人 ID
  exposedKillerId: null, // 已被诈话击穿防线、正在夺路逃窜的真凶 ID！

  heldGadget: null, // { gadgetId: 'truth_tea'|'decoy_bell', icon, label }
  pinnedUntil: 0,
  channel: null, // { kind: 'search'|'burn', propId, startMs, durationMs }

  propStates: {},
  burnedCount: 0,

  // 当前正在当面诈话的目标与防线记录
  activeInterrogateId: null,
  interrogateBusy: false,
  suspectComposure: { butler: 100, miss_irene: 100, dr_zhou: 100, clara: 100 },
  suspectLastReply: {},

  // 单人神探局：AI 真凶混在全员干私活的人群中偷偷烧毁证据
  aiSabotage: {
    activePropId: null,
    startedAt: 0,
    durationMs: 6800,
    nextAttemptAt: 0,
    nextTrapAt: 0
  },

  // 单人内鬼局：AI 神探法宁在场上巡访搜证并盘问嫌犯
  aiDetective: {
    active: false,
    wx: 1456,
    wy: 650,
    facing: 1,
    animPhase: 0,
    waypoints: [],
    suspicionOnPlayer: 0,
    nextDecisionAt: 0,
    stunnedUntil: 0,
    bubble: "",
    bubbleUntil: 0
  },

  // 内鬼玩家的【装干私活 / AI 漫步】伪装开关
  disguiseAutopilot: false,

  cam: { x: 1456, y: 520 },
  player: {
    wx: 1456,
    wy: 635,
    waypoints: [],
    facing: 1,
    animPhase: 0,
    hidingSpotId: null,
    pendingTarget: null,
    bubble: "",
    bubbleUntil: 0
  },

  npcs: {},
  soundWaves: [],
  floatingLoots: [],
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
let cutInTimeout = null;

function initSuspectNpcs() {
  state.npcs = {};
  SUSPECT_ORDER.forEach((id, idx) => {
    const c = CHARACTERS[id];
    state.npcs[id] = {
      id,
      name: c.name,
      traits: c.traits,
      portrait: c.portrait,
      homeRoom: c.homeRoom,
      wx: c.wx,
      wy: c.wy,
      facing: idx % 2 === 0 ? 1 : -1,
      animPhase: Math.random() * 6,
      waypoints: [],
      isHumanControlled: false,
      // 全员各怀鬼胎：无辜者也会定期溜到家具旁偷偷干私活！
      shadyPropId: null,
      shadyUntil: 0,
      nextShadyAt: Date.now() + 3500 + idx * 3200,
      sabotagingPropId: null, // 仅真凶真正在烧毁命案证据时非空（外观上与 shadyPropId 一模一样！）
      fleeingEscape: false, // 真凶被诈破防后夺路逃窜
      sweatingUntil: 0,
      stunnedUntil: 0,
      bubble: "",
      bubbleUntil: 0
    };
  });
}

// ==================== 开局、重置与剧本注入 ====================

function resetMatchRuntime() {
  state.timeLeft = 180;
  state.hearts = 2;
  state.trapCharges = 2;
  state.traps = {};
  state.foundTraits = new Set();
  state.foundWhispers = [];
  state.caughtBlackmail = new Set();
  state.clearedWitnesses = new Set();
  state.exposedKillerId = null;
  state.heldGadget = null;
  state.pinnedUntil = 0;
  state.channel = null;
  state.burnedCount = 0;
  state.activeInterrogateId = null;
  state.interrogateBusy = false;
  state.suspectComposure = { butler: 100, miss_irene: 100, dr_zhou: 100, clara: 100 };
  state.suspectLastReply = {};
  state.disguiseAutopilot = false;
  state.soundWaves = [];
  state.floatingLoots = [];
  state.joyVec = { dx: 0, dy: 0, mag: 0 };

  state.propStates = {};
  for (const pid of Object.keys(WORLD_PROPS)) {
    state.propStates[pid] = "intact";
  }

  initSuspectNpcs();
  closeInterrogateDrawer();
  $("shoutDrawer").classList.add("hidden");
}

function applyCasePayload(caseData) {
  state.caseId = caseData.caseId;
  state.killerId = caseData.killerId || "miss_irene";
  state.confession = caseData.confession || "";
  state.whisperClue = caseData.whisperClue || "";
  state.fatalFlaw = caseData.fatalFlaw || "";
  state.npcAgendas = caseData.npcAgendas || {};
  state.propDrops = caseData.propDrops || {};
  state.sabotageOrder = caseData.sabotageOrder || Object.keys(WORLD_PROPS);

  const now = Date.now();
  state.aiSabotage = {
    activePropId: null,
    startedAt: 0,
    durationMs: 6800,
    nextAttemptAt: now + 15000,
    nextTrapAt: now + 11000
  };
}

async function startSoloMatch(role = "detective") {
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
    applyCasePayload({
      caseId: "v11_1_offline",
      killerId: "miss_irene",
      whisperClue: "案情暗线：书房废纸篓里有封巴黎催债电报，酒杯边缘残留着玫瑰脂粉与黑丝绒纤维。",
      fatalFlaw: "黑手套内衬沾有玫瑰毒粉",
      confession: "大小姐扯下沾毒的黑手套冷笑：『把家产全捐给教会？他做梦！』",
      npcAgendas: {
        butler: { isKiller: false, propId: "red_wine", actLabel: "偷兑名庄红酒", witnessTraitId: "rose" },
        miss_irene: { isKiller: true, propId: "will_draft", actLabel: "偷撕断供草稿" },
        dr_zhou: { isKiller: false, propId: "locked_drawer", actLabel: "偷抽旧病历页", witnessTraitId: "rose" },
        clara: { isKiller: false, propId: "duty_book", actLabel: "偷抹私会记录", witnessTraitId: "watch" }
      },
      propDrops: {
        duty_book: { kind: "clue", traitId: "glove", icon: "🧤", label: "黑手套" },
        candlestick: {
          kind: "whisper",
          icon: "📜",
          label: "动机密函",
          whisperText: "案情暗线：巴黎催债电报，有人因遗产被捐给教会怀恨在心。",
          hintKeyword: "巴黎"
        },
        locked_drawer: { kind: "gadget", gadgetId: "truth_tea", icon: "🍵", label: "问心热茶" },
        will_draft: { kind: "clue", traitId: "glove", icon: "🧤", label: "黑手套" },
        red_wine: {
          kind: "whisper",
          icon: "🔍",
          label: "现场破绽",
          whisperText: "法医痕迹：黑色丝绒手套内衬沾着玫瑰毒粉。",
          hintKeyword: "黑手套"
        },
        guest_menu: { kind: "gadget", gadgetId: "decoy_bell", icon: "🔔", label: "惊魂铜铃" }
      },
      sabotageOrder: ["duty_book", "red_wine", "will_draft"]
    });
  }

  setupRolePositions();
  openComicIntro();
}

function setupRolePositions() {
  if (state.myRole === "killer") {
    const meNpc = state.npcs[state.killerId];
    state.player.wx = meNpc ? meNpc.wx : 1540;
    state.player.wy = meNpc ? meNpc.wy : 520;
    state.aiDetective = {
      active: state.mode === "solo",
      wx: 1456,
      wy: 675,
      facing: 1,
      animPhase: 0,
      waypoints: [],
      suspicionOnPlayer: 0,
      nextDecisionAt: Date.now() + 2600,
      stunnedUntil: 0,
      bubble: "",
      bubbleUntil: 0
    };
  } else {
    state.player.wx = 1456;
    state.player.wy = 640;
    state.aiDetective.active = false;
  }

  state.player.waypoints = [];
  state.player.hidingSpotId = null;
  state.player.pendingTarget = null;
  state.cam.x = state.player.wx;
  state.cam.y = state.player.wy - 20;

  renderSuspectMatrix();
  renderWhisperBar();
  updateHud();
}

function openComicIntro() {
  state.phase = "comic_intro";
  $("splashOverlay").classList.add("hidden");
  $("endingModal").classList.add("hidden");

  if (state.myRole === "killer") {
    const kChar = CHARACTERS[state.killerId];
    const icons = kChar.traits.map((t) => VISUAL_TRAITS[t].icon).join("");
    $("comicRoleKicker").textContent = `本局身份 · 你是真凶【${kChar.name} ${icons}】`;
    $("comicCaptionsGrid").innerHTML = `
      <div><strong>① 全员打掩护</strong><span>另外3个AI也在偷干私活</span></div>
      <div><strong>② 装AI干私活</strong><span>开伪装混在人群不露馅</span></div>
      <div><strong>③ 偷毁3处证</strong><span>趁神探盘问别人烧满3处即胜</span></div>
    `;
  } else {
    $("comicRoleKicker").textContent =
      state.mode === "pvp" ? `真人同房 #${state.pvp.roomCode} · 你演神探法宁` : "本局身份 · 庄园神探法宁";
    $("comicCaptionsGrid").innerHTML = `
      <div><strong>① 全员鬼胎</strong><span>无辜者也在家具旁偷干私活</span></div>
      <div><strong>② 抓把柄+搜证</strong><span>点地面快走，撬开证人嘴</span></div>
      <div><strong>③ 诈话破防</strong><span>一句话戳穿真凶死穴当场缉拿</span></div>
    `;
  }

  $("comicIntroModal").classList.remove("hidden");
}

function enterPlayingPhase() {
  $("comicIntroModal").classList.add("hidden");
  state.phase = "playing";
  startMatchClock();

  if (state.myRole === "killer") {
    const kChar = CHARACTERS[state.killerId];
    triggerComicCutIn(kChar.id, "混水摸鱼开局", `化身【${kChar.name}】· 趁全员干私活烧毁3处铁证！`);
  } else {
    triggerComicCutIn("player", "推门入局", "全员各怀鬼胎 · 抓私活拿把柄，当面诈出真凶！");
  }
  updateHud();
}

function startMatchClock() {
  if (timerHandle) clearInterval(timerHandle);
  timerHandle = setInterval(() => {
    if (state.phase !== "playing") return;
    state.timeLeft = Math.max(0, state.timeLeft - 1);
    updateHud();
    if (state.timeLeft <= 0) {
      finishMatch("killer", `风雪夜时限已到！真凶【${CHARACTERS[state.killerId]?.name}】藏好破绽全身而退！`);
    }
  }, 1000);
}

// ==================== 漫画横切演出、4嫌犯推理条与单行暗线提词器 ====================

function triggerComicCutIn(charId, kicker, line) {
  const box = $("comicCutIn");
  const c = CHARACTERS[charId] || CHARACTERS.player;
  $("cutInImg").src = c.portrait;
  $("cutInKicker").textContent = kicker;
  $("cutInLine").textContent = line;

  box.classList.remove("hidden");
  box.style.animation = "none";
  void box.offsetWidth;
  box.style.animation = "";

  if (cutInTimeout) clearTimeout(cutInTimeout);
  cutInTimeout = setTimeout(() => {
    box.classList.add("hidden");
  }, 1550);
}

function showFloatToast(msg, tone = "") {
  const layer = $("floatLayer");
  if (!layer) return;
  const el = document.createElement("div");
  el.className = `float-toast ${tone}`;
  el.textContent = msg;
  layer.appendChild(el);
  setTimeout(() => el.remove(), 2200);
}

function setBubble(entity, text, durationMs = 2800) {
  if (!entity) return;
  entity.bubble = text;
  entity.bubbleUntil = Date.now() + durationMs;
}

function spawnLootFloat(wx, wy, text) {
  state.floatingLoots.push({ x: wx, y: wy, text, born: Date.now() });
}

function getCandidateSuspectIds() {
  return SUSPECT_ORDER.filter((sid) => {
    if (state.clearedWitnesses.has(sid)) return false;
    const tr = CHARACTERS[sid].traits;
    for (const found of state.foundTraits) {
      if (!tr.includes(found)) return false;
    }
    return true;
  });
}

function renderSuspectMatrix() {
  const strip = $("suspectMatrixStrip");
  if (!strip) return;

  const candidates = getCandidateSuspectIds();
  const hasNarrowed = state.foundTraits.size > 0 || state.clearedWitnesses.size > 0;
  const singleLockedId = hasNarrowed && candidates.length === 1 ? candidates[0] : null;

  strip.innerHTML = SUSPECT_ORDER.map((sid) => {
    const c = CHARACTERS[sid];
    const isCleared = state.clearedWitnesses.has(sid);
    const isOutByTrait = state.foundTraits.size > 0 && !candidates.includes(sid);
    const isEliminated = state.myRole === "detective" && (isCleared || isOutByTrait);
    const isExposed = state.exposedKillerId === sid;
    const isLocked =
      isExposed ||
      (state.myRole === "detective" && singleLockedId === sid) ||
      (state.myRole === "killer" && state.killerId === sid);
    const isPrime =
      state.myRole === "detective" && !isEliminated && !isLocked && hasNarrowed && candidates.includes(sid);

    const iconsHtml = c.traits
      .map((tid) => {
        const matched = state.foundTraits.has(tid) || (state.myRole === "killer" && state.killerId === sid);
        return `<span class="t-icon${matched ? " matched" : ""}">${VISUAL_TRAITS[tid].icon}</span>`;
      })
      .join("");

    let tagText = "点此寻访";
    let tagCls = "";
    if (state.myRole === "killer" && state.killerId === sid) {
      tagText = "真凶(我)";
      tagCls = "tag-cracked";
    } else if (isExposed) {
      tagText = "破防逃窜!";
      tagCls = "tag-cracked";
    } else if (isCleared) {
      tagText = "证人洗清";
      tagCls = "tag-witness";
    } else if (isEliminated) {
      tagText = "特征排除";
    } else if (state.caughtBlackmail.has(sid)) {
      tagText = `已抓把柄`;
      tagCls = "tag-blackmail";
    } else if (state.suspectComposure[sid] < 100) {
      tagText = `防线${state.suspectComposure[sid]}%`;
      tagCls = "tag-blackmail";
    } else if (isPrime) {
      tagText = "重点二选一";
      tagCls = "tag-blackmail";
    }

    const cls = [
      "s-chip",
      isEliminated ? "eliminated" : "",
      isCleared ? "witness-cleared" : "",
      isPrime ? "prime-suspect" : "",
      isLocked ? "locked" : ""
    ]
      .filter(Boolean)
      .join(" ");

    return `
      <div class="${cls}" data-sid="${sid}">
        <div class="s-chip-top">
          <img src="${c.portrait}" alt="${c.name}" />
          <span class="s-chip-name">${c.name}</span>
        </div>
        <div class="s-chip-traits">${iconsHtml}</div>
        <span class="s-chip-tag ${tagCls}">${tagText}</span>
      </div>
    `;
  }).join("");

  // 点击顶部任意角色卡片：直接轻快自动寻路去找他！
  strip.querySelectorAll(".s-chip").forEach((el) => {
    el.addEventListener("click", () => {
      if (state.phase !== "playing") return;
      const sid = el.getAttribute("data-sid");
      const npc = state.npcs[sid];
      if (!npc) return;
      if (state.myRole === "killer" && sid === state.killerId) return;
      closeInterrogateDrawer();
      const actKind =
        state.exposedKillerId === sid
          ? "arrest_exposed"
          : npc.shadyPropId || npc.sabotagingPropId
          ? "catch_shady"
          : "interrogate";
      walkToTarget(npc.wx, npc.wy + 28, { kind: actKind, id: sid, name: npc.name });
    });
  });
}

function renderWhisperBar() {
  const bar = $("whisperBar");
  if (!bar) return;
  if (state.myRole === "killer") {
    const myAgenda = state.npcAgendas[state.killerId];
    if (myAgenda?.fatalFlaw) {
      bar.classList.remove("hidden");
      bar.textContent = `🎭 掩护提示：场上另外3人也在偷干私活！小心神探查出你的破绽（${myAgenda.fatalFlaw.slice(0, 18)}…）`;
      return;
    }
  }

  const parts = [];
  if (state.foundWhispers.length > 0) {
    const latest = state.foundWhispers[state.foundWhispers.length - 1];
    parts.push(`📜 ${latest.text}（诈话词：【${latest.keyword}】）`);
  } else if (state.caughtBlackmail.size > 0) {
    const names = [...state.caughtBlackmail].map((id) => CHARACTERS[id]?.name).join("、");
    parts.push(`㊙️ 已抓获【${names}】干私活把柄！快点他【当面诈话】撬出真凶目击特征！`);
  }

  if (parts.length === 0) {
    bar.classList.add("hidden");
  } else {
    bar.classList.remove("hidden");
    bar.textContent = parts[0];
  }
}

// ==================== 全员各怀鬼胎 AI 循环（无恼人视线追杀，重在抓现行与混水摸鱼！） ====================

function startAiLoop() {
  if (aiTickHandle) clearInterval(aiTickHandle);
  aiTickHandle = setInterval(() => {
    if (state.phase !== "playing") return;
    if (state.mode === "pvp" && !state.pvp.isHost) return;

    const now = Date.now();

    // 1. 单人神探局：AI 真凶定期混在干私活人群里去烧毁真物证 / 埋暗夹
    if (state.mode === "solo" && state.myRole === "detective" && !state.exposedKillerId) {
      const killer = state.npcs[state.killerId];
      if (killer && killer.stunnedUntil < now) {
        if (now >= state.aiSabotage.nextTrapAt && state.trapCharges > 0) {
          state.aiSabotage.nextTrapAt = now + 19000;
          const intact = Object.values(WORLD_PROPS).filter(
            (p) => state.propStates[p.id] === "intact" && !state.traps[p.id]
          );
          if (intact.length > 0) {
            const pick = intact[Math.floor(Math.random() * intact.length)];
            state.traps[pick.id] = true;
            state.trapCharges -= 1;
          }
        }

        if (!state.aiSabotage.activePropId && now >= state.aiSabotage.nextAttemptAt) {
          const targetId =
            state.sabotageOrder.find((pid) => state.propStates[pid] === "intact") ||
            Object.keys(WORLD_PROPS).find((pid) => state.propStates[pid] === "intact");
          if (targetId) {
            const prop = WORLD_PROPS[targetId];
            const dist = Math.hypot(killer.wx - prop.wx, killer.wy - prop.wy);
            if (dist > 70) {
              if (killer.waypoints.length === 0) {
                killer.waypoints = buildWaypoints(killer.wx, killer.wy, prop.wx, prop.wy + 28);
              }
            } else {
              state.aiSabotage.activePropId = targetId;
              state.aiSabotage.startedAt = now;
              killer.sabotagingPropId = targetId;
              killer.waypoints = [];
            }
          }
        } else if (state.aiSabotage.activePropId) {
          const pid = state.aiSabotage.activePropId;
          if (state.propStates[pid] !== "intact") {
            state.aiSabotage.activePropId = null;
            killer.sabotagingPropId = null;
            state.aiSabotage.nextAttemptAt = now + 13000;
          } else if (now - state.aiSabotage.startedAt >= state.aiSabotage.durationMs) {
            state.propStates[pid] = "burned";
            state.burnedCount += 1;
            state.aiSabotage.activePropId = null;
            killer.sabotagingPropId = null;
            state.aiSabotage.nextAttemptAt = now + 17000;
            SFX.playSabotageAlert();
            showFloatToast(`🔥 糟了！1 处关键物证被真凶悄悄烧毁 (${state.burnedCount}/3)！`, "neg");
            updateHud();
            if (state.burnedCount >= 3) {
              finishMatch("killer", `三处命案铁证全部化为灰烬，真凶【${killer.name}】毁证脱罪！`);
              return;
            }
          }
        }
      }
    }

    // 2. 真凶已被诈破防：惊慌失措在三厅夺路逃窜！
    if (state.exposedKillerId) {
      const runner = state.npcs[state.exposedKillerId];
      if (runner && !runner.isHumanControlled && runner.waypoints.length === 0) {
        const escapeSpots = [
          { x: 320, y: 680 },
          { x: 1456, y: 780 },
          { x: 2520, y: 660 }
        ];
        // 挑离神探最远的厅逃跑
        escapeSpots.sort(
          (a, b) =>
            Math.hypot(b.x - state.player.wx, b.y - state.player.wy) -
            Math.hypot(a.x - state.player.wx, a.y - state.player.wy)
        );
        const pick = escapeSpots[0];
        runner.waypoints = buildWaypoints(runner.wx, runner.wy, pick.x, pick.y);
        setBubble(runner, "别过来！让开！！", 2200);
      }
    }

    // 3. 3名无辜 AI（以及平时空闲的真凶）全员各怀鬼胎：定期溜到家具旁左顾右盼干私活！
    for (const npc of Object.values(state.npcs)) {
      if (state.myRole === "killer" && npc.id === state.killerId) continue;
      if (npc.isHumanControlled || npc.stunnedUntil > now || npc.sabotagingPropId || npc.fleeingEscape) continue;

      if (npc.shadyPropId) {
        if (now >= npc.shadyUntil) {
          npc.shadyPropId = null;
          npc.nextShadyAt = now + 11000 + Math.random() * 6000;
        }
        continue;
      }

      // 到了干私活时间且尚未被洗清为证人：偷偷溜去自己私活对应的家具旁鬼鬼祟祟！
      if (!state.clearedWitnesses.has(npc.id) && now >= npc.nextShadyAt) {
        const agenda = state.npcAgendas[npc.id];
        const targetProp = WORLD_PROPS[agenda?.propId] || WORLD_PROPS.duty_book;
        const d = Math.hypot(npc.wx - targetProp.wx, npc.wy - targetProp.wy);
        if (d > 68) {
          if (npc.waypoints.length === 0) {
            npc.waypoints = buildWaypoints(npc.wx, npc.wy, targetProp.wx, targetProp.wy + 26);
          }
          continue;
        } else {
          npc.shadyPropId = targetProp.id;
          npc.shadyUntil = now + 6200;
          npc.waypoints = [];
          setBubble(npc, "（左顾右盼，趁没人注意…）", 2800);

          // 如果玩家正躲在同厅屏风/暗柜里偷听，直接白嫖他的私活把柄！
          if (
            state.myRole === "detective" &&
            state.player.hidingSpotId &&
            detectRoomAt(state.player.wx) === detectRoomAt(npc.wx) &&
            !state.caughtBlackmail.has(npc.id)
          ) {
            state.caughtBlackmail.add(npc.id);
            SFX.playClueChime();
            triggerComicCutIn("player", "屏风暗中窃听", `偷听到【${npc.name}】在${agenda?.actLabel || "干私活"}！`);
            renderSuspectMatrix();
            renderWhisperBar();
          }
          continue;
        }
      }

      // 平时自然串厅漫步
      if (npc.waypoints.length === 0 && Math.random() < 0.42) {
        const rooms = ["study", "foyer", "dining"];
        const rId = Math.random() < 0.65 ? npc.homeRoom : rooms[Math.floor(Math.random() * rooms.length)];
        const z = WING_ZONES[rId];
        const tx = clamp(z.cx + (Math.random() - 0.5) * 440, z.x + 115, z.x + z.w - 115);
        const ty = clamp(z.cy + (Math.random() - 0.5) * 280, z.y + 245, z.y + z.h - 85);
        npc.waypoints = buildWaypoints(npc.wx, npc.wy, tx, ty);
      }
    }

    // 4. 内鬼玩家开启【装干私活 / AI 漫步】时自动混在人群里走动
    if (state.myRole === "killer" && state.disguiseAutopilot && state.player.waypoints.length === 0) {
      const z = WING_ZONES[CHARACTERS[state.killerId].homeRoom];
      const tx = clamp(z.cx + (Math.random() - 0.5) * 420, z.x + 120, z.x + z.w - 120);
      const ty = clamp(z.cy + (Math.random() - 0.5) * 270, z.y + 250, z.y + z.h - 85);
      state.player.waypoints = buildWaypoints(state.player.wx, state.player.wy, tx, ty);
    }

    // 5. 单人内鬼局：AI 神探法宁巡访搜证，若撞见你当面烧毁证据则直接抓捕！
    if (state.mode === "solo" && state.myRole === "killer" && state.aiDetective.active) {
      tickSoloAiDetective(now);
    }
  }, 550);
}

function tickSoloAiDetective(now) {
  const det = state.aiDetective;
  if (det.stunnedUntil > now) return;

  // 若玩家正在读条烧毁证据，且 AI 神探法宁就在同厅 230px 内目击，当场人赃俱获！
  if (
    state.channel?.kind === "burn" &&
    detectRoomAt(det.wx) === detectRoomAt(state.player.wx) &&
    Math.hypot(det.wx - state.player.wx, det.wy - state.player.wy) < 230
  ) {
    SFX.playCaughtImpact();
    finishMatch("detective", "你在神探法宁眼皮底下烧毁铁证被抓了现行，当场人赃俱获！");
    return;
  }

  if (now < det.nextDecisionAt || det.waypoints.length > 0) return;
  det.nextDecisionAt = now + 2600;

  const intactProps = Object.values(WORLD_PROPS).filter((p) => state.propStates[p.id] === "intact");
  if (intactProps.length > 0) {
    intactProps.sort(
      (a, b) => Math.hypot(a.wx - det.wx, a.wy - det.wy) - Math.hypot(b.wx - det.wx, b.wy - det.wy)
    );
    const target = intactProps[0];
    if (Math.hypot(target.wx - det.wx, target.wy - det.wy) < 88) {
      if (state.traps[target.id]) {
        delete state.traps[target.id];
        det.stunnedUntil = now + 3800;
        setBubble(det, "咳！柜子里有机关！", 2600);
        showFloatToast("🪤 神探法宁被你的暗匣机关惊退了 3.8 秒！", "pos");
        return;
      }
      state.propStates[target.id] = "searched";
      det.suspicionOnPlayer += 1;
      setBubble(det, `查获线索 (${det.suspicionOnPlayer}/4)…`, 2400);
      if (det.suspicionOnPlayer >= 4) {
        setBubble(det, "所有线索都指向你！抓住他！", 3500);
        showFloatToast("🚨 法宁已排查出你的破绽，正赶来缉拿你！快抢先烧满 3 处！", "neg");
      }
      updateHud();
    } else {
      det.waypoints = buildWaypoints(det.wx, det.wy, target.wx, target.wy + 30);
    }
  }

  if (det.suspicionOnPlayer >= 4) {
    det.waypoints = buildWaypoints(det.wx, det.wy, state.player.wx, state.player.wy);
    if (Math.hypot(det.wx - state.player.wx, det.wy - state.player.wy) < 88) {
      finishMatch("detective", `神探法宁查穿了你的动机破绽，将伪装成【${CHARACTERS[state.killerId].name}】的你缉拿归案！`);
    }
  }
}

// ==================== 60FPS 轻快移动帧步进 ====================

function tickWorldFrame() {
  if (state.phase !== "playing") return;
  const now = Date.now();

  // 1. 读条动作推进（搜查仅需 1.0s 极速爽快；内鬼烧证 1.9s）
  if (state.channel) {
    const elapsed = now - state.channel.startMs;
    if (state.joyVec.mag > 0.25) {
      state.channel = null;
      updateHud();
    } else if (elapsed >= state.channel.durationMs) {
      const done = state.channel;
      state.channel = null;
      if (done.kind === "search") completePropSearch(done.propId);
      else if (done.kind === "burn") completeKillerBurn(done.propId);
    }
  }

  // 2. 玩家轻快走位（摇杆或点地面自动快走，无减速惩罚！）
  if (now >= state.pinnedUntil && !state.player.hidingSpotId) {
    if (state.joyVec.mag > 0.08) {
      state.disguiseAutopilot = false;
      state.player.waypoints = [];
      state.player.pendingTarget = null;
      const spd = 4.9;
      const nx = state.player.wx + state.joyVec.dx * spd;
      const ny = state.player.wy + state.joyVec.dy * spd;
      if (isWalkable(nx, ny)) {
        state.player.wx = nx;
        state.player.wy = ny;
      } else if (isWalkable(nx, state.player.wy)) {
        state.player.wx = nx;
      } else if (isWalkable(state.player.wx, ny)) {
        state.player.wy = ny;
      }
      if (Math.abs(state.joyVec.dx) > 0.08) state.player.facing = state.joyVec.dx >= 0 ? 1 : -1;
      state.player.animPhase += 0.22;
    } else if (state.player.waypoints.length > 0) {
      const wp = state.player.waypoints[0];
      const dx = wp.x - state.player.wx;
      const dy = wp.y - state.player.wy;
      const d = Math.hypot(dx, dy);
      const spd = state.disguiseAutopilot ? 2.4 : 5.35;
      if (d <= 12) {
        state.player.waypoints.shift();
        if (state.player.waypoints.length === 0 && state.player.pendingTarget) {
          const act = state.player.pendingTarget;
          state.player.pendingTarget = null;
          executeContextAction(act);
        }
      } else {
        state.player.wx += (dx / d) * spd;
        state.player.wy += (dy / d) * spd;
        if (Math.abs(dx) > 0.4) state.player.facing = dx >= 0 ? 1 : -1;
        state.player.animPhase += 0.22;
      }
    }
  }

  if (state.myRole === "killer" && state.npcs[state.killerId]) {
    const meNpc = state.npcs[state.killerId];
    meNpc.wx = state.player.wx;
    meNpc.wy = state.player.wy;
    meNpc.facing = state.player.facing;
    meNpc.animPhase = state.player.animPhase;
  }

  // 3. AI 嫌犯走位（破防逃窜的真凶跑得更快，制造追缉高潮！）
  if (state.mode === "solo" || state.pvp.isHost) {
    for (const npc of Object.values(state.npcs)) {
      if (state.myRole === "killer" && npc.id === state.killerId) continue;
      if (npc.isHumanControlled || npc.stunnedUntil > now || npc.sabotagingPropId || npc.shadyPropId) continue;

      if (npc.waypoints.length > 0) {
        const wp = npc.waypoints[0];
        const dx = wp.x - npc.wx;
        const dy = wp.y - npc.wy;
        const d = Math.hypot(dx, dy);
        const spd = npc.fleeingEscape ? 3.55 : 2.35;
        if (d < 10) {
          npc.waypoints.shift();
        } else {
          npc.wx += (dx / d) * spd;
          npc.wy += (dy / d) * spd;
          if (Math.abs(dx) > 0.3) npc.facing = dx >= 0 ? 1 : -1;
          npc.animPhase += npc.fleeingEscape ? 0.26 : 0.14;
        }
      }
    }
  }

  if (state.aiDetective.active && state.aiDetective.stunnedUntil < now && state.aiDetective.waypoints.length > 0) {
    const det = state.aiDetective;
    const wp = det.waypoints[0];
    const dx = wp.x - det.wx;
    const dy = wp.y - det.wy;
    const d = Math.hypot(dx, dy);
    if (d < 10) {
      det.waypoints.shift();
    } else {
      det.wx += (dx / d) * 3.25;
      det.wy += (dy / d) * 3.25;
      if (Math.abs(dx) > 0.3) det.facing = dx >= 0 ? 1 : -1;
      det.animPhase += 0.18;
    }
  }

  state.soundWaves = state.soundWaves.filter((w) => now - w.born < 850);
  state.floatingLoots = state.floatingLoots.filter((f) => now - f.born < 1700);

  updateHud();
}

// ==================== 核心玩法动作：搜证暗线、抓干私活把柄、Doki 当面诈话破防、缉拿 ====================

function completePropSearch(propId) {
  if (state.propStates[propId] !== "intact") return;
  const prop = WORLD_PROPS[propId];

  if (state.traps[propId]) {
    delete state.traps[propId];
    state.pinnedUntil = Date.now() + 1800;
    SFX.playCaughtImpact();
    state.soundWaves.push({ x: prop.wx, y: prop.wy, maxR: 220, born: Date.now(), alert: true });
    showFloatToast("🪤 哎呀！抽屉里被内鬼装了惊魂暗簧！", "neg");
    if (state.pvp.active) queuePvpAction({ type: "search_prop", propId });
    updateHud();
    return;
  }

  state.propStates[propId] = "searched";
  if (state.pvp.active) queuePvpAction({ type: "search_prop", propId });

  const drop = state.propDrops[propId];
  SFX.playClueChime();

  if (drop && drop.kind === "clue") {
    const isNew = !state.foundTraits.has(drop.traitId);
    state.foundTraits.add(drop.traitId);
    spawnLootFloat(prop.wx, prop.wy - 30, `物证 ${drop.icon}${drop.label}`);
    renderSuspectMatrix();

    const candidates = getCandidateSuspectIds();
    const names = candidates.map((id) => CHARACTERS[id].name).join(" / ");
    if (isNew) {
      triggerComicCutIn(
        "player",
        `查获现场铁证 ${drop.icon}${drop.label}`,
        candidates.length === 1 ? `铁证闭环 · 锁定真凶【${names}】！` : `嫌疑缩圈至【${names}】· 快去当面诈话！`
      );
    } else {
      showFloatToast(`再次印证特征 ${drop.icon}${drop.label}（嫌疑人：${names}）`, "loot");
    }
  } else if (drop && drop.kind === "whisper") {
    state.foundWhispers.push({
      label: drop.label,
      text: drop.whisperText,
      keyword: drop.hintKeyword
    });
    spawnLootFloat(prop.wx, prop.wy - 30, `${drop.icon}${drop.label}`);
    renderWhisperBar();
    triggerComicCutIn("player", `发现${drop.icon}${drop.label}`, `掌握诈话死穴词：【${drop.hintKeyword}】！`);
  } else if (drop && drop.kind === "gadget") {
    state.heldGadget = drop;
    spawnLootFloat(prop.wx, prop.wy - 30, `获得 ${drop.icon}${drop.label}`);
    showFloatToast(`拾获【${drop.icon}${drop.label}】· 盘问或控场可一键使用`, "loot");
  }
  updateHud();
}

// 抓现行！当场按住正在家具旁鬼鬼祟祟的角色（可能只是无辜者干私活，也可能是真凶在毁证！）
function catchShadyActRedHanded(npcId) {
  const npc = state.npcs[npcId];
  if (!npc) return;
  SFX.playClueChime();

  const agenda = state.npcAgendas[npcId];

  // 情况 A：竟然抓到了正在烧毁命案证据的真凶！！
  if (npc.sabotagingPropId || (npcId === state.killerId && npc.shadyPropId)) {
    npc.sabotagingPropId = null;
    npc.shadyPropId = null;
    state.aiSabotage.activePropId = null;
    state.aiSabotage.nextAttemptAt = Date.now() + 16000;
    npc.sweatingUntil = Date.now() + 4500;
    state.caughtBlackmail.add(npcId);
    state.suspectComposure[npcId] = Math.max(15, state.suspectComposure[npcId] - 48);

    triggerComicCutIn(npcId, "抓了现行 · 冷汗狂飙", `【${npc.name}】鬼祟动作被撞破 · 防线重创！`);
    state.suspectLastReply[npcId] =
      `（手忙脚乱把东西往身后藏，额头冷汗直冒）${agenda?.coverAlibi || "少爷您走路怎么没声儿！我只是随便收拾一下……"}`;
    renderSuspectMatrix();
    openInterrogateDrawer(npcId);
    return;
  }

  // 情况 B：抓到了正在偷偷干私活的无辜角色！直接拿到把柄并吓出他的真凶目击线索！
  npc.shadyPropId = null;
  npc.sweatingUntil = Date.now() + 3500;
  state.caughtBlackmail.add(npcId);
  state.clearedWitnesses.add(npcId);
  state.suspectComposure[npcId] = 0;

  const wt = VISUAL_TRAITS[agenda?.witnessTraitId || "glove"];
  if (wt) state.foundTraits.add(wt.id);

  const confessLine =
    agenda?.witnessLine ||
    `少爷别声张！我刚才只是偷偷干点小私活……但我亲眼看见带【${wt.icon}${wt.label}】的人在老爷厅外鬼鬼祟祟！`;
  state.suspectLastReply[npcId] = `（吓得一哆嗦，压低声音求饶）${confessLine}`;
  setBubble(npc, `别报官！真凶身上有${wt.icon}${wt.label}！`, 4200);

  renderSuspectMatrix();
  renderWhisperBar();

  const candidates = getCandidateSuspectIds();
  const lockMsg =
    candidates.length === 1
      ? `洗清${npc.name} · 唯一锁定【${CHARACTERS[candidates[0]].name}】！`
      : `抓获${npc.name}私活 · 供出真凶带【${wt.icon}${wt.label}】！`;
  triggerComicCutIn(npcId, `抓现行 · ${agenda?.actLabel || "私活败露"}`, lockMsg);
  updateHud();
}

// ==================== Doki 半屏当面诈话抽屉交互 ====================

function openInterrogateDrawer(npcId) {
  const npc = state.npcs[npcId];
  if (!npc || state.phase !== "playing") return;

  SFX.playTap();
  $("shoutDrawer").classList.add("hidden");
  state.activeInterrogateId = npcId;
  npc.waypoints = []; // 盘问时对方停步转身面对你
  npc.facing = state.player.wx < npc.wx ? -1 : 1;

  renderInterrogateDrawer();
  $("interrogateDrawer").classList.remove("hidden");
}

function closeInterrogateDrawer() {
  state.activeInterrogateId = null;
  const drawer = $("interrogateDrawer");
  if (drawer) drawer.classList.add("hidden");
}

function renderInterrogateDrawer() {
  const sid = state.activeInterrogateId;
  if (!sid) return;
  const c = CHARACTERS[sid];
  const comp = state.suspectComposure[sid] ?? 100;
  const isCleared = state.clearedWitnesses.has(sid);
  const isExposed = state.exposedKillerId === sid;

  $("idAvatar").src = c.portrait;
  $("idName").textContent = c.name;

  const tagEl = $("idStatusTag");
  tagEl.classList.remove("crimson");
  if (isExposed) {
    tagEl.textContent = "已破防 · 真凶露馅！";
    tagEl.classList.add("crimson");
  } else if (isCleared) {
    tagEl.textContent = "已洗清 · 目击证人";
  } else if (state.caughtBlackmail.has(sid)) {
    tagEl.textContent = "已抓私活把柄";
    tagEl.classList.add("crimson");
  } else {
    tagEl.textContent = "各怀鬼胎";
  }

  $("idComposureFill").style.width = `${comp}%`;
  $("idComposureText").textContent = `${comp}%`;

  const defaultLine = isCleared
    ? `（松了口气）少爷，我知道的全告诉您了，快去诈那个符合特征的家伙吧！`
    : `（目光微闪）少爷特意拦住我，莫非听见了什么风声？`;
  $("idReplyBox").textContent = state.suspectLastReply[sid] || defaultLine;

  // 动态生成 3 条极具针对性的诈话快捷词（同时鼓励自由输入！）
  const chips = [];
  const agenda = state.npcAgendas[sid];

  if (state.caughtBlackmail.has(sid)) {
    chips.push(`刚抓到你在${agenda?.actLabel || "干私活"}，不想坐牢就老实交代！`);
  }
  if (state.foundWhispers.length > 0) {
    const w = state.foundWhispers[state.foundWhispers.length - 1];
    chips.push(`我已经查清【${w.keyword}】的底细了，你还装镇定？`);
  }
  for (const tid of c.traits) {
    if (state.foundTraits.has(tid)) {
      const t = VISUAL_TRAITS[tid];
      chips.push(`现场搜出了【${t.label}】的痕迹，把你的${t.label}拿出来对质！`);
      break;
    }
  }
  chips.push(`别演了，隔壁那位刚才已经把你全招出来了！`);
  chips.push(`昨晚十一点你在哪？有人看见你在家具旁鬼鬼祟祟！`);

  const uniqueChips = [...new Set(chips)].slice(0, 3);
  const row = $("idBluffChips");
  row.innerHTML = "";
  for (const line of uniqueChips) {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "mutator-pill-btn active";
    btn.textContent = line.length > 18 ? `${line.slice(0, 18)}…` : line;
    btn.addEventListener("click", () => submitBluffLine(line, false));
    row.appendChild(btn);
  }

  // 问心热茶助攻键
  const teaBtn = $("btnUseTeaInSheet");
  if (state.heldGadget?.gadgetId === "truth_tea" && !isCleared && !isExposed) {
    teaBtn.classList.remove("hidden");
  } else {
    teaBtn.classList.add("hidden");
  }

  // 底部缉拿按钮状态
  const arrestBtn = $("btnDirectArrest");
  const candidates = getCandidateSuspectIds();
  const isUniqueLocked = state.foundTraits.size >= 2 && candidates.length === 1 && candidates[0] === sid;
  if (isExposed || isUniqueLocked) {
    arrestBtn.classList.add("guaranteed");
    arrestBtn.textContent = `🎯 破绽确凿 · 立即缉拿【${c.name}】归案！`;
  } else {
    arrestBtn.classList.remove("guaranteed");
    arrestBtn.textContent = `⛓️ 强行指认缉拿【${c.name}】（抓错扣 1❤️）`;
  }
}

async function submitBluffLine(rawText, useTea = false) {
  const sid = state.activeInterrogateId;
  if (!sid || state.interrogateBusy || state.phase !== "playing") return;
  const text = String(rawText || "").trim() || "别装了，有人已经把你今晚干的事全招了！";

  SFX.playTap();
  state.interrogateBusy = true;
  $("idBluffInput").value = "";
  setBubble(state.player, text, 3000);

  let consumedTea = false;
  if (useTea && state.heldGadget?.gadgetId === "truth_tea") {
    consumedTea = true;
    state.heldGadget = null;
  }

  try {
    const res = await fetch("/api/interrogate", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        caseId: state.caseId,
        apiKey: state.llmApiKey,
        targetId: sid,
        text,
        currentComposure: state.suspectComposure[sid] ?? 100,
        caughtBlackmail: state.caughtBlackmail.has(sid),
        foundTraits: [...state.foundTraits],
        foundWhispers: state.foundWhispers.map((w) => w.keyword),
        usedTruthTea: consumedTea
      })
    });
    const data = await res.json();

    state.suspectComposure[sid] = data.composure ?? 0;
    state.suspectLastReply[sid] = data.reply;

    const npc = state.npcs[sid];
    if (npc) {
      if (data.expression === "sweat" || data.expression === "panic") {
        npc.sweatingUntil = Date.now() + 4500;
      }
      setBubble(npc, data.reply.replace(/（[^）]*）/g, "").slice(0, 24), 3400);
      spawnLootFloat(npc.wx, npc.wy - 60, `防线 ${data.composureDelta}%`);
    }

    if (state.pvp.active) {
      queuePvpAction({
        type: "interrogate_press",
        targetNpcId: sid,
        line: text,
        cracked: Boolean(data.cracked)
      });
    }

    // 结果 A：无辜者被诈破防，交代私活并供出真凶第 2 项特征！
    if (data.roleReveal === "witness") {
      SFX.playClueChime();
      state.clearedWitnesses.add(sid);
      if (data.bonusTraitId) state.foundTraits.add(data.bonusTraitId);
      triggerComicCutIn(sid, "诈出目击证词", data.cutInTag || `${CHARACTERS[sid].name}洗清嫌疑并供出线索！`);
      renderSuspectMatrix();
      renderInterrogateDrawer();
      updateHud();
    }
    // 结果 B：真凶心理防线彻底崩盘！！触发夺路逃窜高潮追缉！
    else if (data.roleReveal === "killer_exposed") {
      SFX.playSabotageAlert();
      state.exposedKillerId = sid;
      if (npc) {
        npc.fleeingEscape = true;
        npc.sweatingUntil = Date.now() + 25000;
      }
      renderSuspectMatrix();
      renderInterrogateDrawer();
      triggerComicCutIn(sid, "一语击穿死穴！", data.cutInTag || `真凶【${CHARACTERS[sid].name}】破防夺路逃窜！`);
      // 给玩家 1.1 秒看清真凶崩溃台词，随后真凶拔腿逃跑，玩家一键追捕或直接点缉拿！
      setTimeout(() => {
        if (state.phase === "playing" && state.activeInterrogateId === sid) {
          closeInterrogateDrawer();
          showFloatToast(`🎯 【${CHARACTERS[sid].name}】已彻底破防露馅！快点击他缉拿归案！`, "loot");
        }
      }, 1350);
    } else {
      if (Math.abs(data.composureDelta || 0) >= 30) {
        SFX.playClueChime();
        triggerComicCutIn(sid, data.hitSummary || "诈话奏效", data.cutInTag || "对方眼神慌乱！");
      }
      renderSuspectMatrix();
      renderInterrogateDrawer();
    }
  } catch {
    showFloatToast("盘问通信波动，请再试一次", "neg");
  } finally {
    state.interrogateBusy = false;
  }
}

// 缉拿归案！（既可在诈话抽屉里点缉拿，也可在真凶破防逃窜时追上去一键拿下！）
function performDetectiveArrest(targetNpcId) {
  const target = state.npcs[targetNpcId];
  if (!target || state.phase !== "playing") return;

  closeInterrogateDrawer();
  state.player.wx = clamp((state.player.wx + target.wx) / 2, 130, 2780);
  state.player.wy = clamp((state.player.wy + target.wy) / 2, 295, 920);
  state.player.facing = target.wx >= state.player.wx ? 1 : -1;

  const isTrueKiller = targetNpcId === state.killerId;

  if (isTrueKiller) {
    SFX.playClueChime();
    if (state.pvp.active) queuePvpAction({ type: "tackle", targetNpcId, outOfHearts: false });
    const howText =
      state.exposedKillerId === targetNpcId
        ? `你用犀利诈话一举击穿了【${target.name}】的心理防线，将其当场缉拿归案！`
        : `你穿过全员鬼胎的迷雾精准识破【${target.name}】，人赃俱获！`;
    finishMatch("detective", howText);
  } else {
    state.hearts -= 1;
    SFX.playCaughtImpact();
    const agenda = state.npcAgendas[targetNpcId];
    state.clearedWitnesses.add(targetNpcId);
    setBubble(target, `冤枉啊！我只是${agenda?.actLabel || "干点小私活"}！`, 3400);
    triggerComicCutIn(targetNpcId, "指认失误 · 扣 1❤️", `【${target.name}】只是干私活的无辜者！`);
    renderSuspectMatrix();

    const outOfHearts = state.hearts <= 0;
    if (state.pvp.active) queuePvpAction({ type: "tackle", targetNpcId, outOfHearts });

    if (outOfHearts) {
      finishMatch(
        "killer",
        `连续两次冤枉无辜宾客丧失查案威信！真正的凶手【${CHARACTERS[state.killerId]?.name}】趁乱脱罪！`
      );
    } else {
      updateHud();
    }
  }
}

// ==================== 内鬼毁证、轻潜行屏风窃听与道具 ====================

function completeKillerBurn(propId) {
  if (state.propStates[propId] !== "intact") return;
  state.propStates[propId] = "burned";
  state.burnedCount += 1;
  SFX.playClueChime();
  const prop = WORLD_PROPS[propId];
  spawnLootFloat(prop.wx, prop.wy - 30, `🔥 已毁证 (${state.burnedCount}/3)`);

  if (state.pvp.active) {
    queuePvpAction({ type: "burn_prop", propId });
  }

  const meChar = CHARACTERS[state.killerId];
  triggerComicCutIn(meChar.id, "混水毁证得手", `已销毁【${prop.name}】物证 (${state.burnedCount}/3)！`);
  updateHud();

  if (state.burnedCount >= 3 && !state.pvp.active) {
    finishMatch("killer", `三处核心铁证尽数化为灰烬！你完美混在干私活的众人中全身而退！`);
  }
}

function plantKillerTrap(propId) {
  if (state.trapCharges <= 0 || state.traps[propId] || state.propStates[propId] !== "intact") return;
  state.traps[propId] = true;
  state.trapCharges -= 1;
  SFX.playTap();
  const prop = WORLD_PROPS[propId];
  spawnLootFloat(prop.wx, prop.wy - 26, "🪤 已设暗簧");
  if (state.pvp.active) queuePvpAction({ type: "plant_trap", propId });
  showFloatToast(`🪤 已在【${prop.name}】设下惊魂暗簧`, "loot");
  updateHud();
}

function toggleWardrobeHide(spot) {
  SFX.playTap();
  if (state.player.hidingSpotId) {
    state.player.hidingSpotId = null;
    updateHud();
    return;
  }
  if (!spot) return;
  state.player.hidingSpotId = spot.id;
  state.player.wx = spot.wx;
  state.player.wy = spot.wy + 8;
  state.player.waypoints = [];
  state.channel = null;

  // 若同厅正好有人在干私活，躲进屏风立即偷听到他的把柄！
  const curRoom = detectRoomAt(spot.wx);
  for (const npc of Object.values(state.npcs)) {
    if (detectRoomAt(npc.wx) === curRoom && !state.caughtBlackmail.has(npc.id)) {
      state.caughtBlackmail.add(npc.id);
      const ag = state.npcAgendas[npc.id];
      triggerComicCutIn("player", `躲入${spot.name}窃听`, `摸清了【${npc.name}】${ag?.actLabel || "的私隐把柄"}！`);
      renderSuspectMatrix();
      renderWhisperBar();
      break;
    }
  }
  updateHud();
}

function useHeldGadget() {
  if (!state.heldGadget || state.phase !== "playing") return;
  const g = state.heldGadget;

  if (g.gadgetId === "truth_tea") {
    const nearNpc = findClosestSuspect(state.player.wx, state.player.wy, 220);
    if (nearNpc) {
      openInterrogateDrawer(nearNpc.id);
      submitBluffLine("喝口热茶定定神，把你刚才隐瞒的事从实招来！", true);
    } else {
      showFloatToast("🍵 靠近任意嫌疑人盘问时即可递出问心热茶 (-28%防线)", "loot");
    }
    return;
  }

  state.heldGadget = null;
  SFX.playClueChime();
  state.soundWaves.push({ x: state.player.wx, y: state.player.wy, maxR: 300, born: Date.now(), alert: true });
  // 惊魂铜铃：让本厅所有心虚干私活或真凶齐刷刷冒冷汗定身 3.5 秒！
  for (const npc of Object.values(state.npcs)) {
    if (npc.id === state.killerId || npc.shadyPropId) {
      npc.sweatingUntil = Date.now() + 3800;
      npc.stunnedUntil = Date.now() + 3200;
      setBubble(npc, "？！什么声音！", 2400);
    }
  }
  triggerComicCutIn("player", "🔔 摇响惊魂铜铃", "心中有鬼者当场冒冷汗定身！");
  updateHud();
}

// ==================== 全场公开喝问（群体试探） ====================

function renderShoutQuickChips() {
  const row = $("shoutQuickChips");
  if (!row) return;
  row.innerHTML = "";

  const chips =
    state.myRole === "killer"
      ? [
          "我刚看见餐厅有人在偷翻东西！",
          "书房那边好像有动静，快去看看！",
          "大家各自守好岗位，别乱跑！"
        ]
      : [
          ...([...state.foundTraits].map((tid) => `凶手身上有【${VISUAL_TRAITS[tid].label}】，自己站出来！`)),
          "金怀表停在十一点！有鬼的人在冒汗！",
          "黑手套沾上毒粉了，藏不住的！",
          "所有人立刻来门厅集合对质！"
        ];

  for (const text of chips.slice(0, 4)) {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "mutator-pill-btn active";
    btn.textContent = text;
    btn.addEventListener("click", () => sendFieldShout(text));
    row.appendChild(btn);
  }
}

async function sendFieldShout(rawText) {
  const text = (rawText || "").trim();
  if (!text || state.phase !== "playing") return;
  SFX.playTap();
  $("shoutInput").value = "";
  $("shoutDrawer").classList.add("hidden");

  const curRoom = detectRoomAt(state.player.wx);
  const speakerChar = state.myRole === "killer" ? CHARACTERS[state.killerId] : CHARACTERS.player;
  setBubble(state.myRole === "killer" ? state.npcs[state.killerId] : state.player, text, 3200);
  state.soundWaves.push({ x: state.player.wx, y: state.player.wy, maxR: 260, born: Date.now(), alert: false });

  try {
    const res = await fetch("/api/shout", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ role: state.myRole, text, curRoom })
    });
    const data = await res.json();
    applyShoutEffect(data, speakerChar.id);
    if (state.pvp.active) queuePvpAction({ type: "shout", shoutData: data });
  } catch {
    applyShoutEffect({ shoutLine: text, effect: "freeze_shady", cutInTag: "当众喝止 · 全场驻足！" }, speakerChar.id);
  }
}

function applyShoutEffect(data, speakerCharId = "player") {
  const now = Date.now();
  triggerComicCutIn(speakerCharId, "全场公开喝问", data.cutInTag || data.shoutLine);

  if (data.effect === "expose_trait" && data.traitId) {
    for (const npc of Object.values(state.npcs)) {
      if (npc.traits.includes(data.traitId)) {
        npc.sweatingUntil = now + 3800;
        if (!npc.isHumanControlled) setBubble(npc, "（心头一紧…）", 2400);
      }
    }
  } else if (data.effect === "lure_room" && data.lureRoom) {
    const z = WING_ZONES[data.lureRoom] || WING_ZONES.foyer;
    for (const npc of Object.values(state.npcs)) {
      if (state.myRole === "killer" && npc.id === state.killerId) continue;
      if (npc.isHumanControlled || npc.sabotagingPropId) continue;
      npc.shadyPropId = null;
      npc.waypoints = buildWaypoints(npc.wx, npc.wy, z.cx + (Math.random() - 0.5) * 180, z.cy);
      setBubble(npc, `去${z.name}看看`, 2000);
    }
  } else {
    for (const npc of Object.values(state.npcs)) {
      if (state.myRole === "killer" && npc.id === state.killerId) continue;
      if (npc.isHumanControlled) continue;
      npc.stunnedUntil = now + 2600;
    }
  }
}

// ==================== 右下角智能上下文主按钮与顶部 HUD ====================

function computeNearestActionContext() {
  const px = state.player.wx;
  const py = state.player.wy;

  if (state.myRole === "killer") {
    let best = null;
    let bestD = 104;
    for (const prop of Object.values(WORLD_PROPS)) {
      if (state.propStates[prop.id] !== "intact") continue;
      const d = Math.hypot(px - prop.wx, py - prop.wy);
      if (d < bestD) {
        bestD = d;
        best = prop;
      }
    }
    if (best) return { kind: "killer_burn", id: best.id, name: best.name, prop: best };
    return null;
  }

  if (state.player.hidingSpotId) {
    return { kind: "unhide", id: state.player.hidingSpotId, name: "走出掩体" };
  }

  // 1. 若真凶已被诈破防逃窜，靠近 155px 内直接高亮【缉拿归案!】
  if (state.exposedKillerId && state.npcs[state.exposedKillerId]) {
    const kn = state.npcs[state.exposedKillerId];
    if (Math.hypot(px - kn.wx, py - kn.wy) <= 155) {
      return { kind: "arrest_exposed", id: kn.id, name: kn.name };
    }
  }

  // 2. 靠近正在鬼鬼祟祟干私活或烧证据的角色（140px 内高亮【抓现行!】）
  for (const npc of Object.values(state.npcs)) {
    if ((npc.shadyPropId || npc.sabotagingPropId) && Math.hypot(px - npc.wx, py - npc.wy) <= 140) {
      return { kind: "catch_shady", id: npc.id, name: npc.name };
    }
  }

  // 3. 靠近未搜查的家具（102px）
  let bestProp = null;
  let bestPropDist = 102;
  for (const prop of Object.values(WORLD_PROPS)) {
    if (state.propStates[prop.id] !== "intact") continue;
    const d = Math.hypot(px - prop.wx, py - prop.wy);
    if (d < bestPropDist) {
      bestPropDist = d;
      bestProp = prop;
    }
  }
  if (bestProp) return { kind: "search_prop", id: bestProp.id, name: bestProp.name, prop: bestProp };

  // 4. 靠近任意嫌疑人（125px 内高亮【当面诈话】！）
  const nearSuspect = findClosestSuspect(px, py, 125);
  if (nearSuspect) {
    return { kind: "interrogate", id: nearSuspect.id, name: nearSuspect.name };
  }

  // 5. 靠近屏风/暗柜（102px 内可闪身窃听）
  const nearSpot = findClosestHideSpot(px, py, 102);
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
  document.querySelectorAll("#wingQuickTabs .wing-tab").forEach((btn) => {
    btn.classList.toggle("active", btn.getAttribute("data-room") === curRoom);
  });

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

  const subBtn = $("btnSubAction");
  const gadBtn = $("btnGadgetAction");

  if (state.myRole === "killer") {
    subBtn.classList.remove("hidden");
    subBtn.classList.toggle("active-disguise", state.disguiseAutopilot);
    subBtn.textContent = state.disguiseAutopilot ? "🎭 伪装干私活中" : "🎭 装AI漫步";

    const nearCtx = computeNearestActionContext();
    if (nearCtx?.kind === "killer_burn" && state.trapCharges > 0 && !state.traps[nearCtx.id]) {
      gadBtn.classList.remove("hidden");
      gadBtn.textContent = `🪤 设暗簧 (${state.trapCharges})`;
    } else {
      gadBtn.classList.add("hidden");
    }
  } else {
    subBtn.classList.remove("active-disguise");
    const nearSpot = findClosestHideSpot(state.player.wx, state.player.wy, 105);
    if (state.player.hidingSpotId) {
      subBtn.classList.remove("hidden");
      subBtn.textContent = "🚪 走出掩体";
    } else if (nearSpot) {
      subBtn.classList.remove("hidden");
      subBtn.textContent = `👂 躲${nearSpot.name}偷听`;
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

  const mainBtn = $("btnMainAction");
  const verbEl = $("mainActionVerb");
  const subEl = $("mainActionSub");
  mainBtn.classList.remove("instant-ready", "context-active");

  if (Date.now() < state.pinnedUntil) {
    verbEl.textContent = "受惊";
    subEl.textContent = "定神中…";
    return;
  }

  if (state.channel) {
    mainBtn.classList.add("context-active");
    verbEl.textContent = state.channel.kind === "burn" ? "毁证中" : "翻找中";
    subEl.textContent = "稍候片刻…";
    return;
  }

  const ctxAct = computeNearestActionContext();
  if (!ctxAct) {
    if (state.myRole === "killer") {
      verbEl.textContent = "潜伏";
      subEl.textContent = `再毁${3 - state.burnedCount}处即胜`;
    } else if (state.exposedKillerId) {
      mainBtn.classList.add("instant-ready");
      verbEl.textContent = "追缉!";
      subEl.textContent = `抓${CHARACTERS[state.exposedKillerId].name}`;
    } else {
      verbEl.textContent = "寻访";
      subEl.textContent = "轻点即走";
    }
    return;
  }

  if (ctxAct.kind === "killer_burn") {
    mainBtn.classList.add("instant-ready");
    verbEl.textContent = "毁证";
    subEl.textContent = ctxAct.name;
  } else if (ctxAct.kind === "arrest_exposed") {
    mainBtn.classList.add("instant-ready");
    verbEl.textContent = "缉拿!";
    subEl.textContent = `抓${ctxAct.name}`;
  } else if (ctxAct.kind === "catch_shady") {
    mainBtn.classList.add("instant-ready");
    verbEl.textContent = "抓现行!";
    subEl.textContent = `${ctxAct.name}鬼祟`;
  } else if (ctxAct.kind === "search_prop") {
    mainBtn.classList.add("context-active");
    verbEl.textContent = "搜查";
    subEl.textContent = ctxAct.name;
  } else if (ctxAct.kind === "interrogate") {
    mainBtn.classList.add("context-active");
    verbEl.textContent = "诈话";
    subEl.textContent = `问·${ctxAct.name}`;
  } else if (ctxAct.kind === "hide" || ctxAct.kind === "unhide") {
    mainBtn.classList.add("context-active");
    verbEl.textContent = ctxAct.kind === "unhide" ? "现身" : "窃听";
    subEl.textContent = ctxAct.name;
  }
}

function handleMainActionTap() {
  if (state.phase !== "playing" || Date.now() < state.pinnedUntil || state.channel) return;
  const ctxAct = computeNearestActionContext();
  if (ctxAct) {
    executeContextAction(ctxAct);
  } else if (state.myRole === "detective" && state.exposedKillerId) {
    const kn = state.npcs[state.exposedKillerId];
    if (kn) walkToTarget(kn.wx, kn.wy + 20, { kind: "arrest_exposed", id: kn.id, name: kn.name });
  }
}

function executeContextAction(ctxAct) {
  if (!ctxAct || state.phase !== "playing") return;

  if (ctxAct.kind === "killer_burn") {
    SFX.playTap();
    state.disguiseAutopilot = false;
    state.channel = { kind: "burn", propId: ctxAct.id, startMs: Date.now(), durationMs: 1850 };
    updateHud();
  } else if (ctxAct.kind === "search_prop") {
    SFX.playTap();
    state.channel = { kind: "search", propId: ctxAct.id, startMs: Date.now(), durationMs: 950 };
    updateHud();
  } else if (ctxAct.kind === "catch_shady") {
    catchShadyActRedHanded(ctxAct.id);
  } else if (ctxAct.kind === "interrogate") {
    openInterrogateDrawer(ctxAct.id);
  } else if (ctxAct.kind === "arrest_exposed") {
    performDetectiveArrest(ctxAct.id);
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

    let hostNpcsPayload = null;
    if (state.pvp.isHost) {
      hostNpcsPayload = {};
      for (const [id, n] of Object.entries(state.npcs)) {
        hostNpcsPayload[id] = {
          wx: Math.round(n.wx),
          wy: Math.round(n.wy),
          facing: n.facing,
          shadyPropId: n.shadyPropId || null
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
          sprinting: false,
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

  if (room.caseId && room.caseId !== state.caseId) {
    const meInRoom = (room.players || []).find((p) => p.id === state.pvp.playerId);
    if (meInRoom) state.myRole = meInRoom.role;
    resetMatchRuntime();
    state.caseId = room.caseId;
    state.killerId = room.killerId;
    state.propDrops = room.propDrops || state.propDrops;
    setupRolePositions();
    openComicIntro();
    return;
  }

  if (room.propStates) {
    for (const [pid, st] of Object.entries(room.propStates)) {
      state.propStates[pid] = st;
    }
  }

  if (room.npcs) {
    for (const [id, remoteNpc] of Object.entries(room.npcs)) {
      if (state.myRole === "killer" && id === state.killerId) continue;
      const localNpc = state.npcs[id];
      if (!localNpc) continue;
      localNpc.isHumanControlled = Boolean(remoteNpc.isHumanControlled);
      if (!state.pvp.isHost || remoteNpc.isHumanControlled) {
        localNpc.wx += (remoteNpc.wx - localNpc.wx) * 0.45;
        localNpc.wy += (remoteNpc.wy - localNpc.wy) * 0.45;
        localNpc.facing = remoteNpc.facing || localNpc.facing;
        localNpc.shadyPropId = remoteNpc.shadyPropId || null;
        localNpc.animPhase += 0.16;
      }
    }
  }

  state.pvp.remoteDetectives = (room.players || []).filter(
    (p) => p.id !== state.pvp.playerId && p.role === "detective" && typeof p.wx === "number"
  );

  for (const ev of room.events || []) {
    if (state.pvp.seenEventIds.has(ev.id)) continue;
    state.pvp.seenEventIds.add(ev.id);
    if (ev.type === "burn" && state.myRole === "detective") {
      SFX.playSabotageAlert();
      showFloatToast(ev.text, "neg");
    } else if (ev.type === "shout" && ev.actorId !== state.pvp.playerId) {
      applyShoutEffect(ev, ev.role === "killer" ? state.killerId : "player");
    } else if (ev.type === "interrogate_press" && state.myRole === "killer" && ev.targetNpcId === state.killerId) {
      showFloatToast(`⚠️ 神探正在当面诈问你：「${ev.line.slice(0, 18)}」`, "neg");
    } else if (ev.type === "trap_sprung" && state.myRole === "killer") {
      SFX.playClueChime();
      showFloatToast("🪤 漂亮！神探触发了你的惊魂暗簧！", "pos");
    } else if (ev.type === "join" && ev.actorId !== state.pvp.playerId) {
      showFloatToast(ev.text, "loot");
    }
  }

  if (room.winner && state.phase === "playing") {
    state.killerId = room.winner.killerId || state.killerId;
    state.confession = room.winner.confession || state.confession;
    finishMatch(room.winner.side, room.winner.reason);
  }
}

// ==================== 终局漫画结算 ====================

function hideAllModals() {
  for (const id of ["comicIntroModal", "pvpLobbyModal", "endingModal", "llmConfigModal", "shoutDrawer"]) {
    const el = $(id);
    if (el) el.classList.add("hidden");
  }
  closeInterrogateDrawer();
}

function finishMatch(winnerSide, reasonText) {
  if (state.phase === "ending") return;
  state.phase = "ending";
  if (timerHandle) clearInterval(timerHandle);
  hideAllModals();

  const playerWon = winnerSide === state.myRole;
  const kChar = CHARACTERS[state.killerId] || CHARACTERS.miss_irene;
  const kIcons = kChar.traits.map((t) => VISUAL_TRAITS[t].icon).join(" ");

  $("endingRankTag").textContent = playerWon ? "🎉 本局获胜 · 精彩破局" : "💀 惜败收场 · 棋差一招";
  $("endingTitle").textContent =
    winnerSide === "detective" ? `真凶【${kChar.name}】落网！` : `真凶【${kChar.name}】全身而退！`;
  $("endingDialogue").textContent = reasonText;
  $("endingTruthBox").innerHTML = `
    <div><strong>本局真凶特征：</strong>${kChar.name}（${kIcons}）</div>
    ${state.fatalFlaw ? `<div><strong>致命破绽：</strong>${state.fatalFlaw}</div>` : ""}
    ${state.confession ? `<div>${state.confession}</div>` : ""}
  `;
  $("endingModal").classList.remove("hidden");
}

// ==================== 2.5D 手绘舞台渲染（无刺眼红光锥，突出鬼祟小动作 + 冷汗破防微表情！） ====================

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
  state.cam.x += (clamp(state.player.wx, minCamX, maxCamX) - state.cam.x) * 0.16;
  state.cam.y += (clamp(state.player.wy - 18, minCamY, maxCamY) - state.cam.y) * 0.16;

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

  // 2. 屏风/暗柜窃听点
  for (const sp of Object.values(HIDE_SPOTS)) {
    const isInside = state.player.hidingSpotId === sp.id;
    ctx.save();
    ctx.fillStyle = isInside ? "rgba(116, 198, 157, 0.34)" : "rgba(32, 26, 22, 0.52)";
    ctx.strokeStyle = isInside ? "#95d5b2" : "rgba(235, 220, 195, 0.36)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(sp.wx - 34, sp.wy - 22, 68, 36, 8);
    ctx.fill();
    ctx.stroke();

    ctx.font = "600 11px -apple-system, 'PingFang SC', sans-serif";
    ctx.fillStyle = isInside ? "#d8f3dc" : "rgba(244, 237, 225, 0.85)";
    ctx.textAlign = "center";
    ctx.fillText(isInside ? "👂 窃听中" : `👂${sp.name}`, sp.wx, sp.wy + 1);
    ctx.restore();
  }

  // 3. 6 处家具物证点
  const nearCtx = computeNearestActionContext();
  for (const prop of Object.values(WORLD_PROPS)) {
    const pState = state.propStates[prop.id] || "intact";
    const isTarget =
      (nearCtx?.kind === "search_prop" || nearCtx?.kind === "killer_burn") && nearCtx.id === prop.id;
    const pulse = 0.72 + Math.sin(now / 260) * 0.24;

    ctx.save();
    if (pState === "burned") {
      ctx.fillStyle = "rgba(180, 42, 42, 0.35)";
      ctx.beginPath();
      ctx.ellipse(prop.wx, prop.wy + 10, 30, 16, 0, 0, Math.PI * 2);
      ctx.fill();
      drawLabelPill(prop.wx, prop.wy - 22, "🔥 已烧毁", "rgba(120,24,24,0.88)", "#ffd6d6");
    } else if (pState === "searched") {
      drawLabelPill(prop.wx, prop.wy - 22, `${prop.name} · 已查`, "rgba(25,22,19,0.68)", "rgba(244,237,225,0.48)");
    } else {
      ctx.strokeStyle = isTarget ? "#fff8ea" : `rgba(244, 224, 178, ${0.48 * pulse + 0.25})`;
      ctx.lineWidth = isTarget ? 3 : 1.8;
      ctx.beginPath();
      ctx.ellipse(prop.wx, prop.wy + 12, isTarget ? 36 : 29, isTarget ? 21 : 17, 0, 0, Math.PI * 2);
      ctx.stroke();

      const hasMyTrap = state.myRole === "killer" && state.traps[prop.id];
      const tag =
        state.myRole === "killer" ? `${prop.name}${hasMyTrap ? "🪤" : " · 可毁"}` : prop.name;
      drawLabelPill(prop.wx, prop.wy - 24, tag, "rgba(22, 18, 15, 0.85)", "#f5ecd8");
    }

    if (state.channel && state.channel.propId === prop.id) {
      const pct = clamp((now - state.channel.startMs) / state.channel.durationMs, 0, 1);
      ctx.strokeStyle = state.channel.kind === "burn" ? "#ef4444" : "#f4d35e";
      ctx.lineWidth = 4.5;
      ctx.beginPath();
      ctx.arc(prop.wx, prop.wy - 2, 26, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * pct);
      ctx.stroke();
    }
    ctx.restore();
  }

  // 4. 喝问与铜铃声波环
  for (const wv of state.soundWaves) {
    const age = (now - wv.born) / 850;
    if (age >= 1) continue;
    ctx.save();
    ctx.strokeStyle = wv.alert
      ? `rgba(239, 88, 68, ${(1 - age) * 0.72})`
      : `rgba(244, 226, 186, ${(1 - age) * 0.55})`;
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.ellipse(wv.x, wv.y, wv.maxR * age, wv.maxR * age * 0.62, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  if (state.tapRipple) {
    const age = (now - state.tapRipple.born) / 480;
    if (age < 1) {
      ctx.strokeStyle = `rgba(244, 237, 225, ${(1 - age) * 0.75})`;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(state.tapRipple.x, state.tapRipple.y, 10 + age * 24, 6 + age * 14, 0, 0, Math.PI * 2);
      ctx.stroke();
    } else {
      state.tapRipple = null;
    }
  }

  // 5. Y 轴深度排序渲染全体角色
  const candidates = getCandidateSuspectIds();
  const hasNarrowed = state.foundTraits.size > 0 || state.clearedWitnesses.size > 0;
  const lockedId =
    state.exposedKillerId ||
    (state.myRole === "detective" && hasNarrowed && candidates.length === 1 ? candidates[0] : null);

  const renderables = [];

  for (const npc of Object.values(state.npcs)) {
    const isMeKiller = state.myRole === "killer" && npc.id === state.killerId;
    renderables.push({
      kind: isMeKiller ? "player_disguised" : "npc",
      id: npc.id,
      spriteId: npc.id,
      name: isMeKiller ? `${npc.name} (我·内鬼)` : npc.name,
      wx: npc.wx,
      wy: npc.wy,
      facing: npc.facing,
      animPhase: npc.animPhase,
      sweating: npc.sweatingUntil > now,
      stunned: npc.stunnedUntil > now,
      // 关键设计：无论是无辜者干私活（shadyPropId）还是真凶烧证据（sabotagingPropId），在神探眼里都显示同款「👀 鬼祟动作中…」，逼迫神探去抓现行或诈话分辨！
      doingShadyAct: !isMeKiller && Boolean(npc.shadyPropId || npc.sabotagingPropId),
      fleeing: npc.fleeingEscape,
      cleared: state.myRole === "detective" && state.clearedWitnesses.has(npc.id),
      lockedTarget: state.myRole === "detective" && lockedId === npc.id,
      traits: npc.traits,
      bubble: npc.bubbleUntil > now ? npc.bubble : ""
    });
  }

  if (state.myRole === "detective" && !state.player.hidingSpotId) {
    renderables.push({
      kind: "detective_me",
      id: "player",
      spriteId: "player",
      name: "法宁",
      wx: state.player.wx,
      wy: state.player.wy,
      facing: state.player.facing,
      animPhase: state.player.animPhase,
      pinned: now < state.pinnedUntil,
      bubble: state.player.bubbleUntil > now ? state.player.bubble : ""
    });
  }

  if (state.aiDetective.active) {
    const det = state.aiDetective;
    renderables.push({
      kind: "ai_detective",
      id: "ai_faning",
      spriteId: "player",
      name: "神探法宁",
      wx: det.wx,
      wy: det.wy,
      facing: det.facing,
      animPhase: det.animPhase,
      stunned: det.stunnedUntil > now,
      bubble: det.bubbleUntil > now ? det.bubble : ""
    });
  }

  for (const rd of state.pvp.remoteDetectives) {
    if (rd.hiding) continue;
    renderables.push({
      kind: "remote_detective",
      id: rd.id,
      spriteId: "player",
      name: "神探玩家",
      wx: rd.wx,
      wy: rd.wy,
      facing: rd.facing || 1,
      animPhase: now / 120,
      bubble: ""
    });
  }

  renderables.sort((a, b) => a.wy - b.wy);
  for (const r of renderables) {
    drawCharacterEntity(r, now);
  }

  // 6. 飘字特效
  for (const fl of state.floatingLoots) {
    const age = (now - fl.born) / 1700;
    ctx.save();
    ctx.globalAlpha = 1 - age;
    drawLabelPill(fl.x, fl.y - age * 46, fl.text, "rgba(28, 22, 16, 0.94)", "#ffe8a3");
    ctx.restore();
  }

  ctx.restore();

  if (state.player.hidingSpotId) {
    const vg = ctx.createRadialGradient(w / 2, h / 2, w * 0.25, w / 2, h / 2, h * 0.68);
    vg.addColorStop(0, "rgba(0,0,0,0)");
    vg.addColorStop(1, "rgba(10, 14, 12, 0.65)");
    ctx.fillStyle = vg;
    ctx.fillRect(0, 0, w, h);
  }
}

function drawLabelPill(x, y, text, bg, fg) {
  ctx.save();
  ctx.font = "700 11.5px -apple-system, 'PingFang SC', sans-serif";
  const tw = ctx.measureText(text).width;
  const pw = tw + 14;
  ctx.fillStyle = bg;
  ctx.beginPath();
  ctx.roundRect(x - pw / 2, y - 10, pw, 20, 6);
  ctx.fill();
  ctx.fillStyle = fg;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(text, x, y);
  ctx.restore();
}

function drawCharacterEntity(ent, now) {
  const isMe = ent.kind === "detective_me" || ent.kind === "player_disguised";
  const jitterX = ent.sweating || ent.doingShadyAct ? Math.sin(now / 36) * 2.1 : 0;
  const bob = Math.abs(Math.sin(ent.animPhase)) * 2.8;
  const x = ent.wx + jitterX;
  const y = ent.wy;

  ctx.save();

  ctx.fillStyle = "rgba(8, 6, 4, 0.52)";
  ctx.beginPath();
  ctx.ellipse(x, y + 4, 24, 10, 0, 0, Math.PI * 2);
  ctx.fill();

  if (isMe) {
    ctx.strokeStyle = "rgba(244, 237, 225, 0.92)";
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.ellipse(x, y + 4, 25, 11, 0, 0, Math.PI * 2);
    ctx.stroke();
  }

  if (ent.cleared) {
    ctx.strokeStyle = "rgba(116, 198, 157, 0.85)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(x, y + 4, 26, 11, 0, 0, Math.PI * 2);
    ctx.stroke();
  }

  // 真凶破防或唯一锁定：脚下脉冲红圈提示立刻缉拿！
  if (ent.lockedTarget || ent.fleeing) {
    const rPulse = 30 + Math.sin(now / 130) * 5;
    ctx.strokeStyle = "#ef4444";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.ellipse(x, y + 4, rPulse, rPulse * 0.45, 0, 0, Math.PI * 2);
    ctx.stroke();
    drawLabelPill(x, y - 145, ent.fleeing ? "🎯 破防逃窜 · 点我缉拿!" : "🎯 铁证锁定 · 点我缉拿!", "#b91c1c", "#ffffff");
  } else if (ent.doingShadyAct) {
    // 鬼鬼祟祟干私活（或真凶烧证）：统一琥珀色提示【👀 鬼祟动作中 · 点我抓现行!】
    drawLabelPill(x, y - 143, "👀 鬼祟动作中 · 抓现行!", "#b45309", "#fffbeb");
  }

  const sp = spriteImages.get(ent.spriteId);
  const drawH = ent.spriteId === "player" ? 124 : 128;
  if (sp && sp.complete && sp.naturalWidth > 0) {
    const drawW = drawH * (sp.naturalWidth / sp.naturalHeight);
    ctx.save();
    ctx.translate(x, y + 6 - bob);
    ctx.scale(ent.facing < 0 ? -1 : 1, 1);
    ctx.drawImage(sp, -drawW / 2, -drawH, drawW, drawH);
    ctx.restore();
  }

  if (ent.sweating) {
    drawLabelPill(x + 28, y - 106, "💦冷汗!", "rgba(30, 64, 175, 0.9)", "#e0f2fe");
  } else if (ent.stunned || ent.pinned) {
    drawLabelPill(x, y - 134, ent.pinned ? "🪤 受惊定身!" : "⚡ 驻足", "#7f1d1d", "#fecaca");
  }

  const traitSuffix = ent.traits ? ` ${ent.traits.map((t) => VISUAL_TRAITS[t].icon).join("")}` : "";
  ctx.font = "700 12px -apple-system, 'PingFang SC', sans-serif";
  ctx.textAlign = "center";
  ctx.lineWidth = 3.2;
  ctx.strokeStyle = "rgba(12, 10, 8, 0.92)";
  ctx.strokeText(`${ent.name}${traitSuffix}`, x, y + 22);
  ctx.fillStyle = isMe ? "#fff8e7" : ent.cleared ? "#b7e4c7" : "#e8dfd1";
  ctx.fillText(`${ent.name}${traitSuffix}`, x, y + 22);

  if (ent.bubble) {
    drawLabelPill(x, y - 122, ent.bubble, "rgba(244, 236, 218, 0.96)", "#1b1612");
  }

  ctx.restore();
}

// ==================== 单手友好操控：点触快走 + 可选跟手摇杆 ====================

function setupControls() {
  let pointerId = null;
  let originX = 0;
  let originY = 0;
  let moved = false;
  const maxR = 46;

  canvas.addEventListener("pointerdown", (e) => {
    if (state.phase !== "playing") return;
    SFX.init();
    pointerId = e.pointerId;
    originX = e.clientX;
    originY = e.clientY;
    moved = false;
    canvas.setPointerCapture(pointerId);
  });

  canvas.addEventListener("pointermove", (e) => {
    if (e.pointerId !== pointerId || state.phase !== "playing") return;
    const dx = e.clientX - originX;
    const dy = e.clientY - originY;
    const dist = Math.hypot(dx, dy);
    if (dist > 10) {
      if (!moved) {
        moved = true;
        closeInterrogateDrawer();
        const stick = $("floatingStick");
        const rect = $("phoneFrame").getBoundingClientRect();
        stick.style.left = `${originX - rect.left - 52}px`;
        stick.style.top = `${originY - rect.top - 52}px`;
        stick.classList.remove("hidden");
      }
      if (state.player.hidingSpotId) state.player.hidingSpotId = null;
      const clamped = Math.min(dist, maxR);
      const nx = dx / dist;
      const ny = dy / dist;
      $("floatingKnob").style.transform = `translate(${nx * clamped}px, ${ny * clamped}px)`;
      state.joyVec = { dx: nx, dy: ny, mag: clamped / maxR };
    }
  });

  const release = (e) => {
    if (e.pointerId !== pointerId) return;
    if (!moved && state.phase === "playing") {
      handleCanvasTap(e.clientX, e.clientY);
    }
    pointerId = null;
    state.joyVec = { dx: 0, dy: 0, mag: 0 };
    $("floatingKnob").style.transform = "translate(0px, 0px)";
    $("floatingStick").classList.add("hidden");
  };

  canvas.addEventListener("pointerup", release);
  canvas.addEventListener("pointercancel", release);

  const keys = new Set();
  const syncKeys = () => {
    let kx = 0;
    let ky = 0;
    if (keys.has("KeyA") || keys.has("ArrowLeft")) kx -= 1;
    if (keys.has("KeyD") || keys.has("ArrowRight")) kx += 1;
    if (keys.has("KeyW") || keys.has("ArrowUp")) ky -= 1;
    if (keys.has("KeyS") || keys.has("ArrowDown")) ky += 1;
    const len = Math.hypot(kx, ky);
    if (len > 0 && state.player.hidingSpotId) state.player.hidingSpotId = null;
    state.joyVec = len > 0 ? { dx: kx / len, dy: ky / len, mag: 0.85 } : { dx: 0, dy: 0, mag: 0 };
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

  closeInterrogateDrawer();
  $("shoutDrawer").classList.add("hidden");
  if (state.player.hidingSpotId) state.player.hidingSpotId = null;

  // 1. 神探点中嫌疑人：若已破防直接缉拿；若正在干私活直接抓现行；否则走过去当面诈话！
  if (state.myRole === "detective") {
    for (const npc of Object.values(state.npcs)) {
      if (Math.hypot(wx - npc.wx, wy - (npc.wy - 44)) < 58) {
        const actKind =
          state.exposedKillerId === npc.id
            ? "arrest_exposed"
            : npc.shadyPropId || npc.sabotagingPropId
            ? "catch_shady"
            : "interrogate";
        walkToTarget(npc.wx, npc.wy + 28, { kind: actKind, id: npc.id, name: npc.name });
        return;
      }
    }

    for (const sp of Object.values(HIDE_SPOTS)) {
      if (Math.hypot(wx - sp.wx, wy - sp.wy) < 50) {
        walkToTarget(sp.wx, sp.wy + 10, { kind: "hide", id: sp.id, name: sp.name, spot: sp });
        return;
      }
    }
  }

  // 2. 点中未搜/未毁家具：直接走过去搜查或毁证
  for (const prop of Object.values(WORLD_PROPS)) {
    if (state.propStates[prop.id] === "intact" && Math.hypot(wx - prop.wx, wy - prop.wy) < 58) {
      const actKind = state.myRole === "killer" ? "killer_burn" : "search_prop";
      walkToTarget(prop.wx, prop.wy + 32, { kind: actKind, id: prop.id, name: prop.name, prop });
      return;
    }
  }

  // 3. 点任意地面：轻快滑步自动走过去（0 搓屏负担！）
  const destX = clamp(wx, 135, 2775);
  const destY = clamp(wy, 300, 920);
  state.tapRipple = { x: destX, y: destY, born: Date.now() };
  state.disguiseAutopilot = false;
  state.player.pendingTarget = null;
  state.player.waypoints = buildWaypoints(state.player.wx, state.player.wy, destX, destY);
}

function walkToTarget(tx, ty, ctxAct) {
  SFX.playTap();
  state.tapRipple = { x: tx, y: ty, born: Date.now() };
  state.disguiseAutopilot = false;
  if (Math.hypot(state.player.wx - tx, state.player.wy - ty) <= 105) {
    executeContextAction(ctxAct);
    return;
  }
  state.player.pendingTarget = ctxAct;
  state.player.waypoints = buildWaypoints(state.player.wx, state.player.wy, tx, ty);
}

// ==================== 视口锁定与按钮事件绑定 ====================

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
  $("btnSoloDetective").addEventListener("click", () => startSoloMatch("detective"));
  $("btnSoloKiller").addEventListener("click", () => startSoloMatch("killer"));
  $("btnEnterFromComic").addEventListener("click", () => {
    SFX.playTap();
    enterPlayingPhase();
  });

  // 顶部三厅一键快走标签
  document.querySelectorAll("#wingQuickTabs .wing-tab").forEach((btn) => {
    btn.addEventListener("click", () => {
      if (state.phase !== "playing") return;
      const roomId = btn.getAttribute("data-room");
      const z = WING_ZONES[roomId];
      if (!z) return;
      SFX.playTap();
      closeInterrogateDrawer();
      if (state.player.hidingSpotId) state.player.hidingSpotId = null;
      state.disguiseAutopilot = false;
      state.player.pendingTarget = null;
      state.player.waypoints = buildWaypoints(state.player.wx, state.player.wy, z.cx, z.cy + 15);
    });
  });

  $("btnOpenPvpModal").addEventListener("click", () => {
    SFX.playTap();
    $("pvpLobbyModal").classList.remove("hidden");
  });
  $("btnClosePvpModal").addEventListener("click", () => $("pvpLobbyModal").classList.add("hidden"));
  $("btnJoinPvpAuto").addEventListener("click", () => joinPvpRoom("auto"));
  $("btnJoinPvpDetective").addEventListener("click", () => joinPvpRoom("detective"));
  $("btnJoinPvpKiller").addEventListener("click", () => joinPvpRoom("killer"));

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
        state.disguiseAutopilot ? "🎭 已开启伪装漫步（与另外3个干私活AI步态一致）" : "已切回手动操控",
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

  // 半屏当面诈话抽屉事件
  $("btnCloseInterrogate").addEventListener("click", closeInterrogateDrawer);
  $("btnSendBluff").addEventListener("click", () => submitBluffLine($("idBluffInput").value, false));
  $("idBluffInput").addEventListener("keydown", (e) => {
    if (e.key === "Enter") submitBluffLine($("idBluffInput").value, false);
  });
  $("btnUseTeaInSheet").addEventListener("click", () =>
    submitBluffLine($("idBluffInput").value || "喝口问心热茶，把你隐瞒的实情招出来！", true)
  );
  $("btnDirectArrest").addEventListener("click", () => {
    if (state.activeInterrogateId) performDetectiveArrest(state.activeInterrogateId);
  });

  // 全场公开喝问抽屉事件
  $("btnToggleShout").addEventListener("click", () => {
    if (state.phase !== "playing") return;
    SFX.playTap();
    closeInterrogateDrawer();
    renderShoutQuickChips();
    $("shoutDrawer").classList.toggle("hidden");
  });
  $("btnCloseShout").addEventListener("click", () => $("shoutDrawer").classList.add("hidden"));
  $("btnShoutSend").addEventListener("click", () => sendFieldShout($("shoutInput").value));
  $("shoutInput").addEventListener("keydown", (e) => {
    if (e.key === "Enter") sendFieldShout($("shoutInput").value);
  });

  const SpeechRec = window.SpeechRecognition || window.webkitSpeechRecognition;
  $("btnInterrogateVoice").addEventListener("click", () => {
    SFX.playTap();
    if (!SpeechRec) {
      const w = state.foundWhispers[state.foundWhispers.length - 1];
      $("idBluffInput").value = w
        ? `我已经查出【${w.keyword}】的秘密了，别装无辜了！`
        : "隔壁已经把你今晚鬼鬼祟祟的事全供出来了！";
      return;
    }
    const rec = new SpeechRec();
    rec.lang = "zh-CN";
    rec.onresult = (e) => {
      const t = e.results?.[0]?.[0]?.transcript || "";
      if (t) submitBluffLine(t, false);
    };
    rec.start();
  });

  $("btnShoutVoice").addEventListener("click", () => {
    SFX.playTap();
    if (!SpeechRec) {
      $("shoutInput").value =
        state.myRole === "killer" ? "书房那边有动静，快去看看！" : "黑手套沾毒了，心虚的人在冒冷汗！";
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
      showFloatToast("正在与同房好友互换身份开新剧本…", "loot");
    } else {
      const nextRole = state.myRole === "detective" ? "killer" : "detective";
      startSoloMatch(nextRole);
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
    $("llmStatusNote").textContent = state.llmApiKey ? "✓ 已保存 Gemini API Key" : "已恢复内置剧本裁判";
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
