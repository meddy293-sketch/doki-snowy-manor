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

// ==================== 《雪夜山庄 · 第十三响钟声》五人可扮演角色设定 ====================
export const ROLES = {
  faning: {
    id: "faning",
    name: "法宁",
    title: "留洋归来的少爷",
    portrait: "/assets/web/portrait_faning.jpg",
    sprite: "/assets/web/sprite_faning.png",
    homeRoom: "foyer",
    persona: "冷静敏锐但背负私债的养子。今晚 21:30 曾偷偷潜入书房翻看养父遗嘱草稿，担心自己养子身份被剥夺继承权。",
    baseSecret: "你并非老庄主亲生，且昨晚收到匿名信称老庄主今晚 23:00 要修改遗嘱；21:35 你曾偷偷进过书房，绝不能让人误会你是为夺产弑父。"
  },
  miss_irene: {
    id: "miss_irene",
    name: "大小姐",
    title: "骄纵长女艾琳",
    portrait: "/assets/web/portrait_irene.jpg",
    sprite: "/assets/web/sprite_irene.png",
    homeRoom: "dining",
    persona: "高傲敏感、急需资金偿还巴黎沙龙巨债的大小姐，与父亲在晚宴后爆发过激烈争吵。",
    baseSecret: "你在巴黎伪造家族印章欠下高利贷；21:45 争吵后你曾往父亲热红酒里撒过微量安眠粉想让他睡着别改遗嘱（但其实父亲根本没死于安眠粉！）。"
  },
  butler: {
    id: "butler",
    name: "管家",
    title: "老管家莫里斯",
    portrait: "/assets/web/portrait_butler.jpg",
    sprite: "/assets/web/sprite_butler.png",
    homeRoom: "foyer",
    persona: "侍奉庄园三十年、外表严谨克制却私下亏空酒窖名酒填补赌债的老管家。",
    baseSecret: "你近半年偷偷倒卖酒窖三瓶古董红酒并往醒酒器里兑水掩盖；今晚 21:55 你去餐厅动过醒酒器，一旦曝光会被当成投毒凶手。"
  },
  dr_zhou: {
    id: "dr_zhou",
    name: "周医生",
    title: "私人医师周医生",
    portrait: "/assets/web/portrait_zhou.jpg",
    sprite: "/assets/web/sprite_zhou.png",
    homeRoom: "study",
    persona: "斯文谨慎、随身携带诊疗药箱的家庭医生，掌管老庄主的心脏药物与三年前老夫人病逝档案。",
    baseSecret: "三年前老夫人病逝与你开错药量有关，老庄主今晚把旧病历锁进了书房抽屉；22:05 你曾去门厅给老庄主例行请脉递药。"
  },
  clara: {
    id: "clara",
    name: "克拉拉",
    title: "贴身女仆克拉拉",
    portrait: "/assets/web/portrait_clara.jpg",
    sprite: "/assets/web/sprite_clara.png",
    homeRoom: "foyer",
    persona: "看似乖巧温顺、实则熟知庄园每把备用钥匙与众人隐私的年轻女仆。",
    baseSecret: "你是十年前被老庄主吞并破产的钟表匠遗孤，化名进庄园查访真相；22:12 你曾端着加冰威士忌与热茶进出过门厅。"
  }
};

export const ROLE_ORDER = ["faning", "miss_irene", "butler", "dr_zhou", "clara"];
const ROOM_CN = { study: "书房", foyer: "门厅", dining: "餐厅" };

