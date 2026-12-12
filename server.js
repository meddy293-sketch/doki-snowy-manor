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

// ==================== 6大视觉物证 × 4嫌犯正交组合矩阵 ====================
// 任意 1 枚物证锁定【2 名重点嫌疑人】；第 2 枚决定性破绽来自【抓无辜者干私活撬开口供】或【Doki 自然语言当面诈话破防】！
export const VISUAL_TRAITS = {
  watch: { id: "watch", icon: "⌚", label: "金怀表", keywords: ["怀表", "表链", "时间", "金表", "十一点", "钟"] },
  cigar: { id: "cigar", icon: "🚬", label: "雪茄灰", keywords: ["雪茄", "烟灰", "烟草", "抽烟", "火柴", "烟味"] },
  key: { id: "key", icon: "🔑", label: "酒窖钥", keywords: ["钥匙", "铜钥", "锁孔", "酒窖", "地窖", "偷开"] },
  rose: { id: "rose", icon: "🌹", label: "玫瑰香", keywords: ["玫瑰", "香水", "花香", "脂粉", "香味", "手帕"] },
  glove: { id: "glove", icon: "🧤", label: "黑手套", keywords: ["手套", "丝绒", "黑布", "纤维", "指纹", "袖口"] },
  syringe: { id: "syringe", icon: "💉", label: "镇静针", keywords: ["针管", "注射", "毒针", "药瓶", "医箱", "苦杏仁", "下药"] }
};

