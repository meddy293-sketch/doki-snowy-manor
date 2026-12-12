import { SFX } from "./sound.js";
import { iconSvg } from "./icons.js";

const canvas = document.getElementById("isoCanvas");
const ctx = canvas.getContext("2d");
const $ = (id) => document.getElementById(id);

// ==================== 三翼连通手绘庄园（纯粹作为多人剧本杀串门私聊与搜证的社交舞台） ====================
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

// 6 处核心案发现场勘查点
const SCENE_SPOTS = {
  locked_drawer: { id: "locked_drawer", roomId: "study", shortName: "红木书桌暗格", wx: 370, wy: 476 },
  will_draft: { id: "will_draft", roomId: "study", shortName: "废稿纸篓", wx: 696, wy: 793 },
  duty_book: { id: "duty_book", roomId: "foyer", shortName: "门厅值班簿", wx: 1254, wy: 432 },
  candlestick: { id: "candlestick", roomId: "foyer", shortName: "遗体与茶几", wx: 1667, wy: 432 },
  red_wine: { id: "red_wine", roomId: "dining", shortName: "醒酒器酒水台", wx: 2392, wy: 474 },
  guest_menu: { id: "guest_menu", roomId: "dining", shortName: "座位卡与备餐台", wx: 2577, wy: 740 }
};

// 五位可扮演剧本角色
const ROLES = {
  faning: {
    id: "faning",
    name: "法宁",
    title: "留洋少爷",
    portrait: "/assets/web/portrait_faning.jpg",
    sprite: "/assets/web/sprite_faning.png",
    homeRoom: "foyer",
    wx: 1456,
    wy: 650
  },
  miss_irene: {
    id: "miss_irene",
    name: "大小姐",
    title: "长女艾琳",
    portrait: "/assets/web/portrait_irene.jpg",
    sprite: "/assets/web/sprite_irene.png",
    homeRoom: "dining",
    wx: 2265,
    wy: 575
  },
  butler: {
    id: "butler",
    name: "管家",
    title: "老管家莫里斯",
    portrait: "/assets/web/portrait_butler.jpg",
    sprite: "/assets/web/sprite_butler.png",
    homeRoom: "foyer",
    wx: 1545,
    wy: 485
  },
  dr_zhou: {
    id: "dr_zhou",
    name: "周医生",
    title: "私人医师",
    portrait: "/assets/web/portrait_zhou.jpg",
    sprite: "/assets/web/sprite_zhou.png",
    homeRoom: "study",
    wx: 525,
    wy: 550
  },
  clara: {
    id: "clara",
    name: "克拉拉",
    title: "贴身女仆",
    portrait: "/assets/web/portrait_clara.jpg",
    sprite: "/assets/web/sprite_clara.png",
    homeRoom: "foyer",
    wx: 1315,
    wy: 690
  }
};

const ROLE_ORDER = ["faning", "miss_irene", "butler", "dr_zhou", "clara"];
const ROOM_CN = { study: "书房", foyer: "门厅", dining: "餐厅" };

// ==================== 美术资源预加载与手绘三厅烘焙 ====================
const portraitImages = new Map();
const spriteImages = new Map();
const wingMapImages = new Map();
let manorBakeCanvas = null;

function preloadVisualAssets() {
  for (const r of Object.values(ROLES)) {
    const p = new Image();
    p.src = r.portrait;
    portraitImages.set(r.id, p);

    const s = new Image();
    s.src = r.sprite;
    spriteImages.set(r.id, s);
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

// ==================== 坐标寻路辅助 ====================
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

// ==================== 全局 Doki 剧本杀会话状态 ====================
const state = {
  phase: "splash", // splash | dossier_intro | exploring | roundtable | ending
  mode: "solo", // solo | multi
  selectedSplashRole: "random",

  sessionId: "",
  universeId: "",
  act: 1, // 1: 第一幕初探 | 2: 第二幕深层暗涌 | 3: 圆桌公聊与投票
  myRoleId: "faning",
  dossier: null,
  cluesCatalog: {},

  taskProb: 38,
  act1Success: false,
  act2Success: false,
  persuasionScore: 0,

  // 玩家已收集线索 key: `${propId}_act1` | `${propId}_deep` -> { key, propId, spotName, title, text, isDeep }
  collectedClues: new Map(),
  inspectedAct1Spots: new Set(),
  inspectedAct2Spots: new Set(),
  unlockedDeepSpots: new Set(),
  tamperedProps: {}, // propId -> note

  // 每个角色的 1v1 私聊历史 roleId -> [{ speaker, isMe, text }]
  privateChats: {},
  storyLog: [],

  // 当前打开的面板目标
  activeChatNpcId: null,
  activeInspectPropId: null,
  dokiBusy: false,

  // 圆桌公聊消息流 [{ speakerId, speakerName, portrait, text, isMe }]
  roundtableFeed: [],
  pendingTransition: null,

  // 2D 社交舞台人物实体
  cam: { x: 1456, y: 520 },
  player: {
    wx: 1456,
    wy: 645,
    waypoints: [],
    facing: 1,
    animPhase: 0,
    pendingTarget: null,
    bubble: "",
    bubbleUntil: 0
  },
  npcs: {}, // 其余 4 位剧本角色
  joyVec: { dx: 0, dy: 0, mag: 0 },
  tapRipple: null,
  floatingTexts: [],

  llmApiKey: localStorage.getItem("doki_gemini_key") || "",

  room: {
    active: false,
    code: "8888",
    playerId: `u_${Math.random().toString(36).slice(2, 8)}`,
    isHost: false,
    onlineCount: 1,
    syncTimer: null,
    pendingActions: [],
    seenPublicIds: new Set()
  }
};

let socialAiTimer = null;
let cutInTimeout = null;

function initManorCast(myRole = "faning") {
  state.npcs = {};
  const myDef = ROLES[myRole] || ROLES.faning;
  state.player.wx = myDef.wx;
  state.player.wy = myDef.wy;
  state.player.waypoints = [];
  state.player.pendingTarget = null;
  state.cam.x = state.player.wx;
  state.cam.y = state.player.wy - 20;

  ROLE_ORDER.forEach((rid, idx) => {
    if (rid === myRole) return;
    const r = ROLES[rid];
    state.npcs[rid] = {
      id: rid,
      name: r.name,
      title: r.title,
      portrait: r.portrait,
      homeRoom: r.homeRoom,
      wx: r.wx + (rid === "faning" ? -90 : 0),
      wy: r.wy,
      facing: idx % 2 === 0 ? 1 : -1,
      animPhase: Math.random() * 6,
      waypoints: [],
      isHuman: false,
      bubble: "",
      bubbleUntil: 0
    };
  });
}

// ==================== 开局领本与剧本册呈现 ====================

function resetScriptState() {
  state.act = 1;
  state.taskProb = 38;
  state.act1Success = false;
  state.act2Success = false;
  state.persuasionScore = 0;
  state.collectedClues = new Map();
  state.inspectedAct1Spots = new Set();
  state.inspectedAct2Spots = new Set();
  state.unlockedDeepSpots = new Set();
  state.tamperedProps = {};
  state.privateChats = {};
  state.storyLog = [];
  state.activeChatNpcId = null;
  state.activeInspectPropId = null;
  state.dokiBusy = false;
  state.roundtableFeed = [];
  state.pendingTransition = null;
  state.floatingTexts = [];

  closeExplorationSheets();
  $("roundtableOverlay").classList.add("hidden");
  $("endingModal").classList.add("hidden");
  $("actTransitionModal").classList.add("hidden");
}

async function startSoloJubensha(overrideRole = null) {
  SFX.init();
  SFX.playTap();
  SFX.startBgm();
  stopRoomSync();

  state.mode = "solo";
  const pick =
    overrideRole ||
    (state.selectedSplashRole === "random" ? null : state.selectedSplashRole);

  resetScriptState();

  try {
    const res = await fetch("/api/script/new", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        roleId: pick,
        excludeUniverseId: state.universeId || null
      })
    });
    const data = await res.json();
    applyScriptBootstrap(data);
  } catch (err) {
    showFloatToast("剧本加载异常，请重试", "neg");
    return;
  }

  $("splashOverlay").classList.add("hidden");
  state.phase = "dossier_intro";
  openDossierModal("script", true);
}

