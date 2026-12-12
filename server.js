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
  ".webp": "image/webp",
  ".mp4": "video/mp4",
  ".webm": "video/webm"
};

const ROOM_CN = {
  study: "书房",
  foyer: "门厅",
  dining: "餐厅"
};

// 三位核心嫌疑人 + 一位中立目击女仆
const SUSPECT_PROFILES = {
  butler: {
    id: "butler",
    name: "管家",
    fullTitle: "老管家莫里斯",
    homeRoom: "foyer",
    persona: "刻板冷峻、重规矩、说话讲究体统但极度护短的老管家，随身戴着黄铜怀表，指尖有雪茄烟草味，掌管酒窖与茶水间钥匙。",
    traitKeywords: ["怀表", "烟草", "雪茄", "酒窖", "钥匙", "老管家", "莫里斯"],
    rivalId: "miss_irene",
    rivalName: "大小姐",
    weaknessNote: "最近偷偷挪用了酒窖采买公款去填补亏空，最怕别人去餐厅查酒账。",
    weaknessKeywords: ["酒账", "采买", "亏空", "挪用", "公款", "酒窖"],
    innocentAlibi: "毒发前我一直站在门厅核对宾客名册，一步都没去过书房药柜。",
    killerFakeAlibi: "毒发前我一直在门厅壁炉旁擦拭银器，绝没进过书房半步！"
  },
  miss_irene: {
    id: "miss_irene",
    name: "大小姐",
    fullTitle: "大小姐艾琳",
    homeRoom: "dining",
    persona: "高傲优雅、言辞犀利的豪门千金，喷着浓郁的大马士革玫瑰香水，戴黑色丝绒手套，刚从巴黎欠下巨额赌债归来。",
    traitKeywords: ["香水", "玫瑰", "丝绒", "手套", "赌债", "巴黎", "遗产", "艾琳"],
    rivalId: "dr_zhou",
    rivalName: "周医生",
    weaknessNote: "巴黎债主今晚发来最后通牒电报，她正急着阻止老爷修改遗嘱。",
    weaknessKeywords: ["赌债", "巴黎", "电报", "破产", "债主", "遗嘱"],
    innocentAlibi: "晚宴前我一直在餐厅醒酒，根本没碰过老爷的药茶。",
    killerFakeAlibi: "我整晚都在餐厅品红酒，连门厅和书房的门都没迈出去过！"
  },
  dr_zhou: {
    id: "dr_zhou",
    name: "周医生",
    fullTitle: "家庭医生周明",
    homeRoom: "study",
    persona: "斯文谨慎、说话慢条斯理却容易心虚推眼镜的私人医生，随身拎牛皮医药箱，袖口沾有蓝黑钢笔墨渍，熟悉各类镇静毒剂。",
    traitKeywords: ["医箱", "墨水", "墨渍", "苦杏仁", "镇静剂", "药瓶", "误诊", "周明"],
    rivalId: "butler",
    rivalName: "管家",
    weaknessNote: "上个月开错药方差点酿成医疗事故，病历底稿还锁在书房，最怕管家向老爷告状。",
    weaknessKeywords: ["误诊", "病历", "开错药", "事故", "假报告", "药方"],
    innocentAlibi: "毒发前我在书房整理老爷的旧病历，没去过餐厅碰酒水。",
    killerFakeAlibi: "毒发前我一直待在书房看医书，绝对没靠近过门厅茶水间和餐厅！"
  },
  clara: {
    id: "clara",
    name: "克拉拉",
    fullTitle: "女仆克拉拉（证人）",
    homeRoom: "foyer",
    persona: "机灵八卦、胆小爱财的年轻女仆。她是绝对无辜的目击证人，只要少爷态度好、给点小费红包或吓唬她一下，她就会把刚才看到的真凶动向全盘托出。"
  }
};

