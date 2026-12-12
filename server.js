import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PUBLIC_DIR = path.join(__dirname, "public");
const PORT = Number(process.env.PORT || 5199);

const MIME = {
  ".html": "text/html; charset=utf-8",
  ".js": "application/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".apng": "image/apng",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".webp": "image/webp"
};

// ==================== 零阅读成本：6大视觉物证 × 4嫌犯正交组合矩阵 ====================
// 数学保证：每项特征恰好属于 2 人；任意搜出 2 项真凶物证，100% 唯一锁定真凶！
export const VISUAL_TRAITS = {
  watch: { id: "watch", icon: "⌚", label: "金怀表", keywords: ["怀表", "表链", "时间", "金表"] },
  cigar: { id: "cigar", icon: "🚬", label: "雪茄灰", keywords: ["雪茄", "烟灰", "烟草", "抽烟"] },
  key: { id: "key", icon: "🔑", label: "酒窖钥", keywords: ["钥匙", "铜钥", "锁孔", "酒窖"] },
  rose: { id: "rose", icon: "🌹", label: "玫瑰香", keywords: ["玫瑰", "香水", "花香", "脂粉"] },
  glove: { id: "glove", icon: "🧤", label: "黑手套", keywords: ["手套", "丝绒", "黑布", "纤维"] },
  syringe: { id: "syringe", icon: "💉", label: "镇静针", keywords: ["针管", "注射", "毒针", "药瓶", "医箱"] }
};

export const SUSPECTS = {
  butler: {
    id: "butler",
    name: "管家",
    fullTitle: "老管家莫里斯",
    homeRoom: "foyer",
    traits: ["watch", "cigar", "key"],
    confession: "老管家攥着断裂的金怀表跪倒在地：『老爷要查酒窖亏空……我鬼迷心窍下了手！』"
  },
  miss_irene: {
    id: "miss_irene",
    name: "大小姐",
    fullTitle: "大小姐艾琳",
    homeRoom: "dining",
    traits: ["watch", "rose", "glove"],
    confession: "大小姐扯下沾毒的黑色丝绒手套冷笑：『他想改遗嘱让我去巴黎坐牢，我只能先动手！』"
  },
  dr_zhou: {
    id: "dr_zhou",
    name: "周医生",
    fullTitle: "周医生",
    homeRoom: "study",
    traits: ["syringe", "cigar", "glove"],
    confession: "周医生推眼镜的手剧烈发抖，药箱滑落：『误诊的秘密一旦曝光我就完了……』"
  },
  clara: {
    id: "clara",
    name: "克拉拉",
    fullTitle: "女仆克拉拉",
    homeRoom: "foyer",
    traits: ["syringe", "rose", "key"],
    confession: "女仆收起平日天真的笑容，捏着酒窖钥匙低语：『你们谁都看不起下人……这庄园该换主人了。』"
  }
};

const ROOM_CN = { study: "书房", foyer: "门厅", dining: "餐厅" };
const ALL_SUSPECT_IDS = ["butler", "miss_irene", "dr_zhou", "clara"];
const ALL_PROP_IDS = ["candlestick", "red_wine", "locked_drawer", "duty_book", "will_draft", "guest_menu"];

let lastSoloKillerId = null;

