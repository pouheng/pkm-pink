/**
 * PKM Pink Main hidden event data: 皮慶 (Piqing).
 *
 * This data file only registers metadata on window.PKM_PIQING_DATA.
 * It does not touch the MVU state on load; the NPC record is created only by
 * the hidden map event action after the player reaches the remote northwest tile.
 */
(function (root) {
  'use strict';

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
      label: '洛迪亞最西北端・無名崖邊'
    },
    bgm: 'PIQING_ELEGANT_ILLUSION',
    bgmTitle: '決戰，優雅的幻覺！',
    encounterNarrative: [
      '在洛迪亞最西北端、被海霧與風雪遺忘的崖邊，一個穿著深綠長外套的青年獨自站著，像是本來就屬於這片寂靜。',
      '他回過頭，語氣平靜得像只是恰好路過：「……不必在意我。我只是個路人，剛好走到這裡而已。」',
      '風雪掠過他的衣角。他看了你一眼，像是從你的眼神裡認出了某種熟悉的執著，微微一笑：「不過，能在這種地方遇見，也算是有緣吧。既然都來了——陪我打一場雙打，如何？就當作是兩個路人之間，一點小小的緣分。」',
      '【對戰主題曲：決戰，優雅的幻覺！】'
    ].join('\n'),
    introLine: '……不必在意我。我只是刚好路过这里。',
    battle: {
      difficulty: 'expert',
      battle_type: 'double',
      tier: 4,
      p1: {
        entrants: [
          { name: '{{user}}' }
        ]
      },
      p2: {
        id: 'piqing',
        type: 'trainer',
        tier: 4,
        bgm: 'PIQING_ELEGANT_ILLUSION',
        difficulty: 'expert',
        lines: {
          start: '……不必在意我，我只是剛好路過。不過，既然你在這裡停下——也許這就是緣分。來吧，讓我看看你的步伐。',
          win: '……看樣子，你還有很長的路要走。不過能走到這裡，已經很不容易了。下次再來吧，我會假裝沒看見你。',
          lose: '……原來如此。你比我想像的更有意思。看來，這不只是一場偶然的相遇。',
          escape: '……也好。緣分這種東西，強求不來。就當作我們今晚沒有見過吧。'
        },
        entrants: [
          {
            name: '皮慶',
            id: 'piqing',
            type: 'trainer',
            tier: 4,
            bgm: 'PIQING_ELEGANT_ILLUSION',
            difficulty: 'expert',
            trainerProficiency: 210,
            lines: {
              start: '……不必在意我，我只是剛好路過。不過，既然你在這裡停下——也許這就是緣分。來吧，讓我看看你的步伐。',
              win: '……看樣子，你還有很長的路要走。不過能走到這裡，已經很不容易了。下次再來吧，我會假裝沒看見你。',
              lose: '……原來如此。你比我想像的更有意思。看來，這不只是一場偶然的相遇。',
              escape: '……也好。緣分這種東西，強求不來。就當作我們今晚沒有見過吧。'
            },
            party: [
              {
                name: 'Excadrill',
                lv: 75,
                gender: 'M',
                quality: 'perfect',
                nature: 'Jolly',
                ability: 'Sand Rush',
                item: 'Focus Sash',
                moves: ['Protect', 'Earthquake', 'Iron Head', 'Rock Slide']
              },
              {
                name: 'Tyranitar',
                lv: 75,
                gender: 'M',
                quality: 'perfect',
                nature: 'Adamant',
                ability: 'Sand Stream',
                item: 'Smooth Rock',
                moves: ['Protect', 'Rock Slide', 'Crunch', 'Ice Punch']
              },
              {
                name: 'Zoroark',
                lv: 75,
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
                lv: 75,
                gender: 'M',
                quality: 'perfect',
                nature: 'Adamant',
                ability: 'Intimidate',
                item: 'Sitrus Berry',
                moves: ['Waterfall', 'Crunch', 'Iron Head', 'Dragon Dance']
              },
              {
                name: 'Gardevoir',
                lv: 75,
                gender: 'F',
                quality: 'perfect',
                nature: 'Modest',
                ability: 'Trace',
                item: 'Gardevoirite',
                mechanic: 'mega',
                moves: ['Hyper Voice', 'Psychic', 'Moonblast', 'Protect']
              },
              {
                name: 'Corviknight',
                lv: 75,
                gender: 'M',
                quality: 'perfect',
                nature: 'Impish',
                ability: 'Mirror Armor',
                item: 'Leftovers',
                moves: ['Brave Bird', 'Iron Head', 'Roost', 'Tailwind']
              }
            ]
          }
        ]
      }
    },
    rewardMarker: '皮慶的謝禮',
    rewardPokemon: {
      name: 'Zorua',
      species: 'Zorua',
      nickname: null,
      gender: 'M',
      lv: 5,
      quality: 'perfect',
      nature: 'Timid',
      ability: 'Illusion',
      shiny: false,
      item: null,
      mechanic: null,
      teraType: null,
      moves: ['Scratch', 'Leer', 'Pursuit', 'Fake Tears'],
      stats_meta: {
        ivs: { hp: 31, atk: 31, def: 31, spa: 31, spd: 31, spe: 31 },
        ev_level: 0,
        evs: { hp: 0, atk: 0, def: 0, spa: 0, spd: 0, spe: 0 }
      },
      notes: '皮慶的謝禮：與皮慶對戰後獲得的滿個體索羅亞（Lv.5）'
    }
  };

  root.PKM_PIQING_DATA = PIQING_DATA;
  if (typeof window !== 'undefined') {
    window.PKM_PIQING_DATA = PIQING_DATA;
  }
})(typeof globalThis !== 'undefined' ? globalThis : window);
