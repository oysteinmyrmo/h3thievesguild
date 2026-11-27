// Mage guilds and spell research.
//
// The long game (test_data/long_game, HotA 1.7.3) has one save per day for 63 days. Two towns
// research spells in it, both in guild level 3:
//
// - Backwater (Fortress): on 2-2-3 slot 2 Earthquake → Fireball, finalized at once; on 2-2-4
//   slot 1 Forgetfulness → Anti-Magic, finalized; on 2-2-5 slot 3 Teleport → Force Field, not
//   finalized; slot 3 again on 2-3-1, Force Field → Mirth; and on 2-3-6, Mirth → Hypnotize, then
//   finalized.
// - Scar (Dungeon): on 2-1-1 slot 1 Land Mine → Hypnotize, never finalized.
//
// The other towns never research. The HotA 1.8 saves in towns, factory and bulwark check the
// guilds of Castle, Rampart, Inferno, Tower, Factory and Bulwark on the first days.

mod common;

use std::collections::BTreeSet;
use std::path::PathBuf;

use common::{all_saves, data_dir, find_town, open};
use h3save::town::mage_guild::{GUILD_LEVELS, GuildLevel, MageGuild, SPELLS_PER_LEVEL, SlotState};
use h3save::{SaveFile, Spell, Town, TownType};

const OPEN: SlotState = SlotState::OPEN;
const FINAL: SlotState = SlotState::FINAL;
const RESEARCHING: SlotState = SlotState::RESEARCHING;

/// A date as (month, week, day), which orders the same as the dates.
type Day = (u16, u16, u16);

fn day(save: &SaveFile) -> Day {
    (save.date.month(), save.date.week(), save.date.day())
}

/// The long game's saves, first day first.
fn long_game() -> Vec<SaveFile> {
    let mut paths: Vec<PathBuf> = std::fs::read_dir(data_dir("long_game"))
        .unwrap()
        .map(|entry| entry.unwrap().path())
        .filter(|path| path.extension().is_some_and(|e| e.to_string_lossy().starts_with("GM")))
        .collect();
    paths.sort();
    let saves: Vec<SaveFile> = paths.iter().map(|path| open(path)).collect();
    assert_eq!(saves.len(), 63);
    assert!(saves.windows(2).all(|w| day(&w[0]) < day(&w[1])));
    saves
}

fn spells(level: &GuildLevel) -> Vec<Spell> {
    level.spells().collect()
}

fn states(level: &GuildLevel) -> Vec<SlotState> {
    level.slots().iter().map(|slot| slot.state).collect()
}

fn shown(guild: &MageGuild) -> [u8; GUILD_LEVELS] {
    guild.levels.map(|level| level.shown)
}

/// Levels that hold spells, built or not.
fn highest_level(guild: &MageGuild) -> usize {
    guild.levels.iter().filter(|level| !level.slots().is_empty()).count()
}

/// Every spell in the guild, built or not.
fn guild_spells(guild: &MageGuild) -> BTreeSet<Spell> {
    guild.levels.iter().flat_map(GuildLevel::spells).collect()
}

fn seen(guild: &MageGuild) -> BTreeSet<Spell> {
    guild.seen_spells().collect()
}

/// Check every level of a guild that has not been researched.
#[track_caller]
fn assert_guild(town: &Town, expected: [&[Spell]; GUILD_LEVELS]) {
    let guild = &town.mage_guild;
    for (index, (level, expected)) in guild.levels.iter().zip(expected).enumerate() {
        assert_eq!(spells(level), expected, "{} level {}", town.name, index + 1);
        assert!(
            states(level).iter().all(|&state| state == OPEN),
            "{} level {}",
            town.name,
            index + 1
        );
    }
    assert_eq!(guild.researching(), None, "{}", town.name);
    assert_eq!(guild.original_spell, None, "{}", town.name);
    assert!(!guild.researched_today, "{}", town.name);
    // Before any research, the spells seen are those in the guild.
    assert_eq!(seen(guild), guild_spells(guild), "{}", town.name);
}