// ==================== 三套完整剧本杀核心真相宇宙（时间线+诡计+伪证误导，每局随机一套！） ====================
const SCRIPT_UNIVERSES = [
  {
    id: "u_capsule",
    killerId: "dr_zhou",
    trickName: "延时明胶毒丸诡计",
    truthSummary:
      "真凶是【周医生】。21:45 大小姐虽往红酒撒了微量安眠粉，管家 21:55 又往红酒兑了水，但老庄主根本没喝那杯红酒；22:05 周医生请脉时递给老庄主一颗『厚壳明胶护心丸』，内部封存高纯度苦杏仁氰化盐，胃液溶穿明胶耗时 15 分钟，导致老庄主在 22:20 独自坐于门厅时才毒发身亡，为周医生制造了在书房整理病历的不在场证明。",
    timelines: {
      faning: "21:35 潜入书房翻遗嘱草稿 → 21:50 回走廊听见门厅争吵 → 22:25 与众人听见门厅茶杯摔碎声发现遗体。",
      miss_irene: "21:45 与父亲争吵并偷偷往餐厅醒酒器撒了安眠粉 → 22:00-22:25 一直在餐厅弹钢琴（有琴声作证，但心虚以为自己毒死了父亲）。",
      butler: "21:55 偷偷溜进餐厅往醒酒器兑水掩盖偷酒亏空 → 22:10 在门厅登记值班簿，看见老庄主当时仍神志清醒在喝温水。",
      dr_zhou: "22:05 在门厅给老庄主请脉并哄他服下自制『护心胶囊』 → 22:10 借口回书房查资料，趁机将空明胶囊壳丢入废纸篓。",
      clara: "22:12 端温水经过门厅，听见老庄主自言自语『周医生今天给的护心丸外壳怎么这么厚』 → 22:20 在厨房备茶。"
    },
    clues: {
      candlestick: {
        propId: "candlestick",
        room: "foyer",
        spotName: "门厅遗体与银烛台茶几",
        act1Title: "尸检初探：嘴角苦杏仁味与温水杯",
        act1Text: "老庄主于 22:20-22:25 间急性氰化中毒身亡；手边打翻的是【清水杯】而非红酒杯。",
        act2Title: "深层尸检：胃内未化尽的医用明胶皮",
        act2Text: "咽喉与领口残留半片透明【厚壁医用明胶胶囊壳】，说明毒物被包裹延缓了约 15 分钟才发作！",
        deepKeywords: ["嘴唇", "口腔", "领口", "银针", "验尸", "胃", "胶囊", "水杯"]
      },
      red_wine: {
        propId: "red_wine",
        room: "dining",
        spotName: "餐厅醒酒器与酒杯",
        act1Title: "醒酒器异常：酒液发淡且有白色粉末",
        act1Text: "醒酒器里的红酒被兑了水，杯底有微量白色镇静安眠粉（不致死），且酒液一口未动。",
        act2Title: "化验结论：红酒并非致死凶器",
        act2Text: "杯沿无唇印！老庄主今晚根本没喝红酒——投安眠粉的人和兑水的人都是在替真凶背黑锅！",
        deepKeywords: ["尝", "闻", "化验", "杯沿", "唇印", "安眠", "红酒"]
      },
      locked_drawer: {
        propId: "locked_drawer",
        room: "study",
        spotName: "书房红木书桌与药箱",
        act1Title: "带锁抽屉：三年前老夫人旧病历",
        act1Text: "抽屉锁孔有撬痕，里面压着老庄主手批：『三年前夫人死于周医生用药过量，明早送医政署严办』。",
        act2Title: "药箱暗格：缺失的苦杏仁苷原液瓶",
        act2Text: "周医生随身药箱底层少了一支剧毒【苦杏仁氰化试剂】，瓶槽还粘着医用明胶粉！",
        deepKeywords: ["撬", "药箱", "抽屉", "病历", "试剂", "底层", "暗格"]
      },
      will_draft: {
        propId: "will_draft",
        room: "study",
        spotName: "书房废稿纸篓",
        act1Title: "撕碎的遗嘱草稿",
        act1Text: "草稿写着『若艾琳不退还巴黎欠款、法宁查无实据，家产暂交信托』。",
        act2Title: "纸篓底层：两粒空明胶厚壳胶囊",
        act2Text: "废纸团底下藏着被剪裁加厚过的【空明胶药壳】，散发微弱苦杏仁味！",
        deepKeywords: ["翻底", "纸篓", "垃圾", "胶囊", "药壳", "抖开"]
      },
      duty_book: {
        propId: "duty_book",
        room: "foyer",
        spotName: "门厅值班簿",
        act1Title: "门厅出入时间记录",
        act1Text: "记载：21:45 大小姐争吵离去；22:05 周医生请脉递药；22:10 管家巡视时老爷仍正常说话。",
        act2Title: "时间差铁证",
        act2Text: "22:10 之后没有任何外人接触过老爷饮水，唯有【延时发作药物】能解释 22:20 的突然毒发！",
        deepKeywords: ["核对", "时间", "字迹", "值班", "22:05", "夹层"]
      },
      guest_menu: {
        propId: "guest_menu",
        room: "dining",
        spotName: "餐厅晚宴座位卡与琴谱",
        act1Title: "钢琴谱与酒窖盘点单",
        act1Text: "琴谱证实大小姐 22:00-22:25 全程在餐厅弹琴；背面夹着管家亏空三瓶名酒的欠条。",
        act2Title: "女仆备忘便签",
        act2Text: "克拉拉记录：『22:12 老爷抱怨今晚的护心丸外壳太厚咽着费劲』。",
        deepKeywords: ["背面", "琴谱", "便签", "菜单", "翻看"]
      }
    }
  },
  {
    id: "u_watch",
    killerId: "miss_irene",
    trickName: "拨慢怀表伪造不在场诡计",
    truthSummary:
      "真凶是【大小姐艾琳】。老庄主发现艾琳伪造家族印章抵押庄园地契，限她今晚交代。22:12 艾琳假装在餐厅放留声机琴声掩护，潜回门厅将混有玫瑰精油的氰化毒滴入父亲银茶杯，随后故意将父亲金怀表拨慢 12 分钟（停在 22:00）并踩裂表蒙，伪造『父亲 22:00 已遇害，而我 22:00 在餐厅弹琴』的假不在场证明。",
    timelines: {
      faning: "21:40 在书房查自己身世信件 → 22:10 在走廊听见餐厅方向传来琴声，但琴声机械重复像留声机。",
      miss_irene: "21:55 打开餐厅发条留声机播放自己的钢琴录音 → 22:12 戴黑丝绒手套潜入门厅下毒、拨慢父亲怀表至 22:00 并踩碎表蒙 → 22:16 溜回餐厅。",
      butler: "21:50 在餐厅偷兑红酒掩盖亏空 → 22:06 经过门厅时亲眼看见老庄主还活着并在给怀表上发条（戳穿 22:00 死亡假象！）。",
      dr_zhou: "22:00 在书房偷偷抽走自己当年的误诊记录页（纯属掩盖医患纠纷） → 22:20 听见惊呼赶来验尸。",
      clara: "22:14 经过门厅屏风外，闻到一股浓烈的法国玫瑰精油香，并听见金属表盖被踩碎的脆响。"
    },
    clues: {
      candlestick: {
        propId: "candlestick",
        room: "foyer",
        spotName: "门厅遗体与摔裂的金怀表",
        act1Title: "停在 22:00 的碎裂金怀表",
        act1Text: "老庄主手边金怀表表蒙碎裂、指针停在【22:00】；银茶杯口有浓郁玫瑰香气与苦杏仁毒味。",
        act2Title: "怀表旋钮痕迹：人为逆时针拨慢！",
        act2Text: "调时表冠被拉出未按回，齿轮有强行逆拨刮痕，表扣缠着一根【黑色丝绒女式手套纤维】！",
        deepKeywords: ["怀表", "表冠", "指针", "齿轮", "纤维", "手套", "茶杯"]
      },
      red_wine: {
        propId: "red_wine",
        room: "dining",
        spotName: "餐厅醒酒器与发条留声机",
        act1Title: "餐厅角落的发条留声机",
        act1Text: "钢琴旁藏着一台余温尚存的蜡筒留声机，里面装的正是大小姐常弹的《夜曲》录音蜡筒！",
        act2Title: "不在场证明崩塌",
        act2Text: "留声机发条恰好能播 20 分钟——所谓『22:00-22:20 一直在弹琴』是用录音伪造的！",
        deepKeywords: ["留声机", "钢琴", "录音", "蜡筒", "发条"]
      },
      locked_drawer: {
        propId: "locked_drawer",
        room: "study",
        spotName: "书房红木书桌暗格",
        act1Title: "伪造印章抵押地契催告函",
        act1Text: "巴黎银行电报：『艾琳小姐伪造庄主印章抵押庄园地契，明早十点前不撤回即移交检方』。",
        act2Title: "周医生的旧病历缺页",
        act2Text: "抽屉里另有一本被撕去一页的旧病历（周医生为保声誉偷撕，与今晚玫瑰毒茶无关）。",
        deepKeywords: ["电报", "地契", "印章", "巴黎", "抽屉", "暗格"]
      },
      will_draft: {
        propId: "will_draft",
        room: "study",
        spotName: "书房废稿纸篓",
        act1Title: "老爷震怒手稿：剥夺艾琳继承权",
        act1Text: "手稿写明：『艾琳私押祖宅，今夜子时正式登报断绝父女关系』。",
        act2Title: "巴黎沙龙香水毒剂小瓶",
        act2Text: "纸篓夹层滚出一只混有【法国玫瑰精油】的微型玻璃滴管瓶，与门厅毒茶气味完全吻合！",
        deepKeywords: ["纸篓", "香水", "滴管", "玫瑰", "瓶", "翻底"]
      },
      duty_book: {
        propId: "duty_book",
        room: "foyer",
        spotName: "门厅值班簿",
        act1Title: "管家巡厅铁证记录",
        act1Text: "管家 22:06 亲笔登记：『22:06 奉茶路过门厅，老爷正对照壁炉钟校准怀表，一切安好』。",
        act2Title: "死亡时间矛盾锁死",
        act2Text: "老爷 22:06 明明还活着，怀表却停在 22:00——百分百是凶手行凶后故意拨慢怀表伪造不在场时间！",
        deepKeywords: ["22:06", "时间", "壁炉钟", "校准", "矛盾"]
      },
      guest_menu: {
        propId: "guest_menu",
        room: "dining",
        spotName: "餐厅手包与座位卡",
        act1Title: "座位卡旁的黑色丝绒手包",
        act1Text: "大小姐座位下搭着一副黑色丝绒晚礼手套，指尖带有玫瑰精油香与金属表油黑印。",
        act2Title: "右手套鞋跟碎玻璃屑",
        act2Text: "手套掌心粘着极其细微的【怀表水晶表蒙碎屑】！",
        deepKeywords: ["手包", "手套", "碎屑", "表油", "检查"]
      }
    }
  },
  {
    id: "u_ice",
    killerId: "clara",
    trickName: "毒冰球缓释不在场诡计",
    truthSummary:
      "真凶是【贴身女仆克拉拉】。她是十年前被老庄主吞并逼死的钟表匠遗孤。22:08 克拉拉用备用铜钥打开酒窖冷柜，将提前冻入氰化毒液的『夹心威士忌冰球』端给老庄主。老庄主起初喝外层酒液无恙（22:12 管家与周医生路过时均见老爷正常），直到 22:22 冰球中心融化释放致死毒液毒发，而此时克拉拉已在厨房当着众人面洗茶具。",
    timelines: {
      faning: "21:45 在书房悄悄找养父谈身世问题被拒 → 22:15 在走廊看见克拉拉神色平静地端着空托盘回厨房。",
      miss_irene: "21:50 与父亲吵架后摔门回餐厅喝闷酒 → 22:00-22:25 在餐厅整理珠宝账单。",
      butler: "21:55 往餐厅红酒醒酒器兑水掩盖偷酒 → 22:12 经过门厅，看见老爷正晃着加了大冰球的威士忌酒杯说『今晚这冰块化得真慢』。",
      dr_zhou: "22:05 在书房偷改当年旧病历 → 22:14 路过门厅时老爷还朝他举了举冰酒杯，并无中毒迹象。",
      clara: "22:08 用备用酒窖钥匙取出冻有毒芯的冰球端给老庄主 → 22:15-22:25 全程在后厨洗刷银茶具制造完美不在场证明。"
    },
    clues: {
      candlestick: {
        propId: "candlestick",
        room: "foyer",
        spotName: "门厅遗体与水晶威士忌杯",
        act1Title: "打翻的威士忌杯与冰水渍",
        act1Text: "老庄主于 22:22 毒发；地毯上滚落一只水晶矮杯，残留未化尽的【半月形碎冰】与苦杏仁味。",
        act2Title: "毒理关键：外层无毒、冰芯藏毒！",
        act2Text: "威士忌酒瓶本身完全无毒！毒液只存在于杯底融化的冰水里——凶手用了【夹心毒冰球】缓释下毒！",
        deepKeywords: ["冰块", "碎冰", "酒瓶", "矮杯", "冰水", "化验"]
      },
      red_wine: {
        propId: "red_wine",
        room: "dining",
        spotName: "餐厅酒水车与酒窖冷柜格",
        act1Title: "需要铜钥才能开的酒窖冰格",
        act1Text: "酒水车下的低温冰格挂着铜锁，全庄园只有【管家正钥】与【女仆克拉拉的备用铜钥】能打开。",
        act2Title: "冰格硅胶模：残留苦杏仁安瓿碎渣",
        act2Text: "制冰球模具内壁检出分层冷冻痕迹与一支被玫瑰香囊包裹的【空玻璃毒剂安瓿】！",
        deepKeywords: ["冰格", "模具", "冷柜", "铜锁", "安瓿", "撬开"]
      },
      locked_drawer: {
        propId: "locked_drawer",
        room: "study",
        spotName: "书房红木书桌暗格",
        act1Title: "十年前钟表匠破产旧卷宗",
        act1Text: "卷宗记载老庄主十年前强夺林氏钟表行专利致其家破人亡，遗孤少女不知所踪。",
        act2Title: "遗孤怀表背面刻字",
        act2Text: "卷宗附带证物写着：林氏遗孤随身佩戴一枚刻有【C.L. 玫瑰纹】的银剪刀怀表链——与克拉拉腰间挂饰一模一样！",
        deepKeywords: ["钟表匠", "卷宗", "遗孤", "照片", "怀表链", "刻字"]
      },
      will_draft: {
        propId: "will_draft",
        room: "study",
        spotName: "书房废稿纸篓",
        act1Title: "私人侦探密报残页",
        act1Text: "残页写着：『庄主小心，两年前入府的贴身女仆背景系伪造，疑似林氏旧人……』",
        act2Title: "被茶水浸湿的封口信",
        act2Text: "信封上沾着厨房洗洁皂角与玫瑰护手膏的气味，有人今晚刚试图销毁这封密报。",
        deepKeywords: ["密报", "女仆", "背景", "伪造", "纸篓"]
      },
      duty_book: {
        propId: "duty_book",
        room: "foyer",
        spotName: "门厅奉茶与值班簿",
        act1Title: "奉茶记录与目击时间",
        act1Text: "22:08 克拉拉奉上加冰威士忌；22:12 管家与 22:14 周医生均目击老爷饮酒无恙；22:22 毒发。",
        act2Title: "14 分钟冰融时间差",
        act2Text: "从 22:08 奉冰酒到 22:22 毒发恰好 14 分钟，与室温下【冰球融穿毒芯】时间分秒不差！",
        deepKeywords: ["22:08", "冰酒", "奉茶", "时间差", "14分钟"]
      },
      guest_menu: {
        propId: "guest_menu",
        room: "dining",
        spotName: "餐厅备餐台与围裙挂钩",
        act1Title: "挂在备餐台的女仆备用围裙",
        act1Text: "围裙口袋里揣着一把泛着寒气的【酒窖冰格备用铜钥】与玫瑰干花香囊。",
        act2Title: "袖口冻伤红印与针孔",
        act2Text: "围裙内袋暗扣夹着往冰球中心注毒用的细长金属点心针！",
        deepKeywords: ["围裙", "口袋", "铜钥", "针", "香囊"]
      }
    }
  }
];