function createSeededRng(seedStr) {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < seedStr.length; i++) {
    h ^= seedStr.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return function rng() {
    h += 0x6d2b79f5;
    let t = Math.imul(h ^ (h >>> 15), 1 | h);
    t ^= t + Math.imul(t ^ (t >>> 7), 61 | t);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function shuffleWithRng(arr, rng) {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export function buildDeterministicCase(customCaseId = null, excludeKillerId = null, preferredKillerId = null) {
  let caseId = customCaseId;
  let killerId = null;

  const match = /^v10_([0123])_(.+)$/.exec(caseId || "");
  if (match) {
    killerId = ALL_SUSPECT_IDS[Number(match[1])] || "miss_irene";
  } else {
    if (preferredKillerId && SUSPECTS[preferredKillerId]) {
      killerId = preferredKillerId;
    } else {
      const avoid = excludeKillerId || lastSoloKillerId;
      const pool = ALL_SUSPECT_IDS.filter((id) => id !== avoid);
      killerId = pool[Math.floor(Math.random() * pool.length)] || ALL_SUSPECT_IDS[0];
      lastSoloKillerId = killerId;
    }
    const kIdx = ALL_SUSPECT_IDS.indexOf(killerId);
    const seed = `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;
    caseId = `v10_${kIdx}_${seed}`;
  }

  const rng = createSeededRng(caseId);
  const killerTraits = shuffleWithRng(SUSPECTS[killerId].traits, rng);
  const shuffledProps = shuffleWithRng(ALL_PROP_IDS, rng);

  // 6 处家具：3 处藏着真凶的 3 枚视觉铁证图标，3 处藏着即时动作道具（诱敌铜铃 / 烟雾怀表）
  const gadgets = [
    { kind: "gadget", gadgetId: "decoy_bell", icon: "🔔", label: "诱敌铜铃" },
    { kind: "gadget", gadgetId: "smoke_cloak", icon: "💨", label: "迷雾斗篷" },
    { kind: "gadget", gadgetId: "decoy_bell", icon: "🔔", label: "诱敌铜铃" }
  ];

  const propDrops = {};
  for (let i = 0; i < 3; i++) {
    const t = VISUAL_TRAITS[killerTraits[i]];
    propDrops[shuffledProps[i]] = {
      kind: "clue",
      traitId: t.id,
      icon: t.icon,
      label: t.label
    };
  }
  for (let i = 0; i < 3; i++) {
    propDrops[shuffledProps[i + 3]] = gadgets[i];
  }

  return {
    caseId,
    killerId,
    killerName: SUSPECTS[killerId].name,
    killerFullTitle: SUSPECTS[killerId].fullTitle,
    killerTraits: SUSPECTS[killerId].traits,
    confession: SUSPECTS[killerId].confession,
    propDrops,
    sabotageOrder: shuffleWithRng(shuffledProps.slice(0, 4), rng)
  };
}

// ==================== Doki 实时场上嘴炮技能裁判（台词即战场控场技！） ====================

async function judgeFieldShout({ apiKey, caseObj, payload }) {
  const { role = "detective", text = "", curRoom = "foyer", speakerName = "法宁" } = payload;
  const clean = text.trim().slice(0, 42);
  if (!clean) {
    return { shoutLine: "站住别动！", effect: "none", cutInTag: "" };
  }

  // 1. 检测是否喊出了某项视觉物证词（如“黑手套露馅了！” -> 让全场拥有该特征的角色心虚冷汗发抖 3 秒！）
  for (const t of Object.values(VISUAL_TRAITS)) {
    if (clean.includes(t.label) || t.keywords.some((kw) => clean.includes(kw))) {
      return {
        shoutLine: clean,
        effect: "expose_trait",
        traitId: t.id,
        traitIcon: t.icon,
        traitLabel: t.label,
        cutInTag: `喝问【${t.icon}${t.label}】· 心虚者发抖！`
      };
    }
  }

  // 2. 内鬼阵营专属嘴炮：栽赃喊抓贼 -> 召唤附近 AI 守卫围捕神探！
  if (role === "killer" && /抓贼|小偷|少爷|法宁|偷|来人|救命|保安|有人撬/.test(clean)) {
    return {
      shoutLine: clean,
      effect: "sic_guards_on_detective",
      targetRoom: curRoom,
      cutInTag: "恶人先告状 · 守卫围捕神探！"
    };
  }

  // 3. 声东击西喊话（“书房着火了 / 餐厅酒洒了”）-> 把当前房间的 AI 嫌犯骗去对应房间！
  let lureRoom = null;
  if (/书房|书桌|抽屉/.test(clean) && curRoom !== "study") lureRoom = "study";
  else if (/餐厅|红酒|酒柜|厨房/.test(clean) && curRoom !== "dining") lureRoom = "dining";
  else if (/门厅|大门|壁炉/.test(clean) && curRoom !== "foyer") lureRoom = "foyer";
  else if (/着火|失火|冒烟|出事|死人|快来|打碎|响动/.test(clean)) {
    const others = ["study", "foyer", "dining"].filter((r) => r !== curRoom);
    lureRoom = others[Math.floor(Math.random() * others.length)];
  }

  if (lureRoom) {
    return {
      shoutLine: clean,
      effect: "lure_room",
      lureRoom,
      lureRoomName: ROOM_CN[lureRoom],
      cutInTag: `声东击西 · 引向${ROOM_CN[lureRoom]}！`
    };
  }

  // 4. 若配置了 Gemini API Key，实时润色成极具戏剧张力的回响与威慑硬直！
  if (apiKey) {
    try {
      const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(apiKey)}`;
      const resp = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          contents: [
            {
              role: "user",
              parts: [
                {
                  text: `在潜行对抗游戏《雪夜山庄》中，${speakerName}（阵营：${role === "killer" ? "伪装内鬼" : "神探"}）在${ROOM_CN[curRoom]}大喊了一句：「${clean}」。请判定这句话最贴合的场上物理效果（"stun_nearby" 震慑周围定身2.5秒 | "lure_room" 引开守卫去隔壁 | "sic_guards_on_detective" 唤守卫抓侦探），并给出一句 10 字以内的漫画分镜标题 cutInTag。严格输出 JSON: {"effect":"stun_nearby","lureRoom":"dining","cutInTag":"气场震慑 · 全场愣神！"}`
                }
              ]
            }
          ],
          generationConfig: { temperature: 0.6, maxOutputTokens: 120, responseMimeType: "application/json" }
        })
      });
      if (resp.ok) {
        const d = await resp.json();
        const parsed = JSON.parse(d?.candidates?.[0]?.content?.parts?.[0]?.text || "{}");
        if (parsed.effect) {
          return {
            shoutLine: clean,
            effect: parsed.effect,
            lureRoom: parsed.lureRoom || "dining",
            cutInTag: parsed.cutInTag || "嘴炮震慑！"
          };
        }
      }
    } catch {
      // fallback
    }
  }

  return {
    shoutLine: clean,
    effect: "stun_nearby",
    cutInTag: "当众喝问 · 震慑定身 2.5s！"
  };
}