function applyScriptBootstrap(data) {
  state.sessionId = data.sessionId;
  state.universeId = data.universeId;
  state.act = 1;
  state.myRoleId = data.playerRoleId;
  state.dossier = data.dossier;
  state.taskProb = data.taskProb ?? 38;
  state.cluesCatalog = data.cluesCatalog || {};
  state.storyLog = (data.storyFeed || []).map((x) => ({
    tag: x.tag || "剧本纪要",
    text: x.text
  }));

  initManorCast(state.myRoleId);
  renderCastStrip();
  updateJubenshaHud();
}

function getCurrentActTask() {
  if (!state.dossier) return { title: "拆书任务", desc: "" };
  return state.act === 1 ? state.dossier.act1Task : state.dossier.act2Task;
}

function openDossierModal(tab = "script", isInitialIntro = false) {
  SFX.playTap();
  const d = state.dossier;
  if (!d) return;

  $("dmAvatar").src = d.portrait;
  $("dmRoleName").textContent = `${d.roleTitle} · ${d.roleName}`;
  $("dmAlignmentKicker").textContent = d.isKiller
    ? "⚠️ 绝密身份 · 你是本局真凶"
    : "🕵️ 你的剧本角色 · 无辜嫌疑人";
  $("dmAlignmentKicker").className = d.isKiller ? "pm-kicker crimson" : "pm-kicker";

  $("dmPersona").textContent = d.persona;
  $("dmTimeline").textContent = d.timeline;
  $("dmSecret").textContent = d.secretNote;

  const curTask = getCurrentActTask();
  $("dmTaskTitle").textContent = `【${curTask.title}（当前达成率 ${state.taskProb}%）】`;
  $("dmTaskDesc").textContent = curTask.desc;

  renderDossierCluesAndLogs();
  switchDossierTab(tab);

  $("btnConfirmDossier").textContent = isInitialIntro
    ? `领命入场 · 开启第一幕探索`
    : "合上卷宗 · 返回现场";
  $("dossierModal").classList.remove("hidden");
}

function renderDossierCluesAndLogs() {
  const cluesArr = Array.from(state.collectedClues.values());
  $("dtabCluesBtn").textContent = `已获线索 (${cluesArr.length})`;
  $("quickCluesLabel").textContent = `🗂️ 线索册 (${cluesArr.length})`;

  const clBox = $("dmCluesList");
  if (cluesArr.length === 0) {
    clBox.innerHTML = `<div class="clue-card-item"><strong>暂无线索</strong><p>点击庄园各厅的发光器皿（遗体茶几、红木书桌、醒酒器、值班簿等）即可提取现场线索或输入自然语言勘查行为。</p></div>`;
  } else {
    clBox.innerHTML = cluesArr
      .map(
        (c) => `
      <div class="clue-card-item">
        <strong>${c.isDeep ? "🔍 [深层铁证] " : "📄 "}${c.title}（${c.spotName}）</strong>
        <p>${c.text}</p>
      </div>
    `
      )
      .join("");
  }

  const logBox = $("dmStoryLog");
  logBox.innerHTML = state.storyLog
    .slice()
    .reverse()
    .map(
      (item) => `
      <div class="clue-card-item">
        <strong>${item.tag}</strong>
        <p>${item.text}</p>
      </div>
    `
    )
    .join("");
}

function switchDossierTab(tabName) {
  document.querySelectorAll(".dossier-tabs .d-tab").forEach((b) => {
    b.classList.toggle("active", b.getAttribute("data-dtab") === tabName);
  });
  $("dpScript").classList.toggle("hidden", tabName !== "script");
  $("dpClues").classList.toggle("hidden", tabName !== "clues");
  $("dpLog").classList.toggle("hidden", tabName !== "log");
}

// ==================== 顶部 HUD、任务达成率条与在场角色串门条 ====================

function updateJubenshaHud() {
  const curRoom = detectRoomAt(state.player.wx);
  document.querySelectorAll("#wingQuickTabs .wing-tab").forEach((btn) => {
    btn.classList.toggle("active", btn.getAttribute("data-room") === curRoom);
  });

  $("actBadge").textContent =
    state.act === 1 ? "第一幕 · 初探" : state.act === 2 ? "第二幕 · 深层" : "终幕 · 圆桌";

  const curTask = getCurrentActTask();
  $("taskHudTitle").textContent = curTask.title;
  $("taskHudDesc").textContent = curTask.desc;

  const probEl = $("taskProbText");
  probEl.textContent = `达成率 ${state.taskProb}%`;
  probEl.classList.toggle("pass", state.taskProb >= 60);
  $("taskProbFill").style.width = `${state.taskProb}%`;

  const settleBtn = $("btnSettleAct");
  settleBtn.classList.toggle("ready", state.taskProb >= 60);
  settleBtn.innerHTML =
    state.act === 1 ? "结算<br />第一幕 ▸" : "进入<br />圆桌 ▸";

  $("quickCluesLabel").textContent = `🗂️ 线索册 (${state.collectedClues.size})`;

  const roomPill = $("roomLivePill");
  if (state.room.active) {
    roomPill.classList.remove("hidden");
    roomPill.textContent = `#${state.room.code}·${state.room.onlineCount}人`;
  } else {
    roomPill.classList.add("hidden");
  }

  // 右下角上下文串门按钮（0 动作对抗，纯社交私聊与现场搜证）
  const mainBtn = $("btnMainAction");
  const verbEl = $("mainActionVerb");
  const subEl = $("mainActionSub");
  mainBtn.classList.remove("context-active", "instant-ready");

  const ctxAct = computeNearestSocialTarget();
  if (!ctxAct) {
    verbEl.textContent = "串门";
    subEl.textContent = "点人私聊/搜证";
  } else if (ctxAct.kind === "chat_npc") {
    mainBtn.classList.add("context-active");
    verbEl.textContent = "私聊";
    subEl.textContent = `找·${ctxAct.name}`;
  } else if (ctxAct.kind === "inspect_spot") {
    mainBtn.classList.add("context-active");
    verbEl.textContent = "搜证";
    subEl.textContent = ctxAct.name.slice(0, 5);
  }
}

function renderCastStrip() {
  const strip = $("castStrip");
  if (!strip) return;
  const others = ROLE_ORDER.filter((id) => id !== state.myRoleId);

  strip.innerHTML = others
    .map((rid) => {
      const npc = state.npcs[rid];
      const r = ROLES[rid];
      const roomName = npc ? ROOM_CN[detectRoomAt(npc.wx)] : ROOM_CN[r.homeRoom];
      const chattedCount = (state.privateChats[rid] || []).length;
      const tagText = chattedCount > 0 ? `${roomName} · 已聊` : `在${roomName} · 私聊`;
      return `
        <div class="s-chip${chattedCount > 0 ? " prime-suspect" : ""}" data-rid="${rid}">
          <div class="s-chip-top">
            <img src="${r.portrait}" alt="${r.name}" />
            <span class="s-chip-name">${r.name}</span>
          </div>
          <span class="s-chip-tag">${tagText}</span>
        </div>
      `;
    })
    .join("");

  strip.querySelectorAll(".s-chip").forEach((el) => {
    el.addEventListener("click", () => {
      if (state.phase !== "exploring") return;
      const rid = el.getAttribute("data-rid");
      const npc = state.npcs[rid];
      if (!npc) return;
      closeExplorationSheets();
      walkToTarget(npc.wx, npc.wy + 28, { kind: "chat_npc", id: rid, name: npc.name });
    });
  });
}

function triggerComicCutIn(roleId, kicker, line) {
  const box = $("comicCutIn");
  const r = ROLES[roleId] || ROLES[state.myRoleId] || ROLES.faning;
  $("cutInImg").src = r.portrait;
  $("cutInKicker").textContent = kicker;
  $("cutInLine").textContent = line;

  box.classList.remove("hidden");
  box.style.animation = "none";
  void box.offsetWidth;
  box.style.animation = "";

  if (cutInTimeout) clearTimeout(cutInTimeout);
  cutInTimeout = setTimeout(() => box.classList.add("hidden"), 1650);
}