// 针对每位真凶的多套随机作案证据模板（确保每局搜到的 3 条铁证严丝合缝锁定唯一真凶！）
const MURDER_BLUEPRINTS = {
  butler: [
    {
      motiveSummary: "老爷准备查账开除私吞酒窖公款的老管家，管家遂在睡前茶中投毒，企图销毁账册蒙混过关。",
      clue1: {
        title: "毒杯旁的怀表刮痕与烟草灰",
        detail: "银烛台托盘下的毒茶杯沿留有一撮【雪茄烟草灰】，暗格锁口还卡着一截【黄铜怀表链】铜丝。",
        shortNote: "物证：毒茶杯旁留有雪茄烟草灰与黄铜怀表链刮痕（指向戴怀表抽雪茄之人）",
        keywords: ["怀表", "烟草", "雪茄", "铜丝"]
      },
      clue2: {
        title: "被撕毁的酒窖亏空账单",
        detail: "红木书桌夹层藏着老爷今晚刚写的训诫信：『莫里斯私吞酒窖公款三千镑，明早移交警署』。",
        shortNote: "动机：书桌藏着老爷明早将管家移交警署的查账训诫信",
        keywords: ["公款", "训诫", "警署", "亏空", "查账"]
      },
      clue3: {
        title: "门厅值班簿的时间破绽",
        detail: "值班簿清清楚楚记着：21:45 大小姐与周医生都在餐厅对饮，唯独【门厅无人值守】，管家当时不在门厅！",
        shortNote: "时间线：21:45 大小姐与周医生都在餐厅，管家谎称自己在门厅值守",
        keywords: ["21:45", "不在门厅", "值班簿", "撒谎"]
      }
    },
    {
      motiveSummary: "管家偷偷把庄园祖传名画调包变卖，得知老爷今晚请了鉴定师，遂用酒窖私藏的曼陀罗药酒毒晕老爷。",
      clue1: {
        title: "锁孔里的酒窖黄铜钥匙齿痕",
        detail: "毒酒壶暗扣留有独属于【酒窖总管黄铜钥匙】的齿痕，壶柄还沾着老管家惯用的【古龙雪茄油】。",
        shortNote: "物证：毒壶留有酒窖总管钥匙齿痕与雪茄油（指向掌管酒窖钥匙之人）",
        keywords: ["钥匙", "齿痕", "雪茄", "酒窖"]
      },
      clue2: {
        title: "当铺寄来的名画赎回催告单",
        detail: "夹层里搜出一张城西当铺收据，落款正是老管家莫里斯的怀表印鉴，赎期就在今夜子时。",
        shortNote: "动机：搜出管家典当老爷祖传名画的当铺收据，带怀表印鉴",
        keywords: ["当铺", "名画", "怀表", "印鉴"]
      },
      clue3: {
        title: "侍酒备忘录的钥匙借用记录",
        detail: "备忘录写明：今晚酒窖大门全程上锁，大小姐与周医生均未借过钥匙，只有【管家】进出过酒窖！",
        shortNote: "时间线：今晚仅管家一人持钥匙进出过藏毒的酒窖",
        keywords: ["酒窖", "全程上锁", "进出"]
      }
    }
  ],
  miss_irene: [
    {
      motiveSummary: "老爷打算今晚在书房重立遗嘱取消艾琳的继承权，走投无路的大小姐用藏在手套里的毒粉下了手。",
      clue1: {
        title: "毒粉瓶口的玫瑰香与丝绒毛",
        detail: "暗处残留着微量苦杏仁毒粉，瓶口粘着黑色【丝绒手套纤维】和浓郁的【大马士革玫瑰香水味】。",
        shortNote: "物证：毒粉瓶口粘着黑色丝绒手套纤维与大马士革玫瑰香水味",
        keywords: ["玫瑰", "香水", "丝绒", "手套"]
      },
      clue2: {
        title: "带火漆印的巴黎最后催债电报",
        detail: "夹缝下压着被揉皱的电报与新遗嘱草稿：老爷准备取消艾琳继承权，而债主限她明早还清赌债。",
        shortNote: "动机：老爷今晚欲取消大小姐继承权，巴黎赌债明早到期",
        keywords: ["赌债", "巴黎", "继承权", "新遗嘱", "电报"]
      },
      clue3: {
        title: "出入登记的时间破绽",
        detail: "登记册记下：21:45 管家与周医生一直在门厅争论药方，而有人看见一道【穿红裙戴手套的身影】溜进茶水间！",
        shortNote: "时间线：21:45 管家与周医生都在门厅，有人目击红裙身影潜入茶水间",
        keywords: ["红裙", "茶水间", "21:45"]
      }
    },
    {
      motiveSummary: "大小姐私自变卖母亲遗留的蓝宝石项链填补巴黎亏空，害怕老爷今晚开保险箱验看，便在红茶中下了安眠毒粉。",
      clue1: {
        title: "茶托上的珍珠耳坠卡扣与脂粉印",
        detail: "毒茶托边缘粘着半枚断裂的【西洋珍珠耳坠银扣】，还蹭上了巴黎进口的【玫瑰香粉】。",
        shortNote: "物证：毒茶托旁遗落西洋珍珠耳坠银扣与巴黎玫瑰香粉",
        keywords: ["珍珠", "耳坠", "玫瑰", "香粉"]
      },
      clue2: {
        title: "伪造的假蓝宝石鉴定单",
        detail: "暗格里藏着巴黎珠宝行账单：艾琳早已把真项链抵押换钱，老爷却定于今晚晚宴后开箱查验。",
        shortNote: "动机：大小姐偷押祖传项链，为阻止老爷今晚开箱验宝而下毒",
        keywords: ["项链", "蓝宝石", "抵押", "巴黎"]
      },
      clue3: {
        title: "晚宴前的目击备忘",
        detail: "备忘写着：毒发前十分钟，管家与周医生一直在书房核对药单，唯独【大小姐谎称在餐厅其实人不见了】！",
        shortNote: "时间线：管家与周医生互证在书房，大小姐毒发前不在餐厅",
        keywords: ["不在餐厅", "十分钟", "撒谎"]
      }
    }
  ],
  dr_zhou: [
    {
      motiveSummary: "老爷查出周医生伪造病历掩盖误诊、准备吊销其行医资格，周医生便用医药箱里的苦杏仁镇静剂调包了药茶。",
      clue1: {
        title: "沾着蓝黑钢笔墨渍的毒药安瓿瓶",
        detail: "角落里塞着一只医用【苦杏仁镇静剂空玻璃瓶】，瓶身指纹带着未干的【蓝黑钢笔墨水渍】。",
        shortNote: "物证：搜出医用镇静剂空毒瓶，沾有蓝黑钢笔墨水渍（指向带医箱写病历之人）",
        keywords: ["镇静剂", "安瓿", "药瓶", "墨水", "墨渍", "医用"]
      },
      clue2: {
        title: "老爷亲笔写的误诊追责信",
        detail: "暗处藏着半页信纸：老爷已发现周医生上月开错药方，明早便要登报揭发他。",
        shortNote: "动机：老爷查出周医生误诊伪造病历，明早将登报吊销其资格",
        keywords: ["误诊", "吊销", "登报", "病历", "药方"]
      },
      clue3: {
        title: "送茶备忘录的出入记录",
        detail: "女仆备忘记着：21:45 管家与大小姐都在餐厅核对席位，只有【周医生拎着医箱独自去过茶水台】！",
        shortNote: "时间线：21:45 管家与大小姐都在餐厅，唯独周医生去过茶水台",
        keywords: ["茶水台", "21:45", "医箱", "撒谎"]
      }
    },
    {
      motiveSummary: "周医生长期盗卖庄园药房的贵重吗啡药剂，得知老爷今晚盘点药库账目，遂趁诊脉之机投毒灭口。",
      clue1: {
        title: "带牛皮医箱铜扣刮痕的注射器针帽",
        detail: "暗格缝隙里滚出一枚【医用玻璃针帽】，上面沾着【蓝黑墨水】与牛皮医药箱特有的消毒水味。",
        shortNote: "物证：现场遗落医用玻璃针帽，带蓝黑墨水与医药箱消毒水味",
        keywords: ["针帽", "医箱", "墨水", "消毒水"]
      },
      clue2: {
        title: "黑市药商的秘密分赃密信",
        detail: "搜出一封黑市密信：周明私自倒卖庄园吗啡已被老爷察觉，若今晚不封口便要吃牢饭。",
        shortNote: "动机：周医生倒卖庄园贵重药剂败露，为逃避牢狱之灾下毒",
        keywords: ["倒卖", "黑市", "药剂", "牢饭"]
      },
      clue3: {
        title: "三厅巡夜时间核对单",
        detail: "巡夜单记明：毒发时刻管家在门厅锁大门、大小姐在餐厅点蜡烛，唯独【周医生不在他声称的书房】！",
        shortNote: "时间线：毒发时管家在门厅、大小姐在餐厅，周医生不在书房",
        keywords: ["不在", "巡夜单", "书房"]
      }
    }
  ]
};