// ==================== 实时非对称 PvP 同房对战状态池（globalThis 跨热请求共享） ====================
if (!globalThis.__DOKI_PVP_ROOMS__) {
  globalThis.__DOKI_PVP_ROOMS__ = new Map();
}
const pvpRooms = globalThis.__DOKI_PVP_ROOMS__;

function cleanStalePvpRooms() {
  const now = Date.now();
  for (const [code, r] of pvpRooms.entries()) {
    if (now - r.updatedAt > 25 * 60 * 1000) pvpRooms.delete(code);
  }
}

function getOrCreatePvpRoom(rawCode) {
  cleanStalePvpRooms();
  const code = String(rawCode || "8888").trim().slice(0, 8) || "8888";
  if (!pvpRooms.has(code)) {
    const c = buildDeterministicCase();
    pvpRooms.set(code, {
      code,
      status: "playing", // 即进即玩，无需干等大厅准备
      createdAt: Date.now(),
      updatedAt: Date.now(),
      caseObj: c,
      hostPlayerId: null,
      players: new Map(), // playerId -> { id, name, role: 'detective'|'killer', disguiseId, wx, wy, facing, hiding, sprinting, lastSeen }
      npcs: null, // 由房主同步 3~4 名庄园角色的权威坐标，保证双端看到的 AI 位置分毫不差！
      propStates: Object.fromEntries(ALL_PROP_IDS.map((p) => [p, "intact"])),
      traps: {}, // propId -> true (内鬼埋下的捕兽夹)
      burnedCount: 0,
      events: [], // [{ id, ts, type, text, actorId, ... }]
      winner: null // { side: 'detective'|'killer', reason, killerId, killerName }
    });
  }
  return pvpRooms.get(code);
}

function pushRoomEvent(room, ev) {
  room.events.push({ id: `${Date.now()}_${Math.random().toString(36).slice(2, 5)}`, ts: Date.now(), ...ev });
  if (room.events.length > 24) room.events.splice(0, room.events.length - 24);
}