#[test]
fn long_game_guilds_on_the_first_day() {
    use Spell as S;
    let save = &long_game()[0];
    assert_eq!(day(save), (1, 1, 1));
    let guilds: [(&str, TownType, [&[Spell]; GUILD_LEVELS]); 7] = [
        (
            "Kildare",
            TownType::CASTLE,
            [
                &[S::STONE_SKIN, S::DISPEL, S::CURE, S::VIEW_AIR, S::BLESS],
                &[S::LIGHTNING_BOLT, S::REMOVE_OBSTACLE, S::ICE_BOLT, S::QUICKSAND],
                &[S::FORCE_FIELD, S::LAND_MINE, S::FIREBALL],
                &[S::FIRE_SHIELD, S::CHAIN_LIGHTNING],
                &[],
            ],
        ),
        (
            "Westland Pier",
            TownType::COVE,
            [
                &[S::MAGIC_ARROW, S::HASTE, S::DISPEL, S::VIEW_EARTH, S::BLOODLUST],
                &[S::REMOVE_OBSTACLE, S::ICE_BOLT, S::LIGHTNING_BOLT, S::VISIONS],
                &[S::ANTI_MAGIC, S::FROST_RING, S::FORGETFULNESS],
                &[S::CLONE, S::RESURRECTION],
                &[],
            ],
        ),
        (
            "Daemon Gate",
            TownType::INFERNO,
            [
                &[S::MAGIC_ARROW, S::CURE, S::BLOODLUST, S::DISPEL, S::VIEW_EARTH],
                &[S::DISGUISE, S::PRECISION, S::FIRE_WALL, S::VISIONS],
                &[S::FORGETFULNESS, S::EARTHQUAKE, S::MIRTH],
                &[S::COUNTERSTRIKE, S::SLAYER],
                &[S::SACRIFICE],
            ],
        ),
        (
            "Backwater",
            TownType::FORTRESS,
            [
                &[S::DISPEL, S::BLESS, S::MAGIC_ARROW, S::PROTECTION_FROM_FIRE, S::HASTE],
                &[S::BLIND, S::FIRE_WALL, S::ICE_BOLT, S::LIGHTNING_BOLT],
                &[S::FORGETFULNESS, S::EARTHQUAKE, S::TELEPORT],
                &[],
                &[],
            ],
        ),
        (
            "Scar",
            TownType::DUNGEON,
            [
                &[S::SHIELD, S::HASTE, S::DISPEL, S::VIEW_AIR, S::MAGIC_ARROW],
                &[S::BLIND, S::LIGHTNING_BOLT, S::FIRE_WALL, S::DISRUPTING_RAY],
                &[S::LAND_MINE, S::EARTHQUAKE, S::FROST_RING],
                &[S::CHAIN_LIGHTNING, S::BERSERK],
                &[S::SUMMON_FIRE_ELEMENTAL],
            ],
        ),
        (
            "Marishen",
            TownType::RAMPART,
            [
                &[S::MAGIC_ARROW, S::DISPEL, S::PROTECTION_FROM_FIRE, S::CURE, S::HASTE],
                &[S::FORTUNE, S::ICE_BOLT, S::FIRE_WALL, S::PROTECTION_FROM_AIR],
                &[S::FIREBALL, S::AIR_SHIELD, S::EARTHQUAKE],
                &[S::COUNTERSTRIKE, S::METEOR_SHOWER],
                &[S::IMPLOSION],
            ],
        ),
        (
            "Drago Breach",
            TownType::STRONGHOLD,
            [
                &[S::MAGIC_ARROW, S::DISPEL, S::SHIELD, S::PROTECTION_FROM_FIRE, S::SLOW],
                &[S::LIGHTNING_BOLT, S::FORTUNE, S::WEAKNESS, S::DISRUPTING_RAY],
                &[S::AIR_SHIELD, S::MIRTH, S::TELEPORT],
                &[],
                &[],
            ],
        ),
    ];
    assert_eq!(save.towns.len(), guilds.len());
    for (name, town_type, expected) in guilds {
        let town = find_town(save, name);
        assert_eq!(town.town_type, town_type, "{name}");
        assert_guild(town, expected);
        // Only Daemon Gate starts with a guild.
        let built = if name == "Daemon Gate" {
            [5, 0, 0, 0, 0]
        } else {
            [0; GUILD_LEVELS]
        };
        assert_eq!(shown(&town.mage_guild), built, "{name}");
    }
}