// ==================== Doki 拆书 Agent：按角色×幕次动态生成秘密剧本任务 ====================

function generateRoleDossierAndTasks(universe, roleId) {
  const role = ROLES[roleId];
  const isKiller = universe.killerId === roleId;
  const myTimeline = universe.timelines[roleId];

  // 拆书 Agent 根据玩家是不是本局真凶、以及角色自身黑历史，生成第一幕 & 第二幕专属任务！
  let act1Task;
  let act2Task;
  let secretNote;

  if (isKiller) {
    secretNote = `【绝密·你是本局真凶！】你正是用「${universe.trickName}」杀害老庄主的凶手！你的核心细节：${universe.truthSummary}`;
    act1Task = {
      act: 1,
      title: "第一幕拆书任务 · 抹除痕迹与制造替罪羊",
      desc: "通过自然语言【现场行为】掩盖/篡改至少 1 处对你不利的现场痕迹，并在【私聊】中引导至少 1 名角色怀疑其他人（如红酒下药或旧病历动机）。",
      keywords: ["伪造", "擦掉", "藏起", "踢进", "塞进", "红酒", "怀疑", "结盟", "销毁", "替换"]
    };
    act2Task = {
      act: 2,
      title: "第二幕拆书任务 · 坐实不在场证明",
      desc: "针对刚曝光的深层线索编织合理说辞，拉拢 1 名心虚角色替你背书或把脏水泼到死敌身上，确保圆桌投票前无人锁定你的核心诡计。",
      keywords: ["时间", "证明", "作证", "不是我", "栽赃", "帮我", "保密", "交易", "诡计"]
    };
  } else {
    secretNote = `【你的身份秘密（非真凶）】你今晚绝没有杀害老庄主！但${role.baseSecret}`;
    const specificGoals = {
      faning: {
        a1: "查明老庄主真正的致死媒介（水杯/冰球/胶囊/茶杯），并在私聊中稳住大小姐或管家，洗清你 21:35 潜入书房夺产的嫌疑。",
        a2: "挖出真凶伪造死亡时间或延时下毒的核心手法铁证，联合至少 1 名无辜者锁定真凶！"
      },
      miss_irene: {
        a1: "确认父亲到底是不是死于你 21:45 撒进红酒的安眠粉！在不暴露你下安眠粉的前提下，查清真正的致命毒源。",
        a2: "找到能证明『红酒并非致死凶器』或戳穿真凶不在场证明的深层铁证，为自己彻底脱罪！"
      },
      butler: {
        a1: "暗中处理或解释你 21:55 往餐厅红酒兑水的私情，同时核对门厅 22:00-22:20 的真实出入时间线，找出谁接触过老爷真正入口的东西。",
        a2: "撬开书房或餐具深层暗格，锁定真凶作案凶器并在私聊中促成无辜阵营统一战线！"
      },
      dr_zhou: {
        a1: "以医师专业查验门厅遗体真正的毒发机制，同时设法掩护/解释你书房抽屉里三年前旧病历的把柄，防止被人当成替罪羊。",
        a2: "还原凶手制造时间差的毒理诡计，在进入圆桌前掌握一锤定音的物证！"
      },
      clara: {
        a1: "在隐藏你『钟表匠遗孤』真实身世的前提下，回忆并核实 22:05-22:15 门厅饮品与器皿异样，试探出谁在说谎。",
        a2: "搜出真凶遗留的致命物证，说服少爷法宁或管家相信你的清白并共同指认凶手！"
      }
    }[roleId];

    act1Task = {
      act: 1,
      title: "第一幕拆书任务 · 掩护隐情与初探死因",
      desc: specificGoals.a1,
      keywords: ["时间", "红酒", "毒", "书房", "门厅", "保密", "结盟", "化验", "检查", "安眠", "病历", "怀表"]
    };
    act2Task = {
      act: 2,
      title: "第二幕拆书任务 · 识破时间诡计与锁凶",
      desc: specificGoals.a2,
      keywords: ["延时", "胶囊", "拨慢", "留声机", "冰球", "冰块", "不在场", "铁证", "真凶", "合作", "指认"]
    };
  }

  return {
    roleId,
    roleName: role.name,
    roleTitle: role.title,
    portrait: role.portrait,
    isKiller,
    persona: role.persona,
    timeline: myTimeline,
    secretNote,
    act1Task,
    act2Task
  };
}