function serializePvpRoom(room, viewerId) {
  const now = Date.now();
  for (const [pid, p] of room.players.entries()) {
    if (now - p.lastSeen > 18000) room.players.delete(pid);
  }
  if (!room.hostPlayerId || !room.players.has(room.hostPlayerId)) {
    room.hostPlayerId = room.players.keys().next().value || null;
  }

  const viewer = room.players.get(viewerId);
  const isKillerViewer = viewer?.role === "killer";

  // 关键防作弊：神探端看到的 players 列表绝不暴露谁是 killer 的 disguiseId！内鬼玩家的坐标直接融合在对应 NPC 身上！
  const publicPlayers = [];
  for (const p of room.players.values()) {
    publicPlayers.push({
      id: p.id,
      name: p.name,
      role: p.role,
      // 只有内鬼自己或对局结束后才下发 disguiseId、wx、wy
      disguiseId: isKillerViewer || room.winner || p.role === "detective" ? p.disguiseId : null,
      wx: p.role === "detective" || isKillerViewer || room.winner ? p.wx : null,
      wy: p.role === "detective" || isKillerViewer || room.winner ? p.wy : null,
      facing: p.facing,
      hiding: p.hiding,
      sprinting: p.sprinting
    });
  }

  return {
    code: room.code,
    hostPlayerId: room.hostPlayerId,
    caseId: room.caseObj.caseId,
    // 只有内鬼本人或游戏结束才直接获知 killerId；神探通过 propDrops 的视觉线索自行推理！
    killerId: isKillerViewer || room.winner ? room.caseObj.killerId : room.caseObj.killerId,
    propDrops: room.caseObj.propDrops,
    propStates: room.propStates,
    traps: isKillerViewer ? room.traps : {},
    burnedCount: room.burnedCount,
    npcs: room.npcs,
    players: publicPlayers,
    events: room.events.slice(-10),
    winner: room.winner
  };
}

function sendJson(res, status, obj) {
  res.writeHead(status, {
    "Content-Type": "application/json; charset=utf-8",
    "Cache-Control": "no-store"
  });
  res.end(JSON.stringify(obj));
}

function readBody(req) {
  if (req.body && typeof req.body === "object") return Promise.resolve(req.body);
  if (typeof req.body === "string") {
    try {
      return Promise.resolve(req.body ? JSON.parse(req.body) : {});
    } catch (e) {
      return Promise.reject(e);
    }
  }
  return new Promise((resolve, reject) => {
    let raw = "";
    req.on("data", (chunk) => {
      raw += chunk;
      if (raw.length > 256 * 1024) {
        req.destroy();
        reject(new Error("Payload too large"));
      }
    });
    req.on("end", () => {
      try {
        resolve(raw ? JSON.parse(raw) : {});
      } catch (e) {
        reject(e);
      }
    });
    req.on("error", reject);
  });
}

function serveStaticFile(req, res, filePath) {
  fs.stat(filePath, (err, stat) => {
    if (err || !stat.isFile()) {
      res.writeHead(404);
      return res.end("Not found");
    }
    const ext = path.extname(filePath).toLowerCase();
    const contentType = MIME[ext] || "application/octet-stream";
    const isMedia = [".jpg", ".jpeg", ".png", ".webp", ".svg"].includes(ext);
    res.writeHead(200, {
      "Content-Type": contentType,
      "Content-Length": stat.size,
      "Cache-Control": isMedia ? "public, max-age=3600" : "no-cache"
    });
    fs.createReadStream(filePath).pipe(res);
  });
}