#[test]
fn long_game_guild_levels_built() {
    let saves = long_game();
    let last = saves.last().unwrap();
    assert_eq!(day(last), (3, 1, 7));
    for (name, built) in [
        ("Kildare", [5, 4, 3, 2, 0]),
        ("Westland Pier", [5, 0, 0, 0, 0]),
        ("Daemon Gate", [5, 4, 3, 0, 0]),
        ("Backwater", [5, 4, 3, 0, 0]),
        ("Scar", [5, 4, 3, 0, 0]),
        ("Marishen", [5, 4, 0, 0, 0]),
        ("Drago Breach", [5, 4, 0, 0, 0]),
    ] {
        assert_eq!(shown(&find_town(last, name).mage_guild), built, "{name}");
    }

    // The days Backwater and Scar built each level.
    let levels_built = |built: &[Day], today: Day| built.iter().filter(|&&d| d <= today).count();
    for save in &saves {
        for (name, highest, built) in [
            ("Backwater", 3, [(1, 1, 6), (1, 2, 5), (1, 4, 1)]),
            ("Scar", 5, [(1, 3, 5), (1, 4, 2), (1, 4, 3)]),
        ] {
            let levels = levels_built(&built, day(save));
            let guild = &find_town(save, name).mage_guild;
            for (index, level) in guild.levels.iter().enumerate() {
                let expected = if index < levels { SPELLS_PER_LEVEL[index] } else { 0 };
                assert_eq!(level.shown, expected, "{name} level {} on {:?}", index + 1, day(save));
                assert_eq!(level.is_built(), index < levels);
                // Built or not, the level holds the same spells.
                let size = if index < highest { SPELLS_PER_LEVEL[index] } else { 0 };
                assert_eq!(level.slots().len(), usize::from(size), "{name} level {}", index + 1);
            }
        }
    }
}

/// Level 3 of a researching town on one day.
struct Level3 {
    slots: [(Spell, SlotState); 3],
    original_spell: Option<Spell>,
    /// The spells that became seen that day: the two research offered.
    newly_seen: &'static [Spell],
}

/// The level 3 of the town on `today`, from the first day and the researches listed by day, and
/// whether the town researched that day.
fn level_3_on(changes: &[(Day, Level3)], today: Day) -> (&Level3, bool) {
    let (researched, level) = changes.iter().rev().find(|(d, _)| *d <= today).unwrap();
    (level, *researched == today && today != (1, 1, 1))
}

const NONE: &[Spell] = &[];

