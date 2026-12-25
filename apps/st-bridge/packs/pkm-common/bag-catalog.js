/**
 * PKM Bag / Shop catalog.
 * Shared by dashboard and bridge runtime. Generated item data plus curated shops.
 */
(function () {
  'use strict';
  const ROOT = typeof window !== 'undefined' ? window : globalThis;
  const ITEMS = {
  "focussash": {
    "id": "focussash",
    "name": "Focus Sash",
    "cn": "气势披带",
    "category": "held",
    "icon": "focussash",
    "price": 2200,
    "bpPrice": null,
    "bpOnly": false,
    "desc": "当持有者HP满时，受到致命伤害会保留1点HP（一次性）"
  },
  "choiceband": {
    "id": "choiceband",
    "name": "Choice Band",
    "cn": "讲究头带",
    "category": "held",
    "icon": "choiceband",
    "price": 2800,
    "bpPrice": null,
    "bpOnly": false,
    "desc": "物攻x1.5，但只能使用第一个选择的招式"
  },
  "choicescarf": {
    "id": "choicescarf",
    "name": "Choice Scarf",
    "cn": "讲究围巾",
    "category": "held",
    "icon": "choicescarf",
    "price": 2800,
    "bpPrice": null,
    "bpOnly": false,
    "desc": "速度x1.5，但只能使用第一个选择的招式"
  },
  "choicespecs": {
    "id": "choicespecs",
    "name": "Choice Specs",
    "cn": "讲究眼镜",
    "category": "held",
    "icon": "choicespecs",
    "price": 2800,
    "bpPrice": null,
    "bpOnly": false,
    "desc": "特攻x1.5，但只能使用第一个选择的招式"
  },
  "lifeorb": {
    "id": "lifeorb",
    "name": "Life Orb",
    "cn": "生命宝珠",
    "category": "held",
    "icon": "lifeorb",
    "price": 3000,
    "bpPrice": null,
    "bpOnly": false,
    "desc": "攻击伤害x1.3，但每次攻击损失10%最大HP"
  },
  "eeviumz": {
    "id": "eeviumz",
    "name": "Eevium Z",
    "cn": "伊布Z",
    "category": "held",
    "icon": "eeviumz",
    "price": 4000,
    "bpPrice": null,
    "bpOnly": false,
    "desc": "伊布專屬 Z 結晶，可將「珍藏」(Last Resort) 昇華為「九彩昇華齊聚頂」(Extreme Evoboost)。"
  },
  "bondscarf": {
    "id": "bondscarf",
    "name": "Bond Scarf",
    "cn": "羈絆圍巾",
    "category": "held",
    "icon": "bondscarf",
    "price": 5000,
    "bpPrice": null,
    "bpOnly": false,
    "desc": "搭檔伊布的羈絆道具，對應招式「虹光星海大爆發」。"
  },
  "leftovers": {
    "id": "leftovers",
    "name": "Leftovers",
    "cn": "剩饭",
    "category": "held",
    "icon": "leftovers",
    "price": 3200,
    "bpPrice": null,
    "bpOnly": false,
    "desc": "每回合结束时恢复1/16最大HP"
  },
  "blacksludge": {
    "id": "blacksludge",
    "name": "Black Sludge",
    "cn": "黑色淤泥",
    "category": "held",
    "icon": "blacksludge",
    "price": 1800,
    "bpPrice": null,
    "bpOnly": false,
    "desc": "毒属性每回合恢复1/16HP，非毒属性每回合损失1/8HP"
  },
  "eviolite": {
    "id": "eviolite",
    "name": "Eviolite",
    "cn": "进化奇石",
    "category": "held",
    "icon": "eviolite",
    "price": 2800,
    "bpPrice": null,
    "bpOnly": false,
    "desc": "未完全进化的宝可梦防御和特防x1.5"
  },
  "assaultvest": {
    "id": "assaultvest",
    "name": "Assault Vest",
    "cn": "突击背心",
    "category": "held",
    "icon": "assaultvest",
    "price": 2800,
    "bpPrice": null,
    "bpOnly": false,
    "desc": "特防x1.5，但无法使用变化技"
  },
  "airballoon": {
    "id": "airballoon",
    "name": "Air Balloon",
    "cn": "气球",
    "category": "held",
    "icon": "airballoon",
    "price": 1600,
    "bpPrice": null,
    "bpOnly": false,
    "desc": "免疫地面系招式，被攻击后破裂"
  },
  "lightclay": {
    "id": "lightclay",
    "name": "Light Clay",
    "cn": "光之黏土",
    "category": "held",
    "icon": "lightclay",
    "price": 2000,
    "bpPrice": null,
    "bpOnly": false,
    "desc": "反射壁、光墙、极光幕持续8回合"
  },
  "rockyhelmet": {
    "id": "rockyhelmet",
    "name": "Rocky Helmet",
    "cn": "凸凸头盔",
    "category": "held",
    "icon": "rockyhelmet",
    "price": 2400,
    "bpPrice": null,
    "bpOnly": false,
    "desc": "被接触类招式攻击时，攻击者损失1/6最大HP"
  },
  "safetygoggles": {
    "id": "safetygoggles",
    "name": "Safety Goggles",
    "cn": "防尘护目镜",
    "category": "held",
    "icon": "safetygoggles",
    "price": 1800,
    "bpPrice": null,
    "bpOnly": false,
    "desc": "免疫粉末类招式（催眠粉、蘑菇孢子等）和沙暴/冰雹伤害"
  },
  "expertbelt": {
    "id": "expertbelt",
    "name": "Expert Belt",
    "cn": "达人带",
    "category": "held",
    "icon": "expertbelt",
    "price": 2000,
    "bpPrice": null,
    "bpOnly": false,
    "desc": "效果拔群的招式伤害x1.2"
  },
  "weaknesspolicy": {
    "id": "weaknesspolicy",
    "name": "Weakness Policy",
    "cn": "弱点保险",
    "category": "held",
    "icon": "weaknesspolicy",
    "price": 2400,
    "bpPrice": null,
    "bpOnly": false,
    "desc": "被效果拔群的招式攻击后，攻击和特攻各+2级"
  },
  "flameorb": {
    "id": "flameorb",
    "name": "Flame Orb",
    "cn": "火焰宝珠",
    "category": "held",
    "icon": "flameorb",
    "price": 2400,
    "bpPrice": null,
    "bpOnly": false,
    "desc": "回合结束时使自己陷入灼伤状态"
  },
  "toxicorb": {
    "id": "toxicorb",
    "name": "Toxic Orb",
    "cn": "剧毒宝珠",
    "category": "held",
    "icon": "toxicorb",
    "price": 2400,
    "bpPrice": null,
    "bpOnly": false,
    "desc": "回合结束时使自己陷入剧毒状态"
  },
  "heavydutyboots": {
    "id": "heavydutyboots",
    "name": "Heavy-Duty Boots",
    "cn": "厚底靴",
    "category": "held",
    "icon": "heavydutyboots",
    "price": 2200,
    "bpPrice": null,
    "bpOnly": false,
    "desc": "免疫所有入场危害（隐形岩、撒菱、毒菱、黏黏网）"
  },
  "redcard": {
    "id": "redcard",
    "name": "Red Card",
    "cn": "红牌",
    "category": "held",
    "icon": "redcard",
    "price": 1800,
    "bpPrice": null,
    "bpOnly": false,
    "desc": "被攻击后强制对方更换宝可梦"
  },
  "ejectbutton": {
    "id": "ejectbutton",
    "name": "Eject Button",
    "cn": "逃脱按键",
    "category": "held",
    "icon": "ejectbutton",
    "price": 1800,
    "bpPrice": null,
    "bpOnly": false,
    "desc": "被攻击后可以更换自己的宝可梦"
  },
  "ejectpack": {
    "id": "ejectpack",
    "name": "Eject Pack",
    "cn": "携带逃跑包",
    "category": "held",
    "icon": "ejectpack",
    "price": 1800,
    "bpPrice": null,
    "bpOnly": false,
    "desc": "能力下降时可以更换宝可梦"
  },
  "charcoal": {
    "id": "charcoal",
    "name": "Charcoal",
    "cn": "木炭",
    "category": "held",
    "icon": "charcoal",
    "price": 1800,
    "bpPrice": null,
    "bpOnly": false,
    "desc": "火属性招式威力x1.2"
  },
  "mysticwater": {
    "id": "mysticwater",
    "name": "Mystic Water",
    "cn": "神秘水滴",
    "category": "held",
    "icon": "mysticwater",
    "price": 1800,
    "bpPrice": null,
    "bpOnly": false,
    "desc": "水属性招式威力x1.2"
  },
  "miracleseed": {
    "id": "miracleseed",
    "name": "Miracle Seed",
    "cn": "奇迹种子",
    "category": "held",
    "icon": "miracleseed",
    "price": 1800,
    "bpPrice": null,
    "bpOnly": false,
    "desc": "草属性招式威力x1.2"
  },
  "magnet": {
    "id": "magnet",
    "name": "Magnet",
    "cn": "磁铁",
    "category": "held",
    "icon": "magnet",
    "price": 1800,
    "bpPrice": null,
    "bpOnly": false,
    "desc": "电属性招式威力x1.2"
  },
  "nevermeltice": {
    "id": "nevermeltice",
    "name": "Never-Melt Ice",
    "cn": "不融冰",
    "category": "held",
    "icon": "nevermeltice",
    "price": 1800,
    "bpPrice": null,
    "bpOnly": false,
    "desc": "冰属性招式威力x1.2"
  },
  "blackbelt": {
    "id": "blackbelt",
    "name": "Black Belt",
    "cn": "黑带",
    "category": "held",
    "icon": "blackbelt",
    "price": 1800,
    "bpPrice": null,
    "bpOnly": false,
    "desc": "格斗属性招式威力x1.2"
  },
  "poisonbarb": {
    "id": "poisonbarb",
    "name": "Poison Barb",
    "cn": "毒针",
    "category": "held",
    "icon": "poisonbarb",
    "price": 1800,
    "bpPrice": null,
    "bpOnly": false,
    "desc": "毒属性招式威力x1.2"
  },
  "softsand": {
    "id": "softsand",
    "name": "Soft Sand",
    "cn": "柔软沙子",
    "category": "held",
    "icon": "softsand",
    "price": 1800,
    "bpPrice": null,
    "bpOnly": false,
    "desc": "地面属性招式威力x1.2"
  },
  "sharpbeak": {
    "id": "sharpbeak",
    "name": "Sharp Beak",
    "cn": "锐利鸟嘴",
    "category": "held",
    "icon": "sharpbeak",
    "price": 1800,
    "bpPrice": null,
    "bpOnly": false,
    "desc": "飞行属性招式威力x1.2"
  },
  "twistedspoon": {
    "id": "twistedspoon",
    "name": "Twisted Spoon",
    "cn": "弯曲的汤匙",
    "category": "held",
    "icon": "twistedspoon",
    "price": 1800,
    "bpPrice": null,
    "bpOnly": false,
    "desc": "超能力属性招式威力x1.2"
  },
  "silverpowder": {
    "id": "silverpowder",
    "name": "Silver Powder",
    "cn": "银粉",
    "category": "held",
    "icon": "silverpowder",
    "price": 1800,
    "bpPrice": null,
    "bpOnly": false,
    "desc": "虫属性招式威力x1.2"
  },
  "hardstone": {
    "id": "hardstone",
    "name": "Hard Stone",
    "cn": "硬石头",
    "category": "held",
    "icon": "hardstone",
    "price": 1800,
    "bpPrice": null,
    "bpOnly": false,
    "desc": "岩石属性招式威力x1.2"
  },
  "spelltag": {
    "id": "spelltag",
    "name": "Spell Tag",
    "cn": "诅咒之符",
    "category": "held",
    "icon": "spelltag",
    "price": 1800,
    "bpPrice": null,
    "bpOnly": false,
    "desc": "幽灵属性招式威力x1.2"
  },
  "dragonfang": {
    "id": "dragonfang",
    "name": "Dragon Fang",
    "cn": "龙之牙",
    "category": "held",
    "icon": "dragonfang",
    "price": 1800,
    "bpPrice": null,
    "bpOnly": false,
    "desc": "龙属性招式威力x1.2"
  },
  "blackglasses": {
    "id": "blackglasses",
    "name": "Black Glasses",
    "cn": "黑色眼镜",
    "category": "held",
    "icon": "blackglasses",
    "price": 1800,
    "bpPrice": null,
    "bpOnly": false,
    "desc": "恶属性招式威力x1.2"
  },
  "metalcoat": {
    "id": "metalcoat",
    "name": "Metal Coat",
    "cn": "金属膜",
    "category": "held",
    "icon": "metalcoat",
    "price": 1800,
    "bpPrice": null,
    "bpOnly": false,
    "desc": "钢属性招式威力x1.2"
  },
  "silkscarf": {
    "id": "silkscarf",
    "name": "Silk Scarf",
    "cn": "丝绸围巾",
    "category": "held",
    "icon": "silkscarf",
    "price": 1800,
    "bpPrice": null,
    "bpOnly": false,
    "desc": "一般属性招式威力x1.2"
  },
  "fairyfeather": {
    "id": "fairyfeather",
    "name": "Fairy Feather",
    "cn": "妖精之羽",
    "category": "held",
    "icon": "fairyfeather",
    "price": 1800,
    "bpPrice": null,
    "bpOnly": false,
    "desc": "妖精属性招式威力x1.2"
  },
  "whiteherb": {
    "id": "whiteherb",
    "name": "White Herb",
    "cn": "白色香草",
    "category": "held",
    "icon": "whiteherb",
    "price": 1600,
    "bpPrice": null,
    "bpOnly": false,
    "desc": "能力下降时自动还原（一次性）"
  },
  "powerherb": {
    "id": "powerherb",
    "name": "Power Herb",
    "cn": "强力香草",
    "category": "held",
    "icon": "powerherb",
    "price": 1800,
    "bpPrice": null,
    "bpOnly": false,
    "desc": "蓄力技能第一回合就可以瞬发（一次性）"
  },
  "mentalherb": {
    "id": "mentalherb",
    "name": "Mental Herb",
    "cn": "精神香草",
    "category": "held",
    "icon": "mentalherb",
    "price": 1400,
    "bpPrice": null,
    "bpOnly": false,
    "desc": "解除挑衅、再来一次、无理取闹、回复封锁、定身法、着迷（一次性）"
  },
  "heatrock": {
    "id": "heatrock",
    "name": "Heat Rock",
    "cn": "热岩石",
    "category": "held",
    "icon": "heatrock",
    "price": 1600,
    "bpPrice": null,
    "bpOnly": false,
    "desc": "晴天持续8回合（默认5回合）"
  },
  "damprock": {
    "id": "damprock",
    "name": "Damp Rock",
    "cn": "潮湿岩石",
    "category": "held",
    "icon": "damprock",
    "price": 1600,
    "bpPrice": null,
    "bpOnly": false,
    "desc": "雨天持续8回合（默认5回合）"
  },
  "smoothrock": {
    "id": "smoothrock",
    "name": "Smooth Rock",
    "cn": "沙沙岩石",
    "category": "held",
    "icon": "smoothrock",
    "price": 1600,
    "bpPrice": null,
    "bpOnly": false,
    "desc": "沙暴持续8回合（默认5回合）"
  },
  "icyrock": {
    "id": "icyrock",
    "name": "Icy Rock",
    "cn": "冰冷岩石",
    "category": "held",
    "icon": "icyrock",
    "price": 1600,
    "bpPrice": null,
    "bpOnly": false,
    "desc": "雪天持续8回合（默认5回合）"
  },
  "electricseed": {
    "id": "electricseed",
    "name": "Electric Seed",
    "cn": "电气种子",
    "category": "held",
    "icon": "electricseed",
    "price": 1600,
    "bpPrice": null,
    "bpOnly": false,
    "desc": "电气场地时防御+1（一次性）"
  },
  "grassyseed": {
    "id": "grassyseed",
    "name": "Grassy Seed",
    "cn": "青草种子",
    "category": "held",
    "icon": "grassyseed",
    "price": 1600,
    "bpPrice": null,
    "bpOnly": false,
    "desc": "青草场地时防御+1（一次性）"
  },
  "mistyseed": {
    "id": "mistyseed",
    "name": "Misty Seed",
    "cn": "薄雾种子",
    "category": "held",
    "icon": "mistyseed",
    "price": 1600,
    "bpPrice": null,
    "bpOnly": false,
    "desc": "薄雾场地时特防+1（一次性）"
  },
  "psychicseed": {
    "id": "psychicseed",
    "name": "Psychic Seed",
    "cn": "精神种子",
    "category": "held",
    "icon": "psychicseed",
    "price": 1600,
    "bpPrice": null,
    "bpOnly": false,
    "desc": "精神场地时特防+1（一次性）"
  },
  "terrainextender": {
    "id": "terrainextender",
    "name": "Terrain Extender",
    "cn": "大地膜",
    "category": "held",
    "icon": "terrainextender",
    "price": 1800,
    "bpPrice": null,
    "bpOnly": false,
    "desc": "场地持续8回合（默认5回合）"
  },
  "shedshell": {
    "id": "shedshell",
    "name": "Shed Shell",
    "cn": "漂亮外壳",
    "category": "held",
    "icon": "shedshell",
    "price": 1400,
    "bpPrice": null,
    "bpOnly": false,
    "desc": "无视因特性或招式导致的无法换人"
  },
  "normalgem": {
    "id": "normalgem",
    "name": "Normal Gem",
    "cn": "一般宝石",
    "category": "held",
    "icon": "normalgem",
    "price": 1800,
    "bpPrice": null,
    "bpOnly": false,
    "desc": "一般属性招式威力x1.3（一次性）"
  },
  "flyinggem": {
    "id": "flyinggem",
    "name": "Flying Gem",
    "cn": "飞行宝石",
    "category": "held",
    "icon": "flyinggem",
    "price": 1800,
    "bpPrice": null,
    "bpOnly": false,
    "desc": "飞行属性招式威力x1.3（一次性）"
  },
  "metronomeitem": {
    "id": "metronomeitem",
    "name": "Metronome",
    "cn": "节拍器",
    "category": "held",
    "icon": "metronomeitem",
    "price": 2200,
    "bpPrice": null,
    "bpOnly": false,
    "desc": "连续使用同一招式，威力递增（最高x2.0）"
  },
  "boosterenergy": {
    "id": "boosterenergy",
    "name": "Booster Energy",
    "cn": "驱劲能量",
    "category": "held",
    "icon": "boosterenergy",
    "price": 3000,
    "bpPrice": null,
    "bpOnly": false,
    "desc": "激活古代活性/夸克充能特性（一次性）"
  },
  "flameplate": {
    "id": "flameplate",
    "name": "Flame Plate",
    "cn": "火之石板",
    "category": "held",
    "icon": "flameplate",
    "price": 1800,
    "bpPrice": null,
    "bpOnly": false,
    "desc": "火属性招式威力x1.2，阿尔宙斯变为火属性"
  },
  "splashplate": {
    "id": "splashplate",
    "name": "Splash Plate",
    "cn": "水之石板",
    "category": "held",
    "icon": "splashplate",
    "price": 1800,
    "bpPrice": null,
    "bpOnly": false,
    "desc": "水属性招式威力x1.2，阿尔宙斯变为水属性"
  },
  "meadowplate": {
    "id": "meadowplate",
    "name": "Meadow Plate",
    "cn": "草之石板",
    "category": "held",
    "icon": "meadowplate",
    "price": 1800,
    "bpPrice": null,
    "bpOnly": false,
    "desc": "草属性招式威力x1.2，阿尔宙斯变为草属性"
  },
  "zapplate": {
    "id": "zapplate",
    "name": "Zap Plate",
    "cn": "雷之石板",
    "category": "held",
    "icon": "zapplate",
    "price": 1800,
    "bpPrice": null,
    "bpOnly": false,
    "desc": "电属性招式威力x1.2，阿尔宙斯变为电属性"
  },
  "icicleplate": {
    "id": "icicleplate",
    "name": "Icicle Plate",
    "cn": "冰之石板",
    "category": "held",
    "icon": "icicleplate",
    "price": 1800,
    "bpPrice": null,
    "bpOnly": false,
    "desc": "冰属性招式威力x1.2，阿尔宙斯变为冰属性"
  },
  "fistplate": {
    "id": "fistplate",
    "name": "Fist Plate",
    "cn": "拳之石板",
    "category": "held",
    "icon": "fistplate",
    "price": 1800,
    "bpPrice": null,
    "bpOnly": false,
    "desc": "格斗属性招式威力x1.2，阿尔宙斯变为格斗属性"
  },
  "toxicplate": {
    "id": "toxicplate",
    "name": "Toxic Plate",
    "cn": "毒之石板",
    "category": "held",
    "icon": "toxicplate",
    "price": 1800,
    "bpPrice": null,
    "bpOnly": false,
    "desc": "毒属性招式威力x1.2，阿尔宙斯变为毒属性"
  },
  "earthplate": {
    "id": "earthplate",
    "name": "Earth Plate",
    "cn": "地之石板",
    "category": "held",
    "icon": "earthplate",
    "price": 1800,
    "bpPrice": null,
    "bpOnly": false,
    "desc": "地面属性招式威力x1.2，阿尔宙斯变为地面属性"
  },
  "skyplate": {
    "id": "skyplate",
    "name": "Sky Plate",
    "cn": "天之石板",
    "category": "held",
    "icon": "skyplate",
    "price": 1800,
    "bpPrice": null,
    "bpOnly": false,
    "desc": "飞行属性招式威力x1.2，阿尔宙斯变为飞行属性"
  },
  "mindplate": {
    "id": "mindplate",
    "name": "Mind Plate",
    "cn": "心之石板",
    "category": "held",
    "icon": "mindplate",
    "price": 1800,
    "bpPrice": null,
    "bpOnly": false,
    "desc": "超能属性招式威力x1.2，阿尔宙斯变为超能属性"
  },
  "insectplate": {
    "id": "insectplate",
    "name": "Insect Plate",
    "cn": "虫之石板",
    "category": "held",
    "icon": "insectplate",
    "price": 1800,
    "bpPrice": null,
    "bpOnly": false,
    "desc": "虫属性招式威力x1.2，阿尔宙斯变为虫属性"
  },
  "stoneplate": {
    "id": "stoneplate",
    "name": "Stone Plate",
    "cn": "岩之石板",
    "category": "held",
    "icon": "stoneplate",
    "price": 1800,
    "bpPrice": null,
    "bpOnly": false,
    "desc": "岩石属性招式威力x1.2，阿尔宙斯变为岩石属性"
  },
  "spookyplate": {
    "id": "spookyplate",
    "name": "Spooky Plate",
    "cn": "妖怪石板",
    "category": "held",
    "icon": "spookyplate",
    "price": 1800,
    "bpPrice": null,
    "bpOnly": false,
    "desc": "幽灵属性招式威力x1.2，阿尔宙斯变为幽灵属性"
  },
  "dracoplate": {
    "id": "dracoplate",
    "name": "Draco Plate",
    "cn": "龙之石板",
    "category": "held",
    "icon": "dracoplate",
    "price": 1800,
    "bpPrice": null,
    "bpOnly": false,
    "desc": "龙属性招式威力x1.2，阿尔宙斯变为龙属性"
  },
  "dreadplate": {
    "id": "dreadplate",
    "name": "Dread Plate",
    "cn": "恶之石板",
    "category": "held",
    "icon": "dreadplate",
    "price": 1800,
    "bpPrice": null,
    "bpOnly": false,
    "desc": "恶属性招式威力x1.2，阿尔宙斯变为恶属性"
  },
  "ironplate": {
    "id": "ironplate",
    "name": "Iron Plate",
    "cn": "钢之石板",
    "category": "held",
    "icon": "ironplate",
    "price": 1800,
    "bpPrice": null,
    "bpOnly": false,
    "desc": "钢属性招式威力x1.2，阿尔宙斯变为钢属性"
  },
  "pixieplate": {
    "id": "pixieplate",
    "name": "Pixie Plate",
    "cn": "妖精石板",
    "category": "held",
    "icon": "pixieplate",
    "price": 1800,
    "bpPrice": null,
    "bpOnly": false,
    "desc": "妖精属性招式威力x1.2，阿尔宙斯变为妖精属性"
  },
  "bicycle": {
    "id": "bicycle",
    "name": "Bicycle",
    "cn": "腳踏車",
    "category": "key",
    "icon": "bicycle",
    "price": null,
    "bpPrice": null,
    "bpOnly": false,
    "aliases": ["bike", "bicycle", "自行車", "自行车", "腳踏車", "鐵馬"],
    "desc": "可折叠的脚踏车（剧情取得，不贩售）。中短距离地图移动时会自动骑乘；距离太短仍会徒步，长距离则依是否有飞翔招式或交通路线决定。"
  },
  "teraorb": {
    "id": "teraorb",
    "name": "Tera Orb",
    "cn": "太晶珠",
    "category": "key",
    "icon": "teraorb",
    "price": 5000,
    "bpPrice": null,
    "bpOnly": false,
    "desc": "允许宝可梦进行太晶化"
  },
  "stellarteraorb": {
    "id": "stellarteraorb",
    "name": "Stellar Tera Orb",
    "cn": "星晶太晶珠",
    "category": "key",
    "icon": "stellarteraorb",
    "price": 8000,
    "bpPrice": null,
    "bpOnly": false,
    "desc": "特殊的太晶珠，允许宝可梦进行星晶太晶化。星晶状态下：原生本系招式2.0x加成，非本系招式1.2x加成，太晶爆发对太晶化目标恒定效果拔群"
  },
  "pokeball": {
    "id": "pokeball",
    "name": "Poké Ball",
    "cn": "精灵球",
    "category": "ball",
    "icon": "pokeball",
    "price": 200,
    "bpPrice": null,
    "bpOnly": false,
    "desc": "用于捕捉野生宝可梦的道具"
  },
  "greatball": {
    "id": "greatball",
    "name": "Great Ball",
    "cn": "超级球",
    "category": "ball",
    "icon": "greatball",
    "price": 600,
    "bpPrice": null,
    "bpOnly": false,
    "desc": "性能比精灵球好一些的球"
  },
  "ultraball": {
    "id": "ultraball",
    "name": "Ultra Ball",
    "cn": "高级球",
    "category": "ball",
    "icon": "ultraball",
    "price": 1200,
    "bpPrice": null,
    "bpOnly": false,
    "desc": "性能非常好的球"
  },
  "masterball": {
    "id": "masterball",
    "name": "Master Ball",
    "cn": "大师球",
    "category": "ball",
    "icon": "masterball",
    "price": null,
    "bpPrice": null,
    "bpOnly": false,
    "desc": "必定能捕捉到野生宝可梦的最高性能球"
  },
  "premierball": {
    "id": "premierball",
    "name": "Premier Ball",
    "cn": "纪念球",
    "category": "ball",
    "icon": "premierball",
    "price": 800,
    "bpPrice": null,
    "bpOnly": false,
    "desc": "某种纪念用的稀有球"
  },
  "quickball": {
    "id": "quickball",
    "name": "Quick Ball",
    "cn": "速度球",
    "category": "ball",
    "icon": "quickball",
    "price": 1000,
    "bpPrice": null,
    "bpOnly": false,
    "desc": "战斗开始时使用效果拔群的球"
  },
  "timerball": {
    "id": "timerball",
    "name": "Timer Ball",
    "cn": "计时球",
    "category": "ball",
    "icon": "timerball",
    "price": 1000,
    "bpPrice": null,
    "bpOnly": false,
    "desc": "回合数越多效果越好的球"
  },
  "duskball": {
    "id": "duskball",
    "name": "Dusk Ball",
    "cn": "黑暗球",
    "category": "ball",
    "icon": "duskball",
    "price": 1000,
    "bpPrice": null,
    "bpOnly": false,
    "desc": "在黑暗的地方容易捕捉的球"
  },
  "healball": {
    "id": "healball",
    "name": "Heal Ball",
    "cn": "治愈球",
    "category": "ball",
    "icon": "healball",
    "price": 1000,
    "bpPrice": null,
    "bpOnly": false,
    "desc": "捕捉后会立即恢复HP和状态的球"
  },
  "netball": {
    "id": "netball",
    "name": "Net Ball",
    "cn": "捕网球",
    "category": "ball",
    "icon": "netball",
    "price": 1000,
    "bpPrice": null,
    "bpOnly": false,
    "desc": "容易捕捉水属性和虫属性宝可梦的球"
  },
  "diveball": {
    "id": "diveball",
    "name": "Dive Ball",
    "cn": "潜水球",
    "category": "ball",
    "icon": "diveball",
    "price": 1000,
    "bpPrice": null,
    "bpOnly": false,
    "desc": "在水中容易捕捉的球"
  },
  "luxuryball": {
    "id": "luxuryball",
    "name": "Luxury Ball",
    "cn": "豪华球",
    "category": "ball",
    "icon": "luxuryball",
    "price": 1500,
    "bpPrice": null,
    "bpOnly": false,
    "desc": "捕捉后亲密度更容易上升的球"
  },
  "repeatball": {
    "id": "repeatball",
    "name": "Repeat Ball",
    "cn": "重复球",
    "category": "ball",
    "icon": "repeatball",
    "price": 1000,
    "bpPrice": null,
    "bpOnly": false,
    "desc": "容易捕捉曾经捕捉过的宝可梦的球"
  },
  "beastball": {
    "id": "beastball",
    "name": "Beast Ball",
    "cn": "究极球",
    "category": "ball",
    "icon": "beastball",
    "price": 5000,
    "bpPrice": null,
    "bpOnly": false,
    "desc": "用于捕捉究极异兽的特殊球"
  },
  "dreamball": {
    "id": "dreamball",
    "name": "Dream Ball",
    "cn": "梦境球",
    "category": "ball",
    "icon": "dreamball",
    "price": 5000,
    "bpPrice": null,
    "bpOnly": false,
    "desc": "容易捕捉睡眠状态宝可梦的球"
  },
  "oranberry": {
    "id": "oranberry",
    "name": "Oran Berry",
    "cn": "橙橙果",
    "category": "berry",
    "icon": "oranberry",
    "price": 400,
    "bpPrice": null,
    "bpOnly": false,
    "desc": "HP降到一半以下时恢复10点HP"
  },
  "sitrusberry": {
    "id": "sitrusberry",
    "name": "Sitrus Berry",
    "cn": "文柚果",
    "category": "berry",
    "icon": "sitrusberry",
    "price": 400,
    "bpPrice": null,
    "bpOnly": false,
    "desc": "HP降到一半以下时恢复25%最大HP"
  },
  "figyberry": {
    "id": "figyberry",
    "name": "Figy Berry",
    "cn": "勿花果",
    "category": "berry",
    "icon": "figyberry",
    "price": 400,
    "bpPrice": null,
    "bpOnly": false,
    "desc": "HP降到1/4以下时恢复1/3最大HP（减攻击性格会混乱）"
  },
  "wikiberry": {
    "id": "wikiberry",
    "name": "Wiki Berry",
    "cn": "异奇果",
    "category": "berry",
    "icon": "wikiberry",
    "price": 400,
    "bpPrice": null,
    "bpOnly": false,
    "desc": "HP降到1/4以下时恢复1/3最大HP（减特攻性格会混乱）"
  },
  "magoberry": {
    "id": "magoberry",
    "name": "Mago Berry",
    "cn": "芒芒果",
    "category": "berry",
    "icon": "magoberry",
    "price": 400,
    "bpPrice": null,
    "bpOnly": false,
    "desc": "HP降到1/4以下时恢复1/3最大HP（减速度性格会混乱）"
  },
  "aguavberry": {
    "id": "aguavberry",
    "name": "Aguav Berry",
    "cn": "芭亚果",
    "category": "berry",
    "icon": "aguavberry",
    "price": 400,
    "bpPrice": null,
    "bpOnly": false,
    "desc": "HP降到1/4以下时恢复1/3最大HP（减特防性格会混乱）"
  },
  "iapapaberry": {
    "id": "iapapaberry",
    "name": "Iapapa Berry",
    "cn": "乐芭果",
    "category": "berry",
    "icon": "iapapaberry",
    "price": 400,
    "bpPrice": null,
    "bpOnly": false,
    "desc": "HP降到1/4以下时恢复1/3最大HP（减防御性格会混乱）"
  },
  "cheriberry": {
    "id": "cheriberry",
    "name": "Cheri Berry",
    "cn": "樱子果",
    "category": "berry",
    "icon": "cheriberry",
    "price": 400,
    "bpPrice": null,
    "bpOnly": false,
    "desc": "治愈麻痹状态"
  },
  "chestoberry": {
    "id": "chestoberry",
    "name": "Chesto Berry",
    "cn": "零余果",
    "category": "berry",
    "icon": "chestoberry",
    "price": 400,
    "bpPrice": null,
    "bpOnly": false,
    "desc": "治愈睡眠状态"
  },
  "pechaberry": {
    "id": "pechaberry",
    "name": "Pecha Berry",
    "cn": "桃桃果",
    "category": "berry",
    "icon": "pechaberry",
    "price": 400,
    "bpPrice": null,
    "bpOnly": false,
    "desc": "治愈中毒状态"
  },
  "rawstberry": {
    "id": "rawstberry",
    "name": "Rawst Berry",
    "cn": "莓莓果",
    "category": "berry",
    "icon": "rawstberry",
    "price": 400,
    "bpPrice": null,
    "bpOnly": false,
    "desc": "治愈灼伤状态"
  },
  "aspearberry": {
    "id": "aspearberry",
    "name": "Aspear Berry",
    "cn": "利木果",
    "category": "berry",
    "icon": "aspearberry",
    "price": 400,
    "bpPrice": null,
    "bpOnly": false,
    "desc": "治愈冰冻状态"
  },
  "persimberry": {
    "id": "persimberry",
    "name": "Persim Berry",
    "cn": "柿仔果",
    "category": "berry",
    "icon": "persimberry",
    "price": 400,
    "bpPrice": null,
    "bpOnly": false,
    "desc": "治愈混乱状态"
  },
  "lumberry": {
    "id": "lumberry",
    "name": "Lum Berry",
    "cn": "木子果",
    "category": "berry",
    "icon": "lumberry",
    "price": 400,
    "bpPrice": null,
    "bpOnly": false,
    "desc": "治愈所有异常状态"
  },
  "occaberry": {
    "id": "occaberry",
    "name": "Occa Berry",
    "cn": "欧卡果",
    "category": "berry",
    "icon": "occaberry",
    "price": 400,
    "bpPrice": null,
    "bpOnly": false,
    "desc": "受到效果拔群的火属性招式时伤害减半"
  },
  "passhoberry": {
    "id": "passhoberry",
    "name": "Passho Berry",
    "cn": "番荔果",
    "category": "berry",
    "icon": "passhoberry",
    "price": 400,
    "bpPrice": null,
    "bpOnly": false,
    "desc": "受到效果拔群的水属性招式时伤害减半"
  },
  "wacanberry": {
    "id": "wacanberry",
    "name": "Wacan Berry",
    "cn": "莲蒲果",
    "category": "berry",
    "icon": "wacanberry",
    "price": 400,
    "bpPrice": null,
    "bpOnly": false,
    "desc": "受到效果拔群的电属性招式时伤害减半"
  },
  "rindoberry": {
    "id": "rindoberry",
    "name": "Rindo Berry",
    "cn": "龙睛果",
    "category": "berry",
    "icon": "rindoberry",
    "price": 400,
    "bpPrice": null,
    "bpOnly": false,
    "desc": "受到效果拔群的草属性招式时伤害减半"
  },
  "yacheberry": {
    "id": "yacheberry",
    "name": "Yache Berry",
    "cn": "雪莲果",
    "category": "berry",
    "icon": "yacheberry",
    "price": 400,
    "bpPrice": null,
    "bpOnly": false,
    "desc": "受到效果拔群的冰属性招式时伤害减半"
  },
  "chopleberry": {
    "id": "chopleberry",
    "name": "Chople Berry",
    "cn": "罗子果",
    "category": "berry",
    "icon": "chopleberry",
    "price": 400,
    "bpPrice": null,
    "bpOnly": false,
    "desc": "受到效果拔群的格斗属性招式时伤害减半"
  },
  "kebiaberry": {
    "id": "kebiaberry",
    "name": "Kebia Berry",
    "cn": "草蚕果",
    "category": "berry",
    "icon": "kebiaberry",
    "price": 400,
    "bpPrice": null,
    "bpOnly": false,
    "desc": "受到效果拔群的毒属性招式时伤害减半"
  },
  "shucaberry": {
    "id": "shucaberry",
    "name": "Shuca Berry",
    "cn": "沙鳞果",
    "category": "berry",
    "icon": "shucaberry",
    "price": 400,
    "bpPrice": null,
    "bpOnly": false,
    "desc": "受到效果拔群的地面属性招式时伤害减半"
  },
  "cobaberry": {
    "id": "cobaberry",
    "name": "Coba Berry",
    "cn": "科巴果",
    "category": "berry",
    "icon": "cobaberry",
    "price": 400,
    "bpPrice": null,
    "bpOnly": false,
    "desc": "受到效果拔群的飞行属性招式时伤害减半"
  },
  "payapaberry": {
    "id": "payapaberry",
    "name": "Payapa Berry",
    "cn": "芭乐果",
    "category": "berry",
    "icon": "payapaberry",
    "price": 400,
    "bpPrice": null,
    "bpOnly": false,
    "desc": "受到效果拔群的超能力属性招式时伤害减半"
  },
  "tangaberry": {
    "id": "tangaberry",
    "name": "Tanga Berry",
    "cn": "扁樱果",
    "category": "berry",
    "icon": "tangaberry",
    "price": 400,
    "bpPrice": null,
    "bpOnly": false,
    "desc": "受到效果拔群的虫属性招式时伤害减半"
  },
  "chartiberry": {
    "id": "chartiberry",
    "name": "Charti Berry",
    "cn": "岩荔果",
    "category": "berry",
    "icon": "chartiberry",
    "price": 400,
    "bpPrice": null,
    "bpOnly": false,
    "desc": "受到效果拔群的岩石属性招式时伤害减半"
  },
  "kasibberry": {
    "id": "kasibberry",
    "name": "Kasib Berry",
    "cn": "幽灵果",
    "category": "berry",
    "icon": "kasibberry",
    "price": 400,
    "bpPrice": null,
    "bpOnly": false,
    "desc": "受到效果拔群的幽灵属性招式时伤害减半"
  },
  "habanberry": {
    "id": "habanberry",
    "name": "Haban Berry",
    "cn": "莓榴果",
    "category": "berry",
    "icon": "habanberry",
    "price": 400,
    "bpPrice": null,
    "bpOnly": false,
    "desc": "受到效果拔群的龙属性招式时伤害减半"
  },
  "colburberry": {
    "id": "colburberry",
    "name": "Colbur Berry",
    "cn": "霹霹果",
    "category": "berry",
    "icon": "colburberry",
    "price": 400,
    "bpPrice": null,
    "bpOnly": false,
    "desc": "受到效果拔群的恶属性招式时伤害减半"
  },
  "babiriberry": {
    "id": "babiriberry",
    "name": "Babiri Berry",
    "cn": "霸比果",
    "category": "berry",
    "icon": "babiriberry",
    "price": 400,
    "bpPrice": null,
    "bpOnly": false,
    "desc": "受到效果拔群的钢属性招式时伤害减半"
  },
  "chilanberry": {
    "id": "chilanberry",
    "name": "Chilan Berry",
    "cn": "奇朗果",
    "category": "berry",
    "icon": "chilanberry",
    "price": 400,
    "bpPrice": null,
    "bpOnly": false,
    "desc": "受到一般属性招式时伤害减半"
  },
  "roseliberry": {
    "id": "roseliberry",
    "name": "Roseli Berry",
    "cn": "蔷薇果",
    "category": "berry",
    "icon": "roseliberry",
    "price": 400,
    "bpPrice": null,
    "bpOnly": false,
    "desc": "受到效果拔群的妖精属性招式时伤害减半"
  },
  "liechiberry": {
    "id": "liechiberry",
    "name": "Liechi Berry",
    "cn": "枝荔果",
    "category": "berry",
    "icon": "liechiberry",
    "price": 1200,
    "bpPrice": null,
    "bpOnly": false,
    "desc": "HP降到1/4以下时攻击+1级"
  },
  "ganlonberry": {
    "id": "ganlonberry",
    "name": "Ganlon Berry",
    "cn": "龙成果",
    "category": "berry",
    "icon": "ganlonberry",
    "price": 1200,
    "bpPrice": null,
    "bpOnly": false,
    "desc": "HP降到1/4以下时防御+1级"
  },
  "salacberry": {
    "id": "salacberry",
    "name": "Salac Berry",
    "cn": "莎啦果",
    "category": "berry",
    "icon": "salacberry",
    "price": 1200,
    "bpPrice": null,
    "bpOnly": false,
    "desc": "HP降到1/4以下时速度+1级"
  },
  "petayaberry": {
    "id": "petayaberry",
    "name": "Petaya Berry",
    "cn": "龙火果",
    "category": "berry",
    "icon": "petayaberry",
    "price": 1200,
    "bpPrice": null,
    "bpOnly": false,
    "desc": "HP降到1/4以下时特攻+1级"
  },
  "apicotberry": {
    "id": "apicotberry",
    "name": "Apicot Berry",
    "cn": "杏仔果",
    "category": "berry",
    "icon": "apicotberry",
    "price": 1200,
    "bpPrice": null,
    "bpOnly": false,
    "desc": "HP降到1/4以下时特防+1级"
  },
  "starfberry": {
    "id": "starfberry",
    "name": "Starf Berry",
    "cn": "星桃果",
    "category": "berry",
    "icon": "starfberry",
    "price": 1200,
    "bpPrice": null,
    "bpOnly": false,
    "desc": "HP降到1/4以下时随机一项能力+2级"
  },
  "lansatberry": {
    "id": "lansatberry",
    "name": "Lansat Berry",
    "cn": "兰萨果",
    "category": "berry",
    "icon": "lansatberry",
    "price": 1200,
    "bpPrice": null,
    "bpOnly": false,
    "desc": "HP降到1/4以下时进入聚气状态（容易击中要害）"
  },
  "custapberry": {
    "id": "custapberry",
    "name": "Custap Berry",
    "cn": "释陀果",
    "category": "berry",
    "icon": "custapberry",
    "price": 1200,
    "bpPrice": null,
    "bpOnly": false,
    "desc": "HP降到1/4以下时下一次行动获得先制"
  },
  "adamantorb": {
    "id": "adamantorb",
    "name": "Adamant Orb",
    "cn": "金刚玉",
    "category": "held",
    "icon": "adamantorb",
    "price": 3000,
    "bpPrice": null,
    "bpOnly": false,
    "desc": "帝牙卢卡持有时钢和龙属性招式威力x1.2"
  },
  "lustrousorb": {
    "id": "lustrousorb",
    "name": "Lustrous Orb",
    "cn": "白玉宝珠",
    "category": "held",
    "icon": "lustrousorb",
    "price": 3000,
    "bpPrice": null,
    "bpOnly": false,
    "desc": "帕路奇亚持有时水和龙属性招式威力x1.2"
  },
  "griseousorb": {
    "id": "griseousorb",
    "name": "Griseous Orb",
    "cn": "白金玉",
    "category": "held",
    "icon": "griseousorb",
    "price": 3000,
    "bpPrice": null,
    "bpOnly": false,
    "desc": "骑拉帝纳持有时幽灵和龙属性招式威力x1.2，并变为起源形态"
  },
  "souldew": {
    "id": "souldew",
    "name": "Soul Dew",
    "cn": "心之水滴",
    "category": "held",
    "icon": "souldew",
    "price": 3000,
    "bpPrice": null,
    "bpOnly": false,
    "desc": "拉帝欧斯/拉帝亚斯持有时超能力和龙属性招式威力x1.2"
  },
  "redorb": {
    "id": "redorb",
    "name": "Red Orb",
    "cn": "红色宝珠",
    "category": "held",
    "icon": "redorb",
    "price": 3000,
    "bpPrice": null,
    "bpOnly": false,
    "desc": "固拉多持有时会进行原始回归"
  },
  "blueorb": {
    "id": "blueorb",
    "name": "Blue Orb",
    "cn": "蓝色宝珠",
    "category": "held",
    "icon": "blueorb",
    "price": 3000,
    "bpPrice": null,
    "bpOnly": false,
    "desc": "盖欧卡持有时会进行原始回归"
  },
  "rustedsword": {
    "id": "rustedsword",
    "name": "Rusted Sword",
    "cn": "腐朽的剑",
    "category": "held",
    "icon": "rustedsword",
    "price": 4000,
    "bpPrice": null,
    "bpOnly": false,
    "desc": "苍响持有时会变为剑之王形态"
  },
  "rustedshield": {
    "id": "rustedshield",
    "name": "Rusted Shield",
    "cn": "腐朽的盾",
    "category": "held",
    "icon": "rustedshield",
    "price": 4000,
    "bpPrice": null,
    "bpOnly": false,
    "desc": "藏玛然特持有时会变为盾之王形态"
  },
  "lightball": {
    "id": "lightball",
    "name": "Light Ball",
    "cn": "电气球",
    "category": "held",
    "icon": "lightball",
    "price": 4000,
    "bpPrice": null,
    "bpOnly": false,
    "desc": "皮卡丘持有时攻击和特攻翻倍"
  },
  "thickclub": {
    "id": "thickclub",
    "name": "Thick Club",
    "cn": "粗骨头",
    "category": "held",
    "icon": "thickclub",
    "price": 3000,
    "bpPrice": null,
    "bpOnly": false,
    "desc": "卡拉卡拉/嘎啦嘎啦持有时攻击翻倍"
  },
  "leek": {
    "id": "leek",
    "name": "Leek",
    "cn": "大葱",
    "category": "held",
    "icon": "leek",
    "price": 2800,
    "bpPrice": null,
    "bpOnly": false,
    "desc": "大葱鸭/葱游兵持有时容易击中要害"
  },
  "luckypunch": {
    "id": "luckypunch",
    "name": "Lucky Punch",
    "cn": "幸运拳套",
    "category": "held",
    "icon": "luckypunch",
    "price": 2800,
    "bpPrice": null,
    "bpOnly": false,
    "desc": "吉利蛋持有时容易击中要害"
  },
  "scopelens": {
    "id": "scopelens",
    "name": "Scope Lens",
    "cn": "焦点镜",
    "category": "held",
    "icon": "scopelens",
    "price": 1800,
    "bpPrice": null,
    "bpOnly": false,
    "desc": "持有时容易击中要害（暴击等级+1）"
  },
  "razorclaw": {
    "id": "razorclaw",
    "name": "Razor Claw",
    "cn": "锐利之爪",
    "category": "held",
    "icon": "razorclaw",
    "price": 1800,
    "bpPrice": null,
    "bpOnly": false,
    "desc": "持有时容易击中要害（暴击等级+1）"
  },
  "metalpowder": {
    "id": "metalpowder",
    "name": "Metal Powder",
    "cn": "金属粉",
    "category": "held",
    "icon": "metalpowder",
    "price": 1800,
    "bpPrice": null,
    "bpOnly": false,
    "desc": "百变怪（未变身时）持有时防御翻倍"
  },
  "quickpowder": {
    "id": "quickpowder",
    "name": "Quick Powder",
    "cn": "速度粉",
    "category": "held",
    "icon": "quickpowder",
    "price": 1800,
    "bpPrice": null,
    "bpOnly": false,
    "desc": "百变怪（未变身时）持有时速度翻倍"
  },
  "loadeddice": {
    "id": "loadeddice",
    "name": "Loaded Dice",
    "cn": "均等之骰",
    "category": "held",
    "icon": "loadeddice",
    "price": 2400,
    "bpPrice": null,
    "bpOnly": false,
    "desc": "多段攻击招式保底命中4-5次"
  },
  "clearamulet": {
    "id": "clearamulet",
    "name": "Clear Amulet",
    "cn": "清净坠饰",
    "category": "held",
    "icon": "clearamulet",
    "price": 2400,
    "bpPrice": null,
    "bpOnly": false,
    "desc": "能力等级不会被对手降低"
  },
  "covertcloak": {
    "id": "covertcloak",
    "name": "Covert Cloak",
    "cn": "隐密斗篷",
    "category": "held",
    "icon": "covertcloak",
    "price": 2400,
    "bpPrice": null,
    "bpOnly": false,
    "desc": "免疫对手招式的追加效果"
  },
  "widelens": {
    "id": "widelens",
    "name": "Wide Lens",
    "cn": "广角镜",
    "category": "held",
    "icon": "widelens",
    "price": 2200,
    "bpPrice": null,
    "bpOnly": false,
    "desc": "命中率x1.1"
  },
  "shellbell": {
    "id": "shellbell",
    "name": "Shell Bell",
    "cn": "贝壳之铃",
    "category": "held",
    "icon": "shellbell",
    "price": 2400,
    "bpPrice": null,
    "bpOnly": false,
    "desc": "造成伤害时恢复该伤害值1/8的HP"
  },
  "protectivepads": {
    "id": "protectivepads",
    "name": "Protective Pads",
    "cn": "防护垫",
    "category": "held",
    "icon": "protectivepads",
    "price": 2200,
    "bpPrice": null,
    "bpOnly": false,
    "desc": "使用接触类招式时不会触发接触反制效果"
  },
  "punchingglove": {
    "id": "punchingglove",
    "name": "Punching Glove",
    "cn": "拳击手套",
    "category": "held",
    "icon": "punchingglove",
    "price": 2400,
    "bpPrice": null,
    "bpOnly": false,
    "desc": "拳头类招式威力x1.1，且不触发接触反制"
  },
  "throatspray": {
    "id": "throatspray",
    "name": "Throat Spray",
    "cn": "爽喉喷雾",
    "category": "held",
    "icon": "throatspray",
    "price": 2200,
    "bpPrice": null,
    "bpOnly": false,
    "desc": "使用声音类招式后特攻+1（一次性）"
  },
  "blunderpolicy": {
    "id": "blunderpolicy",
    "name": "Blunder Policy",
    "cn": "路痴保险",
    "category": "held",
    "icon": "blunderpolicy",
    "price": 2000,
    "bpPrice": null,
    "bpOnly": false,
    "desc": "招式Miss后速度+2（一次性）"
  },
  "bottlecap": {
    "id": "bottlecap",
    "name": "Bottle Cap",
    "cn": "银色王冠",
    "category": "crown",
    "icon": "bottle-cap",
    "price": 3000,
    "bpPrice": 25,
    "bpOnly": true,
    "desc": "把一只宝可梦的一项个体值提升到 31（极限特训）。"
  },
  "goldbottlecap": {
    "id": "goldbottlecap",
    "name": "Gold Bottle Cap",
    "cn": "金色王冠",
    "category": "crown",
    "icon": "gold-bottle-cap",
    "price": 12000,
    "bpPrice": 100,
    "bpOnly": true,
    "desc": "把一只宝可梦的全部六项个体值提升到 31（极限特训）。"
  },
  "abilitycapsule": {
    "id": "abilitycapsule",
    "name": "Ability Capsule",
    "cn": "特性胶囊",
    "category": "ability",
    "icon": "ability-capsule",
    "price": 6000,
    "bpPrice": 100,
    "bpOnly": true,
    "desc": "在宝可梦的普通特性之间切换。"
  },
  "abilitypatch": {
    "id": "abilitypatch",
    "name": "Ability Patch",
    "cn": "特性膏药",
    "category": "ability",
    "icon": "ability-patch",
    "price": 15000,
    "bpPrice": 200,
    "bpOnly": true,
    "desc": "把宝可梦的特性切换为隐藏特性（或可切换的特性）。"
  },
  "ppup": {
    "id": "ppup",
    "name": "PP Up",
    "cn": "PP提升剂",
    "category": "pp",
    "icon": "pp-up",
    "price": 1500,
    "bpPrice": 10,
    "bpOnly": true,
    "desc": "提升招式的 PP 上限（收藏/剧情用）。"
  },
  "ppmax": {
    "id": "ppmax",
    "name": "PP Max",
    "cn": "PP极限提升剂",
    "category": "pp",
    "icon": "pp-max",
    "price": 5000,
    "bpPrice": 50,
    "bpOnly": true,
    "desc": "把招式的 PP 上限提到最高（收藏/剧情用）。"
  },
  "rarecandy": {
    "id": "rarecandy",
    "name": "Rare Candy",
    "cn": "神奇糖果",
    "category": "medicine",
    "icon": "rare-candy",
    "price": null,
    "bpPrice": 25,
    "bpOnly": true,
    "desc": "提升所选宝可梦 1 级（最高 Lv.100）。可在对战塔补给柜台以 25 BP 兑换，也可透过剧情获得。",
    "effect": {
      "kind": "level",
      "amount": 1
    }
  },
  "hpup": {
    "id": "hpup",
    "name": "HP Up",
    "cn": "HP增强剂",
    "category": "ev",
    "icon": "hpup",
    "price": 1500,
    "bpPrice": null,
    "bpOnly": false,
    "desc": "提升 HP 努力值 10（单项上限 252，总和上限 510）。",
    "effect": {
      "kind": "ev",
      "stat": "hp",
      "amount": 10
    }
  },
  "protein": {
    "id": "protein",
    "name": "Protein",
    "cn": "蛋白质",
    "category": "ev",
    "icon": "protein",
    "price": 1500,
    "bpPrice": null,
    "bpOnly": false,
    "desc": "提升 ATK 努力值 10（单项上限 252，总和上限 510）。",
    "effect": {
      "kind": "ev",
      "stat": "atk",
      "amount": 10
    }
  },
  "iron": {
    "id": "iron",
    "name": "Iron",
    "cn": "铁",
    "category": "ev",
    "icon": "iron",
    "price": 1500,
    "bpPrice": null,
    "bpOnly": false,
    "desc": "提升 DEF 努力值 10（单项上限 252，总和上限 510）。",
    "effect": {
      "kind": "ev",
      "stat": "def",
      "amount": 10
    }
  },
  "calcium": {
    "id": "calcium",
    "name": "Calcium",
    "cn": "钙",
    "category": "ev",
    "icon": "calcium",
    "price": 1500,
    "bpPrice": null,
    "bpOnly": false,
    "desc": "提升 SPA 努力值 10（单项上限 252，总和上限 510）。",
    "effect": {
      "kind": "ev",
      "stat": "spa",
      "amount": 10
    }
  },
  "zinc": {
    "id": "zinc",
    "name": "Zinc",
    "cn": "锌",
    "category": "ev",
    "icon": "zinc",
    "price": 1500,
    "bpPrice": null,
    "bpOnly": false,
    "desc": "提升 SPD 努力值 10（单项上限 252，总和上限 510）。",
    "effect": {
      "kind": "ev",
      "stat": "spd",
      "amount": 10
    }
  },
  "carbos": {
    "id": "carbos",
    "name": "Carbos",
    "cn": "速度增强剂",
    "category": "ev",
    "icon": "carbos",
    "price": 1500,
    "bpPrice": null,
    "bpOnly": false,
    "desc": "提升 SPE 努力值 10（单项上限 252，总和上限 510）。",
    "effect": {
      "kind": "ev",
      "stat": "spe",
      "amount": 10
    }
  },
  "healthfeather": {
    "id": "healthfeather",
    "name": "Health Feather",
    "cn": "体力之羽",
    "category": "ev",
    "icon": "health-feather",
    "price": 300,
    "bpPrice": null,
    "bpOnly": false,
    "desc": "提升 HP 努力值 1。",
    "effect": {
      "kind": "ev",
      "stat": "hp",
      "amount": 1
    }
  },
  "musclefeather": {
    "id": "musclefeather",
    "name": "Muscle Feather",
    "cn": "力量之羽",
    "category": "ev",
    "icon": "muscle-feather",
    "price": 300,
    "bpPrice": null,
    "bpOnly": false,
    "desc": "提升 ATK 努力值 1。",
    "effect": {
      "kind": "ev",
      "stat": "atk",
      "amount": 1
    }
  },
  "resistfeather": {
    "id": "resistfeather",
    "name": "Resist Feather",
    "cn": "抵抗之羽",
    "category": "ev",
    "icon": "resist-feather",
    "price": 300,
    "bpPrice": null,
    "bpOnly": false,
    "desc": "提升 DEF 努力值 1。",
    "effect": {
      "kind": "ev",
      "stat": "def",
      "amount": 1
    }
  },
  "geniusfeather": {
    "id": "geniusfeather",
    "name": "Genius Feather",
    "cn": "智力之羽",
    "category": "ev",
    "icon": "genius-feather",
    "price": 300,
    "bpPrice": null,
    "bpOnly": false,
    "desc": "提升 SPA 努力值 1。",
    "effect": {
      "kind": "ev",
      "stat": "spa",
      "amount": 1
    }
  },
  "cleverfeather": {
    "id": "cleverfeather",
    "name": "Clever Feather",
    "cn": "精神之羽",
    "category": "ev",
    "icon": "clever-feather",
    "price": 300,
    "bpPrice": null,
    "bpOnly": false,
    "desc": "提升 SPD 努力值 1。",
    "effect": {
      "kind": "ev",
      "stat": "spd",
      "amount": 1
    }
  },
  "swiftfeather": {
    "id": "swiftfeather",
    "name": "Swift Feather",
    "cn": "速度之羽",
    "category": "ev",
    "icon": "swift-feather",
    "price": 300,
    "bpPrice": null,
    "bpOnly": false,
    "desc": "提升 SPE 努力值 1。",
    "effect": {
      "kind": "ev",
      "stat": "spe",
      "amount": 1
    }
  },
  "pomegberry": {
    "id": "pomegberry",
    "name": "Pomeg Berry",
    "cn": "榴石果",
    "category": "ev",
    "icon": "pomeg-berry",
    "price": 600,
    "bpPrice": null,
    "bpOnly": false,
    "desc": "降低 HP 努力值 10。",
    "effect": {
      "kind": "evLower",
      "stat": "hp",
      "amount": 10
    }
  },
  "kelpsyberry": {
    "id": "kelpsyberry",
    "name": "Kelpsy Berry",
    "cn": "藻根果",
    "category": "ev",
    "icon": "kelpsy-berry",
    "price": 600,
    "bpPrice": null,
    "bpOnly": false,
    "desc": "降低 ATK 努力值 10。",
    "effect": {
      "kind": "evLower",
      "stat": "atk",
      "amount": 10
    }
  },
  "qualotberry": {
    "id": "qualotberry",
    "name": "Qualot Berry",
    "cn": "比巴果",
    "category": "ev",
    "icon": "qualot-berry",
    "price": 600,
    "bpPrice": null,
    "bpOnly": false,
    "desc": "降低 DEF 努力值 10。",
    "effect": {
      "kind": "evLower",
      "stat": "def",
      "amount": 10
    }
  },
  "hondewberry": {
    "id": "hondewberry",
    "name": "Hondew Berry",
    "cn": "哈密果",
    "category": "ev",
    "icon": "hondew-berry",
    "price": 600,
    "bpPrice": null,
    "bpOnly": false,
    "desc": "降低 SPA 努力值 10。",
    "effect": {
      "kind": "evLower",
      "stat": "spa",
      "amount": 10
    }
  },
  "grepaberry": {
    "id": "grepaberry",
    "name": "Grepa Berry",
    "cn": "萄葡果",
    "category": "ev",
    "icon": "grepa-berry",
    "price": 600,
    "bpPrice": null,
    "bpOnly": false,
    "desc": "降低 SPD 努力值 10。",
    "effect": {
      "kind": "evLower",
      "stat": "spd",
      "amount": 10
    }
  },
  "tamatoberry": {
    "id": "tamatoberry",
    "name": "Tamato Berry",
    "cn": "茄番果",
    "category": "ev",
    "icon": "tamato-berry",
    "price": 600,
    "bpPrice": null,
    "bpOnly": false,
    "desc": "降低 SPE 努力值 10。",
    "effect": {
      "kind": "evLower",
      "stat": "spe",
      "amount": 10
    }
  },
  "adamantmint": {
    "id": "adamantmint",
    "name": "Adamant Mint",
    "cn": "固执薄荷",
    "category": "mint",
    "icon": "adamant-mint",
    "price": 3000,
    "bpPrice": 50,
    "bpOnly": true,
    "desc": "把宝可梦的性格变为 Adamant。",
    "effect": {
      "kind": "mint",
      "nature": "Adamant"
    }
  },
  "boldmint": {
    "id": "boldmint",
    "name": "Bold Mint",
    "cn": "大胆薄荷",
    "category": "mint",
    "icon": "bold-mint",
    "price": 3000,
    "bpPrice": 50,
    "bpOnly": true,
    "desc": "把宝可梦的性格变为 Bold。",
    "effect": {
      "kind": "mint",
      "nature": "Bold"
    }
  },
  "bravemint": {
    "id": "bravemint",
    "name": "Brave Mint",
    "cn": "勇敢薄荷",
    "category": "mint",
    "icon": "brave-mint",
    "price": 3000,
    "bpPrice": 50,
    "bpOnly": true,
    "desc": "把宝可梦的性格变为 Brave。",
    "effect": {
      "kind": "mint",
      "nature": "Brave"
    }
  },
  "calmmint": {
    "id": "calmmint",
    "name": "Calm Mint",
    "cn": "温和薄荷",
    "category": "mint",
    "icon": "calm-mint",
    "price": 3000,
    "bpPrice": 50,
    "bpOnly": true,
    "desc": "把宝可梦的性格变为 Calm。",
    "effect": {
      "kind": "mint",
      "nature": "Calm"
    }
  },
  "carefulmint": {
    "id": "carefulmint",
    "name": "Careful Mint",
    "cn": "慎重薄荷",
    "category": "mint",
    "icon": "careful-mint",
    "price": 3000,
    "bpPrice": 50,
    "bpOnly": true,
    "desc": "把宝可梦的性格变为 Careful。",
    "effect": {
      "kind": "mint",
      "nature": "Careful"
    }
  },
  "docilemint": {
    "id": "docilemint",
    "name": "Docile Mint",
    "cn": "坦率薄荷",
    "category": "mint",
    "icon": "docile-mint",
    "price": 3000,
    "bpPrice": 50,
    "bpOnly": true,
    "desc": "把宝可梦的性格变为 Docile。",
    "effect": {
      "kind": "mint",
      "nature": "Docile"
    }
  },
  "gentlemint": {
    "id": "gentlemint",
    "name": "Gentle Mint",
    "cn": "温柔薄荷",
    "category": "mint",
    "icon": "gentle-mint",
    "price": 3000,
    "bpPrice": 50,
    "bpOnly": true,
    "desc": "把宝可梦的性格变为 Gentle。",
    "effect": {
      "kind": "mint",
      "nature": "Gentle"
    }
  },
  "hardymint": {
    "id": "hardymint",
    "name": "Hardy Mint",
    "cn": "勤奋薄荷",
    "category": "mint",
    "icon": "hardy-mint",
    "price": 3000,
    "bpPrice": 50,
    "bpOnly": true,
    "desc": "把宝可梦的性格变为 Hardy。",
    "effect": {
      "kind": "mint",
      "nature": "Hardy"
    }
  },
  "hastymint": {
    "id": "hastymint",
    "name": "Hasty Mint",
    "cn": "急躁薄荷",
    "category": "mint",
    "icon": "hasty-mint",
    "price": 3000,
    "bpPrice": 50,
    "bpOnly": true,
    "desc": "把宝可梦的性格变为 Hasty。",
    "effect": {
      "kind": "mint",
      "nature": "Hasty"
    }
  },
  "impishmint": {
    "id": "impishmint",
    "name": "Impish Mint",
    "cn": "淘气薄荷",
    "category": "mint",
    "icon": "impish-mint",
    "price": 3000,
    "bpPrice": 50,
    "bpOnly": true,
    "desc": "把宝可梦的性格变为 Impish。",
    "effect": {
      "kind": "mint",
      "nature": "Impish"
    }
  },
  "jollymint": {
    "id": "jollymint",
    "name": "Jolly Mint",
    "cn": "爽朗薄荷",
    "category": "mint",
    "icon": "jolly-mint",
    "price": 3000,
    "bpPrice": 50,
    "bpOnly": true,
    "desc": "把宝可梦的性格变为 Jolly。",
    "effect": {
      "kind": "mint",
      "nature": "Jolly"
    }
  },
  "laxmint": {
    "id": "laxmint",
    "name": "Lax Mint",
    "cn": "乐天薄荷",
    "category": "mint",
    "icon": "lax-mint",
    "price": 3000,
    "bpPrice": 50,
    "bpOnly": true,
    "desc": "把宝可梦的性格变为 Lax。",
    "effect": {
      "kind": "mint",
      "nature": "Lax"
    }
  },
  "lonelymint": {
    "id": "lonelymint",
    "name": "Lonely Mint",
    "cn": "怕寂寞薄荷",
    "category": "mint",
    "icon": "lonely-mint",
    "price": 3000,
    "bpPrice": 50,
    "bpOnly": true,
    "desc": "把宝可梦的性格变为 Lonely。",
    "effect": {
      "kind": "mint",
      "nature": "Lonely"
    }
  },
  "mildmint": {
    "id": "mildmint",
    "name": "Mild Mint",
    "cn": "慢吞吞薄荷",
    "category": "mint",
    "icon": "mild-mint",
    "price": 3000,
    "bpPrice": 50,
    "bpOnly": true,
    "desc": "把宝可梦的性格变为 Mild。",
    "effect": {
      "kind": "mint",
      "nature": "Mild"
    }
  },
  "modestmint": {
    "id": "modestmint",
    "name": "Modest Mint",
    "cn": "内敛薄荷",
    "category": "mint",
    "icon": "modest-mint",
    "price": 3000,
    "bpPrice": 50,
    "bpOnly": true,
    "desc": "把宝可梦的性格变为 Modest。",
    "effect": {
      "kind": "mint",
      "nature": "Modest"
    }
  },
  "naivemint": {
    "id": "naivemint",
    "name": "Naive Mint",
    "cn": "天真薄荷",
    "category": "mint",
    "icon": "naive-mint",
    "price": 3000,
    "bpPrice": 50,
    "bpOnly": true,
    "desc": "把宝可梦的性格变为 Naive。",
    "effect": {
      "kind": "mint",
      "nature": "Naive"
    }
  },
  "naughtymint": {
    "id": "naughtymint",
    "name": "Naughty Mint",
    "cn": "顽皮薄荷",
    "category": "mint",
    "icon": "naughty-mint",
    "price": 3000,
    "bpPrice": 50,
    "bpOnly": true,
    "desc": "把宝可梦的性格变为 Naughty。",
    "effect": {
      "kind": "mint",
      "nature": "Naughty"
    }
  },
  "quietmint": {
    "id": "quietmint",
    "name": "Quiet Mint",
    "cn": "冷静薄荷",
    "category": "mint",
    "icon": "quiet-mint",
    "price": 3000,
    "bpPrice": 50,
    "bpOnly": true,
    "desc": "把宝可梦的性格变为 Quiet。",
    "effect": {
      "kind": "mint",
      "nature": "Quiet"
    }
  },
  "quirkymint": {
    "id": "quirkymint",
    "name": "Quirky Mint",
    "cn": "浮躁薄荷",
    "category": "mint",
    "icon": "quirky-mint",
    "price": 3000,
    "bpPrice": 50,
    "bpOnly": true,
    "desc": "把宝可梦的性格变为 Quirky。",
    "effect": {
      "kind": "mint",
      "nature": "Quirky"
    }
  },
  "rashmint": {
    "id": "rashmint",
    "name": "Rash Mint",
    "cn": "马虎薄荷",
    "category": "mint",
    "icon": "rash-mint",
    "price": 3000,
    "bpPrice": 50,
    "bpOnly": true,
    "desc": "把宝可梦的性格变为 Rash。",
    "effect": {
      "kind": "mint",
      "nature": "Rash"
    }
  },
  "relaxedmint": {
    "id": "relaxedmint",
    "name": "Relaxed Mint",
    "cn": "悠闲薄荷",
    "category": "mint",
    "icon": "relaxed-mint",
    "price": 3000,
    "bpPrice": 50,
    "bpOnly": true,
    "desc": "把宝可梦的性格变为 Relaxed。",
    "effect": {
      "kind": "mint",
      "nature": "Relaxed"
    }
  },
  "sassymint": {
    "id": "sassymint",
    "name": "Sassy Mint",
    "cn": "自大薄荷",
    "category": "mint",
    "icon": "sassy-mint",
    "price": 3000,
    "bpPrice": 50,
    "bpOnly": true,
    "desc": "把宝可梦的性格变为 Sassy。",
    "effect": {
      "kind": "mint",
      "nature": "Sassy"
    }
  },
  "seriousmint": {
    "id": "seriousmint",
    "name": "Serious Mint",
    "cn": "认真薄荷",
    "category": "mint",
    "icon": "serious-mint",
    "price": 3000,
    "bpPrice": 50,
    "bpOnly": true,
    "desc": "把宝可梦的性格变为 Serious。",
    "effect": {
      "kind": "mint",
      "nature": "Serious"
    }
  },
  "timidmint": {
    "id": "timidmint",
    "name": "Timid Mint",
    "cn": "胆小薄荷",
    "category": "mint",
    "icon": "timid-mint",
    "price": 3000,
    "bpPrice": 50,
    "bpOnly": true,
    "desc": "把宝可梦的性格变为 Timid。",
    "effect": {
      "kind": "mint",
      "nature": "Timid"
    }
  },
  "powerweight": {
    "id": "powerweight",
    "name": "Power Weight",
    "cn": "力量负重",
    "category": "held",
    "icon": "power-weight",
    "price": 2500,
    "bpPrice": null,
    "bpOnly": false,
    "desc": "力量系列携带道具（培育用）。"
  },
  "powerbracer": {
    "id": "powerbracer",
    "name": "Power Bracer",
    "cn": "力量护腕",
    "category": "held",
    "icon": "power-bracer",
    "price": 2500,
    "bpPrice": null,
    "bpOnly": false,
    "desc": "力量系列携带道具（培育用）。"
  },
  "powerbelt": {
    "id": "powerbelt",
    "name": "Power Belt",
    "cn": "力量腰带",
    "category": "held",
    "icon": "power-belt",
    "price": 2500,
    "bpPrice": null,
    "bpOnly": false,
    "desc": "力量系列携带道具（培育用）。"
  },
  "powerlens": {
    "id": "powerlens",
    "name": "Power Lens",
    "cn": "力量镜",
    "category": "held",
    "icon": "power-lens",
    "price": 2500,
    "bpPrice": null,
    "bpOnly": false,
    "desc": "力量系列携带道具（培育用）。"
  },
  "powerband": {
    "id": "powerband",
    "name": "Power Band",
    "cn": "力量束带",
    "category": "held",
    "icon": "power-band",
    "price": 2500,
    "bpPrice": null,
    "bpOnly": false,
    "desc": "力量系列携带道具（培育用）。"
  },
  "poweranklet": {
    "id": "poweranklet",
    "name": "Power Anklet",
    "cn": "力量护踝",
    "category": "held",
    "icon": "power-anklet",
    "price": 2500,
    "bpPrice": null,
    "bpOnly": false,
    "desc": "力量系列携带道具（培育用）。"
  },
  "abomasite": {
    "id": "abomasite",
    "name": "Abomasite",
    "cn": "暴雪王进化石",
    "category": "held",
    "icon": "abomasite",
    "price": null,
    "bpPrice": null,
    "bpOnly": false,
    "desc": "暴雪王专属的超级石，携带后可进行 Mega 进化。",
    "aliases": [
      "abomasit"
    ]
  },
  "absolite": {
    "id": "absolite",
    "name": "Absolite",
    "cn": "阿勃梭鲁进化石",
    "category": "held",
    "icon": "absolite",
    "price": null,
    "bpPrice": null,
    "bpOnly": false,
    "desc": "阿勃梭鲁专属的超级石，携带后可进行 Mega 进化。",
    "aliases": [
      "absolit"
    ]
  },
  "absolitez": {
    "id": "absolitez",
    "name": "Absolite Z",
    "cn": "阿勃梭鲁进化石Z",
    "category": "held",
    "icon": "absolite-z",
    "price": null,
    "bpPrice": null,
    "bpOnly": false,
    "desc": "阿勃梭鲁专属的超级石，携带后可进行 Mega 进化（Z 形态）。",
    "aliases": [
      "absolitz"
    ]
  },
  "adamantcrystal": {
    "id": "adamantcrystal",
    "name": "Adamant Crystal",
    "cn": "金刚宝玉",
    "category": "held",
    "icon": "adamant-crystal",
    "price": null,
    "bpPrice": null,
    "bpOnly": false,
    "desc": "特殊携带道具（Adamant Crystal）。"
  },
  "aerodactylite": {
    "id": "aerodactylite",
    "name": "Aerodactylite",
    "cn": "化石翼龙进化石",
    "category": "held",
    "icon": "aerodactylite",
    "price": null,
    "bpPrice": null,
    "bpOnly": false,
    "desc": "化石翼龙专属的超级石，携带后可进行 Mega 进化。",
    "aliases": [
      "aerodactylit"
    ]
  },
  "aggronite": {
    "id": "aggronite",
    "name": "Aggronite",
    "cn": "波士可多拉进化石",
    "category": "held",
    "icon": "aggronite",
    "price": null,
    "bpPrice": null,
    "bpOnly": false,
    "desc": "波士可多拉专属的超级石，携带后可进行 Mega 进化。",
    "aliases": [
      "aggronit"
    ]
  },
  "alakazite": {
    "id": "alakazite",
    "name": "Alakazite",
    "cn": "胡地进化石",
    "category": "held",
    "icon": "alakazite",
    "price": null,
    "bpPrice": null,
    "bpOnly": false,
    "desc": "胡地专属的超级石，携带后可进行 Mega 进化。",
    "aliases": [
      "alakazit"
    ]
  },
  "aloraichiumz": {
    "id": "aloraichiumz",
    "name": "Aloraichium Z",
    "cn": "阿罗雷Ｚ",
    "category": "held",
    "icon": "aloraichium-z",
    "price": null,
    "bpPrice": null,
    "bpOnly": false,
    "desc": "Z 纯晶，携带后可用于施展对应的 Z 招式。"
  },
  "altarianite": {
    "id": "altarianite",
    "name": "Altarianite",
    "cn": "七夕青鸟进化石",
    "category": "held",
    "icon": "altarianite",
    "price": null,
    "bpPrice": null,
    "bpOnly": false,
    "desc": "七夕青鸟专属的超级石，携带后可进行 Mega 进化。",
    "aliases": [
      "altarianit"
    ]
  },
  "ampharosite": {
    "id": "ampharosite",
    "name": "Ampharosite",
    "cn": "电龙进化石",
    "category": "held",
    "icon": "ampharosite",
    "price": null,
    "bpPrice": null,
    "bpOnly": false,
    "desc": "电龙专属的超级石，携带后可进行 Mega 进化。",
    "aliases": [
      "ampharosit"
    ]
  },
  "audinite": {
    "id": "audinite",
    "name": "Audinite",
    "cn": "差不多娃娃进化石",
    "category": "held",
    "icon": "audinite",
    "price": null,
    "bpPrice": null,
    "bpOnly": false,
    "desc": "差不多娃娃专属的超级石，携带后可进行 Mega 进化。",
    "aliases": [
      "audinit"
    ]
  },
  "banettite": {
    "id": "banettite",
    "name": "Banettite",
    "cn": "诅咒娃娃进化石",
    "category": "held",
    "icon": "banettite",
    "price": null,
    "bpPrice": null,
    "bpOnly": false,
    "desc": "诅咒娃娃专属的超级石，携带后可进行 Mega 进化。",
    "aliases": [
      "banettit"
    ]
  },
  "barbaracite": {
    "id": "barbaracite",
    "name": "Barbaracite",
    "cn": "龟足巨铠进化石",
    "category": "held",
    "icon": "barbaracite",
    "price": null,
    "bpPrice": null,
    "bpOnly": false,
    "desc": "龟足巨铠专属的超级石，携带后可进行 Mega 进化。",
    "aliases": [
      "barbaracit"
    ]
  },
  "baxcalibrite": {
    "id": "baxcalibrite",
    "name": "Baxcalibrite",
    "cn": "戟脊龙进化石",
    "category": "held",
    "icon": "baxcalibrite",
    "price": null,
    "bpPrice": null,
    "bpOnly": false,
    "desc": "戟脊龙专属的超级石，携带后可进行 Mega 进化。",
    "aliases": [
      "baxcalibrit"
    ]
  },
  "beedrillite": {
    "id": "beedrillite",
    "name": "Beedrillite",
    "cn": "大针蜂进化石",
    "category": "held",
    "icon": "beedrillite",
    "price": null,
    "bpPrice": null,
    "bpOnly": false,
    "desc": "大针蜂专属的超级石，携带后可进行 Mega 进化。",
    "aliases": [
      "beedrillit"
    ]
  },
  "blastoisinite": {
    "id": "blastoisinite",
    "name": "Blastoisinite",
    "cn": "水箭龟进化石",
    "category": "held",
    "icon": "blastoisinite",
    "price": null,
    "bpPrice": null,
    "bpOnly": false,
    "desc": "水箭龟专属的超级石，携带后可进行 Mega 进化。",
    "aliases": [
      "blastoisinit"
    ]
  },
  "blazikenite": {
    "id": "blazikenite",
    "name": "Blazikenite",
    "cn": "火焰鸡进化石",
    "category": "held",
    "icon": "blazikenite",
    "price": null,
    "bpPrice": null,
    "bpOnly": false,
    "desc": "火焰鸡专属的超级石，携带后可进行 Mega 进化。",
    "aliases": [
      "blazikenit"
    ]
  },
  "bugmemory": {
    "id": "bugmemory",
    "name": "Bug Memory",
    "cn": "虫子存储碟",
    "category": "held",
    "icon": "bug-memory",
    "price": null,
    "bpPrice": null,
    "bpOnly": false,
    "desc": "特殊携带道具（Bug Memory）。"
  },
  "buginiumz": {
    "id": "buginiumz",
    "name": "Buginium Z",
    "cn": "虫Ｚ",
    "category": "held",
    "icon": "buginium-z",
    "price": null,
    "bpPrice": null,
    "bpOnly": false,
    "desc": "Z 纯晶，携带后可用于施展对应的 Z 招式。"
  },
  "burndrive": {
    "id": "burndrive",
    "name": "Burn Drive",
    "cn": "火焰卡带",
    "category": "held",
    "icon": "burn-drive",
    "price": null,
    "bpPrice": null,
    "bpOnly": false,
    "desc": "特殊携带道具（Burn Drive）。"
  },
  "cameruptite": {
    "id": "cameruptite",
    "name": "Cameruptite",
    "cn": "喷火驼进化石",
    "category": "held",
    "icon": "cameruptite",
    "price": null,
    "bpPrice": null,
    "bpOnly": false,
    "desc": "喷火驼专属的超级石，携带后可进行 Mega 进化。",
    "aliases": [
      "cameruptit"
    ]
  },
  "chandelurite": {
    "id": "chandelurite",
    "name": "Chandelurite",
    "cn": "水晶灯火灵进化石",
    "category": "held",
    "icon": "chandelurite",
    "price": null,
    "bpPrice": null,
    "bpOnly": false,
    "desc": "水晶灯火灵专属的超级石，携带后可进行 Mega 进化。",
    "aliases": [
      "chandelurit"
    ]
  },
  "charizarditex": {
    "id": "charizarditex",
    "name": "Charizardite X",
    "cn": "喷火龙进化石Ｘ",
    "category": "held",
    "icon": "charizardite-x",
    "price": null,
    "bpPrice": null,
    "bpOnly": false,
    "desc": "喷火龙专属的超级石，携带后可进行 Mega 进化。",
    "aliases": [
      "charizarditx"
    ]
  },
  "charizarditey": {
    "id": "charizarditey",
    "name": "Charizardite Y",
    "cn": "喷火龙进化石Ｙ",
    "category": "held",
    "icon": "charizardite-y",
    "price": null,
    "bpPrice": null,
    "bpOnly": false,
    "desc": "喷火龙专属的超级石，携带后可进行 Mega 进化。",
    "aliases": [
      "charizardity"
    ]
  },
  "chesnaughtite": {
    "id": "chesnaughtite",
    "name": "Chesnaughtite",
    "cn": "布里卡隆进化石",
    "category": "held",
    "icon": "chesnaughtite",
    "price": null,
    "bpPrice": null,
    "bpOnly": false,
    "desc": "布里卡隆专属的超级石，携带后可进行 Mega 进化。",
    "aliases": [
      "chesnaughtit"
    ]
  },
  "chilldrive": {
    "id": "chilldrive",
    "name": "Chill Drive",
    "cn": "冰冻卡带",
    "category": "held",
    "icon": "chill-drive",
    "price": null,
    "bpPrice": null,
    "bpOnly": false,
    "desc": "特殊携带道具（Chill Drive）。"
  },
  "chimechite": {
    "id": "chimechite",
    "name": "Chimechite",
    "cn": "风铃铃进化石",
    "category": "held",
    "icon": "chimechite",
    "price": null,
    "bpPrice": null,
    "bpOnly": false,
    "desc": "风铃铃专属的超级石，携带后可进行 Mega 进化。",
    "aliases": [
      "chimechit"
    ]
  },
  "clefablite": {
    "id": "clefablite",
    "name": "Clefablite",
    "cn": "皮可西进化石",
    "category": "held",
    "icon": "clefablite",
    "price": null,
    "bpPrice": null,
    "bpOnly": false,
    "desc": "皮可西专属的超级石，携带后可进行 Mega 进化。",
    "aliases": [
      "clefablit"
    ]
  },
  "cornerstonemask": {
    "id": "cornerstonemask",
    "name": "Cornerstone Mask",
    "cn": "础石面具",
    "category": "held",
    "icon": "cornerstone-mask",
    "price": null,
    "bpPrice": null,
    "bpOnly": false,
    "desc": "特殊携带道具（Cornerstone Mask）。"
  },
  "crabominite": {
    "id": "crabominite",
    "name": "Crabominite",
    "cn": "好胜毛蟹进化石",
    "category": "held",
    "icon": "crabominite",
    "price": null,
    "bpPrice": null,
    "bpOnly": false,
    "desc": "好胜毛蟹专属的超级石，携带后可进行 Mega 进化。",
    "aliases": [
      "crabominit"
    ]
  },
  "crucibellite": {
    "id": "crucibellite",
    "name": "Crucibellite",
    "cn": "Crucibelle进化石",
    "category": "held",
    "icon": "crucibellite",
    "price": null,
    "bpPrice": null,
    "bpOnly": false,
    "desc": "Crucibelle专属的超级石，携带后可进行 Mega 进化。",
    "aliases": [
      "crucibellit"
    ]
  },
  "darkmemory": {
    "id": "darkmemory",
    "name": "Dark Memory",
    "cn": "黑暗存储碟",
    "category": "held",
    "icon": "dark-memory",
    "price": null,
    "bpPrice": null,
    "bpOnly": false,
    "desc": "特殊携带道具（Dark Memory）。"
  },
  "darkiniumz": {
    "id": "darkiniumz",
    "name": "Darkinium Z",
    "cn": "恶Ｚ",
    "category": "held",
    "icon": "darkinium-z",
    "price": null,
    "bpPrice": null,
    "bpOnly": false,
    "desc": "Z 纯晶，携带后可用于施展对应的 Z 招式。"
  },
  "darkranite": {
    "id": "darkranite",
    "name": "Darkranite",
    "cn": "达克莱伊进化石",
    "category": "held",
    "icon": "darkranite",
    "price": null,
    "bpPrice": null,
    "bpOnly": false,
    "desc": "达克莱伊专属的超级石，携带后可进行 Mega 进化。",
    "aliases": [
      "darkranit"
    ]
  },
  "decidiumz": {
    "id": "decidiumz",
    "name": "Decidium Z",
    "cn": "狙射树枭Ｚ",
    "category": "held",
    "icon": "decidium-z",
    "price": null,
    "bpPrice": null,
    "bpOnly": false,
    "desc": "Z 纯晶，携带后可用于施展对应的 Z 招式。"
  },
  "delphoxite": {
    "id": "delphoxite",
    "name": "Delphoxite",
    "cn": "妖火红狐进化石",
    "category": "held",
    "icon": "delphoxite",
    "price": null,
    "bpPrice": null,
    "bpOnly": false,
    "desc": "妖火红狐专属的超级石，携带后可进行 Mega 进化。",
    "aliases": [
      "delphoxit"
    ]
  },
  "diancite": {
    "id": "diancite",
    "name": "Diancite",
    "cn": "蒂安希进化石",
    "category": "held",
    "icon": "diancite",
    "price": null,
    "bpPrice": null,
    "bpOnly": false,
    "desc": "蒂安希专属的超级石，携带后可进行 Mega 进化。",
    "aliases": [
      "diancit"
    ]
  },
  "dousedrive": {
    "id": "dousedrive",
    "name": "Douse Drive",
    "cn": "水流卡带",
    "category": "held",
    "icon": "douse-drive",
    "price": null,
    "bpPrice": null,
    "bpOnly": false,
    "desc": "特殊携带道具（Douse Drive）。"
  },
  "dragalgite": {
    "id": "dragalgite",
    "name": "Dragalgite",
    "cn": "毒藻龙进化石",
    "category": "held",
    "icon": "dragalgite",
    "price": null,
    "bpPrice": null,
    "bpOnly": false,
    "desc": "毒藻龙专属的超级石，携带后可进行 Mega 进化。",
    "aliases": [
      "dragalgit"
    ]
  },
  "dragonmemory": {
    "id": "dragonmemory",
    "name": "Dragon Memory",
    "cn": "龙存储碟",
    "category": "held",
    "icon": "dragon-memory",
    "price": null,
    "bpPrice": null,
    "bpOnly": false,
    "desc": "特殊携带道具（Dragon Memory）。"
  },
  "dragoninite": {
    "id": "dragoninite",
    "name": "Dragoninite",
    "cn": "快龙进化石",
    "category": "held",
    "icon": "dragoninite",
    "price": null,
    "bpPrice": null,
    "bpOnly": false,
    "desc": "快龙专属的超级石，携带后可进行 Mega 进化。",
    "aliases": [
      "dragoninit"
    ]
  },
  "dragoniumz": {
    "id": "dragoniumz",
    "name": "Dragonium Z",
    "cn": "龙Ｚ",
    "category": "held",
    "icon": "dragonium-z",
    "price": null,
    "bpPrice": null,
    "bpOnly": false,
    "desc": "Z 纯晶，携带后可用于施展对应的 Z 招式。"
  },
  "drampanite": {
    "id": "drampanite",
    "name": "Drampanite",
    "cn": "老翁龙进化石",
    "category": "held",
    "icon": "drampanite",
    "price": null,
    "bpPrice": null,
    "bpOnly": false,
    "desc": "老翁龙专属的超级石，携带后可进行 Mega 进化。",
    "aliases": [
      "drampanit"
    ]
  },
  "eelektrossite": {
    "id": "eelektrossite",
    "name": "Eelektrossite",
    "cn": "麻麻鳗鱼王进化石",
    "category": "held",
    "icon": "eelektrossite",
    "price": null,
    "bpPrice": null,
    "bpOnly": false,
    "desc": "麻麻鳗鱼王专属的超级石，携带后可进行 Mega 进化。",
    "aliases": [
      "eelektrossit"
    ]
  },
  "electricmemory": {
    "id": "electricmemory",
    "name": "Electric Memory",
    "cn": "电子存储碟",
    "category": "held",
    "icon": "electric-memory",
    "price": null,
    "bpPrice": null,
    "bpOnly": false,
    "desc": "特殊携带道具（Electric Memory）。"
  },
  "electriumz": {
    "id": "electriumz",
    "name": "Electrium Z",
    "cn": "电Ｚ",
    "category": "held",
    "icon": "electrium-z",
    "price": null,
    "bpPrice": null,
    "bpOnly": false,
    "desc": "Z 纯晶，携带后可用于施展对应的 Z 招式。"
  },
  "emboarite": {
    "id": "emboarite",
    "name": "Emboarite",
    "cn": "炎武王进化石",
    "category": "held",
    "icon": "emboarite",
    "price": null,
    "bpPrice": null,
    "bpOnly": false,
    "desc": "炎武王专属的超级石，携带后可进行 Mega 进化。",
    "aliases": [
      "emboarit"
    ]
  },
  "excadrite": {
    "id": "excadrite",
    "name": "Excadrite",
    "cn": "龙头地鼠进化石",
    "category": "held",
    "icon": "excadrite",
    "price": null,
    "bpPrice": null,
    "bpOnly": false,
    "desc": "龙头地鼠专属的超级石，携带后可进行 Mega 进化。",
    "aliases": [
      "excadrit"
    ]
  },
  "fairiumz": {
    "id": "fairiumz",
    "name": "Fairium Z",
    "cn": "妖精Ｚ",
    "category": "held",
    "icon": "fairium-z",
    "price": null,
    "bpPrice": null,
    "bpOnly": false,
    "desc": "Z 纯晶，携带后可用于施展对应的 Z 招式。"
  },
  "fairymemory": {
    "id": "fairymemory",
    "name": "Fairy Memory",
    "cn": "妖精存储碟",
    "category": "held",
    "icon": "fairy-memory",
    "price": null,
    "bpPrice": null,
    "bpOnly": false,
    "desc": "特殊携带道具（Fairy Memory）。"
  },
  "falinksite": {
    "id": "falinksite",
    "name": "Falinksite",
    "cn": "列阵兵进化石",
    "category": "held",
    "icon": "falinksite",
    "price": null,
    "bpPrice": null,
    "bpOnly": false,
    "desc": "列阵兵专属的超级石，携带后可进行 Mega 进化。",
    "aliases": [
      "falinksit"
    ]
  },
  "feraligite": {
    "id": "feraligite",
    "name": "Feraligite",
    "cn": "大力鳄进化石",
    "category": "held",
    "icon": "feraligite",
    "price": null,
    "bpPrice": null,
    "bpOnly": false,
    "desc": "大力鳄专属的超级石，携带后可进行 Mega 进化。",
    "aliases": [
      "feraligit"
    ]
  },
  "fightingmemory": {
    "id": "fightingmemory",
    "name": "Fighting Memory",
    "cn": "战斗存储碟",
    "category": "held",
    "icon": "fighting-memory",
    "price": null,
    "bpPrice": null,
    "bpOnly": false,
    "desc": "特殊携带道具（Fighting Memory）。"
  },
  "fightiniumz": {
    "id": "fightiniumz",
    "name": "Fightinium Z",
    "cn": "格斗Ｚ",
    "category": "held",
    "icon": "fightinium-z",
    "price": null,
    "bpPrice": null,
    "bpOnly": false,
    "desc": "Z 纯晶，携带后可用于施展对应的 Z 招式。"
  },
  "firememory": {
    "id": "firememory",
    "name": "Fire Memory",
    "cn": "火焰存储碟",
    "category": "held",
    "icon": "fire-memory",
    "price": null,
    "bpPrice": null,
    "bpOnly": false,
    "desc": "特殊携带道具（Fire Memory）。"
  },
  "firiumz": {
    "id": "firiumz",
    "name": "Firium Z",
    "cn": "火Ｚ",
    "category": "held",
    "icon": "firium-z",
    "price": null,
    "bpPrice": null,
    "bpOnly": false,
    "desc": "Z 纯晶，携带后可用于施展对应的 Z 招式。"
  },
  "floettite": {
    "id": "floettite",
    "name": "Floettite",
    "cn": "花叶蒂进化石",
    "category": "held",
    "icon": "floettite",
    "price": null,
    "bpPrice": null,
    "bpOnly": false,
    "desc": "花叶蒂专属的超级石，携带后可进行 Mega 进化。",
    "aliases": [
      "floettit"
    ]
  },
  "flyingmemory": {
    "id": "flyingmemory",
    "name": "Flying Memory",
    "cn": "飞翔存储碟",
    "category": "held",
    "icon": "flying-memory",
    "price": null,
    "bpPrice": null,
    "bpOnly": false,
    "desc": "特殊携带道具（Flying Memory）。"
  },
  "flyiniumz": {
    "id": "flyiniumz",
    "name": "Flyinium Z",
    "cn": "飞行Ｚ",
    "category": "held",
    "icon": "flyinium-z",
    "price": null,
    "bpPrice": null,
    "bpOnly": false,
    "desc": "Z 纯晶，携带后可用于施展对应的 Z 招式。"
  },
  "froslassite": {
    "id": "froslassite",
    "name": "Froslassite",
    "cn": "雪妖女进化石",
    "category": "held",
    "icon": "froslassite",
    "price": null,
    "bpPrice": null,
    "bpOnly": false,
    "desc": "雪妖女专属的超级石，携带后可进行 Mega 进化。",
    "aliases": [
      "froslassit"
    ]
  },
  "galladite": {
    "id": "galladite",
    "name": "Galladite",
    "cn": "艾路雷朵进化石",
    "category": "held",
    "icon": "galladite",
    "price": null,
    "bpPrice": null,
    "bpOnly": false,
    "desc": "艾路雷朵专属的超级石，携带后可进行 Mega 进化。",
    "aliases": [
      "galladit"
    ]
  },
  "garchompite": {
    "id": "garchompite",
    "name": "Garchompite",
    "cn": "烈咬陆鲨进化石",
    "category": "held",
    "icon": "garchompite",
    "price": null,
    "bpPrice": null,
    "bpOnly": false,
    "desc": "烈咬陆鲨专属的超级石，携带后可进行 Mega 进化。",
    "aliases": [
      "garchompit"
    ]
  },
  "garchompitez": {
    "id": "garchompitez",
    "name": "Garchompite Z",
    "cn": "烈咬陆鲨进化石Z",
    "category": "held",
    "icon": "garchompite-z",
    "price": null,
    "bpPrice": null,
    "bpOnly": false,
    "desc": "烈咬陆鲨专属的超级石，携带后可进行 Mega 进化（Z 形态）。",
    "aliases": [
      "garchompitz"
    ]
  },
  "gardevoirite": {
    "id": "gardevoirite",
    "name": "Gardevoirite",
    "cn": "沙奈朵进化石",
    "category": "held",
    "icon": "gardevoirite",
    "price": null,
    "bpPrice": null,
    "bpOnly": false,
    "desc": "沙奈朵专属的超级石，携带后可进行 Mega 进化。",
    "aliases": [
      "gardevoirit"
    ]
  },
  "gengarite": {
    "id": "gengarite",
    "name": "Gengarite",
    "cn": "耿鬼进化石",
    "category": "held",
    "icon": "gengarite",
    "price": null,
    "bpPrice": null,
    "bpOnly": false,
    "desc": "耿鬼专属的超级石，携带后可进行 Mega 进化。",
    "aliases": [
      "gengarit"
    ]
  },
  "ghostmemory": {
    "id": "ghostmemory",
    "name": "Ghost Memory",
    "cn": "幽灵存储碟",
    "category": "held",
    "icon": "ghost-memory",
    "price": null,
    "bpPrice": null,
    "bpOnly": false,
    "desc": "特殊携带道具（Ghost Memory）。"
  },
  "ghostiumz": {
    "id": "ghostiumz",
    "name": "Ghostium Z",
    "cn": "幽灵Ｚ",
    "category": "held",
    "icon": "ghostium-z",
    "price": null,
    "bpPrice": null,
    "bpOnly": false,
    "desc": "Z 纯晶，携带后可用于施展对应的 Z 招式。"
  },
  "glalitite": {
    "id": "glalitite",
    "name": "Glalitite",
    "cn": "冰鬼护进化石",
    "category": "held",
    "icon": "glalitite",
    "price": null,
    "bpPrice": null,
    "bpOnly": false,
    "desc": "冰鬼护专属的超级石，携带后可进行 Mega 进化。",
    "aliases": [
      "glalitit"
    ]
  },
  "glimmoranite": {
    "id": "glimmoranite",
    "name": "Glimmoranite",
    "cn": "晶光花进化石",
    "category": "held",
    "icon": "glimmoranite",
    "price": null,
    "bpPrice": null,
    "bpOnly": false,
    "desc": "晶光花专属的超级石，携带后可进行 Mega 进化。",
    "aliases": [
      "glimmoranit"
    ]
  },
  "golisopite": {
    "id": "golisopite",
    "name": "Golisopite",
    "cn": "具甲武者进化石",
    "category": "held",
    "icon": "golisopite",
    "price": null,
    "bpPrice": null,
    "bpOnly": false,
    "desc": "具甲武者专属的超级石，携带后可进行 Mega 进化。",
    "aliases": [
      "golisopit"
    ]
  },
  "golurkite": {
    "id": "golurkite",
    "name": "Golurkite",
    "cn": "泥偶巨人进化石",
    "category": "held",
    "icon": "golurkite",
    "price": null,
    "bpPrice": null,
    "bpOnly": false,
    "desc": "泥偶巨人专属的超级石，携带后可进行 Mega 进化。",
    "aliases": [
      "golurkit"
    ]
  },
  "grassmemory": {
    "id": "grassmemory",
    "name": "Grass Memory",
    "cn": "青草存储碟",
    "category": "held",
    "icon": "grass-memory",
    "price": null,
    "bpPrice": null,
    "bpOnly": false,
    "desc": "特殊携带道具（Grass Memory）。"
  },
  "grassiumz": {
    "id": "grassiumz",
    "name": "Grassium Z",
    "cn": "草Ｚ",
    "category": "held",
    "icon": "grassium-z",
    "price": null,
    "bpPrice": null,
    "bpOnly": false,
    "desc": "Z 纯晶，携带后可用于施展对应的 Z 招式。"
  },
  "greninjite": {
    "id": "greninjite",
    "name": "Greninjite",
    "cn": "甲贺忍蛙进化石",
    "category": "held",
    "icon": "greninjite",
    "price": null,
    "bpPrice": null,
    "bpOnly": false,
    "desc": "甲贺忍蛙专属的超级石，携带后可进行 Mega 进化。",
    "aliases": [
      "greninjit"
    ]
  },
  "griseouscore": {
    "id": "griseouscore",
    "name": "Griseous Core",
    "cn": "白金宝玉",
    "category": "held",
    "icon": "griseous-core",
    "price": null,
    "bpPrice": null,
    "bpOnly": false,
    "desc": "特殊携带道具（Griseous Core）。"
  },
  "groundmemory": {
    "id": "groundmemory",
    "name": "Ground Memory",
    "cn": "大地存储碟",
    "category": "held",
    "icon": "ground-memory",
    "price": null,
    "bpPrice": null,
    "bpOnly": false,
    "desc": "特殊携带道具（Ground Memory）。"
  },
  "groundiumz": {
    "id": "groundiumz",
    "name": "Groundium Z",
    "cn": "地面Ｚ",
    "category": "held",
    "icon": "groundium-z",
    "price": null,
    "bpPrice": null,
    "bpOnly": false,
    "desc": "Z 纯晶，携带后可用于施展对应的 Z 招式。"
  },
  "gyaradosite": {
    "id": "gyaradosite",
    "name": "Gyaradosite",
    "cn": "暴鲤龙进化石",
    "category": "held",
    "icon": "gyaradosite",
    "price": null,
    "bpPrice": null,
    "bpOnly": false,
    "desc": "暴鲤龙专属的超级石，携带后可进行 Mega 进化。",
    "aliases": [
      "gyaradosit"
    ]
  },
  "hawluchanite": {
    "id": "hawluchanite",
    "name": "Hawluchanite",
    "cn": "摔角鹰人进化石",
    "category": "held",
    "icon": "hawluchanite",
    "price": null,
    "bpPrice": null,
    "bpOnly": false,
    "desc": "摔角鹰人专属的超级石，携带后可进行 Mega 进化。",
    "aliases": [
      "hawluchanit"
    ]
  },
  "hearthflamemask": {
    "id": "hearthflamemask",
    "name": "Hearthflame Mask",
    "cn": "火灶面具",
    "category": "held",
    "icon": "hearthflame-mask",
    "price": null,
    "bpPrice": null,
    "bpOnly": false,
    "desc": "特殊携带道具（Hearthflame Mask）。"
  },
  "heatranite": {
    "id": "heatranite",
    "name": "Heatranite",
    "cn": "席多蓝恩进化石",
    "category": "held",
    "icon": "heatranite",
    "price": null,
    "bpPrice": null,
    "bpOnly": false,
    "desc": "席多蓝恩专属的超级石，携带后可进行 Mega 进化。",
    "aliases": [
      "heatranit"
    ]
  },
  "heracronite": {
    "id": "heracronite",
    "name": "Heracronite",
    "cn": "赫拉克罗斯进化石",
    "category": "held",
    "icon": "heracronite",
    "price": null,
    "bpPrice": null,
    "bpOnly": false,
    "desc": "赫拉克罗斯专属的超级石，携带后可进行 Mega 进化。",
    "aliases": [
      "heracronit"
    ]
  },
  "houndoominite": {
    "id": "houndoominite",
    "name": "Houndoominite",
    "cn": "黑鲁加进化石",
    "category": "held",
    "icon": "houndoominite",
    "price": null,
    "bpPrice": null,
    "bpOnly": false,
    "desc": "黑鲁加专属的超级石，携带后可进行 Mega 进化。",
    "aliases": [
      "houndoominit"
    ]
  },
  "icememory": {
    "id": "icememory",
    "name": "Ice Memory",
    "cn": "冰雪存储碟",
    "category": "held",
    "icon": "ice-memory",
    "price": null,
    "bpPrice": null,
    "bpOnly": false,
    "desc": "特殊携带道具（Ice Memory）。"
  },
  "iciumz": {
    "id": "iciumz",
    "name": "Icium Z",
    "cn": "冰Ｚ",
    "category": "held",
    "icon": "icium-z",
    "price": null,
    "bpPrice": null,
    "bpOnly": false,
    "desc": "Z 纯晶，携带后可用于施展对应的 Z 招式。"
  },
  "inciniumz": {
    "id": "inciniumz",
    "name": "Incinium Z",
    "cn": "炽焰咆哮虎Ｚ",
    "category": "held",
    "icon": "incinium-z",
    "price": null,
    "bpPrice": null,
    "bpOnly": false,
    "desc": "Z 纯晶，携带后可用于施展对应的 Z 招式。"
  },
  "kangaskhanite": {
    "id": "kangaskhanite",
    "name": "Kangaskhanite",
    "cn": "袋兽进化石",
    "category": "held",
    "icon": "kangaskhanite",
    "price": null,
    "bpPrice": null,
    "bpOnly": false,
    "desc": "袋兽专属的超级石，携带后可进行 Mega 进化。",
    "aliases": [
      "kangaskhanit"
    ]
  },
  "kommoniumz": {
    "id": "kommoniumz",
    "name": "Kommonium Z",
    "cn": "杖尾鳞甲龙Ｚ",
    "category": "held",
    "icon": "kommonium-z",
    "price": null,
    "bpPrice": null,
    "bpOnly": false,
    "desc": "Z 纯晶，携带后可用于施展对应的 Z 招式。"
  },
  "latiasite": {
    "id": "latiasite",
    "name": "Latiasite",
    "cn": "拉帝亚斯进化石",
    "category": "held",
    "icon": "latiasite",
    "price": null,
    "bpPrice": null,
    "bpOnly": false,
    "desc": "拉帝亚斯专属的超级石，携带后可进行 Mega 进化。",
    "aliases": [
      "latiasit"
    ]
  },
  "latiosite": {
    "id": "latiosite",
    "name": "Latiosite",
    "cn": "拉帝欧斯进化石",
    "category": "held",
    "icon": "latiosite",
    "price": null,
    "bpPrice": null,
    "bpOnly": false,
    "desc": "拉帝欧斯专属的超级石，携带后可进行 Mega 进化。",
    "aliases": [
      "latiosit"
    ]
  },
  "lopunnite": {
    "id": "lopunnite",
    "name": "Lopunnite",
    "cn": "长耳兔进化石",
    "category": "held",
    "icon": "lopunnite",
    "price": null,
    "bpPrice": null,
    "bpOnly": false,
    "desc": "长耳兔专属的超级石，携带后可进行 Mega 进化。",
    "aliases": [
      "lopunnit"
    ]
  },
  "lucarionite": {
    "id": "lucarionite",
    "name": "Lucarionite",
    "cn": "路卡利欧进化石",
    "category": "held",
    "icon": "lucarionite",
    "price": null,
    "bpPrice": null,
    "bpOnly": false,
    "desc": "路卡利欧专属的超级石，携带后可进行 Mega 进化。",
    "aliases": [
      "lucarionit"
    ]
  },
  "lucarionitez": {
    "id": "lucarionitez",
    "name": "Lucarionite Z",
    "cn": "路卡利欧进化石Z",
    "category": "held",
    "icon": "lucarionite-z",
    "price": null,
    "bpPrice": null,
    "bpOnly": false,
    "desc": "路卡利欧专属的超级石，携带后可进行 Mega 进化（Z 形态）。",
    "aliases": [
      "lucarionitz"
    ]
  },
  "lunaliumz": {
    "id": "lunaliumz",
    "name": "Lunalium Z",
    "cn": "露奈雅拉Ｚ",
    "category": "held",
    "icon": "lunalium-z",
    "price": null,
    "bpPrice": null,
    "bpOnly": false,
    "desc": "Z 纯晶，携带后可用于施展对应的 Z 招式。"
  },
  "lustrousglobe": {
    "id": "lustrousglobe",
    "name": "Lustrous Globe",
    "cn": "白玉宝玉",
    "category": "held",
    "icon": "lustrous-globe",
    "price": null,
    "bpPrice": null,
    "bpOnly": false,
    "desc": "特殊携带道具（Lustrous Globe）。"
  },
  "lycaniumz": {
    "id": "lycaniumz",
    "name": "Lycanium Z",
    "cn": "鬃岩狼人Ｚ",
    "category": "held",
    "icon": "lycanium-z",
    "price": null,
    "bpPrice": null,
    "bpOnly": false,
    "desc": "Z 纯晶，携带后可用于施展对应的 Z 招式。"
  },
  "magearnite": {
    "id": "magearnite",
    "name": "Magearnite",
    "cn": "玛机雅娜进化石",
    "category": "held",
    "icon": "magearnite",
    "price": null,
    "bpPrice": null,
    "bpOnly": false,
    "desc": "玛机雅娜专属的超级石，携带后可进行 Mega 进化。",
    "aliases": [
      "magearnit"
    ]
  },
  "malamarite": {
    "id": "malamarite",
    "name": "Malamarite",
    "cn": "乌贼王进化石",
    "category": "held",
    "icon": "malamarite",
    "price": null,
    "bpPrice": null,
    "bpOnly": false,
    "desc": "乌贼王专属的超级石，携带后可进行 Mega 进化。",
    "aliases": [
      "malamarit"
    ]
  },
  "manectite": {
    "id": "manectite",
    "name": "Manectite",
    "cn": "雷电兽进化石",
    "category": "held",
    "icon": "manectite",
    "price": null,
    "bpPrice": null,
    "bpOnly": false,
    "desc": "雷电兽专属的超级石，携带后可进行 Mega 进化。",
    "aliases": [
      "manectit"
    ]
  },
  "marshadiumz": {
    "id": "marshadiumz",
    "name": "Marshadium Z",
    "cn": "玛夏多Ｚ",
    "category": "held",
    "icon": "marshadium-z",
    "price": null,
    "bpPrice": null,
    "bpOnly": false,
    "desc": "Z 纯晶，携带后可用于施展对应的 Z 招式。"
  },
  "mawilite": {
    "id": "mawilite",
    "name": "Mawilite",
    "cn": "大嘴娃进化石",
    "category": "held",
    "icon": "mawilite",
    "price": null,
    "bpPrice": null,
    "bpOnly": false,
    "desc": "大嘴娃专属的超级石，携带后可进行 Mega 进化。",
    "aliases": [
      "mawilit"
    ]
  },
  "medichamite": {
    "id": "medichamite",
    "name": "Medichamite",
    "cn": "恰雷姆进化石",
    "category": "held",
    "icon": "medichamite",
    "price": null,
    "bpPrice": null,
    "bpOnly": false,
    "desc": "恰雷姆专属的超级石，携带后可进行 Mega 进化。",
    "aliases": [
      "medichamit"
    ]
  },
  "meganiumite": {
    "id": "meganiumite",
    "name": "Meganiumite",
    "cn": "大竺葵进化石",
    "category": "held",
    "icon": "meganiumite",
    "price": null,
    "bpPrice": null,
    "bpOnly": false,
    "desc": "大竺葵专属的超级石，携带后可进行 Mega 进化。",
    "aliases": [
      "meganiumit"
    ]
  },
  "meowsticite": {
    "id": "meowsticite",
    "name": "Meowsticite",
    "cn": "超能妙喵进化石",
    "category": "held",
    "icon": "meowsticite",
    "price": null,
    "bpPrice": null,
    "bpOnly": false,
    "desc": "超能妙喵专属的超级石，携带后可进行 Mega 进化。",
    "aliases": [
      "meowsticit"
    ]
  },
  "metagrossite": {
    "id": "metagrossite",
    "name": "Metagrossite",
    "cn": "巨金怪进化石",
    "category": "held",
    "icon": "metagrossite",
    "price": null,
    "bpPrice": null,
    "bpOnly": false,
    "desc": "巨金怪专属的超级石，携带后可进行 Mega 进化。",
    "aliases": [
      "metagrossit"
    ]
  },
  "mewniumz": {
    "id": "mewniumz",
    "name": "Mewnium Z",
    "cn": "梦幻Ｚ",
    "category": "held",
    "icon": "mewnium-z",
    "price": null,
    "bpPrice": null,
    "bpOnly": false,
    "desc": "Z 纯晶，携带后可用于施展对应的 Z 招式。"
  },
  "mewtwonitex": {
    "id": "mewtwonitex",
    "name": "Mewtwonite X",
    "cn": "超梦进化石Ｘ",
    "category": "held",
    "icon": "mewtwonite-x",
    "price": null,
    "bpPrice": null,
    "bpOnly": false,
    "desc": "超梦专属的超级石，携带后可进行 Mega 进化。",
    "aliases": [
      "mewtwonitx"
    ]
  },
  "mewtwonitey": {
    "id": "mewtwonitey",
    "name": "Mewtwonite Y",
    "cn": "超梦进化石Ｙ",
    "category": "held",
    "icon": "mewtwonite-y",
    "price": null,
    "bpPrice": null,
    "bpOnly": false,
    "desc": "超梦专属的超级石，携带后可进行 Mega 进化。",
    "aliases": [
      "mewtwonity"
    ]
  },
  "mimikiumz": {
    "id": "mimikiumz",
    "name": "Mimikium Z",
    "cn": "谜拟ＱＺ",
    "category": "held",
    "icon": "mimikium-z",
    "price": null,
    "bpPrice": null,
    "bpOnly": false,
    "desc": "Z 纯晶，携带后可用于施展对应的 Z 招式。"
  },
  "normaliumz": {
    "id": "normaliumz",
    "name": "Normalium Z",
    "cn": "一般Ｚ",
    "category": "held",
    "icon": "normalium-z",
    "price": null,
    "bpPrice": null,
    "bpOnly": false,
    "desc": "Z 纯晶，携带后可用于施展对应的 Z 招式。"
  },
  "pidgeotite": {
    "id": "pidgeotite",
    "name": "Pidgeotite",
    "cn": "大比鸟进化石",
    "category": "held",
    "icon": "pidgeotite",
    "price": null,
    "bpPrice": null,
    "bpOnly": false,
    "desc": "大比鸟专属的超级石，携带后可进行 Mega 进化。",
    "aliases": [
      "pidgeotit"
    ]
  },
  "pikaniumz": {
    "id": "pikaniumz",
    "name": "Pikanium Z",
    "cn": "皮卡丘Ｚ",
    "category": "held",
    "icon": "pikanium-z",
    "price": null,
    "bpPrice": null,
    "bpOnly": false,
    "desc": "Z 纯晶，携带后可用于施展对应的 Z 招式。"
  },
  "pikashuniumz": {
    "id": "pikashuniumz",
    "name": "Pikashunium Z",
    "cn": "智皮卡Ｚ",
    "category": "held",
    "icon": "pikashunium-z",
    "price": null,
    "bpPrice": null,
    "bpOnly": false,
    "desc": "Z 纯晶，携带后可用于施展对应的 Z 招式。"
  },
  "pinsirite": {
    "id": "pinsirite",
    "name": "Pinsirite",
    "cn": "凯罗斯进化石",
    "category": "held",
    "icon": "pinsirite",
    "price": null,
    "bpPrice": null,
    "bpOnly": false,
    "desc": "凯罗斯专属的超级石，携带后可进行 Mega 进化。",
    "aliases": [
      "pinsirit"
    ]
  },
  "poisonmemory": {
    "id": "poisonmemory",
    "name": "Poison Memory",
    "cn": "毒存储碟",
    "category": "held",
    "icon": "poison-memory",
    "price": null,
    "bpPrice": null,
    "bpOnly": false,
    "desc": "特殊携带道具（Poison Memory）。"
  },
  "poisoniumz": {
    "id": "poisoniumz",
    "name": "Poisonium Z",
    "cn": "毒Ｚ",
    "category": "held",
    "icon": "poisonium-z",
    "price": null,
    "bpPrice": null,
    "bpOnly": false,
    "desc": "Z 纯晶，携带后可用于施展对应的 Z 招式。"
  },
  "primariumz": {
    "id": "primariumz",
    "name": "Primarium Z",
    "cn": "西狮海壬Ｚ",
    "category": "held",
    "icon": "primarium-z",
    "price": null,
    "bpPrice": null,
    "bpOnly": false,
    "desc": "Z 纯晶，携带后可用于施展对应的 Z 招式。"
  },
  "psychicmemory": {
    "id": "psychicmemory",
    "name": "Psychic Memory",
    "cn": "精神存储碟",
    "category": "held",
    "icon": "psychic-memory",
    "price": null,
    "bpPrice": null,
    "bpOnly": false,
    "desc": "特殊携带道具（Psychic Memory）。"
  },
  "psychiumz": {
    "id": "psychiumz",
    "name": "Psychium Z",
    "cn": "超能力Ｚ",
    "category": "held",
    "icon": "psychium-z",
    "price": null,
    "bpPrice": null,
    "bpOnly": false,
    "desc": "Z 纯晶，携带后可用于施展对应的 Z 招式。"
  },
  "pyroarite": {
    "id": "pyroarite",
    "name": "Pyroarite",
    "cn": "火炎狮进化石",
    "category": "held",
    "icon": "pyroarite",
    "price": null,
    "bpPrice": null,
    "bpOnly": false,
    "desc": "火炎狮专属的超级石，携带后可进行 Mega 进化。",
    "aliases": [
      "pyroarit"
    ]
  },
  "raichunitex": {
    "id": "raichunitex",
    "name": "Raichunite X",
    "cn": "雷丘进化石X",
    "category": "held",
    "icon": "raichunite-x",
    "price": null,
    "bpPrice": null,
    "bpOnly": false,
    "desc": "雷丘专属的超级石，携带后可进行 Mega 进化。",
    "aliases": [
      "raichunitx"
    ]
  },
  "raichunitey": {
    "id": "raichunitey",
    "name": "Raichunite Y",
    "cn": "雷丘进化石Y",
    "category": "held",
    "icon": "raichunite-y",
    "price": null,
    "bpPrice": null,
    "bpOnly": false,
    "desc": "雷丘专属的超级石，携带后可进行 Mega 进化。",
    "aliases": [
      "raichunity"
    ]
  },
  "rockmemory": {
    "id": "rockmemory",
    "name": "Rock Memory",
    "cn": "岩石存储碟",
    "category": "held",
    "icon": "rock-memory",
    "price": null,
    "bpPrice": null,
    "bpOnly": false,
    "desc": "特殊携带道具（Rock Memory）。"
  },
  "rockiumz": {
    "id": "rockiumz",
    "name": "Rockium Z",
    "cn": "岩石Ｚ",
    "category": "held",
    "icon": "rockium-z",
    "price": null,
    "bpPrice": null,
    "bpOnly": false,
    "desc": "Z 纯晶，携带后可用于施展对应的 Z 招式。"
  },
  "sablenite": {
    "id": "sablenite",
    "name": "Sablenite",
    "cn": "勾魂眼进化石",
    "category": "held",
    "icon": "sablenite",
    "price": null,
    "bpPrice": null,
    "bpOnly": false,
    "desc": "勾魂眼专属的超级石，携带后可进行 Mega 进化。",
    "aliases": [
      "sablenit"
    ]
  },
  "salamencite": {
    "id": "salamencite",
    "name": "Salamencite",
    "cn": "暴飞龙进化石",
    "category": "held",
    "icon": "salamencite",
    "price": null,
    "bpPrice": null,
    "bpOnly": false,
    "desc": "暴飞龙专属的超级石，携带后可进行 Mega 进化。",
    "aliases": [
      "salamencit"
    ]
  },
  "sceptilite": {
    "id": "sceptilite",
    "name": "Sceptilite",
    "cn": "蜥蜴王进化石",
    "category": "held",
    "icon": "sceptilite",
    "price": null,
    "bpPrice": null,
    "bpOnly": false,
    "desc": "蜥蜴王专属的超级石，携带后可进行 Mega 进化。",
    "aliases": [
      "sceptilit"
    ]
  },
  "scizorite": {
    "id": "scizorite",
    "name": "Scizorite",
    "cn": "巨钳螳螂进化石",
    "category": "held",
    "icon": "scizorite",
    "price": null,
    "bpPrice": null,
    "bpOnly": false,
    "desc": "巨钳螳螂专属的超级石，携带后可进行 Mega 进化。",
    "aliases": [
      "scizorit"
    ]
  },
  "scolipite": {
    "id": "scolipite",
    "name": "Scolipite",
    "cn": "蜈蚣王进化石",
    "category": "held",
    "icon": "scolipite",
    "price": null,
    "bpPrice": null,
    "bpOnly": false,
    "desc": "蜈蚣王专属的超级石，携带后可进行 Mega 进化。",
    "aliases": [
      "scolipit"
    ]
  },
  "scovillainite": {
    "id": "scovillainite",
    "name": "Scovillainite",
    "cn": "狠辣椒进化石",
    "category": "held",
    "icon": "scovillainite",
    "price": null,
    "bpPrice": null,
    "bpOnly": false,
    "desc": "狠辣椒专属的超级石，携带后可进行 Mega 进化。",
    "aliases": [
      "scovillainit"
    ]
  },
  "scraftinite": {
    "id": "scraftinite",
    "name": "Scraftinite",
    "cn": "头巾混混进化石",
    "category": "held",
    "icon": "scraftinite",
    "price": null,
    "bpPrice": null,
    "bpOnly": false,
    "desc": "头巾混混专属的超级石，携带后可进行 Mega 进化。",
    "aliases": [
      "scraftinit"
    ]
  },
  "sharpedonite": {
    "id": "sharpedonite",
    "name": "Sharpedonite",
    "cn": "巨牙鲨进化石",
    "category": "held",
    "icon": "sharpedonite",
    "price": null,
    "bpPrice": null,
    "bpOnly": false,
    "desc": "巨牙鲨专属的超级石，携带后可进行 Mega 进化。",
    "aliases": [
      "sharpedonit"
    ]
  },
  "shockdrive": {
    "id": "shockdrive",
    "name": "Shock Drive",
    "cn": "闪电卡带",
    "category": "held",
    "icon": "shock-drive",
    "price": null,
    "bpPrice": null,
    "bpOnly": false,
    "desc": "特殊携带道具（Shock Drive）。"
  },
  "skarmorite": {
    "id": "skarmorite",
    "name": "Skarmorite",
    "cn": "盔甲鸟进化石",
    "category": "held",
    "icon": "skarmorite",
    "price": null,
    "bpPrice": null,
    "bpOnly": false,
    "desc": "盔甲鸟专属的超级石，携带后可进行 Mega 进化。",
    "aliases": [
      "skarmorit"
    ]
  },
  "slowbronite": {
    "id": "slowbronite",
    "name": "Slowbronite",
    "cn": "呆壳兽进化石",
    "category": "held",
    "icon": "slowbronite",
    "price": null,
    "bpPrice": null,
    "bpOnly": false,
    "desc": "呆壳兽专属的超级石，携带后可进行 Mega 进化。",
    "aliases": [
      "slowbronit"
    ]
  },
  "snorliumz": {
    "id": "snorliumz",
    "name": "Snorlium Z",
    "cn": "卡比兽Ｚ",
    "category": "held",
    "icon": "snorlium-z",
    "price": null,
    "bpPrice": null,
    "bpOnly": false,
    "desc": "Z 纯晶，携带后可用于施展对应的 Z 招式。"
  },
  "solganiumz": {
    "id": "solganiumz",
    "name": "Solganium Z",
    "cn": "索尔迦雷欧Ｚ",
    "category": "held",
    "icon": "solganium-z",
    "price": null,
    "bpPrice": null,
    "bpOnly": false,
    "desc": "Z 纯晶，携带后可用于施展对应的 Z 招式。"
  },
  "staraptite": {
    "id": "staraptite",
    "name": "Staraptite",
    "cn": "姆克鹰进化石",
    "category": "held",
    "icon": "staraptite",
    "price": null,
    "bpPrice": null,
    "bpOnly": false,
    "desc": "姆克鹰专属的超级石，携带后可进行 Mega 进化。",
    "aliases": [
      "staraptit"
    ]
  },
  "starminite": {
    "id": "starminite",
    "name": "Starminite",
    "cn": "宝石海星进化石",
    "category": "held",
    "icon": "starminite",
    "price": null,
    "bpPrice": null,
    "bpOnly": false,
    "desc": "宝石海星专属的超级石，携带后可进行 Mega 进化。",
    "aliases": [
      "starminit"
    ]
  },
  "steelmemory": {
    "id": "steelmemory",
    "name": "Steel Memory",
    "cn": "钢铁存储碟",
    "category": "held",
    "icon": "steel-memory",
    "price": null,
    "bpPrice": null,
    "bpOnly": false,
    "desc": "特殊携带道具（Steel Memory）。"
  },
  "steeliumz": {
    "id": "steeliumz",
    "name": "Steelium Z",
    "cn": "钢Ｚ",
    "category": "held",
    "icon": "steelium-z",
    "price": null,
    "bpPrice": null,
    "bpOnly": false,
    "desc": "Z 纯晶，携带后可用于施展对应的 Z 招式。"
  },
  "steelixite": {
    "id": "steelixite",
    "name": "Steelixite",
    "cn": "大钢蛇进化石",
    "category": "held",
    "icon": "steelixite",
    "price": null,
    "bpPrice": null,
    "bpOnly": false,
    "desc": "大钢蛇专属的超级石，携带后可进行 Mega 进化。",
    "aliases": [
      "steelixit"
    ]
  },
  "swampertite": {
    "id": "swampertite",
    "name": "Swampertite",
    "cn": "巨沼怪进化石",
    "category": "held",
    "icon": "swampertite",
    "price": null,
    "bpPrice": null,
    "bpOnly": false,
    "desc": "巨沼怪专属的超级石，携带后可进行 Mega 进化。",
    "aliases": [
      "swampertit"
    ]
  },
  "tapuniumz": {
    "id": "tapuniumz",
    "name": "Tapunium Z",
    "cn": "卡璞Ｚ",
    "category": "held",
    "icon": "tapunium-z",
    "price": null,
    "bpPrice": null,
    "bpOnly": false,
    "desc": "Z 纯晶，携带后可用于施展对应的 Z 招式。"
  },
  "tatsugirinite": {
    "id": "tatsugirinite",
    "name": "Tatsugirinite",
    "cn": "米立龙进化石",
    "category": "held",
    "icon": "tatsugirinite",
    "price": null,
    "bpPrice": null,
    "bpOnly": false,
    "desc": "米立龙专属的超级石，携带后可进行 Mega 进化。",
    "aliases": [
      "tatsugirinit"
    ]
  },
  "tyranitarite": {
    "id": "tyranitarite",
    "name": "Tyranitarite",
    "cn": "班基拉斯进化石",
    "category": "held",
    "icon": "tyranitarite",
    "price": null,
    "bpPrice": null,
    "bpOnly": false,
    "desc": "班基拉斯专属的超级石，携带后可进行 Mega 进化。",
    "aliases": [
      "tyranitarit"
    ]
  },
  "ultranecroziumz": {
    "id": "ultranecroziumz",
    "name": "Ultranecrozium Z",
    "cn": "究极奈克洛Ｚ",
    "category": "held",
    "icon": "ultranecrozium-z",
    "price": null,
    "bpPrice": null,
    "bpOnly": false,
    "desc": "Z 纯晶，携带后可用于施展对应的 Z 招式。"
  },
  "venusaurite": {
    "id": "venusaurite",
    "name": "Venusaurite",
    "cn": "妙蛙花进化石",
    "category": "held",
    "icon": "venusaurite",
    "price": null,
    "bpPrice": null,
    "bpOnly": false,
    "desc": "妙蛙花专属的超级石，携带后可进行 Mega 进化。",
    "aliases": [
      "venusaurit"
    ]
  },
  "victreebelite": {
    "id": "victreebelite",
    "name": "Victreebelite",
    "cn": "大食花进化石",
    "category": "held",
    "icon": "victreebelite",
    "price": null,
    "bpPrice": null,
    "bpOnly": false,
    "desc": "大食花专属的超级石，携带后可进行 Mega 进化。",
    "aliases": [
      "victreebelit"
    ]
  },
  "vilevial": {
    "id": "vilevial",
    "name": "Vile Vial",
    "cn": "剧毒药瓶",
    "category": "held",
    "icon": "vile-vial",
    "price": null,
    "bpPrice": null,
    "bpOnly": false,
    "desc": "特殊携带道具（Vile Vial）。"
  },
  "watermemory": {
    "id": "watermemory",
    "name": "Water Memory",
    "cn": "清水存储碟",
    "category": "held",
    "icon": "water-memory",
    "price": null,
    "bpPrice": null,
    "bpOnly": false,
    "desc": "特殊携带道具（Water Memory）。"
  },
  "wateriumz": {
    "id": "wateriumz",
    "name": "Waterium Z",
    "cn": "水Ｚ",
    "category": "held",
    "icon": "waterium-z",
    "price": null,
    "bpPrice": null,
    "bpOnly": false,
    "desc": "Z 纯晶，携带后可用于施展对应的 Z 招式。"
  },
  "wellspringmask": {
    "id": "wellspringmask",
    "name": "Wellspring Mask",
    "cn": "水井面具",
    "category": "held",
    "icon": "wellspring-mask",
    "price": null,
    "bpPrice": null,
    "bpOnly": false,
    "desc": "特殊携带道具（Wellspring Mask）。"
  },
  "zeraorite": {
    "id": "zeraorite",
    "name": "Zeraorite",
    "cn": "捷拉奥拉进化石",
    "category": "held",
    "icon": "zeraorite",
    "price": null,
    "bpPrice": null,
    "bpOnly": false,
    "desc": "捷拉奥拉专属的超级石，携带后可进行 Mega 进化。",
    "aliases": [
      "zeraorit"
    ]
  },
  "zygardite": {
    "id": "zygardite",
    "name": "Zygardite",
    "cn": "基格尔德进化石",
    "category": "held",
    "icon": "zygardite",
    "price": null,
    "bpPrice": null,
    "bpOnly": false,
    "desc": "基格尔德专属的超级石，携带后可进行 Mega 进化。",
    "aliases": [
      "zygardit"
    ]
  }
};
  const SHOPS = {
  "battle_tower": {
    "id": "battle_tower",
    "name": "对战塔 · 补给柜台",
    "subtitle": "BATTLE TOWER SUPPLY",
    "desc": "对战塔 1F 的补给柜台。C 点可购买所有商品，也可以用胜利赚来的 BP 兑换神奇糖果、皇冠、薄荷、特性胶囊/膏药与 PP 提升等特殊道具。",
    "points": [
      {
        "x": 1,
        "y": 1,
        "radius": 3
      }
    ],
    "acceptsBP": true,
    "priceMultiplier": 1,
    "cCategories": [
      "held",
      "berry",
      "ev",
      "ball",
      "crown",
      "ability",
      "mint",
      "pp"
    ],
    "bpCategories": [
      "crown",
      "ability",
      "mint",
      "pp",
      "medicine"
    ]
  },
  "wares_general": {
    "id": "wares_general",
    "name": "P! 友好商店",
    "subtitle": "GENERAL PKMARTS",
    "desc": "随处可见的蓝顶便利店，贩卖精灵球、树果、基础对战道具与培育用品。",
    "points": [
      {
        "x": -14,
        "y": -19,
        "radius": 2
      },
      {
        "x": 11,
        "y": -18,
        "radius": 2
      },
      {
        "x": 14,
        "y": 11,
        "radius": 2
      },
      {
        "x": -10,
        "y": 13,
        "radius": 2
      },
      {
        "x": 2,
        "y": -2,
        "radius": 2
      },
      {
        "x": -4,
        "y": -12,
        "radius": 2
      },
      {
        "x": 3,
        "y": -17,
        "radius": 2
      },
      {
        "x": 13,
        "y": -3,
        "radius": 2
      },
      {
        "x": 21,
        "y": -6,
        "radius": 2
      },
      {
        "x": -11,
        "y": 6,
        "radius": 2
      },
      {
        "x": 12,
        "y": 17,
        "radius": 2
      }
    ],
    "acceptsBP": false,
    "priceMultiplier": 1,
    "cCategories": [
      "ball",
      "berry",
      "ev",
      "held"
    ],
    "bpCategories": []
  },
  "shop_special_z": {
    "id": "shop_special_z",
    "name": "皇冠精品店（Z）",
    "subtitle": "CROWN BOUTIQUE",
    "desc": "Z 区的高端精品店，陈列高级精灵球、战斗道具与培育用品。皇冠类需在补给柜台以 BP 兑换。",
    "points": [
      {
        "x": -4,
        "y": 5,
        "radius": 2
      }
    ],
    "acceptsBP": false,
    "priceMultiplier": 1.1,
    "cCategories": [
      "ball",
      "held",
      "ev"
    ],
    "bpCategories": []
  },
  "shop_special_n": {
    "id": "shop_special_n",
    "name": "得文电子专卖店（N）",
    "subtitle": "SILPH-DEVON TECH",
    "desc": "N 区限定的电子与硬核玩家装备店，贩卖对战道具、精灵球与培育用品。",
    "points": [
      {
        "x": 14,
        "y": -11,
        "radius": 2
      }
    ],
    "acceptsBP": false,
    "priceMultiplier": 1.1,
    "cCategories": [
      "held",
      "ev",
      "ball"
    ],
    "bpCategories": []
  },
  "shop_special_b": {
    "id": "shop_special_b",
    "name": "自然香薰小筑（B）",
    "subtitle": "AROMA HERBALIST",
    "desc": "B 区限定的疗愈屋，贩卖各类树果、减努力值树果与培育用品。",
    "points": [
      {
        "x": -18,
        "y": -13,
        "radius": 2
      }
    ],
    "acceptsBP": false,
    "priceMultiplier": 1,
    "cCategories": [
      "berry",
      "ev"
    ],
    "bpCategories": []
  },
  "shop_special_s": {
    "id": "shop_special_s",
    "name": "地下黑市（S）",
    "subtitle": "UNDERGROUND MARKET",
    "desc": "S 区隐蔽的旧货铺，能淘到不少奇怪的对战道具与树果。",
    "points": [
      {
        "x": 14,
        "y": 6,
        "radius": 2
      }
    ],
    "acceptsBP": false,
    "priceMultiplier": 1.2,
    "cCategories": [
      "held",
      "berry"
    ],
    "bpCategories": []
  },
  "shop_special_a": {
    "id": "shop_special_a",
    "name": "工区装备站（A）",
    "subtitle": "APEX SUPPLY DEPOT",
    "desc": "A 区的前线补给点，专卖耐用对战道具、精灵球与努力值培育用品。",
    "points": [
      {
        "x": -10,
        "y": 18,
        "radius": 2
      }
    ],
    "acceptsBP": false,
    "priceMultiplier": 1,
    "cCategories": [
      "held",
      "ev",
      "ball"
    ],
    "bpCategories": []
  },
  "ginkgo_cart": {
    "id": "ginkgo_cart",
    "name": "银杏商会流动摊车",
    "subtitle": "GINKGO GUILD CART",
    "desc": "神出鬼没的流动商贩，货品比一般商店贵一些，但种类齐全。",
    "points": [
      {
        "x": 1,
        "y": 16,
        "radius": 2
      }
    ],
    "acceptsBP": false,
    "priceMultiplier": 1.35,
    "cCategories": [
      "held",
      "berry",
      "ball",
      "ev"
    ],
    "bpCategories": []
  }
};
  const STAT_KEYS = ['hp','atk','def','spa','spd','spe'];
  function normalizeLookup(value) {
    return String(value || '').trim().toLowerCase().replace(/[\s_-]+/g, '');
  }
  const lookup = {};
  Object.values(ITEMS).forEach((item) => {
    [item.id, item.name, item.cn].concat(Array.isArray(item.aliases) ? item.aliases : []).forEach((key) => {
      const norm = normalizeLookup(key);
      if (norm && !lookup[norm]) lookup[norm] = item;
    });
  });
  function getItem(key) {
    if (!key) return null;
    const direct = ITEMS[key];
    if (direct) return direct;
    const norm = normalizeLookup(key);
    return lookup[norm] || null;
  }
  function normalizeItemId(key) {
    return getItem(key)?.id || String(key || '').trim();
  }
  function listShopItems(shopId, currency = 'C') {
    const shop = SHOPS[shopId];
    if (!shop) return [];
    const cats = currency === 'BP' ? (shop.bpCategories || []) : (shop.cCategories || []);
    const multiplier = currency === 'BP' ? 1 : (shop.priceMultiplier || 1);
    return Object.values(ITEMS).filter((item) => {
      if (!cats.includes(item.category)) return false;
      if (currency === 'BP') return item.bpOnly && item.bpPrice != null;
      return item.price != null;
    }).map((item) => ({
      ...item,
      buyPrice: currency === 'BP' ? item.bpPrice : Math.round(item.price * multiplier),
      currency
    }));
  }
  function findNearbyShop(x, y) {
    const px = Number(x);
    const py = Number(y);
    if (!Number.isFinite(px) || !Number.isFinite(py)) return null;
    let best = null;
    for (const shop of Object.values(SHOPS)) {
      for (const point of shop.points || []) {
        const distance = Math.abs(point.x - px) + Math.abs(point.y - py);
        if (distance > (point.radius || 2)) continue;
        if (!best || distance < best.distance) best = { shop, distance, point };
      }
    }
    return best;
  }
  ROOT.PKM_BAG_CATALOG = { ITEMS, SHOPS, STAT_KEYS, getItem, normalizeItemId, listShopItems, findNearbyShop };
})();