function showFloatToast(msg, tone = "") {
  const layer = $("floatLayer");
  if (!layer) return;
  const el = document.createElement("div");
  el.className = `float-toast ${tone}`;
  el.textContent = msg;
  layer.appendChild(el);
  setTimeout(() => el.remove(), 2300);
}

function applyProbabilityShift(newProb, delta, reason, actorRoleId = null) {
  state.taskProb = clamp(newProb, 5, 99);
  if (delta > 0) {
    SFX.playProbUp();
    state.floatingTexts.push({
      x: state.player.wx,
      y: state.player.wy - 55,
      text: `任务达成率 +${delta}%`,
      born: Date.now()
    });
    if (delta >= 15) {
      triggerComicCutIn(actorRoleId || state.myRoleId, `任务概率 +${delta}%（现 ${state.taskProb}%）`, reason);
    }
  } else if (delta < 0) {
    SFX.playProbDown();
    state.floatingTexts.push({
      x: state.player.wx,
      y: state.player.wy - 55,
      text: `任务达成率 ${delta}%`,
      born: Date.now()
    });
  }
  updateJubenshaHud();
}

// ==================== 核心交互 A：1v1 角色私聊飙戏（Doki 自然语言推进剧本） ====================

function closeExplorationSheets() {
  state.activeChatNpcId = null;
  state.activeInspectPropId = null;
  $("privateChatSheet").classList.add("hidden");
  $("sceneInspectSheet").classList.add("hidden");
}

function openPrivateChat(npcId) {
  const npc = state.npcs[npcId];
  const r = ROLES[npcId];
  if (!npc || !r || state.phase !== "exploring") return;

  SFX.playTap();
  $("sceneInspectSheet").classList.add("hidden");
  state.activeInspectPropId = null;
  state.activeChatNpcId = npcId;

  npc.waypoints = [];
  npc.facing = state.player.wx < npc.wx ? -1 : 1;

  $("pcAvatar").src = r.portrait;
  $("pcName").textContent = r.name;
  $("pcRoleTitle").textContent = `${r.title} · ${ROOM_CN[detectRoomAt(npc.wx)]}`;
  $("pcProbBanner").classList.add("hidden");

  if (!state.privateChats[npcId]) {
    state.privateChats[npcId] = [
      {
        speaker: r.name,
        isMe: false,
        text: `（压低声音）${ROLES[state.myRoleId].name}，这风雪夜老爷突然中毒，你私下找我有什么想核对的？`
      }
    ];
  }

  renderPrivateChatLog(npcId);
  renderPrivateChatPrompts(npcId);
  $("privateChatSheet").classList.remove("hidden");
}

function renderPrivateChatLog(npcId) {
  const box = $("pcChatLog");
  const list = state.privateChats[npcId] || [];
  box.innerHTML = list
    .map(
      (m) => `
      <div class="pc-msg${m.isMe ? " me" : ""}">
        <strong>${m.isMe ? "我" : m.speaker}：</strong>${m.text}
      </div>
    `
    )
    .join("");
  box.scrollTop = box.scrollHeight;
}

function renderPrivateChatPrompts(npcId) {
  const r = ROLES[npcId];
  const myDossier = state.dossier;
  const prompts = myDossier?.isKiller
    ? [
        `今晚 22:00 到 22:20 你在哪？我怀疑餐厅那杯红酒有问题。`,
        `我们私下结盟互相作证行踪，别让外人把脏水泼到咱俩头上。`,
        `我刚在书房看见对别人很不利的证据，圆桌上你跟着我的节奏走。`
      ]
    : [
        `跟我交个实底，今晚 22:00 到 22:20 你究竟在哪个厅干什么？`,
        `只要你如实告诉我老爷入口的东西谁碰过，我替你保密你的私事！`,
        state.act === 2
          ? `深层尸检显示凶手用了延时诡计伪造不在场时间，你怎么看？`
          : `餐厅红酒和门厅老爷手边的杯子明显对不上，你注意到了吗？`
      ];

  const row = $("pcPromptChips");
  row.innerHTML = "";
  for (const line of prompts) {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "mutator-pill-btn";
    btn.textContent = line.length > 19 ? `${line.slice(0, 19)}…` : line;
    btn.title = `${r.name}：${line}`;
    btn.addEventListener("click", () => sendPrivateChatMessage(line));
    row.appendChild(btn);
  }
}

async function sendPrivateChatMessage(rawText) {
  const npcId = state.activeChatNpcId;
  if (!npcId || state.dokiBusy || state.phase !== "exploring") return;
  const text = String(rawText || "").trim();
  if (!text) return;

  SFX.playTap();
  state.dokiBusy = true;
  $("pcInput").value = "";

  if (!state.privateChats[npcId]) state.privateChats[npcId] = [];
  state.privateChats[npcId].push({
    speaker: ROLES[state.myRoleId].name,
    isMe: true,
    text
  });
  renderPrivateChatLog(npcId);

  try {
    const res = await fetch("/api/doki/action", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        sessionId: state.sessionId,
        apiKey: state.llmApiKey,
        mode: "chat",
        playerRoleId: state.myRoleId,
        act: state.act,
        currentProb: state.taskProb,
        targetNpcId: npcId,
        text,
        chatHistory: state.privateChats[npcId]
      })
    });
    const data = await res.json();

    state.privateChats[npcId].push({
      speaker: ROLES[npcId].name,
      isMe: false,
      text: data.npcReply || "（沉默片刻，没有多说）"
    });
    renderPrivateChatLog(npcId);
    renderCastStrip();

    const npc = state.npcs[npcId];
    if (npc) {
      npc.bubble = (data.npcReply || "").replace(/（[^）]*）/g, "").slice(0, 20);
      npc.bubbleUntil = Date.now() + 3400;
    }

    const sign = data.probDelta >= 0 ? `+${data.probDelta}%` : `${data.probDelta}%`;
    const banner = $("pcProbBanner");
    banner.className = `doki-prob-banner${data.probDelta < 0 ? " neg" : ""}`;
    banner.textContent = `✦ 拆书判定：${data.reason}（任务达成率 ${sign} → ${data.newProb}%）`;
    banner.classList.remove("hidden");

    state.storyLog.push({
      tag: `第${state.act}幕私聊 · 与${ROLES[npcId].name}（${sign}）`,
      text: `你：「${text}」 → ${ROLES[npcId].name}：「${data.npcReply}」`
    });

    applyProbabilityShift(data.newProb, data.probDelta, data.reason, npcId);
  } catch {
    showFloatToast("对话请求波动，请重试", "neg");
  } finally {
    state.dokiBusy = false;
  }
}

// ==================== 核心交互 B：现场搜证 & Doki 自然语言自由剧情行为 ====================

function openSceneInspect(propId) {
  const spot = SCENE_SPOTS[propId];
  const clueDef = state.cluesCatalog[propId];
  if (!spot || !clueDef || state.phase !== "exploring") return;

  SFX.playClueChime();
  $("privateChatSheet").classList.add("hidden");
  state.activeChatNpcId = null;
  state.activeInspectPropId = propId;

  $("siSpotName").textContent = clueDef.spotName;
  $("siRoomTag").textContent = `${ROOM_CN[spot.roomId]}现场`;
  $("siActionResultBox").classList.add("hidden");

  // 自动收录本幕可见的标准线索卡（初次勘查奖励 +6% 基础调查进度）
  const a1Key = `${propId}_act1`;
  if (!state.collectedClues.has(a1Key)) {
    state.collectedClues.set(a1Key, {
      key: a1Key,
      propId,
      spotName: clueDef.spotName,
      title: clueDef.act1Title,
      text: clueDef.act1Text,
      isDeep: false
    });
    if (!state.inspectedAct1Spots.has(propId)) {
      state.inspectedAct1Spots.add(propId);
      applyProbabilityShift(state.taskProb + 6, 6, `勘查收集《${clueDef.act1Title}》`);
    }
  }

  // 若已进入第二幕或已被 Doki 自然语言行为撬开，收录深层铁证卡
  const deepKey = `${propId}_deep`;
  if ((state.act >= 2 || state.unlockedDeepSpots.has(propId)) && !state.collectedClues.has(deepKey)) {
    state.collectedClues.set(deepKey, {
      key: deepKey,
      propId,
      spotName: clueDef.spotName,
      title: clueDef.act2Title,
      text: clueDef.act2Text,
      isDeep: true
    });
    if (!state.inspectedAct2Spots.has(propId)) {
      state.inspectedAct2Spots.add(propId);
      applyProbabilityShift(state.taskProb + 8, 8, `掌握深层铁证《${clueDef.act2Title}》`);
    }
  }

  renderSceneCluesBox(propId);
  renderSceneActionChips(propId);
  updateJubenshaHud();
  $("sceneInspectSheet").classList.remove("hidden");
}