const activeCases = new Map();
let lastGeneratedKillerId = null;

// 基于字符串哈希的可复现伪随机生成器（确保 Vercel Serverless 无状态多实例下同一 caseId 100% 还原同一真凶与线索分布！）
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

function pickWithRng(arr, rng) {
  return arr[Math.floor(rng() * arr.length)];
}

function shuffleWithRng(arr, rng) {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function generateRandomCase(customId = null, excludeKillerId = null) {
  if (customId && activeCases.has(customId)) {
    return activeCases.get(customId);
  }

  const fullPool = ["butler", "miss_irene", "dr_zhou"];
  let caseId = customId;
  let killerId = null;

  // caseId 编码格式: c_<kIdx>_<randomSeed>，任何无状态 Serverless 节点收到 caseId 均可零数据库精准还原整桩案件！
  const match = /^c_([012])_(.+)$/.exec(caseId || "");
  if (match) {
    killerId = fullPool[Number(match[1])] || "miss_irene";
  } else {
    const avoidId = excludeKillerId || lastGeneratedKillerId;
    const candidatePool = fullPool.filter((id) => id !== avoidId);
    killerId = candidatePool[Math.floor(Math.random() * candidatePool.length)] || fullPool[0];
    lastGeneratedKillerId = killerId;
    const kIdx = fullPool.indexOf(killerId);
    const seedPart = customId || `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;
    caseId = `c_${kIdx}_${seedPart}`;
  }

  const rng = createSeededRng(caseId);
  const blueprint = pickWithRng(MURDER_BLUEPRINTS[killerId], rng);

  // 每局连【哪件家具藏真凶铁证、哪件家具藏支人把柄】也按种子确定性洗牌！
  const guardedIds = shuffleWithRng(["candlestick", "red_wine", "locked_drawer"], rng);
  const openIds = shuffleWithRng(["duty_book", "will_draft", "guest_menu"], rng);

  const PROP_META = {
    candlestick: { propName: "银烛台", roomId: "foyer", guarded: true },
    red_wine: { propName: "醒酒器", roomId: "dining", guarded: true },
    locked_drawer: { propName: "红木书桌", roomId: "study", guarded: true },
    duty_book: { propName: "值班簿", roomId: "foyer", guarded: false },
    will_draft: { propName: "废稿纸篓", roomId: "study", guarded: false },
    guest_menu: { propName: "座位卡", roomId: "dining", guarded: false }
  };

  const leveragePool = [
    {
      title: "管家的酒窖亏空私账",
      detail: "翻出管家偷偷藏起的酒窖亏空单（对管家提起『酒账/亏空』可吓得他立刻跑去隔壁核账！）。",
      shortNote: "把柄：管家私藏酒窖亏空单（对话提『酒账』可支走管家）",
      keywords: SUSPECT_PROFILES.butler.weaknessKeywords
    },
    {
      title: "大小姐的赌场催款单",
      detail: "翻出巴黎赌场发给大小姐的催款单（对大小姐提『赌债/电报』可引她慌忙离开房间！）。",
      shortNote: "把柄：大小姐欠下巴黎赌债（对话提『赌债』可支走大小姐）",
      keywords: SUSPECT_PROFILES.miss_irene.weaknessKeywords
    },
    {
      title: "周医生的旧误诊记录",
      detail: "翻出周医生上月开错药方的底稿（对周医生提『病历/误诊』可吓得他离开书房去拦信！）。",
      shortNote: "把柄：周医生有误诊旧病历（对话提『误诊』可支走周医生）",
      keywords: SUSPECT_PROFILES.dr_zhou.weaknessKeywords
    }
  ];

  // 2 条核心铁证随机藏在 3 处盯防家具中的 2 处，第 3 条时间线铁证随机藏在 3 处公开家具中的 1 处
  const assignments = [
    [guardedIds[0], { ...blueprint.clue1, isCoreEvidence: true }],
    [guardedIds[1], { ...blueprint.clue2, isCoreEvidence: true }],
    [guardedIds[2], { ...leveragePool[0], isCoreEvidence: false }],
    [openIds[0], { ...blueprint.clue3, isCoreEvidence: true }],
    [openIds[1], { ...leveragePool[1], isCoreEvidence: false }],
    [openIds[2], { ...leveragePool[2], isCoreEvidence: false }]
  ];

  const clueMap = {};
  for (const [pid, content] of assignments) {
    clueMap[pid] = {
      propId: pid,
      ...PROP_META[pid],
      ...content
    };
  }

  const caseObj = {
    caseId,
    killerId,
    killerName: SUSPECT_PROFILES[killerId].name,
    motiveSummary: blueprint.motiveSummary,
    blueprint,
    clueMap,
    // 真凶本局计划依次偷偷销毁的 3 处目标家具
    sabotageQueue: shuffleWithRng(["candlestick", "red_wine", "locked_drawer"], rng)
  };

  activeCases.set(caseId, caseObj);
  if (activeCases.size > 200) {
    const oldest = activeCases.keys().next().value;
    activeCases.delete(oldest);
  }
  return caseObj;
}

// ==================== 真大模型（Gemini API）实时角色飙戏裁判 ====================

async function callGeminiRoleplayJudge({ apiKey, caseObj, payload }) {
  const {
    targetId,
    targetName,
    playerAction,
    roomId,
    discoveredClues = [],
    recentHistory = [],
    npcSightings = {}
  } = payload;

  const profile = SUSPECT_PROFILES[targetId] || SUSPECT_PROFILES.butler;
  const isKiller = targetId === caseObj.killerId;
  const isClara = targetId === "clara";
  const curRoomCn = ROOM_CN[roomId] || "门厅";

  const killerProfile = SUSPECT_PROFILES[caseObj.killerId];
  const systemPrompt = `你是悬疑潜行推理手游《雪夜山庄》里的AI角色与戏剧裁判。
当前案情真相（仅你作为底层裁判知晓，绝不能无故直接自爆“我是凶手”）：
- 今晚庄主中毒昏迷，真凶是：【${killerProfile.fullTitle}】。作案真相：${caseObj.motiveSummary}
- 玩家扮演庄主的弟弟【法宁少爷】，正在${curRoomCn}与【${profile.fullTitle}】当面对话。
- 你当前扮演的角色：【${profile.fullTitle}】。性格与特征：${profile.persona}
- 你是不是本局真凶：${isKiller ? "【是！你是真凶！你必须伪装无辜、编造假不在场证明（" + profile.killerFakeAlibi + "），被诈话时会有一丝不易察觉的心虚或甩锅别人；只有玩家拿出确凿物证把你逼到绝境时你才会慌张逃离房间！】" : isClara ? "【不是，你是绝对无辜的八卦女仆证人！如果少爷态度友好、提给小费/红包、或追问目击情况，你会悄悄透露真凶（" + killerProfile.name + "）今晚神色慌张、袖口/身上有可疑痕迹！】" : "【不是，你是无辜嫌犯！你的真实不在场证明是：" + profile.innocentAlibi + "。你有自己的小把柄（" + profile.weaknessNote + "），但绝没下毒；你会如实说出你刚才看见谁行踪可疑！】"}
- 庄园最新人物动向记录：${JSON.stringify(npcSightings)}
- 玩家目前已搜到的线索：${discoveredClues.join("；") || "暂无"}

裁判动作规则（极其重要，赋予 Doki 自由飙戏的物理世界反馈！）：
1. 如果玩家编造了合理的紧急借口（如“书房着火了/有人在撬酒柜/老爷醒了叫你去某处”）或提到了你的私密痛处（${profile.weaknessNote || "无"}），让你不得不离开当前房间去查看，请将 moveToRoom 设为目标房间英文ID（"study" | "foyer" | "dining"，必须与当前房间 "${roomId}" 不同）。如果玩家只是随口胡说“走开/滚/123”，绝不要离开（moveToRoom 设为 null）！
2. 如果玩家成功挑拨你和死对头（${profile.rivalName || "别人"}）的矛盾，让你怒气冲冲跑去找对方当面对质吵架，将 quarrelWithNpcId 设为 "${profile.rivalId || ""}"。
3. 如果你的回答包含了有价值的【不在场证明、目击证词、或心虚露馅破绽】，用 18 字以内的精炼白话总结在 notebookEntry 字段（例如："管家证词：声称毒发时自己在门厅擦银器" 或 "女仆目击：刚才看见大小姐偷偷溜进书房"），没有新情报则设为 ""。
4. 台词 reply 控制在 48 字以内，必须极具戏剧张力、符合人物口吻（可带简短神态描写如“（推了推眼镜）”），严禁出现任何第四面墙教学提示语！

请严格只输出如下 JSON 格式：
{
  "reply": "角色台词（48字内）",
  "statusBubble": "头顶4~8字短气泡",
  "moveToRoom": null,
  "quarrelWithNpcId": null,
  "notebookEntry": ""
}`;

  const historyText = recentHistory
    .slice(-4)
    .map((m) => `${m.sender === "player" ? "法宁少爷" : targetName}：${m.text}`)
    .join("\n");

  const userPrompt = `${historyText ? `近期对话：\n${historyText}\n` : ""}法宁少爷刚刚对你说：「${playerAction}」`;

  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(apiKey)}`;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 6500);

  try {
    const resp = await fetch(endpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      signal: controller.signal,
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: systemPrompt }] },
        contents: [{ role: "user", parts: [{ text: userPrompt }] }],
        generationConfig: {
          temperature: 0.75,
          maxOutputTokens: 320,
          responseMimeType: "application/json"
        }
      })
    });
    clearTimeout(timer);
    if (!resp.ok) throw new Error(`Gemini HTTP ${resp.status}`);
    const data = await resp.json();
    const rawText = data?.candidates?.[0]?.content?.parts?.[0]?.text || "";
    const parsed = JSON.parse(rawText);
    if (!parsed || typeof parsed.reply !== "string") throw new Error("Invalid JSON reply");
    return { ...parsed, engine: "gemini-2.5-flash" };
  } finally {
    clearTimeout(timer);
  }
}