/// Backwater's level 3 on the first day and after each research.
fn backwater_research() -> [(Day, Level3); 6] {
    use Spell as S;
    [
        (
            (1, 1, 1),
            Level3 {
                slots: [(S::FORGETFULNESS, OPEN), (S::EARTHQUAKE, OPEN), (S::TELEPORT, OPEN)],
                original_spell: None,
                newly_seen: NONE,
            },
        ),
        (
            (2, 2, 3),
            Level3 {
                slots: [(S::FORGETFULNESS, OPEN), (S::FIREBALL, FINAL), (S::TELEPORT, OPEN)],
                original_spell: None,
                newly_seen: &[S::FIREBALL, S::DESTROY_UNDEAD],
            },
        ),
        (
            (2, 2, 4),
            Level3 {
                slots: [(S::ANTI_MAGIC, FINAL), (S::FIREBALL, FINAL), (S::TELEPORT, OPEN)],
                original_spell: None,
                newly_seen: &[S::ANTI_MAGIC, S::MISFORTUNE],
            },
        ),
        (
            (2, 2, 5),
            Level3 {
                slots: [
                    (S::ANTI_MAGIC, FINAL),
                    (S::FIREBALL, FINAL),
                    (S::FORCE_FIELD, RESEARCHING),
                ],
                original_spell: Some(S::TELEPORT),
                newly_seen: &[S::FORCE_FIELD, S::FROST_RING],
            },
        ),
        (
            (2, 3, 1),
            Level3 {
                slots: [(S::ANTI_MAGIC, FINAL), (S::FIREBALL, FINAL), (S::MIRTH, RESEARCHING)],
                original_spell: Some(S::TELEPORT),
                newly_seen: &[S::AIR_SHIELD, S::MIRTH],
            },
        ),
        (
            (2, 3, 6),
            Level3 {
                slots: [(S::ANTI_MAGIC, FINAL), (S::FIREBALL, FINAL), (S::HYPNOTIZE, FINAL)],
                original_spell: None,
                newly_seen: &[S::LAND_MINE, S::HYPNOTIZE],
            },
        ),
    ]
}

/// Scar's level 3 on the first day and after its research.
fn scar_research() -> [(Day, Level3); 2] {
    use Spell as S;
    [
        (
            (1, 1, 1),
            Level3 {
                slots: [(S::LAND_MINE, OPEN), (S::EARTHQUAKE, OPEN), (S::FROST_RING, OPEN)],
                original_spell: None,
                newly_seen: NONE,
            },
        ),
        (
            (2, 1, 1),
            Level3 {
                slots: [
                    (S::HYPNOTIZE, RESEARCHING),
                    (S::EARTHQUAKE, OPEN),
                    (S::FROST_RING, OPEN),
                ],
                original_spell: Some(S::LAND_MINE),
                newly_seen: &[S::FIREBALL, S::HYPNOTIZE],
            },
        ),
    ]
}

#[test]
fn long_game_research_day_by_day() {
    let saves = long_game();
    let (backwater, scar) = (backwater_research(), scar_research());
    for (name, changes) in [("Backwater", &backwater[..]), ("Scar", &scar[..])] {
        let first = find_town(&saves[0], name).mage_guild;
        let mut previous = first;
        for save in &saves {
            let today = day(save);
            let what = format!("{name} on {today:?}");
            let guild = find_town(save, name).mage_guild;
            let (expected, researched_today) = level_3_on(changes, today);

            let level = &guild.levels[2];
            let slots: Vec<(Spell, SlotState)> = level.slots().iter().map(|s| (s.spell.unwrap(), s.state)).collect();
            assert_eq!(slots, expected.slots, "{what}");
            assert_eq!(guild.original_spell, expected.original_spell, "{what}");
            assert_eq!(guild.researched_today, researched_today, "{what}");
            let researching = expected.slots.iter().position(|&(_, state)| state == RESEARCHING);
            assert_eq!(guild.researching(), researching.map(|slot| (2, slot)), "{what}");

            // Research only changes level 3.
            for index in [0, 1, 3, 4] {
                assert_eq!(spells(&guild.levels[index]), spells(&first.levels[index]), "{what}");
                assert_eq!(states(&guild.levels[index]), states(&first.levels[index]), "{what}");
            }

            // Each research adds the two spells it offered to those seen, and only research does.
            let newly_seen: BTreeSet<Spell> = seen(&guild).difference(&seen(&previous)).copied().collect();
            let expected_new = if researched_today { expected.newly_seen } else { NONE };
            assert_eq!(newly_seen, expected_new.iter().copied().collect(), "{what}");
            assert!(seen(&guild).is_superset(&seen(&previous)), "{what}");
            assert!(seen(&guild).is_superset(&guild_spells(&guild)), "{what}");
            previous = guild;
        }
    }
}