// 每位角色有 2 套随机【无辜私活剧本（各怀鬼胎烟雾弹）】+ 2 套随机【真凶作案与心理软肋剧本】
export const SUSPECTS = {
  butler: {
    id: "butler",
    name: "管家",
    fullTitle: "老管家莫里斯",
    homeRoom: "foyer",
    traits: ["watch", "cigar", "key"],
    pettySchemes: [
      {
        propId: "red_wine",
        actLabel: "偷兑名庄红酒",
        caughtLine: "嘘！少爷别声张！我只是偷偷往醒酒器里兑水、顺走半瓶名酒抵马场赌债，绝没害老爷啊！",
        weakKeywords: ["赌债", "马场", "红酒", "兑水", "偷酒", "酒瓶"]
      },
      {
        propId: "duty_book",
        actLabel: "涂改值班签到",
        caughtLine: "饶命啊少爷！我昨晚溜去打牌脱岗了半小时，刚在偷偷涂改值班簿，真不是毁灭命案证据！",
        weakKeywords: ["打牌", "脱岗", "值班", "涂改", "偷懒", "签到"]
      }
    ],
    murderMotives: [
      {
        secretMotive: "老爷查出酒窖古董酒被管家倒卖亏空三万法郎，明早就要报警送他入狱",
        fatalFlaw: "行凶时金怀表链勾在酒柜锁孔上扯断了，停在十一点整",
        triggerWords: ["亏空", "倒卖", "酒窖", "报警", "坐牢", "怀表", "十一点", "断链", "三万", "账本"],
        whisperClue: "案情暗线：老爷遇害前拍桌怒斥『家贼倒卖酒窖藏品，明早送去坐牢』，现场听见金属表链崩断声。",
        confession: "老管家脸色惨白，捂着口袋里停在十一点的断链金怀表瘫跪在地：『老爷明早就要报警查酒窖亏空……我侍奉他三十年，绝不能老死在牢里！』"
      },
      {
        secretMotive: "老爷准备立新遗嘱遣散全部老仆，一分养老金都不留",
        fatalFlaw: "下毒后慌乱用雪茄烟灰盖住酒窖钥匙上的酒渍",
        triggerWords: ["遣散", "养老", "赶走", "老仆", "雪茄", "钥匙", "酒渍", "忘恩负义"],
        whisperClue: "案情暗线：壁炉边留着半截被捏碎的雪茄，有人曾咬牙低语『干了一辈子竟要被净身赶出庄园』。",
        confession: "老管家双肩剧烈颤抖，指缝里的雪茄灰簌簌落下：『三十年血汗连一分养老钱都不给……是他逼我用酒窖钥匙开了毒酒柜！』"
      }
    ]
  },
  miss_irene: {
    id: "miss_irene",
    name: "大小姐",
    fullTitle: "大小姐艾琳",
    homeRoom: "dining",
    traits: ["watch", "rose", "glove"],
    pettySchemes: [
      {
        propId: "will_draft",
        actLabel: "偷撕断供草稿",
        caughtLine: "小声点！我只是趁乱想把老头子停我零花钱的草稿藏起来，谁稀罕下毒这么蠢的手段！",
        weakKeywords: ["零花钱", "草稿", "私奔", "情书", "败家", "撕"]
      },
      {
        propId: "candlestick",
        actLabel: "偷撬烛台宝石",
        caughtLine: "你抓我手干嘛！我只是把母亲留下的烛台红宝石抠回来救急还珠宝行账单，人可不是我杀的！",
        weakKeywords: ["宝石", "珠宝", "账单", "烛台", "欠债", "首饰"]
      }
    ],
    murderMotives: [
      {
        secretMotive: "她在巴黎欠下巨额沙龙公债，老爷今晚刚签字要把全部家产捐给教会、将她逐出家门",
        fatalFlaw: "摘黑色丝绒手套时，把浸透玫瑰香水的毒粉沾在了手套内衬里",
        triggerWords: ["巴黎", "公债", "捐给教会", "逐出", "遗产", "继承", "黑手套", "玫瑰", "香水", "内衬"],
        whisperClue: "案情暗线：书房废纸篓里有封巴黎催债电报，酒杯边缘残留着浓烈的玫瑰脂粉与黑色丝绒纤维。",
        confession: "大小姐艾琳猛地扯下沾满玫瑰香粉的黑手套摔在桌上，冷笑出声：『把家产全捐给教会让我去巴黎街头讨饭？他做梦！』"
      },
      {
        secretMotive: "老爷发现了她伪造家族印章抵押庄园地契的丑闻",
        fatalFlaw: "调慢了金色女式怀表伪造不在场时间，表盖缝里还卡着毒酒软木塞碎屑",
        triggerWords: ["伪造", "印章", "地契", "抵押", "软木塞", "调慢", "怀表", "不在场"],
        whisperClue: "案情暗线：有人故意把随身金表拨慢了一刻钟，却没注意表盖缝里卡着暗红色的酒塞碎屑。",
        confession: "大小姐紧攥着拨慢时间的金怀表跌坐在椅上：『地契抵押明天就到期了……他非要毁了我，我只能让他永远闭嘴！』"
      }
    ]
  },
  dr_zhou: {
    id: "dr_zhou",
    name: "周医生",
    fullTitle: "私人医师周医生",
    homeRoom: "study",
    traits: ["syringe", "cigar", "glove"],
    pettySchemes: [
      {
        propId: "locked_drawer",
        actLabel: "偷抽旧病历页",
        caughtLine: "别嚷嚷！我只是想抽走上个月开错感冒剂量的旧病历免得扣诊金，老爷今晚的毒绝不是我下的！",
        weakKeywords: ["诊金", "旧病历", "感冒", "开错药", "抽屉", "行医执照"]
      },
      {
        propId: "guest_menu",
        actLabel: "偷塞回扣药单",
        caughtLine: "咳……我只是把药房回扣单夹在菜单底下销毁掉，我一个斯文医生哪敢杀人啊！",
        weakKeywords: ["回扣", "药单", "药房", "贪财", "菜单"]
      }
    ],
    murderMotives: [
      {
        secretMotive: "三年前他医疗事故害死老夫人的真相被老爷查明，老爷今晚威胁吊销他执照并让他偿命",
        fatalFlaw: "用随身镇静针管抽取高浓度苦杏仁毒液，黑色皮手套指尖被药水腐蚀发白",
        triggerWords: ["老夫人", "三年前", "医疗事故", "误诊", "执照", "偿命", "针管", "苦杏仁", "腐蚀", "黑手套", "药箱"],
        whisperClue: "案情暗线：老爷死前攥着三年前老夫人的病历档案，凶手使用的皮手套指尖被苦杏仁药液灼出了白斑。",
        confession: "周医生推眼镜的手剧烈痉挛，药箱啪地弹开滚出空镇静针管：『他偏要翻三年前老夫人的旧账毁我一辈子……我别无选择！』"
      },
      {
        secretMotive: "他挪用老爷委托购买进口新药的巨款买股票爆仓，今晚必须交药验货",
        fatalFlaw: "注射毒剂后抽雪茄镇定，把带编号的药瓶碎玻璃粘在了雪茄盒底部",
        triggerWords: ["股票", "爆仓", "新药", "挪用", "假药", "验货", "编号", "碎玻璃", "雪茄盒"],
        whisperClue: "案情暗线：进口药箱里全是生理盐水空瓶，混合着古巴雪茄烟灰的药水味还没散尽。",
        confession: "周医生面如死灰，整个人瘫靠在书柜上：『买新药的钱全爆仓赔光了，今晚交不出药我照样身败名裂……』"
      }
    ]
  },
  clara: {
    id: "clara",
    name: "克拉拉",
    fullTitle: "贴身女仆克拉拉",
    homeRoom: "foyer",
    traits: ["syringe", "rose", "key"],
    pettySchemes: [
      {
        propId: "guest_menu",
        actLabel: "偷藏厨房银勺",
        caughtLine: "呀！少爷饶了我吧！我只是看这套纯银甜品勺太漂亮想顺一把寄回乡下，借我十个胆子也不敢害老爷呀！",
        weakKeywords: ["银勺", "甜品勺", "顺手牵羊", "乡下", "偷拿", "餐具"]
      },
      {
        propId: "duty_book",
        actLabel: "偷抹私会记录",
        caughtLine: "脸都红了少爷……我只是把今晚和园丁在温室私会的出入记录擦掉，凶手真不是我！",
        weakKeywords: ["园丁", "私会", "温室", "谈恋爱", "出入记录"]
      }
    ],
    murderMotives: [
      {
        secretMotive: "她是当年被老爷吞并破产的钟表匠遗孤，潜伏庄园两年就是为了今晚复仇",
        fatalFlaw: "用备用酒窖钥匙取冰掩盖镇静剂苦味，围裙暗袋里还藏着玫瑰香囊与空药安瓿",
        triggerWords: ["遗孤", "钟表匠", "破产", "复仇", "报仇", "真名", "身世", "安瓿", "镇静", "钥匙", "围裙"],
        whisperClue: "案情暗线：老爷书桌暗格躺着一份破产钟表匠遗孤的调查信，端酒人用玫瑰香囊掩盖了镇静安瓿的药味。",
        confession: "克拉拉缓缓收起天真烂漫的笑容，从围裙暗袋掏出空镇静安瓿与酒窖铜钥：『他逼死我父亲夺走专利的时候，没想到会有今天吧？』"
      },
      {
        secretMotive: "她偷听见老爷发现她偷配主卧钥匙变卖古画，准备天亮叫宪兵抓她去苦役营",
        fatalFlaw: "往热红酒里推注安眠毒剂时手抖洒在玫瑰刺绣围裙边上",
        triggerWords: ["古画", "苦役营", "宪兵", "偷配", "主卧", "刺绣", "围裙", "手抖", "红酒渍"],
        whisperClue: "案情暗线：有人偷配了庄园铜钥匙变卖藏画，端茶撤盘时玫瑰刺绣裙角沾了一块刺眼的暗红药酒渍。",
        confession: "克拉拉死死捂住玫瑰刺绣围裙上的暗红药渍，声音颤抖：『去了苦役营就活不成了……我只是想让他睡过去别叫宪兵！』"
      }
    ]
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

// ==================== 生成「全员各怀鬼胎 + 诈话破防」动态剧本 ====================
export function buildDeterministicCase(customCaseId = null, excludeKillerId = null, preferredKillerId = null) {
  let caseId = customCaseId;
  let killerId = null;

  const match = /^v11_([0123])_(.+)$/.exec(caseId || "");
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
    caseId = `v11_${kIdx}_${seed}`;
  }

  const rng = createSeededRng(caseId);
  const killerSuspect = SUSPECTS[killerId];
  const killerTraits = shuffleWithRng(killerSuspect.traits, rng);
  const primaryTraitId = killerTraits[0]; // 家具里只掉这 1 枚核心物证（锁定到 2 人嫌疑圈！）
  const witnessTraitId = killerTraits[1]; // 第 2 枚物证藏在无辜干私活角色的目击证词里！
  const hiddenThirdTraitId = killerTraits[2];

  const motiveIdx = Math.floor(rng() * killerSuspect.murderMotives.length);
  const murderPlan = killerSuspect.murderMotives[motiveIdx];

  // 为 3 名无辜角色各自抽出本局专属【私活把柄】+【目击证词】（抓现行或诈话戳破后吐真言！）
  const npcAgendas = {};
  const innocents = ALL_SUSPECT_IDS.filter((id) => id !== killerId);
  innocents.forEach((sid, idx) => {
    const sObj = SUSPECTS[sid];
    const scheme = sObj.pettySchemes[Math.floor(rng() * sObj.pettySchemes.length)];
    // 第 0、1 位无辜者目击了 witnessTraitId，第 2 位无辜者听到了真凶作案动机暗线！
    const witnessedTrait = idx < 2 ? VISUAL_TRAITS[witnessTraitId] : VISUAL_TRAITS[hiddenThirdTraitId];
    npcAgendas[sid] = {
      isKiller: false,
      propId: scheme.propId,
      actLabel: scheme.actLabel,
      caughtLine: scheme.caughtLine,
      weakKeywords: scheme.weakKeywords,
      witnessTraitId: witnessedTrait.id,
      witnessLine: `我发誓我只是${scheme.actLabel}！毒发前我亲眼撞见身上带【${witnessedTrait.icon}${witnessedTrait.label}】的人在案发厅鬼鬼祟祟！`
    };
  });

  // 真凶也会伪装成干私活的样子去烧证据
  const killerCover = killerSuspect.pettySchemes[Math.floor(rng() * killerSuspect.pettySchemes.length)];
  npcAgendas[killerId] = {
    isKiller: true,
    propId: killerCover.propId,
    actLabel: killerCover.actLabel, // 伪装借口
    coverAlibi: `少爷误会了，我只是顺手整理一下${killerCover.actLabel.slice(1)}，怎么可能和老爷的死有关？`,
    secretMotive: murderPlan.secretMotive,
    fatalFlaw: murderPlan.fatalFlaw,
    triggerWords: murderPlan.triggerWords,
    whisperClue: murderPlan.whisperClue
  };

  // 6 处家具掉落设计（不靠无脑开箱直接通关！）：
  // - 2 处掉落 primaryTraitId（确保玩家随便搜 1~2 个柜子就能拿到第 1 枚物证，把 4 人缩小到 2 人决赛圈！）
  // - 2 处掉落【杀人动机暗线密函 whisper】（提供自然语言诈话一击必杀的关键词弹药！）
  // - 2 处掉落【诈话施压道具】（诈降密信 / 追魂怀表铃：在盘问时直接削减嫌犯防线或逼出冷汗！）
  const shuffledProps = shuffleWithRng(ALL_PROP_IDS, rng);
  const pTrait = VISUAL_TRAITS[primaryTraitId];
  const propDrops = {
    [shuffledProps[0]]: {
      kind: "clue",
      traitId: pTrait.id,
      icon: pTrait.icon,
      label: pTrait.label
    },
    [shuffledProps[1]]: {
      kind: "whisper",
      icon: "📜",
      label: "动机密函",
      whisperText: murderPlan.whisperClue,
      hintKeyword: murderPlan.triggerWords[0]
    },
    [shuffledProps[2]]: {
      kind: "clue",
      traitId: pTrait.id,
      icon: pTrait.icon,
      label: pTrait.label
    },
    [shuffledProps[3]]: {
      kind: "whisper",
      icon: "🔍",
      label: "现场破绽",
      whisperText: `法医痕迹：${murderPlan.fatalFlaw}。`,
      hintKeyword: murderPlan.triggerWords[1] || murderPlan.triggerWords[0]
    },
    [shuffledProps[4]]: {
      kind: "gadget",
      gadgetId: "truth_tea",
      icon: "🍵",
      label: "问心热茶"
    },
    [shuffledProps[5]]: {
      kind: "gadget",
      gadgetId: "decoy_bell",
      icon: "🔔",
      label: "惊魂铜铃"
    }
  };

  return {
    caseId,
    killerId,
    killerName: killerSuspect.name,
    killerFullTitle: killerSuspect.fullTitle,
    killerTraits: killerSuspect.traits,
    primaryTraitId,
    witnessTraitId,
    whisperClue: murderPlan.whisperClue,
    fatalFlaw: murderPlan.fatalFlaw,
    confession: murderPlan.confession,
    npcAgendas,
    propDrops,
    sabotageOrder: shuffleWithRng(shuffledProps, rng).slice(0, 4)
  };
}

// ==================== Doki 核心灵魂：自然语言当面诈话 & 心理防线博弈引擎 ====================

async function judgeInterrogation({ apiKey, caseObj, payload }) {
  const {
    targetId = "butler",
    text = "",
    currentComposure = 100,
    caughtBlackmail = false,
    foundTraits = [],
    foundWhispers = [],
    usedTruthTea = false
  } = payload;

  const suspect = SUSPECTS[targetId] || SUSPECTS.butler;
  const agenda = caseObj.npcAgendas[targetId];
  const isKiller = targetId === caseObj.killerId;
  const clean = String(text || "").trim().slice(0, 80) || "说，刚才鬼鬼祟祟在干什么？";

  // 计算玩家这句话踩中了多少「致命破绽 / 把柄 / 诈术套路」
  let hitScore = 18; // 基础盘问施压
  const hitReasons = [];

  // 1. 是否提到了已掌握的私活把柄 / 抓现行施压
  const hitPettyWord = (agenda.weakKeywords || []).some((kw) => clean.includes(kw));
  if (caughtBlackmail || hitPettyWord || /抓到|看见你|干私活|鬼鬼祟祟|偷|坦白|把柄/.test(clean)) {
    hitScore += caughtBlackmail ? 36 : 22;
    hitReasons.push("抓现行施压");
  }

  // 2. 是否运用了【诈话兵法】（“别人已经招了”、“物证都搜出来了”、“警察在门外”）
  if (/招了|供出|指认|全说了|栽赃|顶罪|坦白从宽|警察|宪兵|指纹|抵赖/.test(clean)) {
    hitScore += 22;
    hitReasons.push("心理诈术");
  }

  // 3. 是否精准点出了角色的视觉特征词（如黑手套、怀表、针管、玫瑰、雪茄、钥匙）
  let citedMatchingTrait = false;
  for (const tid of suspect.traits) {
    const t = VISUAL_TRAITS[tid];
    if (clean.includes(t.label) || t.keywords.some((kw) => clean.includes(kw))) {
      citedMatchingTrait = true;
      hitScore += foundTraits.includes(tid) ? 30 : 20;
      hitReasons.push(`点破【${t.label}】`);
      break;
    }
  }

  // 4. 若对象是真凶：检查玩家自然语言是否戳中了本局专属【杀人动机 / 致命破绽关键词】！
  let hitFatalMotive = false;
  if (isKiller && agenda.triggerWords) {
    const matchedKw = agenda.triggerWords.filter((kw) => clean.includes(kw));
    if (matchedKw.length > 0) {
      hitFatalMotive = true;
      hitScore += 48 + Math.min(20, (matchedKw.length - 1) * 12);
      hitReasons.push(`直击死穴【${matchedKw[0]}】`);
    } else if (foundWhispers.length > 0 && /动机|遗嘱|欠债|报仇|病历|酒窖|破绽|密函/.test(clean)) {
      hitFatalMotive = true;
      hitScore += 34;
      hitReasons.push("引证案情暗线");
    }
  }

  if (usedTruthTea) {
    hitScore += 28;
    hitReasons.push("问心热茶助攻");
  }

  // 无辜者心理承受力较低（被抓把柄或诈一下就会吐露自己的小秘密来洗清杀人嫌疑！）
  const thresholdMax = isKiller ? 100 : 62;
  const effectiveDelta = Math.min(100, Math.round((hitScore / thresholdMax) * 62));
  const nextComposure = Math.max(0, currentComposure - effectiveDelta);
  const cracked = nextComposure <= 0 || (!isKiller && (caughtBlackmail || effectiveDelta >= 44));

  // 若配置了 Gemini 2.5 Flash，实时生成极具角色性格的微表情飙戏对白！
  let aiReply = null;
  let aiCutIn = null;
  if (apiKey) {
    try {
      const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(apiKey)}`;
      const prompt = isKiller
        ? `你是《雪夜山庄》剧本杀里的【${suspect.fullTitle}】，你正是本局杀害老爷的真凶！
你的隐藏动机：${agenda.secretMotive}。
你的致命破绽：${agenda.fatalFlaw}。
你的伪装借口：${agenda.coverAlibi}。
侦探法宁当面诈你：「${clean}」。
系统判定他这句话使你的心理防线从 ${currentComposure}% 跌到 ${nextComposure}%（${cracked ? "已彻底崩溃破防露馅！" : hitFatalMotive || citedMatchingTrait ? "被戳中痛处冷汗直冒但仍在强行狡辩！" : "镇定反唇相讥继续伪装"}）。
请输出 JSON（reply 限 48 字内，带括号神态描写；cutInTag 限 10 字内漫画分镜词）：
{"reply":"...","cutInTag":"..."}`
        : `你是《雪夜山庄》里的【${suspect.fullTitle}】，你是无辜的，但你刚才偷偷干了件私活：${agenda.actLabel}（实情：${agenda.caughtLine}）。
你知道一条关于真凶的目击线索：${agenda.witnessLine}。
侦探法宁当面诈你：「${clean}」。
系统判定你的防线为 ${cracked ? "被诈破防，赶紧承认自己只是干了那件小私活并主动交出那条关于【" + VISUAL_TRAITS[agenda.witnessTraitId].label + "】的真凶目击线索以证清白！" : "支支吾吾掩饰自己的小私活，还不敢全招"}。
请输出 JSON（reply 限 54 字内，带括号神态描写；cutInTag 限 10 字内漫画分镜词）：
{"reply":"...","cutInTag":"..."}`;

      const resp = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          contents: [{ role: "user", parts: [{ text: prompt }] }],
          generationConfig: { temperature: 0.65, maxOutputTokens: 160, responseMimeType: "application/json" }
        })
      });
      if (resp.ok) {
        const d = await resp.json();
        const parsed = JSON.parse(d?.candidates?.[0]?.content?.parts?.[0]?.text || "{}");
        if (parsed.reply) {
          aiReply = parsed.reply;
          aiCutIn = parsed.cutInTag;
        }
      }
    } catch {
      // fallback to deterministic dramatic lines
    }
  }

  // 零延迟高质量戏剧台词兜底
  if (!isKiller) {
    if (cracked) {
      const wt = VISUAL_TRAITS[agenda.witnessTraitId];
      return {
        targetId,
        composure: 0,
        composureDelta: -effectiveDelta,
        cracked: true,
        roleReveal: "witness",
        expression: "sweat",
        hitSummary: hitReasons.join(" · ") || "诈出实情",
        bonusTraitId: wt.id,
        bonusTraitIcon: wt.icon,
        bonusTraitLabel: wt.label,
        cutInTag: aiCutIn || `${suspect.name}招供 · 排除嫌疑！`,
        reply:
          aiReply ||
          `（冷汗直流，举手讨饶）${agenda.caughtLine}对了，案发前我亲眼瞧见带【${wt.icon}${wt.label}】的人在老爷门前晃悠！`
      };
    }
    return {
      targetId,
      composure: nextComposure,
      composureDelta: -effectiveDelta,
      cracked: false,
      roleReveal: null,
      expression: "sweat",
      hitSummary: hitReasons.join(" · ") || "言语试探",
      cutInTag: aiCutIn || `${suspect.name}眼神闪躲…`,
      reply:
        aiReply ||
        `（眼神慌张地捂住袖口）少爷这话从何说起……我刚才在${ROOM_CN[suspect.homeRoom]}只是随便收拾东西，您去抓我干什么活才对吧！`
    };
  }

  // 对象是真凶！
  if (cracked) {
    return {
      targetId,
      composure: 0,
      composureDelta: -effectiveDelta,
      cracked: true,
      roleReveal: "killer_exposed",
      expression: "panic",
      hitSummary: hitReasons.join(" · ") || "一击破防",
      cutInTag: aiCutIn || `心理防线崩盘 · 真凶破防逃窜！`,
      reply:
        aiReply ||
        `（瞳孔骤缩，打翻烛台后退半步）你、你怎么会知道这件事？！别过来——谁也别想拦我出庄园！`
    };
  }

  if (hitFatalMotive || citedMatchingTrait || effectiveDelta >= 35) {
    return {
      targetId,
      composure: nextComposure,
      composureDelta: -effectiveDelta,
      cracked: false,
      roleReveal: null,
      expression: "sweat",
      hitSummary: hitReasons.join(" · ") || "戳中软肋",
      cutInTag: aiCutIn || `一针见血 · 防线暴跌 -${effectiveDelta}%！`,
      reply:
        aiReply ||
        `（喉结微动，额角渗出冷汗却强装镇定）哼……单凭这点捕风捉影就想诈我？${agenda.coverAlibi}有本事拿出更硬的说法！`
    };
  }

  return {
    targetId,
    composure: nextComposure,
    composureDelta: -effectiveDelta,
    cracked: false,
    roleReveal: null,
    expression: "calm",
    hitSummary: "常规试探（结合暗线/抓把柄诈他更狠！）",
    cutInTag: aiCutIn || `${suspect.name}滴水不漏`,
    reply:
      aiReply ||
      `（神色自若地微微欠身）${agenda.coverAlibi}少爷与其在这儿空口试探我，不如先去搜搜现场有什么蛛丝马迹？`
  };
}

// ==================== Doki 场上公开喊话技（轻量化群体试探） ====================

async function judgeFieldShout({ payload }) {
  const { role = "detective", text = "", curRoom = "foyer" } = payload;
  const clean = String(text || "").trim().slice(0, 42);
  if (!clean) return { shoutLine: "全都停下！", effect: "none", cutInTag: "" };

  for (const t of Object.values(VISUAL_TRAITS)) {
    if (clean.includes(t.label) || t.keywords.some((kw) => clean.includes(kw))) {
      return {
        shoutLine: clean,
        effect: "expose_trait",
        traitId: t.id,
        traitIcon: t.icon,
        traitLabel: t.label,
        cutInTag: `喝问【${t.icon}${t.label}】· 有鬼者冒冷汗！`
      };
    }
  }

  if (role === "killer") {
    return {
      shoutLine: clean,
      effect: "fake_rumor",
      targetRoom: curRoom,
      cutInTag: "内鬼散布烟雾弹 · 扰乱视线！"
    };
  }

  let lureRoom = null;
  if (/书房|书桌|抽屉/.test(clean) && curRoom !== "study") lureRoom = "study";
  else if (/餐厅|红酒|酒柜/.test(clean) && curRoom !== "dining") lureRoom = "dining";
  else if (/门厅|大门|壁炉/.test(clean) && curRoom !== "foyer") lureRoom = "foyer";
  else if (/集合|过来|着火|出事|快来/.test(clean)) lureRoom = curRoom;

  if (lureRoom) {
    return {
      shoutLine: clean,
      effect: "lure_room",
      lureRoom,
      lureRoomName: ROOM_CN[lureRoom],
      cutInTag: `场上传唤 · 宾客聚往${ROOM_CN[lureRoom]}！`
    };
  }

  return {
    shoutLine: clean,
    effect: "freeze_shady",
    cutInTag: "当众喝止 · 全场定身 3 秒！"
  };
}

// ==================== 实时非对称 PvP 同房对战状态池 ====================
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
      status: "playing",
      createdAt: Date.now(),
      updatedAt: Date.now(),
      caseObj: c,
      hostPlayerId: null,
      players: new Map(),
      npcs: null,
      propStates: Object.fromEntries(ALL_PROP_IDS.map((p) => [p, "intact"])),
      traps: {},
      burnedCount: 0,
      events: [],
      winner: null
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

  const publicPlayers = [];
  for (const p of room.players.values()) {
    publicPlayers.push({
      id: p.id,
      name: p.name,
      role: p.role,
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
    killerId: room.caseObj.killerId,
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
      version: "11.0",
      hasEnvLlmKey: Boolean(process.env.GEMINI_API_KEY)
    });
  }

  if (req.method === "POST" && urlPath === "/api/case/new") {
    const body = await readBody(req).catch(() => ({}));
    const c = buildDeterministicCase(null, body.excludeKillerId || null, body.preferredKillerId || null);
    return sendJson(res, 200, c);
  }

  // 新增核心接口：Doki 自然语言当面诈话与心理防线判定
  if (req.method === "POST" && urlPath === "/api/interrogate") {
    try {
      const body = await readBody(req);
      const caseObj = buildDeterministicCase(body.caseId || null);
      const apiKey = (body.apiKey || process.env.GEMINI_API_KEY || "").trim();
      const result = await judgeInterrogation({ apiKey, caseObj, payload: body });
      return sendJson(res, 200, result);
    } catch (err) {
      return sendJson(res, 400, { error: err.message });
    }
  }

  if (req.method === "POST" && urlPath === "/api/shout") {
    try {
      const body = await readBody(req);
      const result = await judgeFieldShout({ payload: body });
      return sendJson(res, 200, result);
    } catch (err) {
      return sendJson(res, 400, { error: err.message });
    }
  }

  if (req.method === "POST" && urlPath === "/api/pvp/join") {
    try {
      const body = await readBody(req);
      const room = getOrCreatePvpRoom(body.roomCode);
      room.updatedAt = Date.now();
      const pid = String(body.playerId || `p_${Date.now()}`);
      const preferredRole = body.preferredRole;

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
            ? `⚠️ 一名真人玩家已秘密化身庄园角色混入全员干私活的人群！`
            : `🕵️ 神探玩家已入场！（同房 ${activeRoom.players.size} 人在线）`,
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

        const act = body.action;
        if (act && !room.winner) {
          if (act.type === "burn_prop" && room.propStates[act.propId] === "intact") {
            room.propStates[act.propId] = "burned";
            room.burnedCount += 1;
            pushRoomEvent(room, {
              type: "burn",
              propId: act.propId,
              text: `🔥 1 处关键物证被内鬼悄悄销毁了 (${room.burnedCount}/3)！`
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
                text: `🪤 啪！神探翻柜子时被内鬼的机关惊退！`
              });
            } else {
              room.propStates[act.propId] = "searched";
            }
          } else if (act.type === "interrogate_press" && act.targetNpcId) {
            pushRoomEvent(room, {
              type: "interrogate_press",
              actorId: pid,
              targetNpcId: act.targetNpcId,
              line: act.line || "你在隐瞒什么？！",
              cracked: Boolean(act.cracked)
            });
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
                reason: `神探识破伪装，一举缉拿真凶【${room.caseObj.killerName}】！`,
                killerId: room.caseObj.killerId,
                killerName: room.caseObj.killerFullTitle,
                confession: room.caseObj.confession
              };
              pushRoomEvent(room, { type: "win", text: `🎯 真相大白！真凶【${room.caseObj.killerName}】落网！` });
            } else {
              pushRoomEvent(room, {
                type: "wrong_tackle",
                actorId: pid,
                targetNpcId: act.targetNpcId,
                text: `❌ 抓错人了！【${SUSPECTS[act.targetNpcId]?.name || "无辜者"}】只是在干私活！`
              });
              if (act.outOfHearts) {
                room.winner = {
                  side: "killer",
                  reason: `神探连续冤枉无辜宾客丧失威信，真凶【${room.caseObj.killerName}】全身而退！`,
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
            for (const p of room.players.values()) {
              p.role = p.role === "killer" ? "detective" : "killer";
              p.disguiseId = p.role === "killer" ? nextCase.killerId : null;
            }
            const arr = Array.from(room.players.values());
            if (arr.length >= 2 && !arr.some((x) => x.role === "killer")) {
              arr[0].role = "killer";
              arr[0].disguiseId = nextCase.killerId;
            }
            pushRoomEvent(room, { type: "rematch", text: "🔄 新剧本已洗牌开场，双方身份互换！" });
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
        console.log(`Dokiwolf v11 Bluff+Party Server running at http://127.0.0.1:${PORT}`);
      });
    }
  });
  server._triedZeroHost = true;
  server.listen(PORT, "0.0.0.0", () => {
    console.log(`Dokiwolf v11 Bluff+Party Server running at http://127.0.0.1:${PORT} and http://192.168.3.224:${PORT}`);
  });
}