// ==================== 零配置内置深度语义戏剧推理大脑（无 Key 也能丝滑自由飙戏！） ====================

function pickOtherRoom(curRoom, preferred = null) {
  if (preferred && preferred !== curRoom && ROOM_CN[preferred]) return preferred;
  const others = ["study", "foyer", "dining"].filter((r) => r !== curRoom);
  return others[Math.floor(Math.random() * others.length)];
}

function detectMentionedRoom(text, curRoom) {
  if (/书房|书桌|抽屉|病历|遗嘱/.test(text) && curRoom !== "study") return "study";
  if (/餐厅|红酒|酒柜|醒酒器|晚宴|厨房/.test(text) && curRoom !== "dining") return "dining";
  if (/门厅|大门|壁炉|烛台|门口/.test(text) && curRoom !== "foyer") return "foyer";
  if (/隔壁|那边|外面|楼上/.test(text)) return pickOtherRoom(curRoom);
  return null;
}

function localStatefulRoleplayJudge(caseObj, payload) {
  const {
    targetId,
    targetName = "对方",
    playerAction = "",
    roomId = "foyer",
    discoveredClues = [],
    npcSightings = {}
  } = payload;

  const text = playerAction.trim();
  const profile = SUSPECT_PROFILES[targetId] || SUSPECT_PROFILES.butler;
  const killerProfile = SUSPECT_PROFILES[caseObj.killerId];
  const isKiller = targetId === caseObj.killerId;

  // 1. 女仆克拉拉（中立关键目击证人）
  if (targetId === "clara") {
    const killerLastRoom = ROOM_CN[npcSightings[caseObj.killerId]] || ROOM_CN[killerProfile.homeRoom];
    if (/红包|小费|赏|钱|金币|好处|首饰|买|封口/.test(text)) {
      const hintTrait =
        caseObj.killerId === "butler"
          ? "袖口一股雪茄烟草味，还一个劲捂着怀表链"
          : caseObj.killerId === "miss_irene"
          ? "身上浓得刺鼻的玫瑰香水味，手套好像还破了一角"
          : "白衬衣袖口沾着蓝黑钢笔墨渍，紧紧护着医药箱";
      return {
        reply: `（眼睛一亮，飞快收进围裙兜里）少爷最疼人了！我刚瞧见【${killerProfile.name}】在${killerLastRoom}鬼鬼祟祟的，${hintTrait}！`,
        statusBubble: "小声爆猛料",
        moveToRoom: null,
        quarrelWithNpcId: null,
        notebookEntry: `女仆目击：看见${killerProfile.name}鬼鬼祟祟（${hintTrait.slice(0, 14)}）`,
        engine: "stateful-drama"
      };
    }
    if (/看见|谁|可疑|凶手|下毒|刚才|动向|线索|去过/.test(text)) {
      return {
        reply: `（四下张望，压低嗓子）毒发前我端茶路过，瞧见【${killerProfile.name}】神色特别慌张，刚往【${killerLastRoom}】那边去了……少爷要是赏个小费，我还知道个细节！`,
        statusBubble: `刚看见${killerProfile.name}…`,
        moveToRoom: null,
        quarrelWithNpcId: null,
        notebookEntry: `女仆证词：毒发前后${killerProfile.name}神色慌张出现在${killerLastRoom}`,
        engine: "stateful-drama"
      };
    }
    const mentionedRoom = detectMentionedRoom(text, roomId);
    if (mentionedRoom && /打扫|看看|帮忙|叫你|碎了|洒了|着火/.test(text)) {
      return {
        reply: `哎呀真的吗？那我赶紧去${ROOM_CN[mentionedRoom]}收拾一下，少爷您自便！`,
        statusBubble: `去${ROOM_CN[mentionedRoom]}看看`,
        moveToRoom: mentionedRoom,
        quarrelWithNpcId: null,
        notebookEntry: "",
        engine: "stateful-drama"
      };
    }
    return {
      reply: `（攥着鸡毛掸子小声说）少爷，老爷突然中毒太吓人了……您想打听【刚才谁最可疑】，还是赏点小费听听我撞见的私密事？`,
      statusBubble: "想打听谁呀？",
      moveToRoom: null,
      quarrelWithNpcId: null,
      notebookEntry: "",
      engine: "stateful-drama"
    };
  }

  // 2. 检测玩家是否拿【本局真凶核心物证关键词】当面质问！
  const allCoreKeywords = [
    ...(caseObj.blueprint.clue1.keywords || []),
    ...(caseObj.blueprint.clue2.keywords || []),
    ...(caseObj.blueprint.clue3.keywords || [])
  ];
  const hitMurderKeyword = allCoreKeywords.find((kw) => text.includes(kw));

  if (hitMurderKeyword) {
    if (isKiller) {
      const fleeRoom = pickOtherRoom(roomId);
      return {
        reply: `（瞳孔猛缩，下意识后退半步掩住袖口）你、你在胡说什么【${hitMurderKeyword}】？！那根本说明不了问题……失陪了，我去${ROOM_CN[fleeRoom]}透口气！`,
        statusBubble: "心虚落荒而逃！",
        moveToRoom: fleeRoom,
        quarrelWithNpcId: null,
        notebookEntry: `重大破绽：对${profile.name}提起「${hitMurderKeyword}」时对方明显慌乱逃走！`,
        engine: "stateful-drama"
      };
    }
    return {
      reply: `（皱眉思索）【${hitMurderKeyword}】？这东西绝不是我的——倒是【${killerProfile.name}】平时最常沾惹这个，少爷该去查查TA！`,
      statusBubble: `这特征像${killerProfile.name}`,
      moveToRoom: null,
      quarrelWithNpcId: null,
      notebookEntry: `${profile.name}证词：「${hitMurderKeyword}」与${killerProfile.name}的特征吻合`,
      engine: "stateful-drama"
    };
  }

  // 3. 检测玩家是否在【挑拨离间】（提到死对头的名字 + 偷/骂/害/嫁祸/坏话/销毁）
  const otherSuspects = ["butler", "miss_irene", "dr_zhou"].filter((id) => id !== targetId);
  const mentionedOtherId = otherSuspects.find((id) => {
    const p = SUSPECT_PROFILES[id];
    return text.includes(p.name) || p.traitKeywords.some((k) => text.includes(k));
  });

  if (mentionedOtherId && /偷|翻|撬|烧|毁|骂|害|栽赃|推给|冤枉|举报|告发|动你|坏话/.test(text)) {
    const otherP = SUSPECT_PROFILES[mentionedOtherId];
    const destRoom = npcSightings[mentionedOtherId] || otherP.homeRoom;
    return {
      reply: `（勃然变色）好啊，【${otherP.name}】竟敢在背地里搞这种鬼把戏？！我现在就去${ROOM_CN[destRoom] || "那边"}当面撕破TA的脸！`,
      statusBubble: `找${otherP.name}算账！`,
      moveToRoom: destRoom,
      quarrelWithNpcId: mentionedOtherId,
      notebookEntry: "",
      engine: "stateful-drama"
    };
  }

  // 4. 检测玩家是否用【个人把柄】或【合理的调虎离山话术】支走当前嫌犯！（核心潜行破局手段！）
  const hitWeakness = profile.weaknessKeywords.find((kw) => text.includes(kw));
  if (hitWeakness) {
    const fleeRoom = pickOtherRoom(roomId);
    return {
      reply: `（脸色一僵，压低声音）嘘！少爷怎么连【${hitWeakness}】的事都知道了……我这就去${ROOM_CN[fleeRoom]}把那摊子事处理干净，您千万别声张！`,
      statusBubble: "慌忙离开处理私事",
      moveToRoom: fleeRoom,
      quarrelWithNpcId: null,
      notebookEntry: "",
      engine: "stateful-drama"
    };
  }

  const lureRoom = detectMentionedRoom(text, roomId);
  const hasUrgentExcuse = /着火|失火|冒烟|小偷|有人撬|打碎|洒了|老爷醒|叫你|快去|出事|响动|惨叫|偷拿/.test(text);
  if ((lureRoom && text.length >= 5) || (hasUrgentExcuse && text.length >= 6)) {
    const dest = lureRoom || pickOtherRoom(roomId);
    return {
      reply: `什么？！${ROOM_CN[dest]}出了这种事？多谢少爷提醒，我马上过去查看，绝不能让贼人得逞！`,
      statusBubble: `赶往${ROOM_CN[dest]}查看`,
      moveToRoom: dest,
      quarrelWithNpcId: null,
      notebookEntry: "",
      engine: "stateful-drama"
    };
  }

  // 5. 检测玩家是否在【诈话 / 指控凶手】（“我看见你下毒了 / 凶手就是你 / 老实交代”）
  if (/你干的|你是凶手|下毒|毒死|害老爷|承认|认罪|看见你|抓到你|别装了/.test(text)) {
    if (isKiller) {
      const scapegoat = SUSPECT_PROFILES[otherSuspects[0]].name;
      return {
        reply: `（呼吸微微一滞，强作镇定冷笑）少爷这是诈我呢？没凭没据的话可别乱扣帽子——我倒劝您盯紧【${scapegoat}】，刚才只有TA离现场最近！`,
        statusBubble: "强作镇定反咬",
        moveToRoom: null,
        quarrelWithNpcId: null,
        notebookEntry: `盘问记录：诈问${profile.name}时对方呼吸一滞，急着把嫌疑推给${scapegoat}`,
        engine: "stateful-drama"
      };
    }
    const killerRoomCn = ROOM_CN[npcSightings[caseObj.killerId]] || ROOM_CN[killerProfile.homeRoom];
    return {
      reply: `（坦然直视你的眼睛）少爷明鉴，老爷待我不薄，我怎会下毒！倒是【${killerProfile.name}】刚才一直在${killerRoomCn}附近转悠，神态极不自然。`,
      statusBubble: "神色坦然指路",
      moveToRoom: null,
      quarrelWithNpcId: null,
      notebookEntry: `${profile.name}表现坦然，指出${killerProfile.name}刚才在${killerRoomCn}神态反常`,
      engine: "stateful-drama"
    };
  }

  // 6. 检测玩家是否询问【不在场证明 / 刚才在哪 / 看见谁】（核心推理比对手段！）
  if (/在哪|去过|干嘛|做什么|不在场|证明|刚才|昨晚|几点|谁进过|看见谁/.test(text)) {
    if (isKiller) {
      return {
        reply: `（眼神微偏，语速略快）${profile.killerFakeAlibi}少爷若不信尽管去查，我可没碰过那些要命的东西。`,
        statusBubble: "一口咬定不在场",
        moveToRoom: null,
        quarrelWithNpcId: null,
        notebookEntry: `${profile.name}口供（存疑）：声称「${profile.killerFakeAlibi.replace(/！$/, "")}」`,
        engine: "stateful-drama"
      };
    }
    const killerRoomCn = ROOM_CN[npcSightings[caseObj.killerId]] || ROOM_CN[killerProfile.homeRoom];
    return {
      reply: `${profile.innocentAlibi}对了，半分钟前我瞥见【${killerProfile.name}】往${killerRoomCn}去了，像是急着找什么东西。`,
      statusBubble: "如实交代行踪",
      moveToRoom: null,
      quarrelWithNpcId: null,
      notebookEntry: `${profile.name}口供：${profile.innocentAlibi}`,
      engine: "stateful-drama"
    };
  }

  // 7. 敷衍短输入（如 "111"、"走开"）的角色性格化回应
  if (text.length <= 3) {
    return {
      reply: `（微微蹙眉）少爷只说「${text}」是什么意思？如今老爷中毒未醒，我必须替老爷守好${ROOM_CN[roomId]}。`,
      statusBubble: "寸步不离盯防",
      moveToRoom: null,
      quarrelWithNpcId: null,
      notebookEntry: "",
      engine: "stateful-drama"
    };
  }

  // 8. 通用自由交谈兜底（保持鲜活戏剧口吻，绝不出戏！）
  if (isKiller) {
    return {
      reply: `（不动声色地整理衣袖）少爷说的是……不过这山庄风雪交加，有些旧物件还是别乱翻的好。${profile.killerFakeAlibi}`,
      statusBubble: "滴水不漏敷衍",
      moveToRoom: null,
      quarrelWithNpcId: null,
      notebookEntry: `${profile.name}口供：声称「${profile.killerFakeAlibi.replace(/！$/, "")}」`,
      engine: "stateful-drama"
    };
  }

  return {
    reply: `（叹了口气）少爷，${profile.innocentAlibi}您要是想查真相，不妨仔细对比下我们三人的行踪和桌上的痕迹。`,
    statusBubble: "配合盘问",
    moveToRoom: null,
    quarrelWithNpcId: null,
    notebookEntry: `${profile.name}口供：${profile.innocentAlibi}`,
    engine: "stateful-drama"
  };
}

