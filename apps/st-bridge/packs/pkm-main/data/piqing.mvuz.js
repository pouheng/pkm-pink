/**
 * PKM Pink Main hidden event data: 皮慶 (Piqing).
 *
 * This data file only registers metadata on window.PKM_PIQING_DATA.
 * It does not touch the MVU state on load; the NPC record is created only by
 * the hidden map event action after the player reaches the remote northwest tile.
 */
(function (root) {
  'use strict';

  const PIQING_TEAM = [
    {
      name: 'Excadrill',
      gender: 'M',
      quality: 'perfect',
      nature: 'Jolly',
      ability: 'Sand Rush',
      item: 'Focus Sash',
      moves: ['Protect', 'Earthquake', 'Iron Head', 'Rock Slide']
    },
    {
      name: 'Tyranitar',
      gender: 'M',
      quality: 'perfect',
      nature: 'Adamant',
      ability: 'Sand Stream',
      item: 'Smooth Rock',
      moves: ['Protect', 'Rock Slide', 'Crunch', 'Ice Punch']
    },
    {
      name: 'Zoroark',
      gender: 'M',
      quality: 'perfect',
      nature: 'Timid',
      ability: 'Illusion',
      item: 'Life Orb',
      shiny: true,
      moves: ['Night Daze', 'Flamethrower', 'Sludge Bomb', 'Nasty Plot']
    },
    {
      name: 'Gyarados',
      gender: 'M',
      quality: 'perfect',
      nature: 'Adamant',
      ability: 'Intimidate',
      item: 'Sitrus Berry',
      moves: ['Waterfall', 'Crunch', 'Iron Head', 'Dragon Dance']
    },
    {
      name: 'Gardevoir',
      gender: 'F',
      quality: 'perfect',
      nature: 'Modest',
      ability: 'Trace',
      item: 'Gardevoirite',
      mechanic: 'mega',
      isAce: true,
      moves: ['Hyper Voice', 'Psychic', 'Moonblast', 'Protect']
    },
    {
      name: 'Corviknight',
      gender: 'M',
      quality: 'perfect',
      nature: 'Impish',
      ability: 'Mirror Armor',
      item: 'Leftovers',
      moves: ['Brave Bird', 'Iron Head', 'Roost', 'Tailwind']
    }
  ];

  const PIQING_TIER_LEVELS = {
    3: 75,
    4: 95
  };

  function buildPiqingParty(tier) {
    const lv = PIQING_TIER_LEVELS[tier] || PIQING_TIER_LEVELS[3];
    return PIQING_TEAM.map((pokemon) => ({
      ...pokemon,
      moves: pokemon.moves.slice(),
      lv
    }));
  }

  function buildPiqingLines() {
    return {
      start: '……你終於走到這裡了。不必在意我，我只是剛好路過——不過，既然你站在這裡，應該不是偶然。來吧，讓我看看你的覺悟。',
      ace: '……去吧，沙奈朵。展現優雅的幻覺——Mega 進化吧。',
      win: '……看樣子，你還有很多成長的空間。不必再往前走了，這裡已經沒有你想找的東西。下次，再來吧，我會假裝沒看見你。',
      lose: '……原來如此。你還挺有意思的。看來，這不只是一次偶然的相遇。',
      escape: '……也罷。能走到這裡，已經很不容易了。就當作我們之間沒有發生過吧。'
    };
  }

  function buildPiqingBattle(tier) {
    const tierValue = tier === 4 ? 4 : 3;
    const lines = buildPiqingLines();
    return {
      difficulty: 'expert',
      battle_type: 'double',
      tier: tierValue,
      p1: {
        entrants: [
          { name: '{{user}}' }
        ]
      },
      p2: {
        id: 'piqing',
        type: 'trainer',
        tier: tierValue,
        bgm: 'PIQING_ELEGANT_ILLUSION',
        difficulty: 'expert',
        lines,
        entrants: [
          {
            name: '皮慶',
            id: 'piqing',
            type: 'trainer',
            tier: tierValue,
            bgm: 'PIQING_ELEGANT_ILLUSION',
            difficulty: 'expert',
            trainerProficiency: 210,
            lines: { ...lines },
            party: buildPiqingParty(tierValue)
          }
        ]
      }
    };
  }

  const PIQING_DATA = {
    id: 'piqing',
    name_cn: '皮慶',
    name_en: 'Piqing',
    aliases: ['皮慶', '皮庆', 'Piqing', 'PiQing'],
    location: {
      // Display coords [-22, 22] = internal grid (4, 4): the far-northwest
      // land tile of the map, isolated from every facility and route.
      displayX: -22,
      displayY: 22,
      gx: 4,
      gy: 4,
      label: '洛迪亞最西北_被海霧與風雪遺忘的崖邊'
    },
    bgm: 'PIQING_ELEGANT_ILLUSION',
    bgmTitle: '決戰，優雅的幻覺！',
    encounterNarrative: [
      '在洛迪亞最西北、被海霧與風雪遺忘的崖邊，一個穿著深綠長外套的青年靜靜等著，彷彿本來就屬於這片孤絕的風景。',
      '他回過頭，語氣平靜得像在說一件微不足道的事：「……你走到這裡了。我只是路過的人，剛好長得比較不像這裡而已。」',
      '「不過，既然你來了，就讓我看看你的覺悟吧。不必在意我——就當作一場偶然的相遇。」'
    ].join('\n'),
    introLine: '……你終於走到這裡了。不必在意我，我只是剛好路過。',
    tiers: {
      3: {
        tier: 3,
        level: PIQING_TIER_LEVELS[3],
        party: buildPiqingParty(3)
      },
      4: {
        tier: 4,
        level: PIQING_TIER_LEVELS[4],
        party: buildPiqingParty(4)
      }
    },
    battle: buildPiqingBattle(3),
    battles: {
      3: buildPiqingBattle(3),
      4: buildPiqingBattle(4)
    }
  };

  root.PKM_PIQING_DATA = PIQING_DATA;
  if (typeof window !== 'undefined') {
    window.PKM_PIQING_DATA = PIQING_DATA;
  }
})(typeof globalThis !== 'undefined' ? globalThis : window);
