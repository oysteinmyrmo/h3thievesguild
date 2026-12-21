// Each player's creatures added up over all heroes and town garrisons.

mod common;

use std::collections::HashSet;
use std::path::Path;

use common::{data_dir, open};
use h3save::Creature;
use h3save::player::players;

/// Every save file in a folder under `test_data`, sorted.
fn saves_in(folder: &str) -> Vec<std::path::PathBuf> {
    let mut saves: Vec<_> = std::fs::read_dir(data_dir(folder))
        .unwrap()
        .map(|entry| entry.unwrap().path())
        .filter(|path| path.extension().is_some_and(|e| e.to_string_lossy().starts_with("GM")))
        .collect();
    saves.sort();
    saves
}

fn counts(path: &Path, player: usize) -> Vec<(Creature, u32)> {
    players(&open(path))[player].creature_counts()
}

#[track_caller]
fn assert_values_never_rise(list: &[(Creature, u32)]) {
    let values: Vec<u32> = list.iter().map(|(c, _)| c.ai_value().unwrap()).collect();
    assert!(values.windows(2).all(|w| w[0] >= w[1]), "AI values rise: {list:?}");
}

#[test]
fn might_and_magic_heroes_add_up_to_fourteen_creatures() {
    let save = open(&data_dir("creatures").join("[hotseat] 111.GM8"));
    let players = players(&save);

    assert_eq!(
        players[0].creature_counts(),
        vec![
            (Creature::ARCH_ANGEL, 7),
            (Creature::ANGEL, 7),
            (Creature::CHAMPION, 6),
            (Creature::CAVALIER, 6),
            (Creature::ZEALOT, 5),
            (Creature::CRUSADER, 4),
            (Creature::MONK, 5),
            (Creature::ROYAL_GRIFFIN, 3),
            (Creature::SWORDSMAN, 4),
            (Creature::GRIFFIN, 3),
            (Creature::MARKSMAN, 2),
            (Creature::ARCHER, 2),
            (Creature::HALBERDIER, 1),
            (Creature::PIKEMAN, 1),
        ]
    );

    // Red to Purple have one town each: a might hero with the seven non-upgraded creatures
    // and a magic hero with the seven upgraded ones, count equal to level. Teal has two towns'
    // worth (Stronghold and Fortress) and Pink several, so they have more.
    for (index, player) in players.iter().enumerate() {
        let list = player.creature_counts();
        let mut expected = HashSet::new();
        for hero in player.heroes() {
            for (level, creature) in (1..).zip(hero.creatures) {
                if creature != Creature::EMPTY {
                    expected.insert((creature, level));
                }
            }
        }
        if index < 6 {
            assert_eq!(list.len(), 14, "player {index}");
            assert_eq!(list.iter().copied().collect::<HashSet<_>>(), expected, "player {index}");
        }
        if index == 6 {
            assert_eq!(list.len(), 28, "Teal");
            assert_eq!(list.iter().copied().collect::<HashSet<_>>(), expected, "Teal");
        }
        assert_values_never_rise(&list);
    }
}

#[test]
fn town_garrisons_are_counted() {
    let path = data_dir("kingdom_army_strength").join("[hotseat] 114.GM3");
    assert_eq!(counts(&path, 3), vec![(Creature::ANGEL, 1), (Creature::HALBERDIER, 14)]);
}

#[test]
fn a_garrison_hero_is_counted_once() {
    let path = data_dir("kingdom_army_strength").join("[hotseat] 115.GM3");
    for player in [3, 4, 5] {
        assert_eq!(
            counts(&path, player),
            vec![(Creature::ANGEL, 1), (Creature::HALBERDIER, 14)],
            "player {player}"
        );
    }
}

#[test]
fn new_creatures_are_known() {
    for path in saves_in("bulwark").into_iter().chain(saves_in("factory")) {
        for player in players(&open(&path)) {
            for (creature, _) in player.creature_counts() {
                assert!(creature.is_known(), "{}: {creature:?}", path.display());
            }
        }
    }
}

#[test]
fn no_creature_twice() {
    for path in saves_in("long_game") {
        for player in players(&open(&path)) {
            let list = player.creature_counts();
            let distinct: HashSet<Creature> = list.iter().map(|(c, _)| *c).collect();
            assert_eq!(distinct.len(), list.len(), "{}: {list:?}", path.display());
            assert!(list.iter().all(|(_, count)| *count > 0), "{}: {list:?}", path.display());
        }
    }
}

#[test]
fn stacks_of_one_creature_are_added_up() {
    // Pink's 1234 Sea Dogs are split into two stacks of 617 in the day 2 save.
    let path = data_dir("creatures").join("[hotseat] 112.GM8");
    let pink = counts(&path, 7);
    let sea_dogs: Vec<u32> = pink
        .iter()
        .filter(|(c, _)| *c == Creature::SEA_DOG)
        .map(|(_, count)| *count)
        .collect();
    assert_eq!(sea_dogs, vec![1234]);
}

#[test]
fn of_equal_value_the_larger_count_comes_first() {
    // Centaur Captain and Dwarf are both worth 138. Blue has 1 Centaur Captain (ID 15) and
    // 2 Dwarves (ID 16): the count decides, not the ID.
    let path = data_dir("creatures").join("[hotseat] 111.GM8");
    let blue = counts(&path, 1);
    let at = |creature| blue.iter().position(|(c, _)| *c == creature).unwrap();
    assert_eq!(blue[at(Creature::DWARF)], (Creature::DWARF, 2));
    assert_eq!(blue[at(Creature::CENTAUR_CAPTAIN)], (Creature::CENTAUR_CAPTAIN, 1));
    assert_eq!(at(Creature::CENTAUR_CAPTAIN), at(Creature::DWARF) + 1);
}

#[test]
fn of_equal_value_and_count_the_lower_id_comes_first() {
    // Halfling (ID 138) and Oceanid (ID 154) are both worth 75, and Pink has one of each.
    let path = data_dir("creatures").join("[hotseat] 111.GM8");
    let pink = counts(&path, 7);
    let at = |creature| pink.iter().position(|(c, _)| *c == creature).unwrap();
    assert_eq!(pink[at(Creature::HALFLING)], (Creature::HALFLING, 1));
    assert_eq!(pink[at(Creature::OCEANID)], (Creature::OCEANID, 1));
    assert_eq!(at(Creature::OCEANID), at(Creature::HALFLING) + 1);
}
