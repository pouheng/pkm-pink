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