function renderSceneCluesBox(propId) {
  const clueDef = state.cluesCatalog[propId];
  if (!clueDef) return;
  const tampered = state.tamperedProps[propId];
  const showDeep = state.act >= 2 || state.unlockedDeepSpots.has(propId);

  let html = `
    <div class="clue-card-item">
      <strong>📄 表层线索：${clueDef.act1Title}</strong>
      <p>${clueDef.act1Text}</p>
    </div>
  `;

  if (showDeep) {
    html += `
      <div class="clue-card-item" style="border-color:#2d6a4f;background:#eef6f0">
        <strong>🔍 深层铁证：${clueDef.act2Title}</strong>
        <p>${clueDef.act2Text}</p>
      </div>
    `;
  } else {
    html += `
      <div class="clue-card-item" style="border-style:dashed">
        <strong>🔒 隐藏深层细节（尚未揭开）</strong>
        <p>可等待第二幕解锁，或直接下方输入【自然语言勘查动作】（如化验残留、翻找夹层暗格）提前撬出！</p>
      </div>
    `;
  }

  if (tampered) {
    html += `
      <div class="clue-card-item" style="border-color:#9b2c2c;background:#fbeaea">
        <strong>⚠️ Doki 剧情异变痕迹</strong>
        <p>${tampered}</p>
      </div>
    `;
  }

  $("siCluesBox").innerHTML = html;
}

function renderSceneActionChips(propId) {
  const clueDef = state.cluesCatalog[propId];
  const kw = clueDef?.deepKeywords?.[0] || "夹层";
  const isKiller = state.dossier?.isKiller;

  const actions = isKiller
    ? [
        `趁无人注意悄悄擦掉【${clueDef?.spotName || "此处"}】对我昨晚不利的痕迹`,
        `把伪造的替罪羊线索塞进${kw}附近误导众人`,
        `仔细检查${kw}看有没有遗漏的致命物证`
      ]
    : [
        `仔细勘验并翻找【${kw}】与底层暗格，看有没有隐藏毒源`,
        `提取此处杯沿、指纹或残留气味做交叉比对`,
        `悄悄整理掩饰与我昨晚支线私事有关的细枝末节`
      ];

  const row = $("siActionChips");
  row.innerHTML = "";
  for (const actText of actions) {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "mutator-pill-btn";
    btn.textContent = actText.length > 19 ? `${actText.slice(0, 19)}…` : actText;
    btn.addEventListener("click", () => submitSceneDokiAction(actText));
    row.appendChild(btn);
  }
}

async function submitSceneDokiAction(rawText) {
  const propId = state.activeInspectPropId;
  if (!propId || state.dokiBusy || state.phase !== "exploring") return;
  const text = String(rawText || "").trim();
  if (!text) return;

  SFX.playTap();
  state.dokiBusy = true;
  $("siActionInput").value = "";

  try {
    const res = await fetch("/api/doki/action", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        sessionId: state.sessionId,
        apiKey: state.llmApiKey,
        mode: "scene_action",
        playerRoleId: state.myRoleId,
        act: state.act,
        currentProb: state.taskProb,
        propId,
        text
      })
    });
    const data = await res.json();

    if (data.mutatedPropNote) {
      state.tamperedProps[propId] = data.mutatedPropNote;
      if (state.room.active) {
        queueRoomAction({ type: "tamper_prop", propId, note: data.mutatedPropNote });
      }
    }

    if (data.unlockedClue) {
      state.unlockedDeepSpots.add(propId);
      const deepKey = `${propId}_deep`;
      state.collectedClues.set(deepKey, {
        key: deepKey,
        propId,
        spotName: data.unlockedClue.spotName,
        title: data.unlockedClue.title,
        text: data.unlockedClue.text,
        isDeep: true
      });
    }

    renderSceneCluesBox(propId);

    const sign = data.probDelta >= 0 ? `+${data.probDelta}%` : `${data.probDelta}%`;
    const box = $("siActionResultBox");
    box.className = `doki-prob-banner${data.probDelta < 0 ? " neg" : ""}`;
    box.textContent = `✦ ${data.narrative}（${data.reason} · 任务达成率 ${sign} → ${data.newProb}%）`;
    box.classList.remove("hidden");

    state.storyLog.push({
      tag: `第${state.act}幕现场行动 · ${SCENE_SPOTS[propId]?.shortName}（${sign}）`,
      text: `行动：「${text}」 → ${data.narrative}`
    });

    applyProbabilityShift(data.newProb, data.probDelta, data.reason);
  } catch {
    showFloatToast("现场行动判定波动，请重试", "neg");
  } finally {
    state.dokiBusy = false;
  }
}

// ==================== 幕末 AI 判定推进 & 终幕五人圆桌公聊投票 ====================

async function triggerActSettlement() {
  if (state.dokiBusy || state.phase !== "exploring") return;
  SFX.playTap();
  closeExplorationSheets();
  state.dokiBusy = true;

  try {
    const res = await fetch("/api/doki/settle_act", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        sessionId: state.sessionId,
        playerRoleId: state.myRoleId,
        act: state.act,
        currentProb: state.taskProb
      })
    });
    const data = await res.json();
    state.pendingTransition = data;

    if (data.settledAct === 1) state.act1Success = data.taskSuccess;
    if (data.settledAct === 2) state.act2Success = data.taskSuccess;

    state.storyLog.push({
      tag: `第${data.settledAct}幕 AI 拆书结算`,
      text: data.transitionStory
    });

    $("atStamp").textContent = data.taskSuccess
      ? `第${data.settledAct}幕任务达成 ✓ (${data.finalProb}%)`
      : `第${data.settledAct}幕任务受挫 (${data.finalProb}%)`;
    $("atTitle").textContent = data.transitionTitle;
    $("atStory").textContent = data.transitionStory;

    if (data.nextAct === 2 && data.nextTask) {
      $("atNextTaskBox").innerHTML = `
        <div><strong>【新分配 · ${data.nextTask.title}】</strong></div>
        <div>${data.nextTask.desc}</div>
      `;
      $("btnContinueNextAct").textContent = "进入第二幕 · 深层搜证与交锋 ▸";
    } else {
      $("atNextTaskBox").innerHTML = `
        <div><strong>【终幕开启 · 五人圆桌公聊对峙】</strong></div>
        <div>全员入席门厅圆桌！你可出示搜到的关键证物并在公聊中质询真凶，最后投票表决！</div>
      `;
      $("btnContinueNextAct").textContent = "入席门厅圆桌 · 开启公聊对峙 ▸";
    }

    if (data.taskSuccess) SFX.playClueChime();
    else SFX.playObjection();
    $("actTransitionModal").classList.remove("hidden");
  } catch {
    showFloatToast("幕间结算请求失败，请重试", "neg");
  } finally {
    state.dokiBusy = false;
  }
}

function confirmAdvanceToNextAct() {
  SFX.playTap();
  $("actTransitionModal").classList.add("hidden");
  const tr = state.pendingTransition;
  if (!tr) return;

  if (tr.nextAct === 2) {
    state.act = 2;
    state.taskProb = tr.nextInitialProb ?? 42;
    if (state.room.active) queueRoomAction({ type: "advance_act", nextAct: 2 });
    updateJubenshaHud();
    triggerComicCutIn(state.myRoleId, "第二幕 · 深层暗涌", "全庄园深层法医与暗格铁证现已浮出水面！");
  } else {
    enterRoundtableStage(tr.openingSpeeches || []);
    if (state.room.active) queueRoomAction({ type: "advance_act", nextAct: 3 });
  }
}