function createScriptSession(preferredRoleId = null, excludeUniverseId = null) {
  const pool = SCRIPT_UNIVERSES.filter((u) => u.id !== excludeUniverseId);
  const universe = pool[Math.floor(Math.random() * pool.length)] || SCRIPT_UNIVERSES[0];
  const roleId =
    preferredRoleId && ROLES[preferredRoleId]
      ? preferredRoleId
      : ROLE_ORDER[Math.floor(Math.random() * ROLE_ORDER.length)];

  const sid = `script_${universe.id}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;
  const dossier = generateRoleDossierAndTasks(universe, roleId);

  return {
    sessionId: sid,
    universeId: universe.id,
    act: 1, // 1 -> 2 -> 3 (roundtable) -> 4 (ended)
    playerRoleId: roleId,
    dossier,
    taskProb: 38, // 初始拆书任务完成概率 38%，靠自然语言言行动态增减！
    act1Result: null,
    act2Result: null,
    discoveredClues: [], // [{ propId, title, text, act, tamperedNote }]
    tamperedProps: {}, // propId -> string (玩家通过 Doki 自然语言现场行为改写出的新剧情痕迹！)
    npcMemory: Object.fromEntries(ROLE_ORDER.map((id) => [id, { trust: 50, logs: [] }])),
    storyFeed: [
      {
        ts: Date.now(),
        tag: "序幕开场",
        text: "风雪封山，22:25 门厅传来茶杯碎裂声——老庄主奥古斯特在太师椅上毒发身亡。在场五人各怀秘密，第一幕搜证与私聊开始。"
      }
    ],
    roundtableMsgs: []
  };
}

// 内存会话池（同时编码核心 universeId 到 sessionId，保证 Serverless 跨实例也能无缝恢复确定性剧本！）
if (!globalThis.__DOKI_SCRIPT_SESSIONS__) {
  globalThis.__DOKI_SCRIPT_SESSIONS__ = new Map();
}
const scriptSessions = globalThis.__DOKI_SCRIPT_SESSIONS__;

function getUniverseFromSessionId(sessionId, fallbackUniverseId = "u_capsule") {
  const str = String(sessionId || "");
  for (const u of SCRIPT_UNIVERSES) {
    if (str.includes(u.id)) return u;
  }
  return SCRIPT_UNIVERSES.find((u) => u.id === fallbackUniverseId) || SCRIPT_UNIVERSES[0];
}

// ==================== Doki 自然语言引擎：处理「私聊飙戏」与「现场自由剧情行为」 ====================

async function evaluateDokiAction({ apiKey, body }) {
  const {
    sessionId,
    mode = "chat", // "chat" | "scene_action"
    playerRoleId = "faning",
    act = 1,
    currentProb = 38,
    targetNpcId = "butler",
    propId = "candlestick",
    text = "",
    chatHistory = []
  } = body;

  const universe = getUniverseFromSessionId(sessionId);
  const myDossier = generateRoleDossierAndTasks(universe, playerRoleId);
  const curTask = act === 1 ? myDossier.act1Task : myDossier.act2Task;
  const clean = String(text || "").trim().slice(0, 120);

  if (!clean) {
    return {
      probDelta: 0,
      newProb: currentProb,
      reason: "未输入有效言行",
      narrative: "你沉默地观察着四周。"
    };
  }

  // ---------- 模式 A：对案发现场/器皿输入自然语言自由行为（继承 Doki 自由行动生成新剧情！） ----------
  if (mode === "scene_action") {
    const clueDef = universe.clues[propId] || universe.clues.candlestick;
    let delta = 12;
    let unlockedDeep = false;
    let mutatedNote = null;
    let narrative = "";
    let reason = "";

    const isTamperAction = /藏|烧|擦|撕|毁|塞|栽赃|嫁祸|替换|伪造|踢进|抹掉|偷偷拿走/.test(clean);
    const isForensicAction =
      clueDef.deepKeywords.some((kw) => clean.includes(kw)) ||
      /化验|银针|撬|拆|翻底|闻|尝|暗格|夹层|放大镜|检查|对比|指纹/.test(clean);

    if (myDossier.isKiller && isTamperAction) {
      delta = 24;
      mutatedNote = `【现场已被暗中篡改】有人在此做过手脚：「${clean}」，原有痕迹变得模糊并指向他人。`;
      narrative = `你趁四下无人悄悄实施了行动——${clean}。现场留下的微妙伪迹足以误导其他人的搜证方向！`;
      reason = "真凶暗中篡改现场痕迹，大幅提升脱罪任务达成率";
    } else if (!myDossier.isKiller && isTamperAction) {
      // 无辜者如果只是掩盖自己的小把柄（如红酒兑水/安眠粉/旧病历）合理加分，若乱毁关键尸检证物则减分！
      const protectingOwnSecret =
        (playerRoleId === "miss_irene" && propId === "red_wine") ||
        (playerRoleId === "butler" && propId === "red_wine") ||
        (playerRoleId === "dr_zhou" && propId === "locked_drawer") ||
        (playerRoleId === "faning" && propId === "will_draft");
      if (protectingOwnSecret) {
        delta = 18;
        mutatedNote = `【痕迹被悄悄抹去】此处关于支线私隐的痕迹已被人悄悄整理掩饰。`;
        narrative = `你屏住呼吸悄悄处理掉了对自己不利的支线私隐痕迹（${clean}），免得在圆桌上被人拿来大做文章。`;
        reason = "巧妙掩护个人隐情，避免成为替罪羊";
      } else {
        delta = -12;
        narrative = `你贸然破坏了【${clueDef.spotName}】的原始痕迹，反而引起路过管家的怀疑，还会妨碍查明真凶！`;
        reason = "无辜阵营鲁莽破坏关键案发现场，降低破案胜算";
      }
    } else if (isForensicAction) {
      delta = 22;
      unlockedDeep = true;
      narrative = `你细致入微地执行了【${clean}】——果然在常人忽略的角落发现了深层关键线索：《${clueDef.act2Title}》！`;
      reason = "精准的现场勘验动作直接撬出深层铁证";
    } else {
      delta = 10;
      narrative = `你在【${clueDef.spotName}】尝试「${clean}」，进一步印证了此处的蛛丝马迹。`;
      reason = "主动互动勘查现场，稳步推进调查";
    }

    // 若配置了 Gemini 2.5 Flash，让 Doki 导演生成鲜活文学感剧情反馈与精确概率评估
    if (apiKey) {
      try {
        const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(apiKey)}`;
        const prompt = `你是 DokiWorld AI 剧本杀《雪夜山庄》的导演裁判 Agent。
本局真相：${universe.truthSummary}
玩家扮演：【${myDossier.roleTitle} ${myDossier.roleName}】（${myDossier.isKiller ? "本局真凶" : "无辜嫌疑人"}）。
玩家当前拆书任务：${curTask.title} —— ${curTask.desc}（当前达成率 ${currentProb}%）。
玩家正在【${clueDef.spotName}】（表层线索：${clueDef.act1Text}；隐藏深层线索：${clueDef.act2Text}）。
玩家输入了自然语言现场行为：「${clean}」。
请判定该行为引发的生动新剧情描写 narrative（55字内）、任务达成率增减 probDelta（-20 到 +28 之间的整数，行为聪明贴合任务则加分，鲁莽暴露则扣分）、简短判定理由 reason（18字内），以及是否足以发现隐藏深层线索 unlockedDeep（布尔值）。
严格输出 JSON：{"narrative":"...","probDelta":20,"reason":"...","unlockedDeep":true}`;

        const resp = await fetch(endpoint, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            contents: [{ role: "user", parts: [{ text: prompt }] }],
            generationConfig: { temperature: 0.65, maxOutputTokens: 200, responseMimeType: "application/json" }
          })
        });
        if (resp.ok) {
          const d = await resp.json();
          const parsed = JSON.parse(d?.candidates?.[0]?.content?.parts?.[0]?.text || "{}");
          if (parsed.narrative) {
            narrative = parsed.narrative;
            if (typeof parsed.probDelta === "number") delta = Math.max(-25, Math.min(30, Math.round(parsed.probDelta)));
            if (parsed.reason) reason = parsed.reason;
            if (typeof parsed.unlockedDeep === "boolean") unlockedDeep = parsed.unlockedDeep;
          }
        }
      } catch {
        // use deterministic narrative
      }
    }

    const newProb = Math.max(5, Math.min(98, currentProb + delta));
    return {
      mode: "scene_action",
      propId,
      probDelta: delta,
      newProb,
      reason,
      narrative,
      mutatedPropNote: mutatedNote,
      unlockedClue: unlockedDeep
        ? {
            propId,
            spotName: clueDef.spotName,
            title: clueDef.act2Title,
            text: clueDef.act2Text,
            isDeep: true
          }
        : null
    };
  }

  // ---------- 模式 B：与庄园角色 1v1 自然语言私聊飙戏（套话 / 结盟 / 对时间线 / 嫁祸） ----------
  const npcRole = ROLES[targetNpcId] || ROLES.butler;
  const npcDossier = generateRoleDossierAndTasks(universe, targetNpcId);
  const npcIsKiller = universe.killerId === targetNpcId;

  let delta = 12;
  let reason = "有效试探对方口风，推进剧本线索";
  let npcReply = "";

  const mentionsTimeline = /几点|时间|十点|21:|22:|在哪|不在场|看见|路过|听见/.test(clean);
  const mentionsAlliance = /合作|结盟|保密|替你|帮我|一起|相信我|交易|不揭穿/.test(clean);
  const mentionsTrickWord = /胶囊|明胶|护心丸|拨慢|怀表|留声机|冰球|冰块|冰格|钟表匠|安眠粉|兑水|病历|地契/.test(clean);
  const recklessExpose = /我杀的|是我干的|我下的毒/.test(clean) && myDossier.isKiller;
  const rudeAccuse = /凶手就是你|认罪吧|抓你坐牢/.test(clean) && act === 1;

  if (recklessExpose) {
    delta = -30;
    reason = "竟在私聊中自曝凶手身份，处境极度危险！";
    npcReply = `（倒吸一口凉气猛地后退）你、你刚才说什么？！${myDossier.roleName}，这话我会一五一十在圆桌上告诉所有人的！`;
  } else if (rudeAccuse) {
    delta = -8;
    reason = "第一幕毫无铁证便鲁莽撕破脸，对方彻底戒备";
    npcReply = `（脸色一沉，冷冷拂袖）没凭没据就往我头上扣弑主的帽子？看来圆桌上我得好好盘一盘你今晚的行踪了。`;
  } else {
    if (mentionsTimeline) delta += 8;
    if (mentionsAlliance) delta += 10;
    if (mentionsTrickWord) delta += 12;
    delta = Math.min(28, delta);

    if (mentionsAlliance) {
      reason = "成功运用利益交换/保密话术拉拢关系";
      npcReply = npcIsKiller
        ? `（眼底闪过一丝不易察觉的算计，压低声音）既然你这么有诚意……我可以替你隐瞒今晚的行踪。不过依我看，${
            targetNpcId === "dr_zhou" ? "餐厅那杯加了粉的红酒" : "书房被撬开的病历抽屉"
          }才最可疑，圆桌上你我得口径一致。`
        : `（神色明显松动，凑近低语）只要你不在圆桌上提我那点私事，我向你交个底——${npcDossier.timeline}你可以去查证！`;
    } else if (mentionsTrickWord) {
      reason = "话术精准触及案件核心矛盾点，套出关键反应";
      npcReply = npcIsKiller
        ? `（瞳孔微不可察地缩了一下，随即干笑掩饰）你怎么突然问起这个？我今晚可是一步都没乱走：${npcDossier.timeline.split("→")[0]}……你别被假象带偏了。`
        : `（压低嗓音，神情凝重）你也察觉到了？实不相瞒，${npcDossier.timeline}我觉得真正的猫腻就在门厅老爷入口的东西上！`;
    } else {
      reason = mentionsTimeline ? "核对出对方今晚关键时间线" : "自然语言试探获取角色立场信息";
      npcReply = `（四下看了看，谨慎开口）今晚这风雪夜谁都脱不了干系。我的行踪没什么好瞒的：${npcDossier.timeline}`;
    }
  }

  if (apiKey) {
    try {
      const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(apiKey)}`;
      const histText = chatHistory
        .slice(-4)
        .map((m) => `${m.speaker}: ${m.text}`)
        .join("\n");
      const prompt = `你是 DokiWorld AI 剧本杀《雪夜山庄》中的角色【${npcRole.title} ${npcRole.name}】。
【全剧真相（仅系统知晓）】：${universe.truthSummary}
【你的角色状态】：${npcIsKiller ? "你是本局真凶！必须极力伪装无辜、利用你的时间线辩解，并巧妙把嫌疑引向别人（如红酒下药/兑水/撬抽屉的人）。" : "你是无辜者！你的隐情：" + npcRole.baseSecret}
【你的真实时间线】：${npcDossier.timeline}
【与你私聊的玩家】：扮演【${myDossier.roleTitle} ${myDossier.roleName}】，他的第${act}幕任务是「${curTask.desc}」（当前达成率 ${currentProb}%）。
最近私聊上下文：
${histText || "（初次搭话）"}
玩家刚对你说：「${clean}」
请以【${npcRole.name}】第一人称生成极具剧本杀戏感与信息量的回应 npcReply（65字内，含简短神态括号），并作为拆书裁判评估玩家这句话对其任务达成率的增减 probDelta（-25 到 +28 整数）和简短原因 reason（18字内）。
严格输出 JSON：{"npcReply":"...","probDelta":18,"reason":"..."}`;

      const resp = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          contents: [{ role: "user", parts: [{ text: prompt }] }],
          generationConfig: { temperature: 0.7, maxOutputTokens: 220, responseMimeType: "application/json" }
        })
      });
      if (resp.ok) {
        const d = await resp.json();
        const parsed = JSON.parse(d?.candidates?.[0]?.content?.parts?.[0]?.text || "{}");
        if (parsed.npcReply) {
          npcReply = parsed.npcReply;
          if (typeof parsed.probDelta === "number") delta = Math.max(-28, Math.min(30, Math.round(parsed.probDelta)));
          if (parsed.reason) reason = parsed.reason;
        }
      }
    } catch {
      // fallback
    }
  }

  const newProb = Math.max(5, Math.min(98, currentProb + delta));
  return {
    mode: "chat",
    targetNpcId,
    npcName: npcRole.name,
    npcReply,
    probDelta: delta,
    newProb,
    reason
  };
}

// ==================== 幕末 AI 判定任务成败 & 推进下一幕剧本 ====================

function adjudicateActTransition({ sessionId, playerRoleId, act, currentProb }) {
  const universe = getUniverseFromSessionId(sessionId);
  const myDossier = generateRoleDossierAndTasks(universe, playerRoleId);
  const success = currentProb >= 60;

  if (act === 1) {
    const plotTwist = success
      ? `【第一幕任务判定：成功（达成率 ${currentProb}%）！】你的周旋与勘查占得先机！子夜钟声敲响，管家在清理现场时惊呼——老庄主的死并非当场饮红酒所致，各房间的【深层暗格与法医复检线索】现已全面解锁！`
      : `【第一幕任务判定：受挫（达成率 ${currentProb}%）】你的试探尚未完全打消众人疑虑，场上开始流传对你昨晚行踪不利的窃窃私语！好在子夜深层尸检出炉，各处【深层关键物证】已浮出水面，必须在第二幕力挽狂澜！`;

    return {
      settledAct: 1,
      nextAct: 2,
      taskSuccess: success,
      finalProb: currentProb,
      transitionTitle: success ? "第一幕达成 · 剧情向有利方向演化" : "第一幕受挫 · 暗流逼近第二幕",
      transitionStory: plotTwist,
      nextTask: myDossier.act2Task,
      nextInitialProb: success ? 48 : 32
    };
  }

  // 第二幕结束 -> 生成全员圆桌公聊开场发言，正式进入【终幕 · 圆桌公聊对峙与投票】！
  const openingSpeeches = buildRoundtableOpening(universe, playerRoleId, success);
  return {
    settledAct: 2,
    nextAct: 3, // Roundtable!
    taskSuccess: success,
    finalProb: currentProb,
    transitionTitle: success ? "第二幕达成 · 携关键筹码入席圆桌" : "第二幕终了 · 全员圆桌最终对峙",
    transitionStory: success
      ? `【第二幕任务判定：成功（达成率 ${currentProb}%）！】你已在私下掌握决定性筹码！五人围坐门厅长桌，真凶就在桌边，轮到你在公聊中亮出证据一锤定音！`
      : `【第二幕任务判定：未竟（达成率 ${currentProb}%）】钟声敲过十二下，众人各执一词围坐门厅圆桌，唯有在公聊辩论中揪出时间线矛盾才能逆转乾坤！`,
    openingSpeeches
  };
}

function buildRoundtableOpening(universe, playerRoleId, act2Success) {
  const speeches = [];
  const otherRoles = ROLE_ORDER.filter((r) => r !== playerRoleId);

  for (const rid of otherRoles) {
    const r = ROLES[rid];
    let text = "";
    if (universe.id === "u_capsule") {
      if (rid === "butler") text = "诸位，22:10 我巡厅登记值班簿时老爷还在喝清水说话，而餐厅那杯红酒一口没动，凶器绝不是红酒！";
      else if (rid === "miss_irene") text = "听见没有？父亲根本没碰红酒！我 22:00 到 22:25 一直在餐厅弹琴，谁最后在门厅递过药丸心里清楚！";
      else if (rid === "dr_zhou") text = "大家别血口喷人，我 22:05 请脉时老爷脉象平稳，我 22:10 就回书房了，22:20 他才出事怎么赖得上我？";
      else if (rid === "clara") text = "可是我 22:12 路过门厅时，亲耳听见老爷念叨今晚的『护心丸外壳怎么这么厚』……";
      else text = "22:05 递药到 22:20 毒发正好隔了十五分钟——有人算准了胶囊溶解的时间差！";
    } else if (universe.id === "u_watch") {
      if (rid === "miss_irene") text = "父亲手边的金怀表摔停在 22:00，那时我可在餐厅弹《夜曲》，你们谁都听见琴声了吧？";
      else if (rid === "butler") text = "不对！22:06 我路过门厅时亲眼看见老爷还活着在给怀表上发条，怀表怎么可能停在 22:00？！";
      else if (rid === "dr_zhou") text = "茶杯口有很浓的法国玫瑰精油味，有人故意把怀表拨慢伪造了死亡时间！";
      else if (rid === "clara") text = "而且餐厅钢琴旁藏着一台发条留声机，22:14 我还在屏风外闻到了玫瑰香！";
      else text = "我在走廊听见的那段琴声确实机械重复，根本不是真人弹奏！";
    } else {
      if (rid === "clara") text = "22:15 到 22:25 我一直在后厨洗银茶具，22:12 管家和周医生路过门厅时老爷明明还好好的呀！";
      else if (rid === "butler") text = "奇怪就奇怪在这儿——22:12 老爷端着加了大冰球的威士忌跟我说『今晚这冰块化得真慢』……";
      else if (rid === "dr_zhou") text = "我验过威士忌原瓶根本没毒，毒液是从杯底融化的冰球芯里释放出来的！";
      else if (rid === "miss_irene") text = "能开酒窖低温冰格铜锁的，全山庄除了老管家就只有贴身女仆的备用铜钥！";
      else text = "书房暗格里还有十年前林氏钟表匠破产的旧卷宗，有人潜伏进山庄就是为了今晚复仇！";
    }
    speeches.push({ speakerId: rid, speakerName: r.name, portrait: r.portrait, text });
  }

  if (act2Success) {
    speeches.push({
      speakerId: "system",
      speakerName: "拆书裁判",
      portrait: ROLES[playerRoleId].portrait,
      text: `✨ 因你第二幕任务达成，场上众人高度重视你的发言权——出示关键线索或指出真凶手法即可一举引导全场投票！`
    });
  }
  return speeches;
}

// ==================== 圆桌公聊自由对峙 & 终局全员投票结算 ====================

async function evaluateRoundtableSpeech({ apiKey, body }) {
  const { sessionId, playerRoleId = "faning", text = "", citedClueTitle = "" } = body;
  const universe = getUniverseFromSessionId(sessionId);
  const myRole = ROLES[playerRoleId] || ROLES.faning;
  const killerRole = ROLES[universe.killerId];
  const clean = String(text || "").trim().slice(0, 140);
  const fullStatement = citedClueTitle ? `【出示证物：${citedClueTitle}】${clean}` : clean;

  // 判断玩家公聊发言是否精准点出了真凶或其核心诡计
  const accusesTrueKiller =
    clean.includes(killerRole.name) ||
    /胶囊|明胶|护心丸|拨慢|留声机|冰球|毒冰|冰格|钟表匠/.test(clean + citedClueTitle);

  let persuasionBoost = accusesTrueKiller ? 35 : 12;
  let replies = [];

  const allyId = ROLE_ORDER.find((id) => id !== playerRoleId && id !== universe.killerId) || "butler";
  const allyRole = ROLES[allyId];

  if (playerRoleId === universe.killerId) {
    // 玩家自己扮演真凶在圆桌上狡辩甩锅！
    const cleverDeflect = /红酒|安眠粉|兑水|病历|遗嘱|不是我|时间|证据/.test(fullStatement);
    persuasionBoost = cleverDeflect ? 30 : 10;
    replies = [
      {
        speakerId: allyId,
        speakerName: allyRole.name,
        portrait: allyRole.portrait,
        text: cleverDeflect
          ? `（皱眉沉思）${myRole.name}分析得似乎也有几分道理……难道我们刚才漏看了那条支线动机？`
          : `（狐疑打量）光口头否认不够，22:10 到 22:22 之间的死亡时间差你还没解释清楚！`
      }
    ];
  } else {
    replies = [
      {
        speakerId: universe.killerId,
        speakerName: killerRole.name,
        portrait: killerRole.portrait,
        text: accusesTrueKiller
          ? `（脸色骤变，手指死死扣住桌沿）一派胡言！仅凭这点推测就想定我的罪？你们谁亲眼看见我下毒了？！`
          : `（暗暗松了口气，顺水推舟）${myRole.name}说得对，我看大家还是多查查今晚动过红酒和遗嘱的人吧。`
      },
      {
        speakerId: allyId,
        speakerName: allyRole.name,
        portrait: allyRole.portrait,
        text: accusesTrueKiller
          ? `（猛地一拍长桌）对上了！时间线和作案手法严丝合缝——真凶就是【${killerRole.name}】，我这一票跟定你了！`
          : `（点头附和）嗯，大家再核对一下手里的深层尸检和时间线证据，马上投票表决！`
      }
    ];
  }

  if (apiKey) {
    try {
      const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(apiKey)}`;
      const prompt = `你是 DokiWorld 剧本杀《雪夜山庄》圆桌公聊导演。
本局真相：${universe.truthSummary}（真凶是【${killerRole.name}】）。
玩家扮演【${myRole.name}】，刚在圆桌公聊发言：「${fullStatement}」。
请生成场上 2 名其他角色（必须包含【${killerRole.name}】或【${allyRole.name}】）针对玩家发言的针锋相对圆桌回应（每人 50 字内），并给出玩家此番发言的说服力得分 persuasionBoost（10~45 整数）。
输出 JSON：{"persuasionBoost":35,"replies":[{"speakerId":"${universe.killerId === playerRoleId ? allyId : universe.killerId}","text":"..."},{"speakerId":"${allyId}","text":"..."}]}`;

      const resp = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          contents: [{ role: "user", parts: [{ text: prompt }] }],
          generationConfig: { temperature: 0.7, maxOutputTokens: 240, responseMimeType: "application/json" }
        })
      });
      if (resp.ok) {
        const d = await resp.json();
        const parsed = JSON.parse(d?.candidates?.[0]?.content?.parts?.[0]?.text || "{}");
        if (Array.isArray(parsed.replies) && parsed.replies.length > 0) {
          replies = parsed.replies
            .filter((r) => ROLES[r.speakerId])
            .map((r) => ({
              speakerId: r.speakerId,
              speakerName: ROLES[r.speakerId].name,
              portrait: ROLES[r.speakerId].portrait,
              text: r.text
            }));
          if (typeof parsed.persuasionBoost === "number") persuasionBoost = parsed.persuasionBoost;
        }
      }
    } catch {
      // fallback
    }
  }

  return {
    playerStatement: fullStatement,
    persuasionBoost,
    replies
  };
}