#[test]
fn long_game_towns_that_never_research_keep_their_guild() {
    let saves = long_game();
    for name in ["Kildare", "Westland Pier", "Daemon Gate", "Marishen", "Drago Breach"] {
        let first = &find_town(&saves[0], name).mage_guild;
        for save in &saves {
            let what = format!("{name} on {:?}", day(save));
            let guild = &find_town(save, name).mage_guild;
            for (level, first_level) in guild.levels.iter().zip(&first.levels) {
                assert_eq!(spells(level), spells(first_level), "{what}");
                assert!(states(level).iter().all(|&state| state == OPEN), "{what}");
            }
            assert_eq!(guild.seen, first.seen, "{what}");
            assert_eq!(guild.original_spell, None, "{what}");
            assert!(!guild.researched_today, "{what}");
        }
    }
}

#[test]
fn towns_guilds_stay_when_the_towns_change_owner() {
    use Spell as S;
    let expected: [(&str, TownType, [&[Spell]; GUILD_LEVELS]); 4] = [
        (
            "RedsTown",
            TownType::CASTLE,
            [
                &[S::MAGIC_ARROW, S::DISPEL, S::CURE, S::BLESS, S::PROTECTION_FROM_WATER],
                &[S::REMOVE_OBSTACLE, S::ICE_BOLT, S::LIGHTNING_BOLT, S::SCUTTLE_BOAT],
                &[S::PROTECTION_FROM_EARTH, S::MISFORTUNE, S::FORGETFULNESS],
                &[S::BERSERK, S::WATER_WALK],
                &[],
            ],
        ),
        (
            "BluesTown",
            TownType::RAMPART,
            [
                // Summon Boat is spell 0, the same value as the leftover bytes in unused slots.
                &[
                    S::PROTECTION_FROM_WATER,
                    S::HASTE,
                    S::CURE,
                    S::SUMMON_BOAT,
                    S::MAGIC_ARROW,
                ],
                &[S::PRECISION, S::FORTUNE, S::ICE_BOLT, S::BLIND],
                &[S::TELEPORT, S::EARTHQUAKE, S::ANTI_MAGIC],
                &[S::TOWN_PORTAL, S::METEOR_SHOWER],
                &[S::IMPLOSION],
            ],
        ),
        (
            "BUUUUUUURN",
            TownType::INFERNO,
            [
                &[S::BLOODLUST, S::MAGIC_ARROW, S::SLOW, S::DISPEL, S::STONE_SKIN],
                &[S::LIGHTNING_BOLT, S::REMOVE_OBSTACLE, S::DISRUPTING_RAY, S::BLIND],
                &[S::HYPNOTIZE, S::ANTI_MAGIC, S::FIREBALL],
                &[S::SORROW, S::CLONE],
                &[S::SUMMON_EARTH_ELEMENTAL],
            ],
        ),
        (
            "LOOKOUT",
            TownType::TOWER,
            [
                &[S::CURE, S::MAGIC_ARROW, S::VIEW_EARTH, S::CURSE, S::SLOW],
                &[S::ICE_BOLT, S::QUICKSAND, S::LIGHTNING_BOLT, S::PRECISION],
                &[S::LAND_MINE, S::HYPNOTIZE, S::DESTROY_UNDEAD],
                &[S::INFERNO, S::CLONE],
                &[S::SUMMON_EARTH_ELEMENTAL],
            ],
        ),
    ];
    // Every town changes owner over these five days, and no guild is built.
    for file in ["111", "112", "113", "114", "115"] {
        let save = open(&data_dir("towns").join(format!("[hotseat] {file}.GM2")));
        for (name, town_type, levels) in expected {
            let town = find_town(&save, name);
            assert_eq!(town.town_type, town_type);
            assert_guild(town, levels);
            assert_eq!(shown(&town.mage_guild), [0; GUILD_LEVELS], "{name}");
        }
    }
}