function enterRoundtableStage(openingSpeeches = []) {
  state.act = 3;
  state.phase = "roundtable";
  closeExplorationSheets();

  // 渲染顶部五人圆桌席位
  $("rtCastRing").innerHTML = ROLE_ORDER.map((rid) => {
    const r = ROLES[rid];
    const isMe = rid === state.myRoleId;
    return `
      <div class="rt-seat${isMe ? " is-me" : ""}">
        <img src="${r.portrait}" alt="${r.name}" />
        <span>${r.name}${isMe ? "(我)" : ""}</span>
      </div>
    `;
  }).join("");

  if (!state.room.active) {
    state.roundtableFeed = openingSpeeches.map((s) => ({
      speakerId: s.speakerId,
      speakerName: s.speakerName,
      portrait: s.portrait,
      text: s.text,
      isMe: false
    }));
  }

  populateRoundtableClueSelect();
  renderRoundtableChatFeed();

  $("rtVotePanel").classList.add("hidden");
  $("rtSpeakBox").classList.remove("hidden");
  $("roundtableOverlay").classList.remove("hidden");
}

function populateRoundtableClueSelect() {
  const sel = $("rtClueSelect");
  const clues = Array.from(state.collectedClues.values());
  sel.innerHTML = `<option value="">（不出示证物，直接逻辑发言）</option>`;
  for (const c of clues) {
    const opt = document.createElement("option");
    opt.value = c.title;
    opt.textContent = `${c.isDeep ? "🔍 " : "📄 "}${c.title}`;
    sel.appendChild(opt);
  }
}

function renderRoundtableChatFeed() {
  const box = $("rtChatFeed");
  box.innerHTML = state.roundtableFeed
    .map(
      (m) => `
      <div class="rt-msg-row${m.isMe ? " me" : ""}">
        <img src="${m.portrait || "/assets/web/portrait_faning.jpg"}" alt="" />
        <div class="rt-msg-body">
          <strong>${m.speakerName}</strong>
          <div>${m.text}</div>
        </div>
      </div>
    `
    )
    .join("");
  box.scrollTop = box.scrollHeight;
}

async function sendRoundtablePublicSpeech() {
  if (state.dokiBusy || state.phase !== "roundtable") return;
  const raw = ($("rtInput").value || "").trim();
  const cited = $("rtClueSelect").value || "";
  if (!raw && !cited) return;

  SFX.playObjection();
  state.dokiBusy = true;
  $("rtInput").value = "";
  $("rtClueSelect").value = "";

  const myRole = ROLES[state.myRoleId];
  const statementText = cited ? `【出示证物：${cited}】${raw || "请解释这项铁证！"}` : raw;

  if (state.room.active) {
    queueRoomAction({ type: "public_chat", text: statementText });
  } else {
    state.roundtableFeed.push({
      speakerId: state.myRoleId,
      speakerName: `${myRole.name}（我）`,
      portrait: myRole.portrait,
      text: statementText,
      isMe: true
    });
    renderRoundtableChatFeed();
  }

  try {
    const res = await fetch("/api/doki/roundtable", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        sessionId: state.sessionId,
        apiKey: state.llmApiKey,
        playerRoleId: state.myRoleId,
        text: raw || "请看这项关键证物！",
        citedClueTitle: cited
      })
    });
    const data = await res.json();
    state.persuasionScore += data.persuasionBoost || 15;

    if (!state.room.active) {
      for (const rep of data.replies || []) {
        state.roundtableFeed.push({
          speakerId: rep.speakerId,
          speakerName: rep.speakerName,
          portrait: rep.portrait,
          text: rep.text,
          isMe: false
        });
      }
      renderRoundtableChatFeed();
    }
  } catch {
    showFloatToast("公聊同步波动，可直接发起投票", "neg");
  } finally {
    state.dokiBusy = false;
  }
}

function openRoundtableVoteGrid() {
  SFX.playTap();
  $("rtSpeakBox").classList.add("hidden");
  const grid = $("rtVoteGrid");
  grid.innerHTML = ROLE_ORDER.filter((rid) => rid !== state.myRoleId)
    .map((rid) => {
      const r = ROLES[rid];
      return `
      <button type="button" class="rt-vote-btn" data-vote="${rid}">
        <img src="${r.portrait}" alt="${r.name}" />
        <span>投·${r.name}</span>
      </button>
    `;
    })
    .join("");

  grid.querySelectorAll(".rt-vote-btn").forEach((btn) => {
    btn.addEventListener("click", () => submitFinalMurdererVote(btn.getAttribute("data-vote")));
  });

  $("rtVotePanel").classList.remove("hidden");
}

async function submitFinalMurdererVote(votedSuspectId) {
  if (state.dokiBusy) return;
  SFX.playTap();

  if (state.room.active) {
    queueRoomAction({ type: "cast_vote", votedSuspectId });
    showFloatToast(`已投给【${ROLES[votedSuspectId].name}】，等待同桌玩家完成投票…`, "loot");
    return;
  }

  state.dokiBusy = true;
  try {
    const res = await fetch("/api/doki/vote", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        sessionId: state.sessionId,
        playerRoleId: state.myRoleId,
        votedSuspectId,
        persuasionScore: state.persuasionScore,
        act1Success: state.act1Success,
        act2Success: state.act2Success
      })
    });
    const result = await res.json();
    presentEndingModal(result);
  } catch {
    showFloatToast("计票异常，请重试", "neg");
  } finally {
    state.dokiBusy = false;
  }
}

function presentEndingModal(result) {
  state.phase = "ending";
  $("roundtableOverlay").classList.add("hidden");
  SFX.playFanfare(Boolean(result.playerWon));

  $("endingRankTag").textContent = result.playerWon ? "🎉 剧本结局 · 圆满破局" : "📜 剧本结局 · 迷雾遗憾";
  $("endingTitle").textContent = `真凶揭晓：【${result.killerName}】（${result.trickName}）`;
  $("endingEpilogue").textContent = result.epilogue;

  const votesStr = (result.voteBreakdown || [])
    .map((v) => `${v.voterName}➔${v.targetName}`)
    .join(" ｜ ");
  $("endingVoteBox").innerHTML = `
    <div><strong>🗳️ 圆桌票型（最高票：${result.topVotedName} ${result.maxVotes}票）：</strong>${votesStr}</div>
    <div><strong>📋 拆书任务总评：</strong>第一幕【${state.act1Success ? "达成 ✓" : "未竟"}】 · 第二幕【${
    state.act2Success ? "达成 ✓" : "未竟"
  }】</div>
  `;

  $("endingTruthBox").innerHTML = `
    <div><strong>🔍 案件全貌与时间线诡计复盘：</strong></div>
    <div>${result.truthSummary}</div>
  `;

  $("endingModal").classList.remove("hidden");
}

// ==================== 多人同桌进本联机同步（2~5人各领不同剧本角色） ====================

async function joinMultiplayerJubenshaRoom() {
  SFX.init();
  SFX.playTap();
  SFX.startBgm();
  const code = ($("roomCodeInput").value || "8888").trim() || "8888";
  const pref = state.selectedSplashRole === "random" ? null : state.selectedSplashRole;

  resetScriptState();

  try {
    const res = await fetch("/api/room/join", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        roomCode: code,
        playerId: state.room.playerId,
        preferredRoleId: pref,
        resetIfEnded: true
      })
    });
    const data = await res.json();

    state.mode = "multi";
    state.room.active = true;
    state.room.code = code;
    state.room.seenPublicIds.clear();
    state.room.pendingActions = [];

    applyScriptBootstrap(data);
    applyRoomSnapshot(data.room);

    $("splashOverlay").classList.add("hidden");
    $("roomLobbyModal").classList.add("hidden");

    startRoomHeartbeat();
    state.phase = "dossier_intro";
    openDossierModal("script", true);
  } catch {
    showFloatToast("加入同桌房间失败，请重试", "neg");
  }
}

function queueRoomAction(act) {
  if (!state.room.active) return;
  state.room.pendingActions.push(act);
}