// ==================== 被守卫抓包时的 10 秒急智圆谎裁判 ====================

function judgeCaughtExcuse(payload) {
  const { npcId = "butler", npcName = "管家", excuse = "", caseId = "" } = payload;
  const text = excuse.trim();
  const profile = SUSPECT_PROFILES[npcId] || SUSPECT_PROFILES.butler;

  if (!text) {
    return {
      escaped: false,
      timePenalty: 12,
      reply: `${npcName}冷哼一声："哑口无言了吧？少爷请回门厅冷静一下！"（损失 12 秒）`
    };
  }

  const hitWeakness = profile.weaknessKeywords?.some((k) => text.includes(k));
  const cleverBluff =
    text.length >= 6 &&
    /老爷|找药|耳环|戒指|怀表|掉了|灰尘|检查|毒|线索|老鼠|冷风|关窗|蟑螂|打翻/.test(text);

  if (hitWeakness || cleverBluff || text.length >= 10) {
    return {
      escaped: true,
      timePenalty: 0,
      lureAway: hitWeakness,
      reply: hitWeakness
        ? `${npcName}脸色一变："嘘！少爷别提那件事，我全当没看见您翻东西！"`
        : `${npcName}半信半疑地收回手："原来是这样……那少爷小心些，别弄乱了老爷的物件。"`
    };
  }

  return {
    escaped: false,
    timePenalty: 10,
    reply: `${npcName}根本不信这套说辞："少爷就别编了，请先离开这里！"（被赶回门厅，损失 10 秒）`
  };
}