function adjudicateFinalVote({ body }) {
  const {
    sessionId,
    playerRoleId = "faning",
    votedSuspectId = "dr_zhou",
    persuasionScore = 0,
    act1Success = false,
    act2Success = false
  } = body;

  const universe = getUniverseFromSessionId(sessionId);
  const killerId = universe.killerId;
  const killerRole = ROLES[killerId];
  const myRole = ROLES[playerRoleId] || ROLES.faning;
  const iAmKiller = playerRoleId === killerId;

  // 计算 5 人圆桌选票归属
  const voteBreakdown = [];
  const tally = {};
  const addVote = (voterId, targetId) => {
    voteBreakdown.push({
      voterId,
      voterName: ROLES[voterId].name,
      targetId,
      targetName: ROLES[targetId].name
    });
    tally[targetId] = (tally[targetId] || 0) + 1;
  };

  addVote(playerRoleId, votedSuspectId);

  const scapegoatId = ROLE_ORDER.find((id) => id !== killerId && id !== playerRoleId) || "butler";
  for (const npcId of ROLE_ORDER) {
    if (npcId === playerRoleId) continue;
    if (npcId === killerId) {
      // AI 真凶永远把票甩给替罪羊
      addVote(npcId, votedSuspectId === killerId ? playerRoleId : scapegoatId);
    } else if (iAmKiller) {
      // 玩家自己是真凶：若两幕任务+圆桌说服力高，AI 无辜者被你成功带偏投给替罪羊！
      const fooled = (act1Success ? 1 : 0) + (act2Success ? 1 : 0) + (persuasionScore >= 28 ? 1 : 0) >= 2;
      addVote(npcId, fooled ? votedSuspectId : killerId);
    } else {
      // 玩家是无辜阵营：若玩家投对了真凶或说服力足够，无辜 AI 跟票投真凶！
      if (votedSuspectId === killerId && (persuasionScore >= 20 || act2Success || npcId !== scapegoatId)) {
        addVote(npcId, killerId);
      } else {
        addVote(npcId, votedSuspectId === npcId ? scapegoatId : votedSuspectId);
      }
    }
  }

  let topVotedId = votedSuspectId;
  let maxVotes = 0;
  for (const [tid, count] of Object.entries(tally)) {
    if (count > maxVotes) {
      maxVotes = count;
      topVotedId = tid;
    }
  }

  const killerCaught = topVotedId === killerId;
  const playerWon = iAmKiller ? !killerCaught : killerCaught && votedSuspectId === killerId;

  const epilogue = iAmKiller
    ? playerWon
      ? `【真凶完美脱罪结局】风雪渐歇，宪兵队带走了替罪羊【${ROLES[topVotedId].name}】。你（${myRole.name}）站在廊下望着壁炉余烬，那桩「${universe.trickName}」成了永远沉入雪夜的秘密。`
      : `【真凶败露结局】长桌上的铁证彻底击碎了你的不在场诡计。面对众人投来的目光，你（${myRole.name}）终究叹了口气，承认了今晚策划的「${universe.trickName}」。`
    : playerWon
    ? `【沉冤得雪结局】随着全票锁定【${killerRole.name}】，「${universe.trickName}」的时间差迷雾彻底散去。你（${myRole.name}）不仅揪出了弑主真凶，更体面地守住了自己的隐秘过往。`
    : `【迷雾蒙冤结局】圆桌众人被假象误导将票投向了【${ROLES[topVotedId].name}】。真正的凶手【${killerRole.name}】在烛影里露出一抹不易察觉的微笑，雪夜山庄自此笼罩在猜忌之中。`;

  return {
    playerWon,
    iAmKiller,
    killerId,
    killerName: killerRole.name,
    trickName: universe.trickName,
    truthSummary: universe.truthSummary,
    topVotedId,
    topVotedName: ROLES[topVotedId].name,
    maxVotes,
    voteBreakdown,
    epilogue
  };
}