function startRoomHeartbeat() {
  if (state.room.syncTimer) clearInterval(state.room.syncTimer);
  state.room.active = true;
  state.room.syncTimer = setInterval(async () => {
    if (!state.room.active) return;
    const nextAction = state.room.pendingActions.shift() || null;

    let hostNpcs = null;
    if (state.room.isHost) {
      hostNpcs = {};
      for (const [id, n] of Object.entries(state.npcs)) {
        hostNpcs[id] = { wx: Math.round(n.wx), wy: Math.round(n.wy), facing: n.facing };
      }
      hostNpcs[state.myRoleId] = {
        wx: Math.round(state.player.wx),
        wy: Math.round(state.player.wy),
        facing: state.player.facing,
        isHuman: true
      };
    }

    try {
      const res = await fetch("/api/room/sync", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          roomCode: state.room.code,
          playerId: state.room.playerId,
          wx: Math.round(state.player.wx),
          wy: Math.round(state.player.wy),
          facing: state.player.facing,
          npcs: hostNpcs,
          action: nextAction
        })
      });
      if (!res.ok) return;
      const snap = await res.json();
      applyRoomSnapshot(snap);
    } catch {
      // transient network jitter
    }
  }, 380);
}

function stopRoomSync() {
  state.room.active = false;
  if (state.room.syncTimer) {
    clearInterval(state.room.syncTimer);
    state.room.syncTimer = null;
  }
}

function applyRoomSnapshot(room) {
  if (!room) return;
  state.room.isHost = room.hostPlayerId === state.room.playerId;
  state.room.onlineCount = (room.players || []).length;

  if (room.tamperedProps) {
    state.tamperedProps = { ...state.tamperedProps, ...room.tamperedProps };
  }

  if (room.act === 2 && state.act === 1) {
    state.act = 2;
    updateJubenshaHud();
    showFloatToast("🔔 同桌已推进至【第二幕 · 深层线索解锁】！", "loot");
  } else if (room.act === 3 && state.phase === "exploring") {
    enterRoundtableStage([]);
  }

  if (Array.isArray(room.publicChat)) {
    state.roundtableFeed = room.publicChat.map((m) => ({
      speakerName: m.speakerName,
      portrait: m.portrait,
      text: m.text,
      isMe: m.speakerName.includes(ROLES[state.myRoleId]?.name)
    }));
    if (state.phase === "roundtable") renderRoundtableChatFeed();
  }

  if (room.npcs) {
    for (const [id, rn] of Object.entries(room.npcs)) {
      if (id === state.myRoleId) continue;
      const localNpc = state.npcs[id];
      if (!localNpc) continue;
      localNpc.isHuman = Boolean(rn.isHuman);
      if (!state.room.isHost || rn.isHuman) {
        localNpc.wx += (rn.wx - localNpc.wx) * 0.4;
        localNpc.wy += (rn.wy - localNpc.wy) * 0.4;
        localNpc.facing = rn.facing || localNpc.facing;
        localNpc.animPhase += 0.14;
      }
    }
  }

  if (room.finalResult && state.phase !== "ending") {
    presentEndingModal(room.finalResult);
  }
}

// ==================== 2D 庄园和平串门与绘制循环（0 追杀、0 视野红锥！） ====================

function startPeacefulSalonAi() {
  if (socialAiTimer) clearInterval(socialAiTimer);
  socialAiTimer = setInterval(() => {
    if (state.phase !== "exploring") return;
    if (state.mode === "multi" && !state.room.isHost) return;

    const ambientLines = [
      "（低声核对昨晚时间…）",
      "（端详现场器皿…）",
      "（神色凝重地思索…）",
      "（整理袖口，欲言又止…）"
    ];

    for (const npc of Object.values(state.npcs)) {
      if (npc.isHuman || state.activeChatNpcId === npc.id) continue;
      if (npc.waypoints.length === 0 && Math.random() < 0.34) {
        const rooms = ["study", "foyer", "dining"];
        const rId = Math.random() < 0.62 ? npc.homeRoom : rooms[Math.floor(Math.random() * rooms.length)];
        const z = WING_ZONES[rId];
        const tx = clamp(z.cx + (Math.random() - 0.5) * 410, z.x + 120, z.x + z.w - 120);
        const ty = clamp(z.cy + (Math.random() - 0.5) * 260, z.y + 250, z.y + z.h - 85);
        npc.waypoints = buildWaypoints(npc.wx, npc.wy, tx, ty);
        if (Math.random() < 0.35) {
          npc.bubble = ambientLines[Math.floor(Math.random() * ambientLines.length)];
          npc.bubbleUntil = Date.now() + 2600;
        }
        renderCastStrip();
      }
    }
  }, 1100);
}

function computeNearestSocialTarget() {
  const px = state.player.wx;
  const py = state.player.wy;

  let bestNpc = null;
  let bestNpcD = 128;
  for (const npc of Object.values(state.npcs)) {
    const d = Math.hypot(px - npc.wx, py - npc.wy);
    if (d < bestNpcD) {
      bestNpcD = d;
      bestNpc = npc;
    }
  }
  if (bestNpc) return { kind: "chat_npc", id: bestNpc.id, name: bestNpc.name };

  let bestSpot = null;
  let bestSpotD = 106;
  for (const sp of Object.values(SCENE_SPOTS)) {
    const d = Math.hypot(px - sp.wx, py - sp.wy);
    if (d < bestSpotD) {
      bestSpotD = d;
      bestSpot = sp;
    }
  }
  if (bestSpot) return { kind: "inspect_spot", id: bestSpot.id, name: bestSpot.shortName };

  return null;
}

function tickWorldFrame() {
  if (state.phase !== "exploring") return;
  const now = Date.now();

  if (state.joyVec.mag > 0.08) {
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
    state.player.animPhase += 0.21;
  } else if (state.player.waypoints.length > 0) {
    const wp = state.player.waypoints[0];
    const dx = wp.x - state.player.wx;
    const dy = wp.y - state.player.wy;
    const d = Math.hypot(dx, dy);
    if (d <= 12) {
      state.player.waypoints.shift();
      if (state.player.waypoints.length === 0 && state.player.pendingTarget) {
        const act = state.player.pendingTarget;
        state.player.pendingTarget = null;
        executeSocialAction(act);
      }
    } else {
      state.player.wx += (dx / d) * 5.4;
      state.player.wy += (dy / d) * 5.4;
      if (Math.abs(dx) > 0.4) state.player.facing = dx >= 0 ? 1 : -1;
      state.player.animPhase += 0.22;
    }
  }

  if (state.mode === "solo" || state.room.isHost) {
    for (const npc of Object.values(state.npcs)) {
      if (npc.isHuman || state.activeChatNpcId === npc.id) continue;
      if (npc.waypoints.length > 0) {
        const wp = npc.waypoints[0];
        const dx = wp.x - npc.wx;
        const dy = wp.y - npc.wy;
        const d = Math.hypot(dx, dy);
        if (d < 10) {
          npc.waypoints.shift();
        } else {
          npc.wx += (dx / d) * 1.95;
          npc.wy += (dy / d) * 1.95;
          if (Math.abs(dx) > 0.3) npc.facing = dx >= 0 ? 1 : -1;
          npc.animPhase += 0.12;
        }
      }
    }
  }

  state.floatingTexts = state.floatingTexts.filter((f) => now - f.born < 1800);
  updateJubenshaHud();
}