// ==================== 敲钟开庭：全员不在场陈述 & 终局指认裁决 ====================

function buildTribunalSummary(caseObj) {
  const statements = ["butler", "miss_irene", "dr_zhou"].map((id) => {
    const p = SUSPECT_PROFILES[id];
    const isKiller = id === caseObj.killerId;
    return {
      id,
      name: p.name,
      fullTitle: p.fullTitle,
      traitLine:
        id === "butler"
          ? "戴黄铜怀表 · 指尖雪茄味 · 管酒窖钥匙"
          : id === "miss_irene"
          ? "喷玫瑰香水 · 戴丝绒手套 · 欠巴黎赌债"
          : "拎牛皮医箱 · 袖口蓝墨渍 · 管镇静药剂",
      alibi: isKiller ? p.killerFakeAlibi : p.innocentAlibi
    };
  });
  return { statements };
}

async function judgeFinalAccusation({ apiKey, caseObj, payload }) {
  const {
    accusedId,
    reasonText = "",
    discoveredClueCount = 0,
    caughtRedHanded = false,
    burnedCount = 0
  } = payload;

  const accusedProfile = SUSPECT_PROFILES[accusedId] || SUSPECT_PROFILES.butler;
  const killerProfile = SUSPECT_PROFILES[caseObj.killerId];
  const won = accusedId === caseObj.killerId;

  let citedProof = caughtRedHanded;
  if (reasonText) {
    const allKw = [
      ...(caseObj.blueprint.clue1.keywords || []),
      ...(caseObj.blueprint.clue2.keywords || []),
      ...(caseObj.blueprint.clue3.keywords || []),
      ...killerProfile.traitKeywords
    ];
    if (allKw.some((k) => reasonText.includes(k))) citedProof = true;
  }

  let rank = "C · 铩羽而归";
  if (won) {
    if (caughtRedHanded || (citedProof && discoveredClueCount >= 2 && burnedCount === 0)) {
      rank = "S · 雪夜神探（人赃俱获）";
    } else if (discoveredClueCount >= 2 || citedProof) {
      rank = "A · 铁证如山";
    } else {
      rank = "B · 惊险盲狙命中";
    }
  }

  let dramaticDialogue = "";
  if (apiKey && reasonText.trim().length > 2) {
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
                  text: `在《雪夜山庄》终局审判庭上，真凶是【${killerProfile.fullTitle}】（真相：${caseObj.motiveSummary}）。玩家法宁少爷当众指认了【${accusedProfile.fullTitle}】，质问词为：「${reasonText}」。指认结果：${won ? "成功揪出真凶，真凶心理防线崩溃认罪" : "冤枉了好人，真凶在旁暗自冷笑脱罪"}。请用 65 字以内写出极具电影戏剧张力的当庭反应台词！直接输出台词纯文本。`
                }
              ]
            }
          ],
          generationConfig: { temperature: 0.7, maxOutputTokens: 180 }
        })
      });
      if (resp.ok) {
        const d = await resp.json();
        dramaticDialogue = (d?.candidates?.[0]?.content?.parts?.[0]?.text || "").trim();
      }
    } catch {
      // fallback below
    }
  }

  if (!dramaticDialogue) {
    if (won) {
      dramaticDialogue = caughtRedHanded
        ? `${killerProfile.fullTitle}跌坐在椅子上，面如死灰："被你亲眼撞见我毁证，我无话可说……没错，毒是我下的！"`
        : `${killerProfile.fullTitle}握着茶杯的手剧烈颤抖，良久才惨然一笑："连这些蛛丝马迹都被少爷查出来了……不错，今晚的毒是我下的。"`;
    } else {
      dramaticDialogue = `${accusedProfile.fullTitle}愤然拍案喊冤，而角落里的真凶【${killerProfile.fullTitle}】轻轻擦去袖口痕迹，露出一抹不易察觉的冷笑——真凶成功脱罪了！`;
    }
  }

  return {
    won,
    rank,
    killerId: caseObj.killerId,
    killerName: killerProfile.fullTitle,
    dramaticDialogue,
    truthSummary: caseObj.motiveSummary,
    keyClues: [
      caseObj.blueprint.clue1.shortNote,
      caseObj.blueprint.clue2.shortNote,
      caseObj.blueprint.clue3.shortNote
    ]
  };
}