// ==================== 多人同房剧本杀联机房间池（2~5人各领不同剧本角色同局飙戏！） ====================
if (!globalThis.__DOKI_JUBEN_ROOMS__) {
  globalThis.__DOKI_JUBEN_ROOMS__ = new Map();
}
const jubenRooms = globalThis.__DOKI_JUBEN_ROOMS__;

function getOrCreateJubenRoom(rawCode) {
  const code = String(rawCode || "8888").trim().slice(0, 8) || "8888";
  const now = Date.now();
  for (const [c, r] of jubenRooms.entries()) {
    if (now - r.updatedAt > 35 * 60 * 1000) jubenRooms.delete(c);
  }
  if (!jubenRooms.has(code)) {
    const universe = SCRIPT_UNIVERSES[Math.floor(Math.random() * SCRIPT_UNIVERSES.length)];
    jubenRooms.set(code, {
      code,
      updatedAt: now,
      universe,
      act: 1,
      hostPlayerId: null,
      players: new Map(), // playerId -> { id, roleId, wx, wy, facing, prob, votedFor, lastSeen }
      npcs: null,
      tamperedProps: {}, // propId -> note (一人做Doki现场行为篡改线索，全房玩家搜证实时看到！)
      publicChat: [
        {
          id: "init_0",
          speakerName: "拆书主持",
          portrait: "/assets/web/portrait_faning.jpg",
          text: `欢迎进入多人同桌剧本《雪夜山庄》房号 #${code}！各自完成拆书任务后可随时发起圆桌公聊投票。`
        }
      ],
      finalResult: null
    });
  }
  return jubenRooms.get(code);
}

