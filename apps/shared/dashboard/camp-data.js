/* ============================================================
   PKM PINK - Camp Demo Data & Procedural Scenes
   Shared by dashboard-main, dashboard-universal and tests.

   Ingredient names / descriptions / icons come from 神奇宝贝百科
   (https://wiki.52poke.com/wiki/食材), licensed CC BY-NC-SA 3.0.
   Icons are bundled locally under camp-assets/ingredients/.
   ============================================================ */
(function (root) {
    'use strict';

    var INGREDIENTS = [
        {"id":"c01","name":"特選蘋果","group":"curry","icon":"../shared/dashboard/camp-assets/ingredients/c01.webp","taste":"甜","desc":"製作露營料理時使用的食材之一。經過嚴格挑選的蘋果，不但形狀漂亮，而且充滿光澤。"},
        {"id":"c02","name":"水邊香草","group":"curry","icon":"../shared/dashboard/camp-assets/ingredients/c02.webp","taste":"苦","desc":"製作露營料理時使用的食材之一。隨手摘取的香草能夠為料理增添香氣和色彩。"},
        {"id":"c03","name":"粗枝大蔥","group":"curry","icon":"../shared/dashboard/camp-assets/ingredients/c03.webp","taste":"辣","desc":"製作露營料理時使用的食材之一。不知道是不是寶可夢大蔥鴨所喜愛的那種植物的莖。"},
        {"id":"c04","name":"細骨","group":"curry","icon":"../shared/dashboard/camp-assets/ingredients/c04.webp","taste":"苦","desc":"製作露營料理時使用的食材之一。從骨頭裡滲出來的少量精華可以使料理更添美味。"},
        {"id":"c05","name":"煙燻尾巴","group":"curry","icon":"../shared/dashboard/camp-assets/ingredients/c05.webp","taste":"鹹","desc":"製作露營料理時使用的食材之一。寶可夢呆呆獸的尾巴，就算掉了也會馬上長回來。"},
        {"id":"c06","name":"吐司麵包","group":"curry","icon":"../shared/dashboard/camp-assets/ingredients/c06.webp","taste":"甜","desc":"製作露營料理時使用的食材之一。也很適合用來把留在盤子上的咖哩全部抹乾淨。"},
        {"id":"c07","name":"袋裝果實","group":"curry","icon":"../shared/dashboard/camp-assets/ingredients/c07.webp","taste":"甜","desc":"製作露營料理時使用的食材之一。煮得黏糊糊的果實能為料理帶來一份熱帶風情。"},
        {"id":"c08","name":"袋裝洋芋","group":"curry","icon":"../shared/dashboard/camp-assets/ingredients/c08.webp","taste":"苦","desc":"製作露營料理時使用的食材之一。洋芋能夠中和辣味，使料理的味道變得溫和。"},
        {"id":"c09","name":"袋裝蔬菜","group":"curry","icon":"../shared/dashboard/camp-assets/ingredients/c09.webp","taste":"苦","desc":"製作露營料理時使用的食材之一。裡面裝著什錦蔬菜，看起來十分有益健康。"},
        {"id":"c10","name":"袋裝蕈菇","group":"curry","icon":"../shared/dashboard/camp-assets/ingredients/c10.webp","taste":"苦","desc":"製作露營料理時使用的食材之一。各種菇類的嚼勁會改變料理的口感。"},
        {"id":"c11","name":"粗絞肉香腸","group":"curry","icon":"../shared/dashboard/camp-assets/ingredients/c11.webp","taste":"鹹","desc":"製作露營料理時使用的食材之一。是香腸的一種，水煮後方可食用。"},
        {"id":"c12","name":"哞哞乳酪","group":"curry","icon":"../shared/dashboard/camp-assets/ingredients/c12.webp","taste":"鹹","desc":"製作露營料理時使用的食材之一。融化的乳酪令咖哩的味道更有層次感。"},
        {"id":"c13","name":"鮮鮮奶油","group":"curry","icon":"../shared/dashboard/camp-assets/ingredients/c13.webp","taste":"甜","desc":"製作露營料理時使用的食材之一。辛辣的咖哩中加入鮮奶油，能使味道變得香甜。"},
        {"id":"c14","name":"椰奶","group":"curry","icon":"../shared/dashboard/camp-assets/ingredients/c14.webp","taste":"甜","desc":"製作露營料理時使用的食材之一。帶著椰子特有清甜滋味的椰奶很受歡迎。"},
        {"id":"c15","name":"水煮蛋","group":"curry","icon":"../shared/dashboard/camp-assets/ingredients/c15.webp","taste":"鹹","desc":"製作露營料理時使用的食材之一。只需一顆水煮蛋就能讓整道料理的水準向上提升。"},
        {"id":"c16","name":"炸物拼盤","group":"curry","icon":"../shared/dashboard/camp-assets/ingredients/c16.webp","taste":"鹹","desc":"製作露營料理時使用的食材之一。已經炸好一段時間，所以有點油膩。"},
        {"id":"c17","name":"通心麵","group":"curry","icon":"../shared/dashboard/camp-assets/ingredients/c17.webp","taste":"甜","desc":"製作露營料理時使用的食材之一。用麵粉揉成的麵條，意外地和咖哩很配。"},
        {"id":"c18","name":"即食麵","group":"curry","icon":"../shared/dashboard/camp-assets/ingredients/c18.webp","taste":"鹹","desc":"製作露營料理時使用的食材之一。速食食品的味道意外地和料理很配。"},
        {"id":"c19","name":"即食肉排","group":"curry","icon":"../shared/dashboard/camp-assets/ingredients/c19.webp","taste":"鹹","desc":"製作露營料理時使用的食材之一。不知道該放什麼的時候，放漢堡排就一定不會錯。"},
        {"id":"c20","name":"即食咖哩","group":"curry","icon":"../shared/dashboard/camp-assets/ingredients/c20.webp","taste":"辣","desc":"製作露營料理時使用的食材之一。使用現成的即食咖哩，可以避免失敗。"},
        {"id":"c21","name":"巴哈罐頭","group":"curry","icon":"../shared/dashboard/camp-assets/ingredients/c21.webp","taste":"酸","desc":"製作露營料理時使用的食材之一。巴哈賣的罐頭不知為何在伽勒爾很受歡迎。"},
        {"id":"c22","name":"飽伯罐頭","group":"curry","icon":"../shared/dashboard/camp-assets/ingredients/c22.webp","taste":"甜","desc":"製作露營料理時使用的食材之一。飽伯賣的罐頭不知為何在伽勒爾很受歡迎。"},
        {"id":"c23","name":"豆子罐頭","group":"curry","icon":"../shared/dashboard/camp-assets/ingredients/c23.webp","taste":"甜","desc":"製作露營料理時使用的食材之一。和其他材料一起燉煮，豆子的甜味就會散發出來。"},
        {"id":"c24","name":"香料組合","group":"curry","icon":"../shared/dashboard/camp-assets/ingredients/c24.webp","taste":"辣","desc":"製作露營料理時使用的食材之一。裡面有超過５０種的香料，很辣。"},
        {"id":"c25","name":"超極粉","group":"curry","icon":"../shared/dashboard/camp-assets/ingredients/c25.webp","taste":"辣","desc":"製作露營料理時使用的食材。神奇的香料，輕輕一撒就能讓咖哩變得巨大無比。"},
        {"id":"s01","name":"生菜","group":"sandwich","icon":"../shared/dashboard/camp-assets/ingredients/s01.webp","taste":"苦","desc":"帶有苦味的食材。沒有什麼特殊的味道，所以能和其他各式各樣的食材搭配享用。"},
        {"id":"s02","name":"番茄片","group":"sandwich","icon":"../shared/dashboard/camp-assets/ingredients/s02.webp","taste":"酸","desc":"酸味強勁的食材。富含帶有鮮味的成分，所以受到許多寶可夢的喜愛。"},
        {"id":"s03","name":"小番茄塊","group":"sandwich","icon":"../shared/dashboard/camp-assets/ingredients/s03.webp","taste":"酸","desc":"酸味強勁的食材。甜味也特別重的品種在帕底亞地區很受歡迎。"},
        {"id":"s04","name":"小黃瓜片","group":"sandwich","icon":"../shared/dashboard/camp-assets/ingredients/s04.webp","taste":"酸","desc":"帶有酸味和苦味的食材。如欲活用其青草味，可連同滋味濃郁的食材一起夾進麵包。"},
        {"id":"s05","name":"酸黃瓜片","group":"sandwich","icon":"../shared/dashboard/camp-assets/ingredients/s05.webp","taste":"酸","desc":"酸味強勁的食材。將蔬菜浸泡於由香料和醋製作的調味液中醃漬而成。"},
        {"id":"s06","name":"洋蔥片","group":"sandwich","icon":"../shared/dashboard/camp-assets/ingredients/s06.webp","taste":"辣","desc":"帶有辣味的食材。是三明治中不可或缺的蔬菜。和油脂多的食材非常搭配。"},
        {"id":"s07","name":"紅洋蔥","group":"sandwich","icon":"../shared/dashboard/camp-assets/ingredients/s07.webp","taste":"甜","desc":"帶有甜味的食材。辣味和氣味較洋蔥溫和，容易入口。"},
        {"id":"s08","name":"青椒片","group":"sandwich","icon":"../shared/dashboard/camp-assets/ingredients/s08.webp","taste":"苦","desc":"帶有苦味的食材。切片後夾進三明治可收畫龍點睛之效。"},
        {"id":"s09","name":"紅椒片","group":"sandwich","icon":"../shared/dashboard/camp-assets/ingredients/s09.webp","taste":"苦","desc":"帶有苦味的食材。苦味和風味較青椒溫和，因此容易使用。"},
        {"id":"s10","name":"黃椒片","group":"sandwich","icon":"../shared/dashboard/camp-assets/ingredients/s10.webp","taste":"苦","desc":"帶有苦味的食材。味道和紅椒並無特別差異，不過混合使用會更加美觀。"},
        {"id":"s11","name":"酪梨","group":"sandwich","icon":"../shared/dashboard/camp-assets/ingredients/s11.webp","taste":"甜","desc":"帶有甜味的食材。味道本身清淡，但又顯得濃郁，因此口感十足。"},
        {"id":"s12","name":"煎培根","group":"sandwich","icon":"../shared/dashboard/camp-assets/ingredients/s12.webp","taste":"鹹","desc":"鹹味強勁的食材。充分煎得要焦而不焦，使香味和鮮味相當飽滿。"},
        {"id":"s13","name":"火腿片","group":"sandwich","icon":"../shared/dashboard/camp-assets/ingredients/s13.webp","taste":"鹹","desc":"鹹味強勁的食材。其鹹味非常紮實，因此和蔬菜類非常搭配。"},
        {"id":"s14","name":"生火腿","group":"sandwich","icon":"../shared/dashboard/camp-assets/ingredients/s14.webp","taste":"鹹","desc":"鹹味強勁的食材。不同於火腿，未經加熱，因此能嚐到新鮮的滋味。"},
        {"id":"s15","name":"煎辣香腸","group":"sandwich","icon":"../shared/dashboard/camp-assets/ingredients/s15.webp","taste":"鹹","desc":"鹹味和辣味強勁的食材。鹹味紮實的香腸。鹹中帶辣者更是特別受歡迎。"},
        {"id":"s16","name":"香草香腸","group":"sandwich","icon":"../shared/dashboard/camp-assets/ingredients/s16.webp","taste":"鹹","desc":"鹹味和苦味強勁的食材。強勁的鹹味和香草的苦味之拿捏使品嚐這種香腸成為一種樂趣。"},
        {"id":"s17","name":"漢堡排","group":"sandwich","icon":"../shared/dashboard/camp-assets/ingredients/s17.webp","taste":"鹹","desc":"鹹味強勁的食材。若希望三明治能帶來飽足感，便少不了它。"},
        {"id":"s18","name":"毛崖蟹棒","group":"sandwich","icon":"../shared/dashboard/camp-assets/ingredients/s18.webp","taste":"甜","desc":"甜味和鹹味強勁的食材。加入了由毛崖蟹脫下的殼提煉之精華，是有益健康的加工食品。"},
        {"id":"s19","name":"煙燻魚片","group":"sandwich","icon":"../shared/dashboard/camp-assets/ingredients/s19.webp","taste":"鹹","desc":"鹹味和苦味強勁的食材。帶有煙燻過後的獨特風味。和蔬菜類特別搭配。"},
        {"id":"s20","name":"炸魚片","group":"sandwich","icon":"../shared/dashboard/camp-assets/ingredients/s20.webp","taste":"鹹","desc":"鹹味和苦味強勁的食材。若要用於三明治，建議佐以酸味。"},
        {"id":"s21","name":"水煮蛋片","group":"sandwich","icon":"../shared/dashboard/camp-assets/ingredients/s21.webp","taste":"鹹","desc":"帶有鹹味的食材。適合許多不同的調味方式，而且營養價值也很高。"},
        {"id":"s22","name":"烘蛋","group":"sandwich","icon":"../shared/dashboard/camp-assets/ingredients/s22.webp","taste":"鹹","desc":"鹹味強勁的食材。在帕底亞地區是熱門料理。分量相當充足。"},
        {"id":"s23","name":"豆腐","group":"sandwich","icon":"../shared/dashboard/camp-assets/ingredients/s23.webp","taste":"甜","desc":"帶有甜味的食材。生的豆腐。以三明治的材料而言，其可能性仍未可知。"},
        {"id":"s24","name":"米飯","group":"sandwich","icon":"../shared/dashboard/camp-assets/ingredients/s24.webp","taste":"甜","desc":"帶有甜味的食材。煮熟的米飯。以三明治的材料而言，其可能性仍未可知。"},
        {"id":"s25","name":"麵條","group":"sandwich","icon":"../shared/dashboard/camp-assets/ingredients/s25.webp","taste":"鹹","desc":"帶有鹹味的食材。煮熟的麵條。以三明治的材料而言，其可能性仍未可知。"},
        {"id":"s26","name":"馬鈴薯沙拉","group":"sandwich","icon":"../shared/dashboard/camp-assets/ingredients/s26.webp","taste":"酸","desc":"酸味強勁的食材。以馬鈴薯為主的沙拉。和麵包極為搭配。"},
        {"id":"s27","name":"起司片","group":"sandwich","icon":"../shared/dashboard/camp-assets/ingredients/s27.webp","taste":"鹹","desc":"帶有鹹味的食材。切成薄片的起司。容易使用，適合作為三明治的材料。"},
        {"id":"s28","name":"香蕉片","group":"sandwich","icon":"../shared/dashboard/camp-assets/ingredients/s28.webp","taste":"甜","desc":"甜味強勁的食材。甜度和馥郁兼具，且廣受寶可夢喜愛，屬於國民級的水果。"},
        {"id":"s29","name":"草莓片","group":"sandwich","icon":"../shared/dashboard/camp-assets/ingredients/s29.webp","taste":"酸","desc":"酸味和甜味強勁的食材。光是夾進三明治便很上相，因此躋身熱門食材之列。"},
        {"id":"s30","name":"蘋果片","group":"sandwich","icon":"../shared/dashboard/camp-assets/ingredients/s30.webp","taste":"甜","desc":"甜味強勁的食材。切成的薄片在製作三明治時很好使用。"},
        {"id":"s31","name":"奇異果片","group":"sandwich","icon":"../shared/dashboard/camp-assets/ingredients/s31.webp","taste":"酸","desc":"酸味強勁的食材。此外還帶有些許甘甜，和油膩的食材相當搭配。"},
        {"id":"s32","name":"鳳梨片","group":"sandwich","icon":"../shared/dashboard/camp-assets/ingredients/s32.webp","taste":"酸","desc":"酸味強勁的食材。顏色和口感都讓人心情飛揚的南國果實。已被切成容易入口的形狀。"},
        {"id":"s33","name":"小辣椒","group":"sandwich","icon":"../shared/dashboard/camp-assets/ingredients/s33.webp","taste":"辣","desc":"辣味強勁的食材。由於辣味非常強烈，所以人們對其的好惡相當分明。"},
        {"id":"s34","name":"豆瓣菜","group":"sandwich","icon":"../shared/dashboard/camp-assets/ingredients/s34.webp","taste":"苦","desc":"苦味強勁的食材。以獨特滋味為特徵的蔬菜。人們對其的好惡略有區隔。"},
        {"id":"s35","name":"羅勒","group":"sandwich","icon":"../shared/dashboard/camp-assets/ingredients/s35.webp","taste":"苦","desc":"苦味強勁的食材。是容易使用的香草之一。氣味芬芳，和番茄非常搭配。"}
    ];

    var GROUPS = {
        curry: {
            id: 'curry',
            name: '咖哩飯',
            en: 'CURRY RICE',
            desc: '露營經典！挑選喜歡的食材丟進大鍋，慢火煮出濃郁咖哩。'
        },
        sandwich: {
            id: 'sandwich',
            name: '三明治',
            en: 'SANDWICH',
            desc: '現做三明治！把食材層層疊進吐司裡，香氣最有野餐感。'
        }
    };

    var PERIODS = {
        morning: { name: '清晨', en: 'MORNING' },
        day: { name: '白天', en: 'DAY' },
        noon: { name: '正午', en: 'NOON' },
        afternoon: { name: '午後', en: 'AFTERNOON' },
        evening: { name: '黃昏', en: 'DUSK' },
        dusk: { name: '黃昏', en: 'DUSK' },
        night: { name: '夜晚', en: 'NIGHT' }
    };

    var TERRAINS = {
        forest: {
            id: 'forest',
            name: '森林',
            en: 'FOREST',
            desc: '樹冠把陽光篩成碎金，林間滿是苔蘚與落葉的氣味。',
            wildChance: 0.58,
            wildPool: ['Pikachu', 'Eevee', 'Oddish', 'Bellsprout', 'Pidgey', 'Caterpie', 'Weedle', 'Starly', 'Seedot', 'Shroomish', 'Morelull', 'Phantump', 'Applin', 'Nymble', 'Pawmi', 'Bounsweet']
        },
        meadow: {
            id: 'meadow',
            name: '草原',
            en: 'MEADOW',
            desc: '微風吹過草浪，遠處傳來蟲鳴，是最適合鋪野餐墊的地方。',
            wildChance: 0.55,
            wildPool: ['Pidgey', 'Buneary', 'Lillipup', 'Mareep', 'Hoppip', 'Combee', 'Cutiefly', 'Wooloo', 'Fidough', 'Rockruff', 'Petilil', 'Budew', 'Pichu', 'Eevee']
        },
        dunes: {
            id: 'dunes',
            name: '沙丘',
            en: 'DUNES',
            desc: '風聲掠過焦紅色的沙脊，開闊的旱海裡，營火顯得格外溫暖。',
            wildChance: 0.5,
            wildPool: ['Sandshrew', 'Trapinch', 'Hippopotas', 'Cacnea', 'Baltoy', 'Silicobra', 'Skorupi', 'Rhyhorn', 'Numel', 'Bramblin', 'Cufant', 'Sandile']
        },
        badlands: {
            id: 'badlands',
            name: '荒原',
            en: 'BADLANDS',
            desc: '赤紅岩層被夕照染得更深，風沙裡帶著一點乾燥的礦物味。',
            wildChance: 0.5,
            wildPool: ['Mankey', 'Doduo', 'Ponyta', 'Trapinch', 'Mudbray', 'Rockruff', 'Skorupi', 'Silicobra', 'Bramblin', 'Vullaby', 'Rufflet', 'Golett']
        },
        beach: {
            id: 'beach',
            name: '海灘',
            en: 'BEACH',
            desc: '浪花一遍遍拍上岸，帶著鹽味的風把咖哩香吹向遠方。',
            wildChance: 0.55,
            wildPool: ['Wingull', 'Krabby', 'Mareanie', 'Slowpoke', 'Psyduck', 'Shellder', 'Magikarp', 'Crabrawler', 'Sandygast', 'Pyukumuku', 'Clauncher', 'Finizen']
        },
        lake: {
            id: 'lake',
            name: '湖畔',
            en: 'WATERSIDE',
            desc: '水面映著天光，蘆葦隨風輕晃，倒影裡的營火一閃一閃。',
            wildChance: 0.55,
            wildPool: ['Magikarp', 'Psyduck', 'Slowpoke', 'Wooper', 'Buizel', 'Chewtle', 'Lotad', 'Goldeen', 'Poliwag', 'Finneon', 'Ducklett', 'Basculin']
        },
        snow: {
            id: 'snow',
            name: '雪原',
            en: 'SNOWFIELD',
            desc: '呼出的白氣在冷空氣裡散開，熱騰騰的料理是雪地裡最好的慰藉。',
            wildChance: 0.48,
            wildPool: ['Snorunt', 'Spheal', 'Swinub', 'Bergmite', 'Vanillite', 'Cubchoo', 'Sneasel', 'Snom', 'Cetoddle', 'Delibird']
        },
        volcano: {
            id: 'volcano',
            name: '火山',
            en: 'VOLCANO',
            desc: '火山口透出橘紅微光，空氣裡飄著細細的灰燼與熱度。',
            wildChance: 0.46,
            wildPool: ['Vulpix', 'Growlithe', 'Ponyta', 'Magby', 'Numel', 'Torkoal', 'Slugma', 'Heatmor', 'Salandit', 'Charcadet', 'Rolycoly']
        },
        cave: {
            id: 'cave',
            name: '洞窟',
            en: 'CAVERN',
            desc: '水滴順著鐘乳石落下，發光晶石把小小的營地照得如夢似幻。',
            wildChance: 0.52,
            wildPool: ['Zubat', 'Geodude', 'Roggenrola', 'Woobat', 'Noibat', 'Carbink', 'Sableye', 'Mawile', 'Drilbur', 'Diglett', 'Bronzor', 'Gible']
        },
        urban: {
            id: 'urban',
            name: '城市綠地',
            en: 'CITY PARK',
            desc: '高樓的燈光在身後亮起，難得找到一塊可以升起營火的草地。',
            wildChance: 0.36,
            wildPool: ['Meowth', 'Pidove', 'Grimer', 'Klink', 'Magnemite', 'Trubbish', 'Purrloin', 'Skitty', 'Electrike', 'Pawmi', 'Fidough', 'Pichu']
        }
    };

    var BIOME_TERRAIN = {
        Arcadia_Lawns: 'meadow',
        Sapphire_Strand: 'beach',
        Hermit_Sands: 'beach',
        Aroma_Meadow: 'meadow',
        Jade_Canopy: 'forest',
        Deep_Root_Hollow: 'cave',
        Silt_Delta: 'lake',
        Breeze_Woodlands: 'forest',
        Golden_Horizon: 'beach',
        Radiant_Plains: 'meadow',
        Savanna_Outlands: 'meadow',
        Scorched_Dunes: 'dunes',
        Obsidian_Beach: 'beach',
        Inferno_Crater: 'volcano',
        Crimson_Badlands: 'badlands',
        Frostbite_Slope: 'snow',
        Cinder_Moor: 'badlands',
        Twilight_Copse: 'forest',
        Crimson_Peat: 'badlands',
        Spirit_Plateau: 'meadow',
        Ginkgo_Grove: 'forest',
        Silent_Tundra: 'snow',
        Zero_Halo_Moat: 'lake',
        Mirror_Lotis_Lake: 'lake',
        Emerald_Vein_River: 'lake',
        Crystal_Lagoon: 'beach',
        Twin_Destiny_Basin: 'lake',
        Chrome_Canal: 'lake',
        Ferro_Straits: 'lake',
        Mercury_Stream: 'lake',
        Frigid_Floe: 'snow',
        Mist_Veil_Sound: 'beach',
        Prism_Bay: 'beach',
        Cerulean_Reef: 'beach',
        Basalt_Shoals: 'beach',
        Equatorial_Dark_Zone: 'lake',
        Titan_Trough: 'lake',
        Chrome_Abyss: 'lake',
        Boreal_Trench: 'snow'
    };

    var ZONE_TERRAIN = {
        Aether_Admin_Zone: 'urban',
        Royal_Academy: 'urban',
        Living_Quarter: 'urban',
        Lusamine_Gardens: 'meadow',
        Eco_Subject_Delta: 'forest',
        Academic_Plaza: 'urban',
        Battle_Tower: 'urban',
        Iono_Stream_Tower: 'urban',
        Toxic_Industrial_Park: 'urban',
        Cyber_Shopping_District: 'urban',
        Port_Logistics_Area: 'urban',
        Glitch_Arcade_Lane: 'urban',
        Skyline_Residences: 'urban',
        Synth_Promenade: 'urban',
        Pearl_Resort: 'beach',
        Sunflora_Farmsteads: 'meadow',
        Marina_Port_Town: 'beach',
        Grim_Borough: 'urban',
        Venom_Refinery: 'urban',
        Frost_Smoke_City: 'urban',
        Requiem_Grounds: 'badlands',
        Canal_Ruins_Post: 'lake',
        Kamunagi_Hollow: 'cave',
        Crimson_Forge_City: 'volcano',
        Titan_Mining_site: 'cave',
        Dune_Watcher_Post: 'dunes',
        Ruins_of_Giants: 'cave'
    };

    // Center points copied from map/data/mapinfo.json so the demo can pick a terrain
    // from the player's world coordinates without loading the full map info.
    var BIOME_CENTERS = {
        Arcadia_Lawns: [1, -1], Sapphire_Strand: [-21, -22], Hermit_Sands: [-22, -5],
        Aroma_Meadow: [-15, -16], Jade_Canopy: [-15, -4], Deep_Root_Hollow: [-11, -10],
        Silt_Delta: [-11, -19], Breeze_Woodlands: [-6, -15], Golden_Horizon: [9, -22],
        Radiant_Plains: [10, -13], Savanna_Outlands: [-15, 2], Scorched_Dunes: [-15, 7],
        Obsidian_Beach: [-22, 14], Inferno_Crater: [-16, 14], Crimson_Badlands: [-4, 14],
        Frostbite_Slope: [-15, 21], Cinder_Moor: [18, 11], Twilight_Copse: [6, 10],
        Crimson_Peat: [2, 12], Spirit_Plateau: [4, 15], Ginkgo_Grove: [2, 18],
        Silent_Tundra: [12, 20], Zero_Halo_Moat: [-6, -6], Mirror_Lotis_Lake: [-10, -11],
        Emerald_Vein_River: [-12, -17], Crystal_Lagoon: [-16, -23], Twin_Destiny_Basin: [7, 6],
        Chrome_Canal: [15, 2], Ferro_Straits: [23, 1], Mercury_Stream: [12, 14],
        Frigid_Floe: [1, 25], Mist_Veil_Sound: [23, 14], Prism_Bay: [22, -23],
        Cerulean_Reef: [-23, -5], Basalt_Shoals: [-23, 14], Equatorial_Dark_Zone: [1, -26],
        Titan_Trough: [-26, 1], Chrome_Abyss: [26, 1], Boreal_Trench: [1, 26]
    };

    var ZONE_CENTERS = {
        Aether_Admin_Zone: [1, -5], Royal_Academy: [-2, 4], Living_Quarter: [5, 4],
        Lusamine_Gardens: [5, -3], Eco_Subject_Delta: [-4, -2], Academic_Plaza: [1, -1],
        Battle_Tower: [1, 1], Iono_Stream_Tower: [14, -12], Toxic_Industrial_Park: [18, -4],
        Cyber_Shopping_District: [8, -12], Port_Logistics_Area: [21, -8],
        Glitch_Arcade_Lane: [12, -6], Skyline_Residences: [6, -18],
        Synth_Promenade: [20, -21], Pearl_Resort: [-19, 18],
        Sunflora_Farmsteads: [-15, 14], Marina_Port_Town: [-4, -12],
        Grim_Borough: [16, 7], Venom_Refinery: [19, 3], Frost_Smoke_City: [10, 16],
        Requiem_Grounds: [9, 20], Canal_Ruins_Post: [14, 18], Kamunagi_Hollow: [2, 15],
        Crimson_Forge_City: [-7, 14], Titan_Mining_site: [-12, 17],
        Dune_Watcher_Post: [-12, 6], Ruins_of_Giants: [-19, 12]
    };

    var ZONE_LABELS = {
        Aether_Admin_Zone: '以太行政區', Royal_Academy: '皇家學院', Living_Quarter: '居住區',
        Lusamine_Gardens: '露莎米奈花園', Eco_Subject_Delta: '生態實驗區Δ', Academic_Plaza: '學術廣場',
        Battle_Tower: '對戰塔', Iono_Stream_Tower: '奇樹直播塔', Toxic_Industrial_Park: '毒系工業園',
        Cyber_Shopping_District: '電子商業區', Port_Logistics_Area: '港口物流區',
        Glitch_Arcade_Lane: '故障街機巷', Skyline_Residences: '天際住宅區',
        Synth_Promenade: '合成步道', Pearl_Resort: '珍珠度假鎮', Sunflora_Farmsteads: '向日花農場',
        Marina_Port_Town: '碼頭港鎮', Grim_Borough: '灰暗街區', Venom_Refinery: '毒液精煉廠',
        Frost_Smoke_City: '霜煙市', Requiem_Grounds: '安魂之地', Canal_Ruins_Post: '運河遺跡哨站',
        Kamunagi_Hollow: '神凪窪地', Crimson_Forge_City: '緋紅鍛造城',
        Titan_Mining_site: '泰坦礦區', Dune_Watcher_Post: '沙丘守望哨', Ruins_of_Giants: '巨人遺跡'
    };

    var BIOME_LABELS = {
        Arcadia_Lawns: '阿卡迪亞草坪', Sapphire_Strand: '藍寶石海岸', Hermit_Sands: '隱士沙洲',
        Aroma_Meadow: '芳香草甸', Jade_Canopy: '翡翠天冠', Deep_Root_Hollow: '深根空洞',
        Silt_Delta: '淤積三角洲', Breeze_Woodlands: '微風林地', Golden_Horizon: '黃金地平線',
        Radiant_Plains: '光輝平原', Savanna_Outlands: '野蠻荒地', Scorched_Dunes: '焦痕沙丘',
        Obsidian_Beach: '黑曜石灘', Inferno_Crater: '煉獄火山口', Crimson_Badlands: '深紅惡地',
        Frostbite_Slope: '霜咬坡地', Cinder_Moor: '餘燼荒原', Twilight_Copse: '暮光灌叢',
        Crimson_Peat: '深紅泥炭地', Spirit_Plateau: '鎮魂高地', Ginkgo_Grove: '銀杏之森',
        Silent_Tundra: '沉寂凍土', Zero_Halo_Moat: '零光護城河', Mirror_Lotis_Lake: '鏡面蓮花湖',
        Emerald_Vein_River: '翡翠脈絡河', Crystal_Lagoon: '晶體瀉湖', Twin_Destiny_Basin: '雙命定盆地',
        Chrome_Canal: '鉻色運河', Ferro_Straits: '鋼鐵海峽', Mercury_Stream: '水銀溪',
        Frigid_Floe: '寒冷浮冰', Mist_Veil_Sound: '霧幕海灣', Prism_Bay: '稜鏡海灣',
        Cerulean_Reef: '蔚藍珊瑚海', Basalt_Shoals: '玄武岩淺灘', Equatorial_Dark_Zone: '赤道暗區',
        Titan_Trough: '泰坦海槽', Chrome_Abyss: '鉻色深淵', Boreal_Trench: '北境海溝'
    };

    var TERRAIN_KEYWORDS = [
        ['snow', ['雪', '霜', '冰', '凍', '寒', 'snow', 'ice', 'frost', 'tundra', 'glacier', 'frigid', 'boreal']],
        ['volcano', ['火山', '熔岩', '岩漿', '煉獄', 'volcano', 'lava', 'magma', 'inferno', 'crater']],
        ['cave', ['洞窟', '空洞', '洞穴', '地下', '礦坑', '遺跡', 'cave', 'hollow', 'cavern', 'mine', 'tunnel', 'ruin']],
        ['dunes', ['沙丘', '沙漠', '沙洲', '旱海', 'dune', 'desert']],
        ['beach', ['海灘', '沙灘', '海岸', '海濱', '海灣', '沙岸', 'beach', 'strand', 'coast', 'shore', 'reef', 'shoal']],
        ['lake', ['湖畔', '湖', '河', '溪', '運河', '護城河', '池', '水邊', '海', '洋', '灣', '海峽', '海溝', '深淵', '瀉湖', '三角洲', 'lake', 'river', 'stream', 'canal', 'moat', 'sea', 'ocean', 'trench', 'strait', 'lagoon', 'bay']],
        ['urban', ['都市', '城市', '街道', '街區', '廣場', '市集', '港口', '商區', '學院', '校區', '園區', '工業區', '燈塔', 'city', 'urban', 'town', 'street', 'plaza', 'district', 'port', 'academy', 'city', 'resort', 'promenade']],
        ['forest', ['森林', '密林', '叢林', '林地', '樹林', '林間', 'wood', 'forest', 'canopy', 'copse', 'grove', 'jungle', 'woodland']],
        ['meadow', ['草原', '草甸', '草地', '草坪', '牧場', '平原', '花田', '花園', '原野', '莊園', 'meadow', 'lawn', 'plain', 'field', 'grass', 'garden', 'farm', 'prairie', 'savanna']]
    ];

    function clamp(n, min, max) {
        n = Number(n);
        if (!Number.isFinite(n)) n = min;
        return Math.max(min, Math.min(max, n));
    }

    function normalizeKey(value) {
        return String(value || '').trim().toLowerCase().replace(/[\s_\-·,，/|]+/g, '');
    }

    function ingredientById(id) {
        for (var i = 0; i < INGREDIENTS.length; i += 1) {
            if (INGREDIENTS[i].id === id) return INGREDIENTS[i];
        }
        return null;
    }

    function ingredientsForGroup(group) {
        return INGREDIENTS.filter(function (item) { return item.group === group; });
    }

    function previewStars(items) {
        if (!items || !items.length) return 0;
        var stars = 1 + (items.length >= 2 ? 1 : 0) + (items.length >= 3 ? 1 : 0);
        var tastes = {};
        items.forEach(function (item) {
            if (item.taste) tastes[item.taste] = true;
        });
        var tasteCount = Object.keys(tastes).length;
        if (items.length > 1 && tasteCount === 1) stars += 1;
        if (tasteCount >= 3) stars += 1;
        return Math.max(1, Math.min(5, stars));
    }

    function dishName(group, items) {
        if (!items || !items.length) return group === 'curry' ? '露營咖哩飯' : '露營三明治';
        var names = items.map(function (item) { return item.name; });
        if (group === 'curry') {
            return names.slice(0, 2).join('・') + (names.length > 2 ? '等' : '') + '咖哩飯';
        }
        return names.slice(0, 3).join('＋') + '三明治';
    }

    function dishPreview(group, ids) {
        var items = (ids || []).map(ingredientById).filter(Boolean);
        return {
            group: group,
            name: dishName(group, items),
            stars: previewStars(items),
            items: items
        };
    }

    function evaluateDish(group, ids, rng) {
        rng = typeof rng === 'function' ? rng : Math.random;
        var items = (ids || []).map(ingredientById).filter(Boolean);
        var base = previewStars(items);
        var bonus = rng() < 0.35 ? 1 : 0;
        return {
            group: group,
            name: dishName(group, items),
            stars: Math.max(1, Math.min(5, base + bonus)),
            baseStars: base,
            items: items
        };
    }

    function nearestEntry(map, x, y) {
        var bestKey = null;
        var bestDist = Infinity;
        Object.keys(map).forEach(function (key) {
            var point = map[key];
            if (!point) return;
            var dx = Number(point[0]) - x;
            var dy = Number(point[1]) - y;
            var dist = Math.sqrt(dx * dx + dy * dy);
            if (dist < bestDist) {
                bestDist = dist;
                bestKey = key;
            }
        });
        return { key: bestKey, dist: bestDist };
    }

    function detectTerrain(db) {
        var world = (db && (db.world || db.world_state)) || {};
        var loc = world.location || (db && db.world_state && db.world_state.location) || {};
        if (typeof loc === 'string') loc = { location: loc };
        var region = String(loc.region || '').trim();
        var place = String(loc.location || '').trim();
        var text = [region, place].filter(Boolean).join(' ');
        var norm = normalizeKey(text);
        var terrainId = null;

        // 1) Exact map key inside the location text.
        if (norm) {
            var keys = Object.keys(BIOME_TERRAIN);
            for (var i = 0; i < keys.length; i += 1) {
                if (norm.indexOf(normalizeKey(keys[i])) >= 0) {
                    terrainId = BIOME_TERRAIN[keys[i]];
                    break;
                }
            }
            if (!terrainId) {
                keys = Object.keys(ZONE_TERRAIN);
                for (var j = 0; j < keys.length; j += 1) {
                    if (norm.indexOf(normalizeKey(keys[j])) >= 0) {
                        terrainId = ZONE_TERRAIN[keys[j]];
                        break;
                    }
                }
            }
            if (!terrainId) {
                var lower = String(text).toLowerCase();
                for (var t = 0; t < TERRAIN_KEYWORDS.length; t += 1) {
                    var terrainKey = TERRAIN_KEYWORDS[t][0];
                    var words = TERRAIN_KEYWORDS[t][1];
                    for (var w = 0; w < words.length; w += 1) {
                        if (lower.indexOf(words[w]) >= 0) {
                            terrainId = terrainKey;
                            break;
                        }
                    }
                    if (terrainId) break;
                }
            }
        }

        // 2) Fall back to the nearest biome / zone center.
        var x = Number(loc.x);
        var y = Number(loc.y);
        var matchedBiome = null;
        var matchedZone = null;
        if (!terrainId && Number.isFinite(x) && Number.isFinite(y)) {
            var biomeNear = nearestEntry(BIOME_CENTERS, x, y);
            var zoneNear = nearestEntry(ZONE_CENTERS, x, y);
            if (zoneNear.key && zoneNear.dist <= 2.2 && zoneNear.dist <= biomeNear.dist * 0.65) {
                terrainId = ZONE_TERRAIN[zoneNear.key] || 'urban';
                matchedZone = zoneNear.key;
            } else if (biomeNear.key) {
                terrainId = BIOME_TERRAIN[biomeNear.key] || 'meadow';
                matchedBiome = biomeNear.key;
            }
        }

        if (!terrainId) terrainId = 'meadow';
        var terrain = TERRAINS[terrainId] || TERRAINS.meadow;

        var locationName = place || region;
        if (!locationName && matchedBiome) locationName = BIOME_LABELS[matchedBiome] || matchedBiome;
        if (!locationName && matchedZone) locationName = ZONE_LABELS[matchedZone] || matchedZone;
        if (!locationName) {
            // If a known biome / zone key was embedded in the text, show its translated label.
            var foundKey = null;
            Object.keys(BIOME_TERRAIN).some(function (key) {
                if (norm && norm.indexOf(normalizeKey(key)) >= 0) { foundKey = key; return true; }
                return false;
            });
            if (!foundKey) {
                Object.keys(ZONE_TERRAIN).some(function (key) {
                    if (norm && norm.indexOf(normalizeKey(key)) >= 0) { foundKey = key; return true; }
                    return false;
                });
            }
            if (foundKey) locationName = BIOME_LABELS[foundKey] || ZONE_LABELS[foundKey] || foundKey;
        }
        if (!locationName) locationName = terrain.name;
        // Translate a pure map key if the host has translations loaded.
        if (locationName && root.translateMapName) {
            try {
                var translated = root.translateMapName(locationName);
                if (translated) locationName = translated;
            } catch (_) {}
        }
        if (locationName === terrainId || normalizeKey(locationName) === normalizeKey(terrainId)) {
            locationName = terrain.name;
        }
        var label = locationName === terrain.name ? locationName : (locationName + ' · ' + terrain.name);

        var time = (db && db.world && db.world.time) || (db && db.world_state && db.world_state.time) || {};
        var periodRaw = String(time.period || time.period_set || 'day').toLowerCase();
        var period = PERIODS[periodRaw] || PERIODS.day;

        var seed = seedFrom([terrainId, locationName, x, y, periodRaw].join('|'));
        return {
            terrain: terrain.id,
            terrainName: terrain.name,
            terrainEn: terrain.en,
            terrainDesc: terrain.desc,
            label: label,
            locationName: locationName,
            period: periodRaw,
            periodName: period.name,
            periodEn: period.en,
            seed: seed
        };
    }

    /* ---------------- Procedural scene ---------------- */

    function seedFrom(text) {
        var h = 2166136261;
        var str = String(text || '');
        for (var i = 0; i < str.length; i += 1) {
            h ^= str.charCodeAt(i);
            h = Math.imul(h, 16777619);
        }
        return h >>> 0;
    }

    function rngFrom(seed) {
        var a = seed >>> 0;
        return function () {
            a = (a + 0x6D2B79F5) | 0;
            var t = Math.imul(a ^ (a >>> 15), 1 | a);
            t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
            return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
        };
    }

    function ridgePath(rng, baseY, amp, steps, bottom) {
        var pts = [];
        for (var i = 0; i <= steps; i += 1) {
            var x = Math.round(i * 1200 / steps);
            var y = Math.round(baseY - amp * (0.3 + rng() * 0.7));
            if (i === 0 || i === steps) y = Math.round(baseY - amp * 0.15);
            pts.push([x, y]);
        }
        var d = 'M0 ' + (bottom || 520) + ' L0 ' + pts[0][1];
        for (var p = 1; p < pts.length; p += 1) d += ' L' + pts[p][0] + ' ' + pts[p][1];
        d += ' L1200 ' + (bottom || 520) + ' Z';
        return { d: d, pts: pts };
    }

    function pine(x, y, h, color, snow) {
        var w = h * 0.42;
        var out = '<path d="M' + x + ' ' + (y - h) +
            ' L' + (x + w).toFixed(1) + ' ' + (y - h * 0.45).toFixed(1) +
            ' L' + (x + w * 0.52).toFixed(1) + ' ' + (y - h * 0.45).toFixed(1) +
            ' L' + (x + w * 0.86).toFixed(1) + ' ' + (y - h * 0.12).toFixed(1) +
            ' L' + (x - w * 0.86).toFixed(1) + ' ' + (y - h * 0.12).toFixed(1) +
            ' L' + (x - w * 0.52).toFixed(1) + ' ' + (y - h * 0.45).toFixed(1) +
            ' L' + (x - w).toFixed(1) + ' ' + (y - h * 0.45).toFixed(1) + ' Z" fill="' + color + '"/>';
        if (snow) {
            out += '<path d="M' + x + ' ' + (y - h) +
                ' L' + (x + w * 0.5).toFixed(1) + ' ' + (y - h * 0.56).toFixed(1) +
                ' L' + (x + w * 0.18).toFixed(1) + ' ' + (y - h * 0.61).toFixed(1) +
                ' L' + (x - w * 0.36).toFixed(1) + ' ' + (y - h * 0.54).toFixed(1) +
                ' Z" fill="#ffffff" opacity="0.8"/>';
        }
        out += '<rect x="' + (x - 4) + '" y="' + (y - h * 0.16).toFixed(1) + '" width="8" height="' + (h * 0.16).toFixed(1) + '" fill="#4b3621" opacity="0.75"/>';
        return out;
    }

    function broadleaf(x, y, h, trunk, leaf) {
        return '<rect x="' + (x - 4) + '" y="' + (y - h * 0.42).toFixed(1) + '" width="8" height="' + (h * 0.42).toFixed(1) + '" rx="3" fill="' + trunk + '"/>' +
            '<circle cx="' + x + '" cy="' + (y - h * 0.6).toFixed(1) + '" r="' + (h * 0.3).toFixed(1) + '" fill="' + leaf + '"/>' +
            '<circle cx="' + (x - h * 0.22).toFixed(1) + '" cy="' + (y - h * 0.47).toFixed(1) + '" r="' + (h * 0.22).toFixed(1) + '" fill="' + leaf + '"/>' +
            '<circle cx="' + (x + h * 0.22).toFixed(1) + '" cy="' + (y - h * 0.47).toFixed(1) + '" r="' + (h * 0.22).toFixed(1) + '" fill="' + leaf + '"/>';
    }

    function cactus(x, y, h, color) {
        return '<rect x="' + (x - 7) + '" y="' + (y - h) + '" width="14" height="' + h + '" rx="7" fill="' + color + '"/>' +
            '<rect x="' + (x - 26) + '" y="' + (y - h * 0.62) + '" width="10" height="' + (h * 0.36) + '" rx="5" fill="' + color + '"/>' +
            '<rect x="' + (x - 26) + '" y="' + (y - h * 0.38) + '" width="22" height="9" rx="4.5" fill="' + color + '"/>' +
            '<rect x="' + (x + 16) + '" y="' + (y - h * 0.72) + '" width="10" height="' + (h * 0.42) + '" rx="5" fill="' + color + '"/>' +
            '<rect x="' + (x + 4) + '" y="' + (y - h * 0.42) + '" width="22" height="9" rx="4.5" fill="' + color + '"/>';
    }

    function tent(x, y, w, h, color, shade, flag) {
        return '<g class="pkm-camp-tent">' +
            '<ellipse cx="' + (x + w * 0.5) + '" cy="' + y + '" rx="' + (w * 0.64) + '" ry="' + (h * 0.13).toFixed(1) + '" fill="rgba(15,30,30,0.22)"/>' +
            '<path d="M' + x + ' ' + y + ' L' + (x + w * 0.5) + ' ' + (y - h) + ' L' + (x + w) + ' ' + y + ' Z" fill="' + color + '"/>' +
            '<path d="M' + (x + w * 0.5) + ' ' + (y - h) + ' L' + (x + w) + ' ' + y + ' L' + (x + w * 0.58) + ' ' + y + ' Z" fill="' + shade + '"/>' +
            '<path d="M' + (x + w * 0.41) + ' ' + y + ' L' + (x + w * 0.5) + ' ' + (y - h * 0.62).toFixed(1) + ' L' + (x + w * 0.59) + ' ' + y + ' Z" fill="#2d3436" opacity="0.55"/>' +
            '<line x1="' + (x + w * 0.5) + '" y1="' + (y - h) + '" x2="' + (x + w * 0.5) + '" y2="' + (y - h - 18) + '" stroke="#636e72" stroke-width="3"/>' +
            '<path d="M' + (x + w * 0.5) + ' ' + (y - h - 18) + ' L' + (x + w * 0.5 + 24) + ' ' + (y - h - 10) + ' L' + (x + w * 0.5) + ' ' + (y - h - 2) + ' Z" fill="' + flag + '"/>' +
            '</g>';
    }

    function cloud(x, y, scale, opacity) {
        return '<g class="pkm-camp-cloud" opacity="' + opacity + '" transform="translate(' + x + ' ' + y + ') scale(' + scale + ')" fill="#ffffff">' +
            '<ellipse cx="0" cy="0" rx="52" ry="18"/><ellipse cx="34" cy="-10" rx="34" ry="16"/><ellipse cx="-34" cy="-6" rx="28" ry="13"/>' +
            '</g>';
    }

    function buildSceneSvg(terrainId, seed) {
        var terrain = TERRAINS[terrainId] || TERRAINS.meadow;
        var rng = rngFrom((seed >>> 0) || seedFrom(terrain.id));
        var is = terrain.id;
        var palettes = {
            forest: { skyA: '#9fd8f5', skyB: '#e9f8df', sun: '#fff4b8', far: '#8fc9a0', mid: '#4f9e6d', groundA: '#3f8458', groundB: '#245539', tree: '#1f5138', tree2: '#2f7650', tent: '#ff9f68', shade: '#e37e4d', flag: '#ff6b6b' },
            meadow: { skyA: '#8fd4ff', skyB: '#fff5d3', sun: '#ffe37a', far: '#b4de94', mid: '#74c177', groundA: '#62b261', groundB: '#3c8a4e', tree: '#3d8b55', tree2: '#58a866', tent: '#ffd166', shade: '#e9b34c', flag: '#ef476f' },
            dunes: { skyA: '#ffb26b', skyB: '#ffe8b8', sun: '#fff2c4', far: '#e39a5c', mid: '#d47a42', groundA: '#c2683b', groundB: '#934527', tree: '#a55a3a', tree2: '#7d8f4b', tent: '#ffd08a', shade: '#e0a45b', flag: '#ff7043' },
            badlands: { skyA: '#ff9872', skyB: '#ffddb5', sun: '#fff0c9', far: '#bf6451', mid: '#973f3b', groundA: '#7c3234', groundB: '#4f2129', tree: '#7a3b34', tree2: '#5f2b2e', tent: '#ffb677', shade: '#d98a4e', flag: '#ff5e5e' },
            beach: { skyA: '#77d2ff', skyB: '#e9fbff', sun: '#fff4b8', far: '#6ec9da', mid: '#45b4c9', groundA: '#f3dfa9', groundB: '#d8bd7e', tree: '#2f7d68', tree2: '#3d9c7d', tent: '#ff8f70', shade: '#de6f54', flag: '#ffd166' },
            lake: { skyA: '#8bd1ff', skyB: '#e8f8ff', sun: '#fff2b8', far: '#87c7b6', mid: '#4a9f99', groundA: '#3f8660', groundB: '#2b5e47', tree: '#2f7254', tree2: '#418b62', tent: '#ffb347', shade: '#de922f', flag: '#4ecdc4' },
            snow: { skyA: '#b6d9f2', skyB: '#f3fbff', sun: '#fffbe6', far: '#b8d0e8', mid: '#95b8da', groundA: '#eef7ff', groundB: '#c9def2', tree: '#3b6c72', tree2: '#2f5960', tent: '#ff7b7b', shade: '#db5b5b', flag: '#ffd166' },
            volcano: { skyA: '#3b1f2b', skyB: '#b94d37', sun: '#ffb057', far: '#6a2d33', mid: '#482129', groundA: '#3a2225', groundB: '#1f1317', tree: '#4a2b2b', tree2: '#382020', tent: '#ff9d5c', shade: '#d9773a', flag: '#ffd166' },
            cave: { skyA: '#142329', skyB: '#2f4a4c', sun: '#7ff0dc', far: '#203b3e', mid: '#172b2f', groundA: '#2c3c3d', groundB: '#182629', tree: '#1e3337', tree2: '#263f43', tent: '#f2a65a', shade: '#cf8440', flag: '#5eead4' },
            urban: { skyA: '#5d5aa8', skyB: '#ffb78f', sun: '#ffd28a', far: '#414278', mid: '#2c2e5b', groundA: '#4e8f60', groundB: '#2f6546', tree: '#3b7a55', tree2: '#4f9968', tent: '#ffd166', shade: '#e4b34a', flag: '#ff6b9d' }
        };
        var p = palettes[is] || palettes.meadow;
        var sunX = Math.round(860 + rng() * 130);
        var sunY = Math.round(92 + rng() * 34);
        var svg = '<svg class="pkm-camp-bg" viewBox="0 0 1200 520" preserveAspectRatio="xMidYMid slice" aria-hidden="true" focusable="false">' +
            '<defs>' +
            '<linearGradient id="pkmCampSky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="' + p.skyA + '"/><stop offset="1" stop-color="' + p.skyB + '"/></linearGradient>' +
            '<linearGradient id="pkmCampGround" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="' + p.groundA + '"/><stop offset="1" stop-color="' + p.groundB + '"/></linearGradient>' +
            '<radialGradient id="pkmCampSun"><stop offset="0" stop-color="' + p.sun + '" stop-opacity="0.95"/><stop offset="0.45" stop-color="' + p.sun + '" stop-opacity="0.45"/><stop offset="1" stop-color="' + p.sun + '" stop-opacity="0"/></radialGradient>' +
            '</defs>' +
            '<rect width="1200" height="520" fill="url(#pkmCampSky)"/>' +
            '<circle cx="' + sunX + '" cy="' + sunY + '" r="120" fill="url(#pkmCampSun)"/>' +
            '<circle cx="' + sunX + '" cy="' + sunY + '" r="44" fill="' + p.sun + '" opacity="0.95"/>' +
            cloud(180 + rng() * 60, 96 + rng() * 20, 0.9, 0.55) +
            cloud(520 + rng() * 80, 70 + rng() * 24, 0.7, 0.4) +
            cloud(1010 + rng() * 40, 150 + rng() * 20, 0.6, 0.35);

        if (is === 'forest') {
            var far = ridgePath(rng, 370, 70, 10);
            var mid = ridgePath(rng, 410, 52, 9);
            svg += '<path d="' + far.d + '" fill="' + p.far + '" opacity="0.78"/>';
            svg += '<path d="' + mid.d + '" fill="' + p.mid + '"/>';
            svg += '<path d="M0 388 Q300 370 600 392 T1200 384 L1200 520 L0 520 Z" fill="url(#pkmCampGround)"/>';
            // sunlight shafts
            svg += '<path d="M760 0 L940 0 L700 400 L580 400 Z" fill="#fff8c4" opacity="0.1"/>';
            svg += '<path d="M1010 0 L1120 0 L900 390 L820 390 Z" fill="#fff8c4" opacity="0.08"/>';
            for (var f = 0; f < 11; f += 1) {
                var fx = Math.round(30 + f * 112 + rng() * 26);
                var fy = Math.round(394 + rng() * 22);
                var fh = Math.round(120 + rng() * 80);
                svg += broadleaf(fx, fy, fh, '#4b3621', f % 2 ? p.tree : p.tree2);
            }
            svg += '<path d="M0 452 Q240 432 520 458 T1200 448 L1200 520 L0 520 Z" fill="' + p.groundB + '" opacity="0.68"/>';
            for (var ff = 0; ff < 7; ff += 1) {
                var fpx = 120 + rng() * 980;
                svg += '<ellipse cx="' + fpx.toFixed(0) + '" cy="' + (478 + rng() * 26).toFixed(0) + '" rx="' + (16 + rng() * 20).toFixed(0) + '" ry="5" fill="#9be7a0" opacity="0.28"/>';
            }
            svg += tent(952, 438, 156, 118, p.tent, p.shade, p.flag);
        } else if (is === 'meadow') {
            var farM = ridgePath(rng, 360, 60, 9);
            var midM = ridgePath(rng, 404, 42, 10);
            svg += '<path d="' + farM.d + '" fill="' + p.far + '" opacity="0.7"/>';
            svg += '<path d="' + midM.d + '" fill="' + p.mid + '"/>';
            svg += '<path d="M0 388 Q260 356 560 386 T1200 376 L1200 520 L0 520 Z" fill="url(#pkmCampGround)"/>';
            svg += broadleaf(130, 408, 128, '#5b4636', p.tree) + broadleaf(270, 400, 98, '#5b4636', p.tree2);
            svg += broadleaf(1108, 404, 132, '#5b4636', p.tree) + broadleaf(990, 412, 92, '#5b4636', p.tree2);
            for (var fl = 0; fl < 26; fl += 1) {
                var flx = 30 + rng() * 1140;
                var fly = 398 + rng() * 102;
                var col = ['#ffffff', '#ffe066', '#ff9ccf', '#ffb3c1'][fl % 4];
                svg += '<circle cx="' + flx.toFixed(0) + '" cy="' + fly.toFixed(0) + '" r="' + (2 + rng() * 2.2).toFixed(1) + '" fill="' + col + '" opacity="0.85"/>';
            }
            svg += '<path d="M0 462 Q280 444 560 466 T1200 456 L1200 520 L0 520 Z" fill="' + p.groundB + '" opacity="0.55"/>';
            svg += tent(952, 440, 160, 118, p.tent, p.shade, p.flag);
        } else if (is === 'dunes') {
            svg += '<path d="M0 340 Q200 300 420 336 T860 330 T1200 312 L1200 520 L0 520 Z" fill="' + p.far + '" opacity="0.82"/>';
            svg += '<path d="M0 382 Q240 330 520 372 T1000 356 T1200 350 L1200 520 L0 520 Z" fill="' + p.mid + '"/>';
            svg += '<path d="M0 422 Q260 372 560 412 T1200 392 L1200 520 L0 520 Z" fill="url(#pkmCampGround)"/>';
            svg += '<path d="M0 418 Q260 370 560 410 L560 424 Q260 390 0 432 Z" fill="#ffd89c" opacity="0.25"/>';
            svg += '<path d="M560 412 Q880 382 1200 390 L1200 406 Q880 400 560 426 Z" fill="#ffd89c" opacity="0.18"/>';
            svg += cactus(172, 430, 96, p.tree2) + cactus(1082, 420, 78, p.tree2);
            for (var rk = 0; rk < 7; rk += 1) {
                var rx = 80 + rng() * 1040;
                var ry = 442 + rng() * 54;
                svg += '<ellipse cx="' + rx.toFixed(0) + '" cy="' + ry.toFixed(0) + '" rx="' + (10 + rng() * 16).toFixed(0) + '" ry="' + (4 + rng() * 6).toFixed(0) + '" fill="#8d4426" opacity="0.45"/>';
            }
            svg += tent(952, 444, 160, 114, p.tent, p.shade, p.flag);
        } else if (is === 'badlands') {
            svg += '<path d="M0 336 L150 336 L186 300 L360 300 L398 336 L540 336 L590 288 L790 288 L834 336 L1000 336 L1048 308 L1200 308 L1200 520 L0 520 Z" fill="' + p.far + '" opacity="0.8"/>';
            svg += '<path d="M0 392 L200 378 L420 398 L640 372 L860 394 L1080 368 L1200 384 L1200 520 L0 520 Z" fill="' + p.mid + '"/>';
            svg += '<path d="M0 426 Q260 396 560 426 T1200 410 L1200 520 L0 520 Z" fill="url(#pkmCampGround)"/>';
            for (var st = 0; st < 5; st += 1) {
                var sy = 344 + st * 22;
                svg += '<path d="M0 ' + sy + ' L300 ' + (sy - 6) + ' M520 ' + (sy + 8) + ' L1200 ' + (sy - 4) + '" stroke="#ffb199" stroke-width="3" opacity="0.14"/>';
            }
            svg += '<ellipse cx="160" cy="430" rx="60" ry="24" fill="#4f2129" opacity="0.55"/><ellipse cx="1090" cy="446" rx="72" ry="26" fill="#4f2129" opacity="0.5"/>';
            svg += tent(952, 444, 158, 114, p.tent, p.shade, p.flag);
        } else if (is === 'beach') {
            svg += '<path d="M0 300 Q240 282 500 300 T1000 292 T1200 300 L1200 404 L0 404 Z" fill="' + p.far + '"/>';
            svg += '<path d="M0 334 Q220 322 460 338 T940 330 T1200 336 L1200 414 L0 414 Z" fill="' + p.mid + '" opacity="0.9"/>';
            for (var wv = 0; wv < 7; wv += 1) {
                var wy = 318 + wv * 13;
                svg += '<path d="M' + (60 + (wv % 2) * 90) + ' ' + wy + ' q40 -6 80 0 t80 0" stroke="#ffffff" stroke-width="3" fill="none" opacity="' + (0.18 + (wv % 3) * 0.08) + '"/>';
            }
            svg += '<path d="M0 398 Q260 380 520 402 T1030 392 T1200 400 L1200 520 L0 520 Z" fill="url(#pkmCampGround)"/>';
            svg += '<path d="M0 398 Q260 380 520 402 T1030 392 T1200 400 L1200 414 Q1030 404 520 414 T0 412 Z" fill="#ffffff" opacity="0.35"/>';
            // Palm tree
            svg += '<path d="M1088 438 Q1068 360 1100 292" stroke="#7a5230" stroke-width="14" fill="none" stroke-linecap="round"/>';
            svg += '<g fill="' + p.tree + '"><ellipse cx="1060" cy="292" rx="56" ry="15" transform="rotate(-18 1060 292)"/><ellipse cx="1146" cy="290" rx="54" ry="15" transform="rotate(16 1146 290)"/><ellipse cx="1100" cy="270" rx="52" ry="15"/><ellipse cx="1074" cy="316" rx="44" ry="12" transform="rotate(24 1074 316)"/><ellipse cx="1130" cy="316" rx="44" ry="12" transform="rotate(-24 1130 316)"/></g>';
            svg += '<circle cx="1100" cy="300" r="10" fill="#8a5a2b"/><circle cx="1078" cy="304" r="8" fill="#8a5a2b"/>';
            svg += '<ellipse cx="200" cy="462" rx="26" ry="10" fill="#e8c98d"/><ellipse cx="250" cy="482" rx="14" ry="6" fill="#f6e3b6"/>';
            svg += tent(924, 446, 150, 112, p.tent, p.shade, p.flag);
        } else if (is === 'lake') {
            var farL = ridgePath(rng, 330, 55, 9);
            svg += '<path d="' + farL.d + '" fill="' + p.far + '" opacity="0.75"/>';
            svg += '<path d="M0 330 Q260 314 520 332 T1000 322 T1200 330 L1200 430 L0 430 Z" fill="' + p.mid + '" opacity="0.84"/>';
            svg += '<path d="M0 330 Q300 320 600 334 T1200 326 L1200 520 L0 520 Z" fill="url(#pkmCampGround)"/>';
            // Water body
            svg += '<path d="M0 352 Q300 340 600 354 T1200 346 L1200 458 Q900 472 600 458 T0 462 Z" fill="#4ea6cf" opacity="0.72"/>';
            for (var lr = 0; lr < 6; lr += 1) {
                var ly = 366 + lr * 14;
                svg += '<path d="M' + (90 + (lr % 2) * 120) + ' ' + ly + ' q45 -5 90 0 t90 0" stroke="#ffffff" stroke-width="3" fill="none" opacity="0.28"/>';
            }
            svg += '<path d="M0 470 Q300 452 600 472 T1200 462 L1200 520 L0 520 Z" fill="' + p.groundB + '"/>';
            for (var rd = 0; rd < 9; rd += 1) {
                var rdx = 40 + rng() * 1120;
                var rdh = 46 + rng() * 36;
                svg += '<path d="M' + rdx.toFixed(0) + ' 480 q' + (rng() * 10 - 5).toFixed(1) + ' -' + (rdh * 0.5).toFixed(0) + ' ' + (rng() * 12 - 6).toFixed(1) + ' -' + rdh.toFixed(0) + '" stroke="#3d7a54" stroke-width="4" fill="none" stroke-linecap="round"/>';
            }
            svg += '<ellipse cx="240" cy="410" rx="34" ry="11" fill="#5bb37b" opacity="0.8"/><ellipse cx="300" cy="426" rx="24" ry="8" fill="#6fc68a" opacity="0.8"/>';
            svg += tent(952, 444, 158, 116, p.tent, p.shade, p.flag);
        } else if (is === 'snow') {
            // Snow mountains
            svg += '<path d="M0 360 L180 190 L330 340 L470 160 L650 352 L810 204 L980 352 L1120 236 L1200 330 L1200 520 L0 520 Z" fill="' + p.far + '"/>';
            svg += '<path d="M180 190 L236 250 L204 246 L164 264 L136 244 L112 260 Z" fill="#ffffff" opacity="0.9"/>';
            svg += '<path d="M470 160 L540 230 L500 224 L460 244 L420 222 L392 242 Z" fill="#ffffff" opacity="0.9"/>';
            svg += '<path d="M810 204 L864 258 L832 254 L796 272 L766 250 L744 266 Z" fill="#ffffff" opacity="0.9"/>';
            svg += '<path d="M0 388 Q260 362 540 394 T1020 378 T1200 390 L1200 520 L0 520 Z" fill="url(#pkmCampGround)"/>';
            for (var sn = 0; sn < 8; sn += 1) {
                var sx = 50 + sn * 155 + rng() * 30;
                var sy2 = 406 + rng() * 26;
                svg += pine(sx, sy2, 96 + rng() * 64, sn % 2 ? p.tree : p.tree2, true);
            }
            svg += '<path d="M0 462 Q300 448 600 468 T1200 458 L1200 520 L0 520 Z" fill="#ffffff" opacity="0.55"/>';
            svg += tent(952, 446, 156, 114, p.tent, p.shade, p.flag);
        } else if (is === 'volcano') {
            svg += '<path d="M0 330 L230 330 L430 120 L560 120 L780 330 L1200 330 L1200 520 L0 520 Z" fill="' + p.mid + '"/>';
            svg += '<path d="M430 120 L560 120 L520 156 L470 156 Z" fill="#ff7a2e"/>';
            svg += '<circle cx="495" cy="112" r="62" fill="#ff9b42" opacity="0.22"/>';
            svg += '<path d="M492 128 Q450 200 410 260 T350 362 L392 362 Q436 280 478 218 T512 130 Z" fill="#ff6a2a" opacity="0.85"/>';
            svg += '<path d="M520 130 Q556 200 610 260 T690 350 L650 354 Q600 290 556 220 T506 132 Z" fill="#ff8a3d" opacity="0.7"/>';
            svg += '<path d="M0 398 Q260 372 540 398 T1020 384 T1200 394 L1200 520 L0 520 Z" fill="url(#pkmCampGround)"/>';
            for (var em = 0; em < 10; em += 1) {
                var ex = 40 + rng() * 1120;
                var ey = 370 + rng() * 100;
                svg += '<ellipse cx="' + ex.toFixed(0) + '" cy="' + ey.toFixed(0) + '" rx="' + (14 + rng() * 22).toFixed(0) + '" ry="5" fill="#1b1014" opacity="0.5"/>';
            }
            svg += tent(952, 446, 158, 114, p.tent, p.shade, p.flag);
        } else if (is === 'cave') {
            svg += '<rect x="0" y="0" width="1200" height="520" fill="' + p.mid + '"/>';
            svg += '<path d="M0 0 L1200 0 L1200 90 L1060 60 L980 150 L900 76 L760 140 L680 58 L560 128 L470 70 L340 142 L250 72 L140 132 L0 80 Z" fill="' + p.groundB + '"/>';
            for (var cs = 0; cs < 9; cs += 1) {
                var csx = 60 + cs * 132 + rng() * 30;
                var csh = 50 + rng() * 84;
                svg += '<path d="M' + (csx - 18).toFixed(0) + ' 0 L' + csx.toFixed(0) + ' ' + csh.toFixed(0) + ' L' + (csx + 18).toFixed(0) + ' 0 Z" fill="' + p.mid + '"/>';
            }
            svg += '<path d="M0 392 Q240 370 500 398 T980 382 T1200 392 L1200 520 L0 520 Z" fill="url(#pkmCampGround)"/>';
            for (var sg = 0; sg < 7; sg += 1) {
                var sgx = 90 + sg * 170 + rng() * 40;
                var sgh = 54 + rng() * 70;
                svg += '<path d="M' + (sgx - 24).toFixed(0) + ' 470 L' + sgx.toFixed(0) + ' ' + (470 - sgh).toFixed(0) + ' L' + (sgx + 24).toFixed(0) + ' 470 Z" fill="' + p.groundB + '"/>';
            }
            // Glowing crystals
            svg += '<g opacity="0.9"><path d="M156 382 L176 322 L198 382 Z" fill="#6ff0e0"/><path d="M190 388 L204 342 L220 388 Z" fill="#a8fff2" opacity="0.75"/><path d="M1018 386 L1040 330 L1064 386 Z" fill="#6ff0e0"/><path d="M980 390 L996 352 L1010 390 Z" fill="#8ef7e9" opacity="0.75"/></g>';
            svg += '<circle cx="178" cy="350" r="70" fill="#6ff0e0" opacity="0.12"/><circle cx="1024" cy="354" r="72" fill="#6ff0e0" opacity="0.12"/>';
            svg += tent(952, 446, 154, 112, p.tent, p.shade, p.flag);
        } else { // urban
            svg += '<path d="M0 360 L140 360 L140 220 L220 220 L220 300 L310 300 L310 170 L410 170 L410 330 L500 330 L500 240 L610 240 L610 120 L720 120 L720 320 L820 320 L820 200 L930 200 L930 280 L1040 280 L1040 160 L1140 160 L1140 360 L1200 360 L1200 520 L0 520 Z" fill="' + p.far + '"/>';
            svg += '<path d="M0 390 L180 390 L180 260 L290 260 L290 340 L400 340 L400 220 L520 220 L520 360 L650 360 L650 190 L760 190 L760 350 L880 350 L880 250 L1010 250 L1010 300 L1140 300 L1140 392 L1200 392 L1200 520 L0 520 Z" fill="' + p.mid + '"/>';
            for (var bw = 0; bw < 34; bw += 1) {
                var wx = 30 + (bw % 17) * 68 + Math.floor(bw / 17) * 34;
                var wy2 = 250 + (bw % 5) * 22;
                svg += '<rect x="' + wx + '" y="' + wy2 + '" width="12" height="14" fill="#ffd86b" opacity="' + (0.35 + rng() * 0.55).toFixed(2) + '"/>';
            }
            svg += '<path d="M0 400 Q280 378 560 404 T1040 390 T1200 400 L1200 520 L0 520 Z" fill="url(#pkmCampGround)"/>';
            // Park lamp
            svg += '<rect x="236" y="330" width="6" height="112" fill="#5b6b7a"/><circle cx="239" cy="324" r="20" fill="#ffe08a" opacity="0.25"/><circle cx="239" cy="324" r="9" fill="#ffe9a8"/>';
            svg += broadleaf(120, 442, 118, '#5b4636', p.tree) + broadleaf(330, 438, 88, '#5b4636', p.tree2);
            svg += tent(952, 446, 158, 114, p.tent, p.shade, p.flag);
        }

        return svg + '</svg>';
    }

    // Ingredient metadata lives in a separate JSON block above; expose a frozen-ish API.
    root.PKM_CAMP = {
        VERSION: '20261225-camp-demo',
        INGREDIENTS: INGREDIENTS,
        GROUPS: GROUPS,
        TERRAINS: TERRAINS,
        PERIODS: PERIODS,
        ingredientById: ingredientById,
        ingredientsForGroup: ingredientsForGroup,
        dishPreview: dishPreview,
        evaluateDish: evaluateDish,
        detectTerrain: detectTerrain,
        buildSceneSvg: buildSceneSvg,
        periodName: function (period) {
            var key = String(period || '').toLowerCase();
            return (PERIODS[key] || PERIODS.day).name;
        },
        periodEn: function (period) {
            var key = String(period || '').toLowerCase();
            return (PERIODS[key] || PERIODS.day).en;
        }
    };
})(typeof globalThis !== 'undefined' ? globalThis : window);