function executeSocialAction(ctxAct) {
  if (!ctxAct || state.phase !== "exploring") return;
  if (ctxAct.kind === "chat_npc") openPrivateChat(ctxAct.id);
  else if (ctxAct.kind === "inspect_spot") openSceneInspect(ctxAct.id);
}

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
  state.cam.y += (clamp(state.player.wy - 22, minCamY, maxCamY) - state.cam.y) * 0.16;

  const viewX = state.cam.x - viewW / 2;
  const viewY = state.cam.y - viewH / 2;

  ctx.fillStyle = "#14110f";
  ctx.fillRect(0, 0, w, h);

  ctx.save();
  ctx.scale(camZoom, camZoom);
  ctx.translate(-viewX, -viewY);

  if (manorBakeCanvas) ctx.drawImage(manorBakeCanvas, 0, 0, WORLD_W, WORLD_H);

  const now = Date.now();
  const flick = 0.93 + Math.sin(now / 200) * 0.07;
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

  // 6 处现场搜证与自由行动点
  const nearCtx = computeNearestSocialTarget();
  for (const sp of Object.values(SCENE_SPOTS)) {
    const hasAct1 = state.collectedClues.has(`${sp.id}_act1`);
    const hasDeep = state.collectedClues.has(`${sp.id}_deep`);
    const tampered = Boolean(state.tamperedProps[sp.id]);
    const isNear = nearCtx?.kind === "inspect_spot" && nearCtx.id === sp.id;
    const pulse = 0.7 + Math.sin(now / 280) * 0.25;

    ctx.save();
    ctx.strokeStyle = isNear
      ? "#fff8ea"
      : hasDeep
      ? "rgba(116, 198, 157, 0.72)"
      : `rgba(244, 224, 178, ${0.45 * pulse + 0.25})`;
    ctx.lineWidth = isNear ? 3 : 1.8;
    ctx.beginPath();
    ctx.ellipse(sp.wx, sp.wy + 12, isNear ? 35 : 28, isNear ? 20 : 16, 0, 0, Math.PI * 2);
    ctx.stroke();

    let badge = `🔍 ${sp.shortName}`;
    let bg = "rgba(22, 18, 15, 0.86)";
    let fg = "#f5ecd8";
    if (tampered) {
      badge = `⚠️ ${sp.shortName}·异变`;
      bg = "rgba(122, 28, 28, 0.88)";
    } else if (hasDeep) {
      badge = `✓ ${sp.shortName}·深层已查`;
      bg = "rgba(22, 50, 36, 0.86)";
      fg = "#c7f9cc";
    } else if (hasAct1 && state.act === 2) {
      badge = `✨ ${sp.shortName}·有新线索`;
      bg = "rgba(146, 92, 24, 0.9)";
      fg = "#fff8dc";
    } else if (hasAct1) {
      badge = `${sp.shortName}·可做行动`;
      fg = "rgba(244, 237, 225, 0.78)";
    }
    drawLabelPill(sp.wx, sp.wy - 24, badge, bg, fg);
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

  const renderables = [];
  for (const npc of Object.values(state.npcs)) {
    renderables.push({
      isMe: false,
      roleId: npc.id,
      name: `${npc.name}${npc.isHuman ? " (真人)" : ""}`,
      wx: npc.wx,
      wy: npc.wy,
      facing: npc.facing,
      animPhase: npc.animPhase,
      chatted: (state.privateChats[npc.id] || []).length > 0,
      bubble: npc.bubbleUntil > now ? npc.bubble : ""
    });
  }

  const meRole = ROLES[state.myRoleId] || ROLES.faning;
  renderables.push({
    isMe: true,
    roleId: meRole.id,
    name: `${meRole.name} (我)`,
    wx: state.player.wx,
    wy: state.player.wy,
    facing: state.player.facing,
    animPhase: state.player.animPhase,
    chatted: false,
    bubble: state.player.bubbleUntil > now ? state.player.bubble : ""
  });

  renderables.sort((a, b) => a.wy - b.wy);
  for (const r of renderables) {
    drawSalonCharacter(r);
  }

  for (const ft of state.floatingTexts) {
    const age = (now - ft.born) / 1800;
    ctx.save();
    ctx.globalAlpha = 1 - age;
    drawLabelPill(ft.x, ft.y - age * 42, ft.text, "rgba(24, 58, 42, 0.94)", "#d8f3dc");
    ctx.restore();
  }

  ctx.restore();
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

function drawSalonCharacter(ent) {
  const bob = Math.abs(Math.sin(ent.animPhase)) * 2.5;
  const x = ent.wx;
  const y = ent.wy;

  ctx.save();
  ctx.fillStyle = "rgba(8, 6, 4, 0.5)";
  ctx.beginPath();
  ctx.ellipse(x, y + 4, 24, 10, 0, 0, Math.PI * 2);
  ctx.fill();

  if (ent.isMe) {
    ctx.strokeStyle = "#f4e3c1";
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.ellipse(x, y + 4, 26, 11, 0, 0, Math.PI * 2);
    ctx.stroke();
  } else {
    ctx.strokeStyle = ent.chatted ? "rgba(116, 198, 157, 0.65)" : "rgba(244, 237, 225, 0.3)";
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.ellipse(x, y + 4, 24, 10, 0, 0, Math.PI * 2);
    ctx.stroke();
  }

  const sp = spriteImages.get(ent.roleId);
  const drawH = ent.roleId === "faning" ? 124 : 128;
  if (sp && sp.complete && sp.naturalWidth > 0) {
    const drawW = drawH * (sp.naturalWidth / sp.naturalHeight);
    ctx.save();
    ctx.translate(x, y + 6 - bob);
    ctx.scale(ent.facing < 0 ? -1 : 1, 1);
    ctx.drawImage(sp, -drawW / 2, -drawH, drawW, drawH);
    ctx.restore();
  }

  if (!ent.isMe) {
    drawLabelPill(
      x,
      y - 134,
      ent.chatted ? "💬 继续私聊" : "💬 点击私聊",
      "rgba(26, 22, 18, 0.82)",
      "#f5ecd8"
    );
  }

  ctx.font = "700 12px -apple-system, 'PingFang SC', sans-serif";
  ctx.textAlign = "center";
  ctx.lineWidth = 3.2;
  ctx.strokeStyle = "rgba(12, 10, 8, 0.92)";
  ctx.strokeText(ent.name, x, y + 22);
  ctx.fillStyle = ent.isMe ? "#ffe8a3" : "#f0e7d8";
  ctx.fillText(ent.name, x, y + 22);

  if (ent.bubble) {
    drawLabelPill(x, y - 112, ent.bubble, "rgba(244, 236, 218, 0.95)", "#1b1612");
  }
  ctx.restore();
}

// ==================== 触控串门与事件绑定 ====================

function setupControls() {
  let pointerId = null;
  let originX = 0;
  let originY = 0;
  let moved = false;
  const maxR = 46;

  canvas.addEventListener("pointerdown", (e) => {
    if (state.phase !== "exploring") return;
    SFX.init();
    pointerId = e.pointerId;
    originX = e.clientX;
    originY = e.clientY;
    moved = false;
    canvas.setPointerCapture(pointerId);
  });

  canvas.addEventListener("pointermove", (e) => {
    if (e.pointerId !== pointerId || state.phase !== "exploring") return;
    const dx = e.clientX - originX;
    const dy = e.clientY - originY;
    const dist = Math.hypot(dx, dy);
    if (dist > 10) {
      if (!moved) {
        moved = true;
        closeExplorationSheets();
        const stick = $("floatingStick");
        const rect = $("phoneFrame").getBoundingClientRect();
        stick.style.left = `${originX - rect.left - 52}px`;
        stick.style.top = `${originY - rect.top - 52}px`;
        stick.classList.remove("hidden");
      }
      const clamped = Math.min(dist, maxR);
      const nx = dx / dist;
      const ny = dy / dist;
      $("floatingKnob").style.transform = `translate(${nx * clamped}px, ${ny * clamped}px)`;
      state.joyVec = { dx: nx, dy: ny, mag: clamped / maxR };
    }
  });

  const release = (e) => {
    if (e.pointerId !== pointerId) return;
    if (!moved && state.phase === "exploring") {
      handleCanvasTap(e.clientX, e.clientY);
    }
    pointerId = null;
    state.joyVec = { dx: 0, dy: 0, mag: 0 };
    $("floatingKnob").style.transform = "translate(0px, 0px)";
    $("floatingStick").classList.add("hidden");
  };

  canvas.addEventListener("pointerup", release);
  canvas.addEventListener("pointercancel", release);
}

function handleCanvasTap(clientX, clientY) {
  const rect = $("phoneFrame").getBoundingClientRect();
  const camZoom = getCameraZoom(rect.width, rect.height);
  const viewW = rect.width / camZoom;
  const viewH = rect.height / camZoom;
  const wx = (clientX - rect.left) / camZoom + (state.cam.x - viewW / 2);
  const wy = (clientY - rect.top) / camZoom + (state.cam.y - viewH / 2);

  closeExplorationSheets();

  // 1. 点中其他剧本角色 -> 走过去 1v1 私聊
  for (const npc of Object.values(state.npcs)) {
    if (Math.hypot(wx - npc.wx, wy - (npc.wy - 48)) < 62) {
      walkToTarget(npc.wx, npc.wy + 28, { kind: "chat_npc", id: npc.id, name: npc.name });
      return;
    }
  }

  // 2. 点中现场勘查器皿 -> 走过去搜证 & 做自然语言现场行为
  for (const sp of Object.values(SCENE_SPOTS)) {
    if (Math.hypot(wx - sp.wx, wy - sp.wy) < 60) {
      walkToTarget(sp.wx, sp.wy + 32, { kind: "inspect_spot", id: sp.id, name: sp.shortName });
      return;
    }
  }

  // 3. 点任意地面串门
  const destX = clamp(wx, 135, 2775);
  const destY = clamp(wy, 300, 920);
  state.tapRipple = { x: destX, y: destY, born: Date.now() };
  state.player.pendingTarget = null;
  state.player.waypoints = buildWaypoints(state.player.wx, state.player.wy, destX, destY);
}

function walkToTarget(tx, ty, ctxAct) {
  SFX.playTap();
  state.tapRipple = { x: tx, y: ty, born: Date.now() };
  if (Math.hypot(state.player.wx - tx, state.player.wy - ty) <= 108) {
    executeSocialAction(ctxAct);
    return;
  }
  state.player.pendingTarget = ctxAct;
  state.player.waypoints = buildWaypoints(state.player.wx, state.player.wy, tx, ty);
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
  // 封面五角色选择
  document.querySelectorAll("#splashRolePicker .role-pick-chip").forEach((chip) => {
    chip.addEventListener("click", () => {
      SFX.playTap();
      state.selectedSplashRole = chip.getAttribute("data-role") || "random";
      document
        .querySelectorAll("#splashRolePicker .role-pick-chip")
        .forEach((c) => c.classList.toggle("active", c === chip));
    });
  });

  $("btnStartSoloScript").addEventListener("click", () => startSoloJubensha());

  // 剧本册弹窗
  document.querySelectorAll(".dossier-tabs .d-tab").forEach((btn) => {
    btn.addEventListener("click", () => {
      SFX.playTap();
      renderDossierCluesAndLogs();
      switchDossierTab(btn.getAttribute("data-dtab"));
    });
  });

  const closeOrStartFromDossier = () => {
    SFX.playTap();
    $("dossierModal").classList.add("hidden");
    if (state.phase === "dossier_intro") {
      state.phase = "exploring";
      triggerComicCutIn(
        state.myRoleId,
        `第一幕 · 扮演【${ROLES[state.myRoleId].name}】`,
        "自由串门私聊与搜证，用自然语言言行提升任务达成率！"
      );
    }
  };
  $("btnCloseDossier").addEventListener("click", closeOrStartFromDossier);
  $("btnConfirmDossier").addEventListener("click", closeOrStartFromDossier);

  $("btnOpenDossier").addEventListener("click", () => openDossierModal("script", false));
  $("btnTaskDetailTap").addEventListener("click", () => openDossierModal("script", false));
  $("btnQuickClues").addEventListener("click", () => openDossierModal("clues", false));
  $("btnRtOpenDossier").addEventListener("click", () => openDossierModal("clues", false));

  // 三厅一键串门
  document.querySelectorAll("#wingQuickTabs .wing-tab").forEach((btn) => {
    btn.addEventListener("click", () => {
      if (state.phase !== "exploring") return;
      const z = WING_ZONES[btn.getAttribute("data-room")];
      if (!z) return;
      SFX.playTap();
      closeExplorationSheets();
      state.player.pendingTarget = null;
      state.player.waypoints = buildWaypoints(state.player.wx, state.player.wy, z.cx, z.cy + 15);
    });
  });

  // 右下主按钮
  $("btnMainAction").addEventListener("click", () => {
    if (state.phase !== "exploring") return;
    const ctxAct = computeNearestSocialTarget();
    if (ctxAct) executeSocialAction(ctxAct);
    else openDossierModal("script", false);
  });

  // 私聊抽屉事件
  $("btnClosePrivateChat").addEventListener("click", closeExplorationSheets);
  $("btnSendPc").addEventListener("click", () => sendPrivateChatMessage($("pcInput").value));
  $("pcInput").addEventListener("keydown", (e) => {
    if (e.key === "Enter") sendPrivateChatMessage($("pcInput").value);
  });

  // 现场搜证与自由行为抽屉事件
  $("btnCloseSceneInspect").addEventListener("click", closeExplorationSheets);
  $("btnSendSiAction").addEventListener("click", () => submitSceneDokiAction($("siActionInput").value));
  $("siActionInput").addEventListener("keydown", (e) => {
    if (e.key === "Enter") submitSceneDokiAction($("siActionInput").value);
  });

  // 语音输入支持
  const SpeechRec = window.SpeechRecognition || window.webkitSpeechRecognition;
  $("btnPcVoice").addEventListener("click", () => {
    SFX.playTap();
    if (!SpeechRec) {
      $("pcInput").value = "只要你跟我如实交代今晚 22:05 到 22:20 的行踪，我替你保密私事！";
      return;
    }
    const rec = new SpeechRec();
    rec.lang = "zh-CN";
    rec.onresult = (e) => {
      const t = e.results?.[0]?.[0]?.transcript || "";
      if (t) sendPrivateChatMessage(t);
    };
    rec.start();
  });

  $("btnSiVoice").addEventListener("click", () => {
    SFX.playTap();
    if (!SpeechRec) {
      $("siActionInput").value = "仔细检查底层暗格、水杯边缘与残留气味，看有无延时下毒痕迹";
      return;
    }
    const rec = new SpeechRec();
    rec.lang = "zh-CN";
    rec.onresult = (e) => {
      const t = e.results?.[0]?.[0]?.transcript || "";
      if (t) submitSceneDokiAction(t);
    };
    rec.start();
  });

  // 幕末 AI 判定推进与圆桌公聊投票
  $("btnSettleAct").addEventListener("click", triggerActSettlement);
  $("btnContinueNextAct").addEventListener("click", confirmAdvanceToNextAct);

  $("btnSendRt").addEventListener("click", sendRoundtablePublicSpeech);
  $("rtInput").addEventListener("keydown", (e) => {
    if (e.key === "Enter") sendRoundtablePublicSpeech();
  });
  $("btnOpenVotePanel").addEventListener("click", openRoundtableVoteGrid);
  $("btnCancelVotePanel").addEventListener("click", () => {
    SFX.playTap();
    $("rtVotePanel").classList.add("hidden");
    $("rtSpeakBox").classList.remove("hidden");
  });

  // 多人同桌房间
  $("btnOpenRoomModal").addEventListener("click", () => {
    SFX.playTap();
    $("roomLobbyModal").classList.remove("hidden");
  });
  $("btnCloseRoomModal").addEventListener("click", () => $("roomLobbyModal").classList.add("hidden"));
  $("btnJoinMultiRoom").addEventListener("click", joinMultiplayerJubenshaRoom);

  // 终局重开
  $("btnBackSplash").addEventListener("click", () => {
    stopRoomSync();
    $("endingModal").classList.add("hidden");
    state.phase = "splash";
    $("splashOverlay").classList.remove("hidden");
  });
  $("btnPlayAgain").addEventListener("click", () => {
    if (state.room.active) {
      queueRoomAction({ type: "rematch" });
      stopRoomSync();
    }
    startSoloJubensha();
  });

  // Gemini Key 配置
  $("btnOpenLlmConfig").addEventListener("click", () => {
    SFX.playTap();
    $("llmKeyInput").value = state.llmApiKey;
    $("llmConfigModal").classList.remove("hidden");
  });
  $("btnCloseLlmConfig").addEventListener("click", () => $("llmConfigModal").classList.add("hidden"));
  $("btnSaveLlmKey").addEventListener("click", () => {
    state.llmApiKey = $("llmKeyInput").value.trim();
    localStorage.setItem("doki_gemini_key", state.llmApiKey);
    $("llmStatusNote").textContent = state.llmApiKey ? "✓ 已保存 Gemini API Key" : "已恢复内置剧本导演";
    setTimeout(() => $("llmConfigModal").classList.add("hidden"), 700);
  });

  $("btnSoundToggle").addEventListener("click", () => {
    SFX.init();
    const en = SFX.toggle();
    $("btnSoundToggle").innerHTML = iconSvg(en ? "sound_on" : "sound_off", 16);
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
  initManorCast("faning");
  renderCastStrip();
  setupControls();
  bindEvents();
  startPeacefulSalonAi();
  updateJubenshaHud();
  requestAnimationFrame(gameLoop);
}

init();