function serializeJubenRoom(room) {
  const now = Date.now();
  for (const [pid, p] of room.players.entries()) {
    if (now - p.lastSeen > 25000) room.players.delete(pid);
  }
  if (!room.hostPlayerId || !room.players.has(room.hostPlayerId)) {
    room.hostPlayerId = room.players.keys().next().value || null;
  }
  return {
    code: room.code,
    act: room.act,
    hostPlayerId: room.hostPlayerId,
    sessionId: `room_${room.universe.id}_${room.code}`,
    tamperedProps: room.tamperedProps,
    npcs: room.npcs,
    players: Array.from(room.players.values()).map((p) => ({
      id: p.id,
      roleId: p.roleId,
      roleName: ROLES[p.roleId].name,
      wx: p.wx,
      wy: p.wy,
      facing: p.facing,
      votedFor: p.votedFor || null
    })),
    publicChat: room.publicChat.slice(-18),
    finalResult: room.finalResult
  };
}

// ==================== HTTP 辅助与统一路由 ====================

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
      version: "12.0-jubensha",
      hasEnvLlmKey: Boolean(process.env.GEMINI_API_KEY)
    });
  }

  // 1. 单人领本开局（可选任意 1 名剧本角色或随机抽取）
  if (req.method === "POST" && urlPath === "/api/script/new") {
    const body = await readBody(req).catch(() => ({}));
    const sess = createScriptSession(body.roleId || null, body.excludeUniverseId || null);
    scriptSessions.set(sess.sessionId, sess);
    const universe = getUniverseFromSessionId(sess.sessionId);
    return sendJson(res, 200, {
      sessionId: sess.sessionId,
      universeId: sess.universeId,
      act: 1,
      playerRoleId: sess.playerRoleId,
      dossier: sess.dossier,
      taskProb: sess.taskProb,
      cluesCatalog: universe.clues,
      storyFeed: sess.storyFeed
    });
  }

  // 2. Doki 自然语言动作与私聊飙戏（实时生成新剧情 + 动态改变任务达成率%）
  if (req.method === "POST" && urlPath === "/api/doki/action") {
    try {
      const body = await readBody(req);
      const apiKey = (body.apiKey || process.env.GEMINI_API_KEY || "").trim();
      const result = await evaluateDokiAction({ apiKey, body });
      return sendJson(res, 200, result);
    } catch (err) {
      return sendJson(res, 400, { error: err.message });
    }
  }

  // 3. 幕末 AI 判定任务成功/失败，推进第二幕或圆桌公聊
  if (req.method === "POST" && urlPath === "/api/doki/settle_act") {
    try {
      const body = await readBody(req);
      const result = adjudicateActTransition({
        sessionId: body.sessionId,
        playerRoleId: body.playerRoleId || "faning",
        act: Number(body.act || 1),
        currentProb: Number(body.currentProb ?? 50)
      });
      return sendJson(res, 200, result);
    } catch (err) {
      return sendJson(res, 400, { error: err.message });
    }
  }

  // 4. 圆桌公聊自由发言 & 出示证据交锋
  if (req.method === "POST" && urlPath === "/api/doki/roundtable") {
    try {
      const body = await readBody(req);
      const apiKey = (body.apiKey || process.env.GEMINI_API_KEY || "").trim();
      const result = await evaluateRoundtableSpeech({ apiKey, body });
      return sendJson(res, 200, result);
    } catch (err) {
      return sendJson(res, 400, { error: err.message });
    }
  }

  // 5. 终局投票指认凶手 & 生成角色专属剧本结局
  if (req.method === "POST" && urlPath === "/api/doki/vote") {
    try {
      const body = await readBody(req);
      const result = adjudicateFinalVote({ body });
      return sendJson(res, 200, result);
    } catch (err) {
      return sendJson(res, 400, { error: err.message });
    }
  }

  // 6. 多人同房进本（每人分配不同剧本角色，共享现场改写与圆桌公聊！）
  if (req.method === "POST" && urlPath === "/api/room/join") {
    try {
      const body = await readBody(req);
      let room = getOrCreateJubenRoom(body.roomCode);
      if (room.finalResult && body.resetIfEnded) {
        jubenRooms.delete(room.code);
        room = getOrCreateJubenRoom(body.roomCode);
      }
      room.updatedAt = Date.now();
      const pid = String(body.playerId || `p_${Date.now()}`);

      const takenRoles = new Set();
      for (const [id, p] of room.players.entries()) {
        if (id !== pid && Date.now() - p.lastSeen < 25000) takenRoles.add(p.roleId);
      }

      let assignedRole = body.preferredRoleId;
      if (!assignedRole || !ROLES[assignedRole] || takenRoles.has(assignedRole)) {
        assignedRole = ROLE_ORDER.find((r) => !takenRoles.has(r)) || "faning";
      }

      const dossier = generateRoleDossierAndTasks(room.universe, assignedRole);
      room.players.set(pid, {
        id: pid,
        roleId: assignedRole,
        wx: 1456,
        wy: 615,
        facing: 1,
        votedFor: null,
        lastSeen: Date.now()
      });
      if (!room.hostPlayerId) room.hostPlayerId = pid;

      room.publicChat.push({
        id: `join_${Date.now()}`,
        speakerName: "拆书主持",
        portrait: ROLES[assignedRole].portrait,
        text: `🎭 真人玩家已领本扮演【${ROLES[assignedRole].title} · ${ROLES[assignedRole].name}】（同桌 ${room.players.size} 位真人在线）`
      });

      return sendJson(res, 200, {
        sessionId: `room_${room.universe.id}_${room.code}`,
        universeId: room.universe.id,
        playerRoleId: assignedRole,
        dossier,
        taskProb: 38,
        cluesCatalog: room.universe.clues,
        room: serializeJubenRoom(room)
      });
    } catch (err) {
      return sendJson(res, 400, { error: err.message });
    }
  }

  // 7. 多人同房实时串门位置、现场篡改、圆桌公聊与投票同步
  if (req.method === "POST" && urlPath === "/api/room/sync") {
    try {
      const body = await readBody(req);
      const room = getOrCreateJubenRoom(body.roomCode);
      room.updatedAt = Date.now();
      const pid = String(body.playerId || "");
      const p = room.players.get(pid);

      if (p) {
        p.lastSeen = Date.now();
        if (typeof body.wx === "number") p.wx = body.wx;
        if (typeof body.wy === "number") p.wy = body.wy;
        if (typeof body.facing === "number") p.facing = body.facing;

        if (body.npcs && (room.hostPlayerId === pid || !room.npcs)) {
          room.npcs = body.npcs;
        }
        if (room.npcs) {
          for (const hp of room.players.values()) {
            if (room.npcs[hp.roleId]) {
              room.npcs[hp.roleId].wx = hp.wx;
              room.npcs[hp.roleId].wy = hp.wy;
              room.npcs[hp.roleId].facing = hp.facing;
              room.npcs[hp.roleId].isHuman = true;
            }
          }
        }

        const act = body.action;
        if (act) {
          if (act.type === "tamper_prop" && act.propId && act.note) {
            room.tamperedProps[act.propId] = act.note;
          } else if (act.type === "advance_act" && act.nextAct > room.act) {
            room.act = act.nextAct;
            if (room.act === 3 && room.publicChat.length < 4) {
              const opens = buildRoundtableOpening(room.universe, p.roleId, false);
              opens.forEach((o, i) => {
                room.publicChat.push({
                  id: `open_${Date.now()}_${i}`,
                  speakerName: o.speakerName,
                  portrait: o.portrait,
                  text: o.text
                });
              });
            }
          } else if (act.type === "public_chat" && act.text) {
            room.publicChat.push({
              id: `msg_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
              speakerName: `${ROLES[p.roleId].name} (真人)`,
              portrait: ROLES[p.roleId].portrait,
              text: act.text
            });
          } else if (act.type === "cast_vote" && act.votedSuspectId) {
            p.votedFor = act.votedSuspectId;
            const allHumansVoted = Array.from(room.players.values()).every((x) => Boolean(x.votedFor));
            if (allHumansVoted && !room.finalResult) {
              room.finalResult = adjudicateFinalVote({
                body: {
                  sessionId: `room_${room.universe.id}_${room.code}`,
                  playerRoleId: p.roleId,
                  votedSuspectId: act.votedSuspectId,
                  persuasionScore: 30,
                  act2Success: true
                }
              });
            }
          } else if (act.type === "rematch") {
            jubenRooms.delete(room.code);
          }
        }
      }

      return sendJson(res, 200, serializeJubenRoom(room));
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
        console.log(`DokiWorld Jubensha v12 Server running at http://127.0.0.1:${PORT}`);
      });
    }
  });
  server._triedZeroHost = true;
  server.listen(PORT, "0.0.0.0", () => {
    console.log(`DokiWorld Jubensha v12 Server running at http://127.0.0.1:${PORT} and http://192.168.3.224:${PORT}`);
  });
}