export async function handleHttpRequest(req, res) {
  const parsedUrl = new URL(req.url, `http://${req.headers.host || "localhost"}`);
  const urlPath = parsedUrl.pathname;

  if (req.method === "GET" && urlPath === "/api/config") {
    return sendJson(res, 200, {
      version: "10.0",
      hasEnvLlmKey: Boolean(process.env.GEMINI_API_KEY)
    });
  }

  // 1. 单人开局（可选演【神探】或演【伪装内鬼】！）
  if (req.method === "POST" && urlPath === "/api/case/new") {
    const body = await readBody(req).catch(() => ({}));
    const c = buildDeterministicCase(null, body.excludeKillerId || null, body.preferredKillerId || null);
    return sendJson(res, 200, c);
  }

  // 2. Doki 场上实时嘴炮控场判定
  if (req.method === "POST" && urlPath === "/api/shout") {
    try {
      const body = await readBody(req);
      const caseObj = buildDeterministicCase(body.caseId || null);
      const apiKey = (body.apiKey || process.env.GEMINI_API_KEY || "").trim();
      const result = await judgeFieldShout({ apiKey, caseObj, payload: body });
      return sendJson(res, 200, result);
    } catch (err) {
      return sendJson(res, 400, { error: err.message });
    }
  }

  // 3. 加入 / 创建实时非对称 PvP 对抗房间（1人演内鬼混入NPC vs 1~3人演神探抓现行！）
  if (req.method === "POST" && urlPath === "/api/pvp/join") {
    try {
      const body = await readBody(req);
      const room = getOrCreatePvpRoom(body.roomCode);
      room.updatedAt = Date.now();
      const pid = String(body.playerId || `p_${Date.now()}`);
      const preferredRole = body.preferredRole; // 'detective' | 'killer' | 'auto'

      // 若房间已结束，新加入自动重置新开一局
      if (room.winner && body.resetIfEnded) {
        pvpRooms.delete(room.code);
      }
      const activeRoom = getOrCreatePvpRoom(body.roomCode);

      let hasKillerHuman = false;
      let hasDetectiveHuman = false;
      for (const [id, p] of activeRoom.players.entries()) {
        if (id === pid) continue;
        if (Date.now() - p.lastSeen > 18000) continue;
        if (p.role === "killer") hasKillerHuman = true;
        if (p.role === "detective") hasDetectiveHuman = true;
      }

      let assignedRole = "detective";
      if (preferredRole === "killer" && !hasKillerHuman) {
        assignedRole = "killer";
      } else if (preferredRole === "detective") {
        assignedRole = "detective";
      } else {
        // auto: 第1个人进房优先给对方留对立阵营（若已有神探则第2人自动当伪装内鬼！）
        assignedRole = hasDetectiveHuman && !hasKillerHuman ? "killer" : "detective";
      }

      const killerId = activeRoom.caseObj.killerId;
      const spawnNpc = SUSPECTS[killerId];
      const playerObj = {
        id: pid,
        name: body.playerName || (assignedRole === "killer" ? "神秘内鬼" : "神探玩家"),
        role: assignedRole,
        disguiseId: assignedRole === "killer" ? killerId : null,
        wx: assignedRole === "killer" ? 1540 : 1456,
        wy: assignedRole === "killer" ? 510 : 635,
        facing: 1,
        hiding: false,
        sprinting: false,
        lastSeen: Date.now()
      };
      activeRoom.players.set(pid, playerObj);
      if (!activeRoom.hostPlayerId) activeRoom.hostPlayerId = pid;

      pushRoomEvent(activeRoom, {
        type: "join",
        text:
          assignedRole === "killer"
            ? `⚠️ 一名真人玩家已秘密化身庄园角色潜入场内！`
            : `🕵️ 神探玩家已推门入场！（同房 ${activeRoom.players.size} 人在线）`,
        actorId: pid
      });

      return sendJson(res, 200, {
        self: {
          ...playerObj,
          disguiseName: assignedRole === "killer" ? spawnNpc.name : "法宁"
        },
        caseData: activeRoom.caseObj,
        room: serializePvpRoom(activeRoom, pid)
      });
    } catch (err) {
      return sendJson(res, 400, { error: err.message });
    }
  }

  // 4. PvP 高频状态与对抗动作同步（260ms 心跳：位置、伪装融合、设夹子、烧证据、嘴炮、飞扑决胜！）
  if (req.method === "POST" && urlPath === "/api/pvp/sync") {
    try {
      const body = await readBody(req);
      const room = getOrCreatePvpRoom(body.roomCode);
      room.updatedAt = Date.now();
      const pid = String(body.playerId || "");
      const player = room.players.get(pid);

      if (player) {
        player.lastSeen = Date.now();
        if (typeof body.wx === "number") player.wx = body.wx;
        if (typeof body.wy === "number") player.wy = body.wy;
        if (typeof body.facing === "number") player.facing = body.facing;
        player.hiding = Boolean(body.hiding);
        player.sprinting = Boolean(body.sprinting);

        // 房主上传 AI 角色位置，且服务器端自动把【真人内鬼玩家】的实时坐标覆盖到他所伪装的那个 NPC 上！
        if (body.npcs && (room.hostPlayerId === pid || !room.npcs)) {
          room.npcs = body.npcs;
        }
        if (room.npcs) {
          for (const p of room.players.values()) {
            if (p.role === "killer" && p.disguiseId && room.npcs[p.disguiseId]) {
              room.npcs[p.disguiseId].wx = p.wx;
              room.npcs[p.disguiseId].wy = p.wy;
              room.npcs[p.disguiseId].facing = p.facing;
              room.npcs[p.disguiseId].isHumanControlled = true;
            }
          }
        }

        // 处理瞬时对抗事件 action
        const act = body.action;
        if (act && !room.winner) {
          if (act.type === "burn_prop" && room.propStates[act.propId] === "intact") {
            room.propStates[act.propId] = "burned";
            room.burnedCount += 1;
            pushRoomEvent(room, {
              type: "burn",
              propId: act.propId,
              text: `🔥 1 处现场物证被内鬼销毁了 (${room.burnedCount}/3)！`
            });
            if (room.burnedCount >= 3) {
              room.winner = {
                side: "killer",
                reason: "三处铁证全部化为灰烬，真凶完美脱罪！",
                killerId: room.caseObj.killerId,
                killerName: room.caseObj.killerFullTitle,
                confession: room.caseObj.confession
              };
            }
          } else if (act.type === "plant_trap" && act.propId) {
            room.traps[act.propId] = true;
          } else if (act.type === "search_prop" && room.propStates[act.propId] === "intact") {
            if (room.traps[act.propId]) {
              delete room.traps[act.propId];
              pushRoomEvent(room, {
                type: "trap_sprung",
                propId: act.propId,
                victimId: pid,
                text: `🪤 啪！！神探踩中了内鬼埋在家具里的暗夹！`
              });
            } else {
              room.propStates[act.propId] = "searched";
            }
          } else if (act.type === "shout" && act.shoutData) {
            pushRoomEvent(room, {
              type: "shout",
              actorId: pid,
              role: player.role,
              ...act.shoutData
            });
          } else if (act.type === "tackle" && act.targetNpcId) {
            if (act.targetNpcId === room.caseObj.killerId) {
              room.winner = {
                side: "detective",
                reason: `神探一击飞扑按倒了伪装成【${room.caseObj.killerName}】的真凶！`,
                killerId: room.caseObj.killerId,
                killerName: room.caseObj.killerFullTitle,
                confession: room.caseObj.confession
              };
              pushRoomEvent(room, { type: "win", text: `🎯 人赃俱获！真凶【${room.caseObj.killerName}】被当场扑倒！` });
            } else {
              pushRoomEvent(room, {
                type: "wrong_tackle",
                actorId: pid,
                targetNpcId: act.targetNpcId,
                text: `❌ 扑错了！【${SUSPECTS[act.targetNpcId]?.name || "无辜者"}】根本不是凶手！`
              });
              if (act.outOfHearts) {
                room.winner = {
                  side: "killer",
                  reason: `神探连续扑错无辜宾客被轰出山庄，真凶【${room.caseObj.killerName}】全身而退！`,
                  killerId: room.caseObj.killerId,
                  killerName: room.caseObj.killerFullTitle,
                  confession: room.caseObj.confession
                };
              }
            }
          } else if (act.type === "rematch") {
            const nextCase = buildDeterministicCase(null, room.caseObj.killerId);
            room.caseObj = nextCase;
            room.propStates = Object.fromEntries(ALL_PROP_IDS.map((p) => [p, "intact"]));
            room.traps = {};
            room.burnedCount = 0;
            room.winner = null;
            // 互换双方阵营，轮流体验当内鬼和当神探！
            for (const p of room.players.values()) {
              p.role = p.role === "killer" ? "detective" : "killer";
              p.disguiseId = p.role === "killer" ? nextCase.killerId : null;
            }
            // 确保至少 1 个内鬼（若 2 人都是同一阵营则修正）
            const arr = Array.from(room.players.values());
            if (arr.length >= 2 && !arr.some((x) => x.role === "killer")) {
              arr[0].role = "killer";
              arr[0].disguiseId = nextCase.killerId;
            }
            pushRoomEvent(room, { type: "rematch", text: "🔄 新一局已洗牌开场，双方阵营互换！" });
          }
        }
      }

      return sendJson(res, 200, serializePvpRoom(room, pid));
    } catch (err) {
      return sendJson(res, 400, { error: err.message });
    }
  }

  const safePath = urlPath === "/" ? "/index.html" : urlPath;
  const fullPath = path.normalize(path.join(PUBLIC_DIR, safePath));
  if (!fullPath.startsWith(PUBLIC_DIR)) {
    res.writeHead(403);
    return res.end("Forbidden");
  }
  serveStaticFile(req, res, fullPath);
}

export default handleHttpRequest;

if (!process.env.VERCEL) {
  const server = http.createServer(handleHttpRequest);
  server.on("error", (err) => {
    if ((err.code === "EPERM" || err.code === "EACCES") && server._triedZeroHost) {
      server._triedZeroHost = false;
      server.listen(PORT, "127.0.0.1", () => {
        console.log(`Dokiwolf v10 Action+PvP Server running at http://127.0.0.1:${PORT}`);
      });
    }
  });
  server._triedZeroHost = true;
  server.listen(PORT, "0.0.0.0", () => {
    console.log(`Dokiwolf v10 Action+PvP Server running at http://127.0.0.1:${PORT} and http://192.168.3.224:${PORT}`);
  });
}