#[test]
fn factory_guilds() {
    use Spell as S;
    let save = open(&data_dir("factory/test-factory.GM3"));
    assert_eq!(save.towns.len(), 16);
    assert_guild(
        find_town(&save, "Aurichalcum"),
        [
            &[S::MAGIC_ARROW, S::STONE_SKIN, S::CURE, S::DISPEL, S::VIEW_EARTH],
            &[S::LIGHTNING_BOLT, S::BLIND, S::FORTUNE, S::WEAKNESS],
            &[S::FORGETFULNESS, S::MIRTH, S::HYPNOTIZE],
            &[S::RESURRECTION, S::WATER_WALK],
            &[S::FLY],
        ],
    );
    for town in &save.towns {
        assert_eq!(town.town_type, TownType::FACTORY);
        assert_eq!(highest_level(&town.mage_guild), 5, "{}", town.name);
        assert_eq!(shown(&town.mage_guild), [0; GUILD_LEVELS], "{}", town.name);
        assert_eq!(seen(&town.mage_guild), guild_spells(&town.mage_guild), "{}", town.name);
    }
}

#[test]
fn bulwark_guilds() {
    use Spell as S;
    let save = open(&data_dir("bulwark/test-bulwark.GM2"));
    assert_eq!(save.towns.len(), 20);
    assert_guild(
        find_town(&save, "Jotunngard"),
        [
            &[S::STONE_SKIN, S::VIEW_EARTH, S::MAGIC_ARROW, S::DISPEL, S::BLESS],
            &[S::ICE_BOLT, S::REMOVE_OBSTACLE, S::FIRE_WALL, S::QUICKSAND],
            &[S::FORGETFULNESS, S::ANTI_MAGIC, S::TELEPORT],
            &[S::CHAIN_LIGHTNING, S::SORROW],
            &[],
        ],
    );
    for town in &save.towns {
        assert_eq!(town.town_type, TownType::BULWARK);
        assert_eq!(highest_level(&town.mage_guild), 4, "{}", town.name);
        assert_eq!(shown(&town.mage_guild), [0; GUILD_LEVELS], "{}", town.name);
        assert_eq!(seen(&town.mage_guild), guild_spells(&town.mage_guild), "{}", town.name);
    }
}

/// The highest guild level of each town type, from <https://heroes.thelazy.net/index.php/Mage_Guild>.
fn highest_level_of(town_type: TownType) -> usize {
    match town_type {
        TownType::STRONGHOLD | TownType::FORTRESS => 3,
        TownType::CASTLE | TownType::COVE | TownType::BULWARK => 4,
        _ => 5,
    }
}

#[test]
fn every_guild_in_the_test_data_holds_together() {
    let mut towns = 0;
    for path in all_saves() {
        let save = open(&path);
        for town in &save.towns {
            let what = format!("{} in {}", town.name, path.display());
            let guild = &town.mage_guild;
            assert_eq!(highest_level(guild), highest_level_of(town.town_type), "{what}");
            for (index, level) in guild.levels.iter().enumerate() {
                if index < highest_level(guild) {
                    assert_eq!(level.slots().len(), usize::from(SPELLS_PER_LEVEL[index]), "{what}");
                }
                // A level is shown whole once built, and built only after the level below it.
                assert!([0, SPELLS_PER_LEVEL[index]].contains(&level.shown), "{what}");
                if index > 0 && level.is_built() {
                    assert!(guild.levels[index - 1].is_built(), "{what}");
                }
                for slot in level.slots() {
                    assert!([OPEN, FINAL, RESEARCHING].contains(&slot.state), "{what}");
                }
            }
            // At most one slot is under research, and only then is its original spell kept.
            let researching = guild
                .levels
                .iter()
                .flat_map(GuildLevel::slots)
                .filter(|slot| slot.state == RESEARCHING)
                .count();
            assert!(researching <= 1, "{what}");
            assert_eq!(guild.researching().is_some(), guild.original_spell.is_some(), "{what}");
            assert!(seen(guild).is_superset(&guild_spells(guild)), "{what}");
            towns += 1;
        }
    }
    assert!(towns > 700, "{towns} towns");
}