// ==================== 多人同局轻量房间支持 ====================
const mpRooms = new Map();

function getOrCreateMpRoom(code) {
  const cleanCode = String(code || "8888").trim().slice(0, 12) || "8888";
  if (!mpRooms.has(cleanCode)) {
    const newCase = generateRandomCase(`mp_${cleanCode}_${Date.now()}`);
    mpRooms.set(cleanCode, {
      code: cleanCode,
      caseId: newCase.caseId,
      players: new Map(),
      clients: new Map()
    });
  }
  return mpRooms.get(cleanCode);
}

function broadcastRoom(room, type, payload = {}) {
  const frame = `data: ${JSON.stringify({ type, ...payload })}\n\n`;
  for (const [pid, res] of room.clients.entries()) {
    try {
      res.write(frame);
    } catch {
      room.clients.delete(pid);
      room.players.delete(pid);
    }
  }
}

function sendJson(res, status, obj) {
  res.writeHead(status, {
    "Content-Type": "application/json; charset=utf-8",
    "Cache-Control": "no-store"
  });
  res.end(JSON.stringify(obj));
}

function readBody(req) {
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
      hasEnvLlmKey: Boolean(process.env.GEMINI_API_KEY),
      isServerless: Boolean(process.env.VERCEL)
    });
  }

  // 无状态同房同案种子（Vercel Serverless 环境下多人点 #8888 自动共享同一桩真凶悬案竞速破案！）
  if (req.method === "POST" && urlPath === "/api/case/shared") {
    const body = await readBody(req).catch(() => ({}));
    const code = String(body.roomCode || "8888").trim() || "8888";
    const bucket = Math.floor(Date.now() / (10 * 60 * 1000));
    const seedRng = createSeededRng(`room_${code}_${bucket}`);
    const kIdx = Math.floor(seedRng() * 3);
    const sharedId = `c_${kIdx}_room${code}b${bucket}`;
    const c = generateRandomCase(sharedId);
    return sendJson(res, 200, {
      caseId: c.caseId,
      killerId: c.killerId,
      sabotageQueue: c.sabotageQueue,
      roomCode: code
    });
  }

  // 创建全新随机悬案（支持传入上一局 excludeKillerId，100% 杜绝连续两局抽到同一真凶！）
  if (req.method === "POST" && urlPath === "/api/case/new") {
    const body = await readBody(req).catch(() => ({}));
    const c = generateRandomCase(null, body.excludeKillerId || null);
    // 注意：把 killerId 下发给前端本地猫鼠 AI 驱动真凶偷偷去家具前弯腰毁证（UI 绝不剧透！）
    return sendJson(res, 200, {
      caseId: c.caseId,
      killerId: c.killerId,
      sabotageQueue: c.sabotageQueue,
      propsMeta: Object.fromEntries(
        Object.entries(c.clueMap).map(([k, v]) => [
          k,
          { propId: v.propId, propName: v.propName, roomId: v.roomId, guarded: v.guarded }
        ])
      )
    });
  }

  // 玩家完成 1.6s 现场家具搜查后领取该处线索
  if (req.method === "POST" && urlPath === "/api/clue/search") {
    try {
      const body = await readBody(req);
      const caseObj = activeCases.get(body.caseId) || generateRandomCase(body.caseId || undefined);
      const clue = caseObj.clueMap[body.propId];
      if (!clue) return sendJson(res, 404, { error: "Unknown prop" });
      return sendJson(res, 200, {
        propId: clue.propId,
        propName: clue.propName,
        isCoreEvidence: clue.isCoreEvidence,
        title: clue.title,
        detail: clue.detail,
        shortNote: clue.shortNote
      });
    } catch (err) {
      return sendJson(res, 400, { error: err.message });
    }
  }

  // Doki 自然语言对话与实时物理动作裁判（优先调 Gemini 真大模型，自动无缝回退内置状态机戏剧大脑）
  if (req.method === "POST" && urlPath === "/api/judge") {
    try {
      const body = await readBody(req);
      const caseObj = activeCases.get(body.caseId) || generateRandomCase(body.caseId || undefined);
      const apiKey = (body.apiKey || process.env.GEMINI_API_KEY || "").trim();

      if (apiKey) {
        try {
          const llmResult = await callGeminiRoleplayJudge({ apiKey, caseObj, payload: body });
          return sendJson(res, 200, llmResult);
        } catch (llmErr) {
          const fallback = localStatefulRoleplayJudge(caseObj, body);
          return sendJson(res, 200, { ...fallback, llmFallbackReason: llmErr.message });
        }
      }
      return sendJson(res, 200, localStatefulRoleplayJudge(caseObj, body));
    } catch (err) {
      return sendJson(res, 400, { error: err.message });
    }
  }

  // 被嫌犯视线抓包追上后的 10s 急智圆谎判定
  if (req.method === "POST" && urlPath === "/api/qte") {
    try {
      const body = await readBody(req);
      return sendJson(res, 200, judgeCaughtExcuse(body));
    } catch (err) {
      return sendJson(res, 400, { error: err.message });
    }
  }

  // 敲钟开庭：拉取三位嫌犯的当庭不在场陈述
  if (req.method === "POST" && urlPath === "/api/tribunal") {
    try {
      const body = await readBody(req);
      const caseObj = activeCases.get(body.caseId) || generateRandomCase(body.caseId || undefined);
      return sendJson(res, 200, buildTribunalSummary(caseObj));
    } catch (err) {
      return sendJson(res, 400, { error: err.message });
    }
  }

  // 终局一锤定音指认凶手
  if (req.method === "POST" && urlPath === "/api/accuse") {
    try {
      const body = await readBody(req);
      const caseObj = activeCases.get(body.caseId) || generateRandomCase(body.caseId || undefined);
      const apiKey = (body.apiKey || process.env.GEMINI_API_KEY || "").trim();
      const verdict = await judgeFinalAccusation({ apiKey, caseObj, payload: body });
      return sendJson(res, 200, verdict);
    } catch (err) {
      return sendJson(res, 400, { error: err.message });
    }
  }

  // 同局联机轻量 SSE 同步
  if (req.method === "GET" && urlPath === "/api/room/stream") {
    const roomCode = parsedUrl.searchParams.get("roomCode") || "8888";
    const playerId = parsedUrl.searchParams.get("playerId") || `p_${Date.now()}`;
    const room = getOrCreateMpRoom(roomCode);
    const names = ["法宁", "沈探长", "陆记者", "白律师"];
    let player = room.players.get(playerId);
    if (!player) {
      player = {
        id: playerId,
        name: names[room.players.size % names.length],
        room: "foyer",
        wx: 1456 + (room.players.size % 3) * 45,
        wy: 620
      };
      room.players.set(playerId, player);
    }
    res.writeHead(200, {
      "Content-Type": "text/event-stream; charset=utf-8",
      "Cache-Control": "no-cache, no-transform",
      Connection: "keep-alive"
    });
    room.clients.set(playerId, res);
    const cObj = activeCases.get(room.caseId) || generateRandomCase(room.caseId);
    res.write(
      `data: ${JSON.stringify({
        type: "welcome",
        self: player,
        roomCode: room.code,
        caseId: cObj.caseId,
        killerId: cObj.killerId,
        sabotageQueue: cObj.sabotageQueue,
        players: Array.from(room.players.values())
      })}\n\n`
    );
    broadcastRoom(room, "roster", { players: Array.from(room.players.values()) });
    req.on("close", () => {
      room.clients.delete(playerId);
      room.players.delete(playerId);
      broadcastRoom(room, "roster", { players: Array.from(room.players.values()) });
    });
    return;
  }

  if (req.method === "POST" && urlPath === "/api/room/action") {
    try {
      const body = await readBody(req);
      const room = getOrCreateMpRoom(body.roomCode || "8888");
      const p = room.players.get(body.playerId);
      if (p && body.kind === "move") {
        p.wx = body.wx;
        p.wy = body.wy;
        p.room = body.room;
        broadcastRoom(room, "move", { player: p });
      } else if (body.kind === "chat") {
        broadcastRoom(room, "chat", { playerId: body.playerId, text: body.text });
      }
      return sendJson(res, 200, { ok: true });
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
        console.log(`Dokiwolf Mystery Server v9.0 running at http://127.0.0.1:${PORT}`);
      });
    }
  });
  server._triedZeroHost = true;
  server.listen(PORT, "0.0.0.0", () => {
    console.log(`Dokiwolf Mystery Server v9.0 running at http://127.0.0.1:${PORT} and http://192.168.3.224:${PORT}`);
  });
}
