/* Shared map relocation Pokémon section helper. Plain global script. */
(function(root) {
    'use strict';

    var MAP_CENTER_X = 26;
    var MAP_CENTER_Y = 26;
    var SECTION_HEADING = '【目标区域宝可梦】';
    var SECTION_PATTERN = /\n*【目标区域宝可梦】[^\n]*\n(?:  • [^\n]*\n?)*/g;

    function toInternalCoords(displayX, displayY) {
        var x = Number(displayX) || 0;
        if (x > 0) x -= 1;
        var y = Number(displayY) || 0;
        if (y > 0) y -= 1;
        return {
            gx: x + MAP_CENTER_X,
            gy: MAP_CENTER_Y - y - 1
        };
    }

    function getWorldSpawns(state) {
        var world = state && (state.world || state.world_state || (state.pkm && state.pkm.world));
        if (!world || typeof world !== 'object') return {};
        var spawns = world.pokemonSpawns || world.pokemon_spawns;
        return spawns && typeof spawns === 'object' ? spawns : {};
    }

    function getDestinationPokemon(state, location) {
        if (!state || !location) return [];
        var x = Number(location.x);
        var y = Number(location.y);
        if (!Number.isFinite(x) || !Number.isFinite(y)) return [];
        var internal = toInternalCoords(x, y);
        var gridData = getWorldSpawns(state)[internal.gx + '_' + internal.gy];
        if (!gridData || typeof gridData !== 'object') return [];
        return Object.keys(gridData)
            .sort(function(a, b) {
                var numA = parseInt(String(a).replace(/^p/, ''), 10);
                var numB = parseInt(String(b).replace(/^p/, ''), 10);
                return (Number.isFinite(numA) ? numA : 0) - (Number.isFinite(numB) ? numB : 0);
            })
            .map(function(key) { return gridData[key]; })
            .filter(Boolean);
    }

    function formatDestinationPokemonSection(pokemonList) {
        if (!Array.isArray(pokemonList) || !pokemonList.length) return '';
        var lines = [SECTION_HEADING];
        pokemonList.forEach(function(poke) {
            var levelStr = poke && poke.level ? ' Lv.' + poke.level : '';
            var rarity = poke && poke.rarity ? ' (' + poke.rarity + ')' : '';
            lines.push('  • ' + ((poke && (poke.id || poke.name)) || '未知') + levelStr + rarity);
        });
        return lines.join('\n');
    }

    function mergeDestinationPokemonSection(promptText, state, location) {
        var base = String(promptText || '');
        var pokemonList = getDestinationPokemon(state, location);
        var section = formatDestinationPokemonSection(pokemonList);
        if (!section) return base;
        var stripped = base.replace(SECTION_PATTERN, '').replace(/\n+$/, '');
        return stripped ? stripped + '\n\n' + section : section;
    }

    root.PKMMapRelocationPokemon = {
        toInternalCoords: toInternalCoords,
        getDestinationPokemon: getDestinationPokemon,
        formatDestinationPokemonSection: formatDestinationPokemonSection,
        mergeDestinationPokemonSection: mergeDestinationPokemonSection
    };
})(typeof globalThis !== 'undefined' ? globalThis : (typeof window !== 'undefined' ? window : this));
