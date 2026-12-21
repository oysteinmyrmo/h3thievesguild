// Tests for building data sets. Expected values come from the test folders' info.txt files.

use std::collections::BTreeSet;
use std::path::{Path, PathBuf};

use h3dataset::{
    Builder, CreatureCount, Dataset, DatasetError, DayFiles, DayRange, GameFiles, MAX_DAYS, PlayerSeries, build,
};
use h3save::Date;
use serde_json::{Value, json};

fn test_data(folder: &str) -> PathBuf {
    Path::new(env!("CARGO_MANIFEST_DIR"))
        .join("../../test_data")
        .join(folder)
}

/// Build from the named files of a test folder, added in the order given.
fn dataset_from(folder: &str, files: &[&str]) -> Result<Dataset, DatasetError> {
    let mut builder = Builder::new();
    for file in files {
        builder.add_file(*file, &std::fs::read(test_data(folder).join(file)).unwrap());
    }
    builder.finish()
}

fn player<'a>(dataset: &'a Dataset, id: &str) -> &'a PlayerSeries {
    dataset
        .players
        .iter()
        .find(|p| p.id == id)
        .unwrap_or_else(|| panic!("no player {id}"))
}

fn values(dataset: &Dataset, player_id: &str, stat: &str) -> Vec<Option<f64>> {
    player(dataset, player_id).values[stat].clone()
}

fn labels(dataset: &Dataset, player_id: &str, stat: &str) -> Vec<Option<String>> {
    player(dataset, player_id).labels[stat].clone()
}

/// Names as the `Option<String>` labels of a series.
fn named(names: &[Option<&str>]) -> Vec<Option<String>> {
    names.iter().map(|n| n.map(str::to_string)).collect()
}

/// Wood, mercury, ore, sulfur, crystal, gems and gold.
type Resources = [u32; 7];

/// Whole numbers as the `Option<f64>` values of a series.
fn some(values: &[u32]) -> Vec<Option<f64>> {
    values.iter().map(|&v| Some(f64::from(v))).collect()
}

/// Labels for the statistics that have them, and only on days with a value: none on a missing
/// day or the day the player is eliminated (`out`, a day index). A picture with every best
/// creature and best artifact, and none with a hero's name.
fn check_labels(p: &PlayerSeries, days: usize, out: Option<usize>) {
    assert_eq!(
        p.labels.keys().map(String::as_str).collect::<Vec<_>>(),
        [
            "bestArtifactCombination",
            "bestArtifactMajor",
            "bestArtifactMinor",
            "bestArtifactRelic",
            "bestArtifactScrolls",
            "bestArtifactTreasure",
            "bestCreature",
            "mainHeroArmyValue",
            "strongestHeroArmyValue"
        ]
    );
    for (stat, row) in &p.labels {
        assert_eq!(row.len(), days);
        for (i, label) in row.iter().enumerate() {
            if label.is_some() {
                assert!(p.values[stat][i].is_some_and(|v| v > 0.0), "{} {stat} {i}", p.id);
                assert!(out != Some(i), "{} {stat} {i}", p.id);
            }
        }
    }
    assert_eq!(p.icons.keys().collect::<Vec<_>>(), p.labels.keys().collect::<Vec<_>>());
    for (stat, row) in &p.icons {
        assert_eq!(row.len(), days);
        if stat == "bestCreature" || stat.starts_with("bestArtifact") {
            assert!(
                row.iter().zip(&p.labels[stat]).all(|(i, l)| i.is_some() == l.is_some()),
                "{} {stat}",
                p.id
            );
        } else {
            assert!(row.iter().all(Option::is_none), "{} {stat}", p.id);
        }
    }
}

/// Checks that hold for every data set.
fn check_shape(dataset: &Dataset) {
    let days = dataset.days.len();
    // Every day from the first save to the last, both of which have a save.
    assert!(
        dataset.days.windows(2).all(|w| w[0].day + 1 == w[1].day),
        "consecutive days"
    );
    assert!(dataset.days.first().unwrap().file.is_some() && dataset.days.last().unwrap().file.is_some());
    let has_save: Vec<bool> = dataset.days.iter().map(|d| d.file.is_some()).collect();
    // The missing days are exactly the days without a file, as runs.
    let listed: Vec<u32> = dataset.missing_days.iter().flat_map(|r| r.first..=r.last).collect();
    let without_file: Vec<u32> = dataset
        .days
        .iter()
        .filter(|d| d.file.is_none())
        .map(|d| d.day)
        .collect();
    assert_eq!(listed, without_file);
    assert!(
        dataset.missing_days.windows(2).all(|w| w[0].last + 1 < w[1].first),
        "separate runs"
    );
    assert_eq!(dataset.missing_days_warning.is_some(), !dataset.missing_days.is_empty());
    for day in &dataset.days {
        assert_eq!(day.label, format!("{}-{}-{}", day.month, day.week, day.day_of_week));
        let from_parts = (u32::from(day.month) - 1) * 28 + (u32::from(day.week) - 1) * 7 + u32::from(day.day_of_week);
        assert_eq!(day.day, from_parts);
    }
    let player_stats: BTreeSet<&str> = dataset.player_stats.iter().map(|s| s.id).collect();
    assert_eq!(player_stats.len(), dataset.player_stats.len(), "unique player stat IDs");
    // The player statistics come by category: each once, in this order, its statistics together.
    let mut groups: Vec<&str> = dataset.player_stats.iter().map(|s| s.group).collect();
    groups.dedup();
    assert_eq!(groups, ["Economy", "Army", "Kingdom", "Artifacts", "Map"]);
    let hero_stats: BTreeSet<&str> = dataset.hero_stats.iter().map(|s| s.id).collect();
    assert_eq!(hero_stats.len(), dataset.hero_stats.len(), "unique hero stat IDs");
    let ids: Vec<&str> = dataset.players.iter().map(|p| p.id.as_str()).collect();
    let order = ["red", "blue", "tan", "green", "orange", "purple", "teal", "pink"];
    assert!(
        ids.windows(2)
            .all(|w| order.iter().position(|o| *o == w[0]) < order.iter().position(|o| *o == w[1]))
    );
    for p in &dataset.players {
        assert_eq!(
            p.values.keys().map(String::as_str).collect::<BTreeSet<_>>(),
            player_stats
        );
        assert!(p.values.values().all(|row| row.len() == days));
        // Values on the same days for every statistic, and on at least one day. Days without a
        // save have no values.
        let valued: Vec<bool> = p.values["gold"].iter().map(Option::is_some).collect();
        assert!(valued.iter().zip(&has_save).all(|(&a, &s)| s || !a));
        assert!(valued.contains(&true));
        assert!(
            p.values
                .values()
                .all(|row| row.iter().map(Option::is_some).eq(valued.iter().copied()))
        );
        // Eliminated on the first day with a save where the player is out of the game, after
        // being in it. That day every statistic is 0; on the saved days before it from the
        // first one in the game there are values, and after it there are none.
        let first_in = valued.iter().position(|&a| a).unwrap();
        let out = p
            .eliminated_day
            .map(|day| dataset.days.iter().position(|d| d.day == day).unwrap());
        let in_game_until = out.unwrap_or(days);
        assert!((first_in..in_game_until).all(|i| !has_save[i] || valued[i]), "{}", p.id);
        if let Some(out) = out {
            assert!(out > first_in && has_save[out], "{}", p.id);
            assert!(p.values.values().all(|row| row[out] == Some(0.0)), "{}", p.id);
            assert!(
                p.values.values().all(|row| row[out + 1..].iter().all(Option::is_none)),
                "{}",
                p.id
            );
        }
        assert!(p.color.len() == 7 && p.color.starts_with('#'));
        check_labels(p, days, out);
    }
    for hero in &dataset.heroes {
        assert_eq!(hero.owner.len(), days);
        assert_eq!(
            hero.values.keys().map(String::as_str).collect::<BTreeSet<_>>(),
            hero_stats
        );
        for row in hero.values.values() {
            assert_eq!(row.len(), days);
            assert!(row.iter().zip(&hero.owner).all(|(v, o)| v.is_some() == o.is_some()));
        }
        assert!(hero.owner.iter().flatten().all(|o| ids.contains(&o.as_str())));
    }
}

#[test]
fn resources_of_every_player_by_day() {
    // Added out of order: the data set sorts by date.
    let dataset = dataset_from(
        "resources",
        &["[hotseat] 113.GM5", "[hotseat] 111.GM8", "[hotseat] 112.GM8"],
    )
    .unwrap();
    check_shape(&dataset);
    let days: Vec<(u32, &str, Option<&str>)> = dataset
        .days
        .iter()
        .map(|d| (d.day, d.label.as_str(), d.file.as_deref()))
        .collect();
    assert_eq!(
        days,
        [
            (1, "1-1-1", Some("[hotseat] 111.GM8")),
            (2, "1-1-2", Some("[hotseat] 112.GM8")),
            (3, "1-1-3", Some("[hotseat] 113.GM5"))
        ]
    );
    // Wood, mercury, ore, sulfur, crystal, gems and gold from info.txt, with the correction the
    // resources test makes: teal's estates add 250 gold on day 3. Blue, tan and orange are
    // vanquished on day 3.
    // Player, then the resources on days 1, 2 and 3.
    let table: [(&str, Resources, Resources, Option<Resources>); 8] = [
        (
            "red",
            [0, 5, 5, 0, 0, 0, 2500],
            [15, 17, 16, 5, 5, 0, 6700],
            Some([19, 32, 21, 5, 21, 0, 10700]),
        ),
        ("blue", [0, 0, 5, 0, 0, 0, 3400], [0, 12, 23, 0, 8, 11, 6700], None),
        ("tan", [0, 5, 5, 0, 0, 0, 2500], [0, 5, 15, 18, 6, 0, 3100], None),
        (
            "green",
            [0, 0, 5, 0, 0, 0, 3400],
            [5, 10, 10, 14, 0, 0, 6800],
            Some([5, 10, 10, 14, 0, 0, 6800]),
        ),
        ("orange", [0, 3, 5, 0, 0, 0, 2500], [5, 3, 5, 0, 6, 12, 7250], None),
        (
            "purple",
            [0, 0, 5, 0, 0, 0, 3300],
            [0, 0, 20, 5, 6, 10, 6900],
            Some([0, 0, 20, 5, 6, 10, 6900]),
        ),
        (
            "teal",
            [0, 6, 5, 0, 0, 0, 2500],
            [6, 6, 11, 4, 6, 10, 5950],
            Some([6, 6, 11, 4, 6, 10, 6200]),
        ),
        (
            "pink",
            [0, 0, 5, 0, 0, 0, 3500],
            [6, 6, 11, 17, 6, 10, 5000],
            Some([6, 6, 11, 17, 6, 10, 5000]),
        ),
    ];
    assert_eq!(dataset.players.len(), 8);
    let stats = ["wood", "mercury", "ore", "sulfur", "crystal", "gems", "gold"];
    for (id, day1, day2, day3) in table {
        for (i, stat) in stats.iter().enumerate() {
            // Out on day 3: every value is 0 that day.
            let expected = vec![
                Some(f64::from(day1[i])),
                Some(f64::from(day2[i])),
                Some(day3.map_or(0.0, |d| f64::from(d[i]))),
            ];
            assert_eq!(values(&dataset, id, stat), expected, "{id} {stat}");
        }
        assert_eq!(player(&dataset, id).eliminated_day, day3.is_none().then_some(3), "{id}");
    }
}

#[test]
fn hero_levels_and_experience_by_day() {
    let files: Vec<String> = ["111", "112", "113", "114", "115", "116", "117", "121"]
        .iter()
        .map(|d| format!("[hotseat] {d}.GM2"))
        .collect();
    let names: Vec<&str> = files.iter().map(String::as_str).collect();
    let dataset = dataset_from("experience", &names).unwrap();
    check_shape(&dataset);
    assert_eq!(
        dataset.days.iter().map(|d| d.day).collect::<Vec<_>>(),
        (1..=8).collect::<Vec<_>>()
    );
    // Only purple and teal play this map.
    assert_eq!(
        dataset.players.iter().map(|p| p.id.as_str()).collect::<Vec<_>>(),
        ["purple", "teal"]
    );
    // From info.txt, after each day's battle. The day 1 save is from before the first battle.
    let giselle = dataset.heroes.iter().find(|h| h.name == "Giselle").unwrap();
    assert_eq!(giselle.values["level"], some(&[2, 7, 9, 10, 13, 14, 16, 18]));
    assert_eq!(
        giselle.values["experience"],
        some(&[1500, 9000, 13000, 17000, 26000, 29750, 41750, 62375])
    );
    assert_eq!(giselle.values["attack"], some(&[1, 4, 4, 4, 5, 5, 6, 7]));
    assert_eq!(giselle.values["knowledge"], some(&[1, 2, 2, 2, 2, 3, 3, 3]));
    assert!(giselle.owner.iter().all(|o| o.as_deref() == Some("purple")));
    let thant = dataset.heroes.iter().find(|h| h.name == "Thant").unwrap();
    assert_eq!(thant.values["level"], some(&[2, 12, 18, 20, 21, 21, 21, 22]));
    assert_eq!(
        thant.values["experience"],
        some(&[1800, 21800, 61800, 91800, 101_800, 107_800, 112_800, 120_720])
    );
    assert_eq!(thant.values["power"], some(&[2, 5, 6, 7, 7, 7, 7, 7]));
    assert!(thant.owner.iter().all(|o| o.as_deref() == Some("teal")));
    // The player statistics sum up the same heroes.
    assert_eq!(
        values(&dataset, "purple", "highestHeroLevel"),
        some(&[2, 7, 9, 10, 13, 14, 16, 18])
    );
    assert_eq!(
        values(&dataset, "teal", "totalExperience"),
        some(&[1800, 21800, 61800, 91800, 101_800, 107_800, 112_800, 120_720])
    );
}

#[test]
fn kingdom_army_strength_by_day() {
    let files = [
        "[hotseat] 111.GM3",
        "[hotseat] 112.GM3",
        "[hotseat] 113.GM3",
        "[hotseat] 114.GM3",
    ];
    let dataset = dataset_from("kingdom_army_strength", &files).unwrap();
    check_shape(&dataset);
    // From info.txt.
    assert_eq!(
        values(&dataset, "green", "armyStrength"),
        some(&[5019, 5142, 5142, 6752])
    );
    assert_eq!(
        values(&dataset, "orange", "armyStrength"),
        some(&[5019, 5142, 5142, 6752])
    );
    assert_eq!(
        values(&dataset, "purple", "armyStrength"),
        some(&[5019, 5019, 5269, 5269])
    );
    for id in ["green", "orange", "purple"] {
        assert_eq!(values(&dataset, id, "heroes"), some(&[1, 1, 1, 1]));
        assert_eq!(values(&dataset, id, "towns"), some(&[1, 1, 1, 1]));
    }
}

#[test]
fn strongest_hero_army_strength_names_the_hero() {
    let files = [
        "[hotseat] 111.GM3",
        "[hotseat] 112.GM3",
        "[hotseat] 113.GM3",
        "[hotseat] 114.GM3",
        "[hotseat] 115.GM3",
    ];
    let dataset = dataset_from("kingdom_army_strength", &files).unwrap();
    check_shape(&dataset);
    // From info.txt. Day 5: Rion in the garrison with 1 angel and 14 halberdiers, unscaled.
    assert_eq!(
        values(&dataset, "green", "strongestHeroArmyValue"),
        some(&[5019, 5142, 5142, 5142, 6629])
    );
    assert_eq!(
        labels(&dataset, "green", "strongestHeroArmyValue"),
        named(&[Some("Rion"); 5])
    );
    // One hero each, so the main hero is the same hero.
    assert_eq!(
        values(&dataset, "green", "mainHeroArmyValue"),
        values(&dataset, "green", "strongestHeroArmyValue")
    );
    assert_eq!(
        values(&dataset, "purple", "mainHeroArmyValue"),
        some(&[5019, 5019, 5269, 5269, 6629])
    );
    assert_eq!(
        labels(&dataset, "purple", "mainHeroArmyValue"),
        named(&[Some("Ingham"); 5])
    );
}

#[test]
fn the_hero_army_charts_follow_best_creature_with_descriptions() {
    let dataset = dataset_from("kingdom_army_strength", &["[hotseat] 111.GM3"]).unwrap();
    let ids: Vec<&str> = dataset.player_stats.iter().map(|s| s.id).collect();
    let at = ids.iter().position(|&id| id == "bestCreature").unwrap();
    assert_eq!(ids[at + 1..at + 3], ["strongestHeroArmyValue", "mainHeroArmyValue"]);
    let stat = |id| dataset.player_stats.iter().find(|s| s.id == id).unwrap();
    assert_eq!(
        (
            stat("strongestHeroArmyValue").name,
            stat("strongestHeroArmyValue").group
        ),
        ("Strongest hero army strength", "Army")
    );
    assert_eq!(
        (stat("mainHeroArmyValue").name, stat("mainHeroArmyValue").group),
        ("Main hero army strength", "Army")
    );
    assert_eq!(
        stat("strongestHeroArmyValue").description,
        Some("Each player's highest hero army strength.")
    );
    assert_eq!(
        stat("mainHeroArmyValue").description,
        Some("Army strength of each player's most experienced hero.")
    );
    assert!(
        dataset
            .player_stats
            .iter()
            .filter(|s| !s.id.contains("HeroArmy") && s.group != "Artifacts")
            .all(|s| s.description.is_none())
    );
    assert!(dataset.hero_stats.iter().all(|s| s.description.is_none()));
}

/// Every save of `long_game`, days 1 to 63.
fn long_game() -> Dataset {
    let mut names: Vec<String> = std::fs::read_dir(test_data("long_game"))
        .unwrap()
        .map(|e| e.unwrap().file_name().into_string().unwrap())
        .filter(|n| n.contains(".GM"))
        .collect();
    names.sort();
    let names: Vec<&str> = names.iter().map(String::as_str).collect();
    dataset_from("long_game", &names).unwrap()
}

#[test]
fn main_hero_stays_while_strongest_follows_the_creatures() {
    let dataset = long_game();
    check_shape(&dataset);
    assert_eq!(dataset.days.len(), 63);
    let on = |player: &str, stat: &str, day: usize| {
        let i = day - 1;
        (
            values(&dataset, player, stat)[i],
            labels(&dataset, player, stat)[i].clone(),
        )
    };
    let hero = |value: u32, name: &str| (Some(f64::from(value)), Some(name.to_string()));
    // Day 6: Rosic, Green's most experienced hero, has the army. On day 7 he gives it to Tiva:
    // Strongest hero army strength follows the creatures, Main hero army strength stays with
    // Rosic and drops.
    assert_eq!(on("green", "strongestHeroArmyValue", 6), hero(8051, "Rosic"));
    assert_eq!(on("green", "mainHeroArmyValue", 6), hero(8051, "Rosic"));
    assert_eq!(on("green", "strongestHeroArmyValue", 7), hero(7570, "Tiva"));
    assert_eq!(on("green", "mainHeroArmyValue", 7), hero(281, "Rosic"));
    // The main hero of each player on days 1, 30 and 63. Tan is out of the game from day 25.
    // On day 63 only Orange and Green are in the game, and Green has no heroes.
    let main_hero = |player: &str, day: usize| on(player, "mainHeroArmyValue", day).1;
    let mains = |day| ["red", "blue", "tan", "green", "orange", "purple", "teal"].map(|player| main_hero(player, day));
    assert_eq!(
        mains(1),
        named(&[
            Some("Cuthbert"),
            Some("Cassiopeia"),
            Some("Ayden"),
            Some("Rosic"),
            Some("Arlach"),
            Some("Giselle"),
            Some("Krellion")
        ])
        .as_slice()
    );
    assert_eq!(
        mains(30),
        named(&[
            Some("Cuthbert"),
            Some("Cassiopeia"),
            None,
            Some("Rosic"),
            Some("Arlach"),
            Some("Uland"),
            Some("Jabarkas")
        ])
        .as_slice()
    );
    assert_eq!(
        mains(63),
        named(&[None, None, None, None, Some("Arlach"), None, None]).as_slice()
    );
    // Green still has a town on days 62 and 63, but no heroes: 0, and no hero named.
    for day in [62, 63] {
        for stat in ["mainHeroArmyValue", "strongestHeroArmyValue"] {
            assert_eq!(on("green", stat, day), (Some(0.0), None), "{stat} on day {day}");
        }
    }
}

#[test]
fn a_hero_freed_from_a_prison_counts_from_the_day_the_player_owns_him() {
    let dataset = dataset_from("prison", &["[hotseat] 111.GM2", "[hotseat] 112.GM2"]).unwrap();
    check_shape(&dataset);
    // Day 1: Sandro is in the prison, owned by no one, so Spint is Red's only hero. Day 2: Spint
    // has freed him. Sandro has more experience (66 to Spint's 56), so he is the main hero at
    // once, while Spint's army is still the strongest.
    assert_eq!(
        labels(&dataset, "red", "mainHeroArmyValue"),
        named(&[Some("Spint"), Some("Sandro")])
    );
    assert_eq!(values(&dataset, "red", "mainHeroArmyValue"), some(&[4162, 3307]));
    assert_eq!(
        labels(&dataset, "red", "strongestHeroArmyValue"),
        named(&[Some("Spint"), Some("Spint")])
    );
    assert_eq!(values(&dataset, "red", "strongestHeroArmyValue"), some(&[4162, 4162]));
    // Blue never has Sandro.
    assert_eq!(
        labels(&dataset, "blue", "mainHeroArmyValue"),
        named(&[Some("Solmyr"), Some("Solmyr")])
    );
}

#[test]
fn heroes_in_a_garrison_count_but_are_not_on_the_map() {
    let files = [
        "[hotseat] 111.GM3",
        "[hotseat] 112.GM3",
        "[hotseat] 113.GM3",
        "[hotseat] 114.GM3",
    ];
    let dataset = dataset_from("hero_town", &files).unwrap();
    check_shape(&dataset);
    for id in ["red", "blue", "tan"] {
        assert_eq!(values(&dataset, id, "heroes"), some(&[3, 3, 3, 3]));
        assert_eq!(values(&dataset, id, "heroesOnMap"), some(&[3, 3, 2, 2]));
    }
}

#[test]
fn every_test_folder_of_one_game_gives_a_consistent_data_set() {
    let folders = [
        "artifacts",
        "bulwark",
        "factory",
        "creatures",
        "experience",
        "hero_town",
        "kingdom_army_strength",
        "movement_gigantic",
        "primary_skills",
        "prison",
        "resources",
        "secondary_skills",
        "spell_points",
        "spells",
        "towns",
    ];
    for folder in folders {
        let mut names: Vec<String> = std::fs::read_dir(test_data(folder))
            .unwrap()
            .map(|e| e.unwrap().file_name().into_string().unwrap())
            .filter(|n| n.contains(".GM") && !n.starts_with("start"))
            .collect();
        names.sort();
        let files: Vec<(String, Vec<u8>)> = names
            .iter()
            .map(|n| (n.clone(), std::fs::read(test_data(folder).join(n)).unwrap()))
            .collect();
        let dataset =
            build(files.iter().map(|(n, b)| (n.as_str(), b.as_slice()))).unwrap_or_else(|e| panic!("{folder}: {e}"));
        check_shape(&dataset);
        assert_eq!(dataset.days.len(), names.len(), "{folder}");
    }
}

#[test]
fn no_saves_is_an_error() {
    assert_eq!(Builder::new().finish(), Err(DatasetError::NoSaves));
    assert!(Builder::new().is_empty());
}

#[test]
fn unreadable_files_are_all_reported_by_name() {
    let save = std::fs::read(test_data("resources").join("[hotseat] 111.GM8")).unwrap();
    let mut builder = Builder::new();
    builder.add_file("notes.txt", b"not a save");
    builder.add_file("good.GM8", &save);
    builder.add_file("cut.GM8", &save[..save.len() / 2]);
    assert_eq!(builder.len(), 3);
    let Err(DatasetError::Unreadable(files)) = builder.finish() else {
        panic!("expected Unreadable")
    };
    let names: Vec<&str> = files.iter().map(|f| f.file.as_str()).collect();
    assert_eq!(names, ["cut.GM8", "notes.txt"]);
    assert!(files.iter().all(|f| !f.reason.is_empty()));
}

#[test]
fn saves_from_different_games_are_an_error_listing_each_game() {
    let result = dataset_from("towns", &["[hotseat] 112.GM2", "[hotseat] 111.GM2"])
        .and_then(|_| dataset_from("hero_player", &["[hotseat] 111.02.GM8", "[hotseat] 111.01.GM8"]));
    let Err(DatasetError::MixedGames(games)) = result else {
        panic!("expected MixedGames, got {result:?}")
    };
    assert_eq!(
        games,
        [
            GameFiles {
                map_name: "SaveGameTester_Hero_Players_01".into(),
                map_size: "M".into(),
                underground: true,
                files: vec!["[hotseat] 111.01.GM8".into()],
            },
            GameFiles {
                map_name: "SaveGameTester_Hero_Players_02".into(),
                map_size: "M".into(),
                underground: true,
                files: vec!["[hotseat] 111.02.GM8".into()],
            },
        ]
    );
}

#[test]
fn mixed_games_are_reported_before_duplicate_days() {
    // Two maps, and both saves from day 1 and two from day 2 of one of them.
    let read = |folder: &str, file: &str| std::fs::read(test_data(folder).join(file)).unwrap();
    let mut builder = Builder::new();
    builder.add_file("towns 1.GM2", &read("towns", "[hotseat] 111.GM2"));
    builder.add_file("towns 2.GM2", &read("towns", "[hotseat] 112.GM2"));
    builder.add_file("towns 2 again.GM2", &read("towns", "[hotseat] 112.GM2"));
    builder.add_file("experience 1.GM2", &read("experience", "[hotseat] 111.GM2"));
    let Err(DatasetError::MixedGames(games)) = builder.finish() else {
        panic!("expected MixedGames")
    };
    let files: Vec<Vec<String>> = games.into_iter().map(|g| g.files).collect();
    assert_eq!(
        files,
        [
            vec!["experience 1.GM2"],
            vec!["towns 1.GM2", "towns 2 again.GM2", "towns 2.GM2"]
        ]
    );
}

#[test]
fn two_saves_from_one_day_are_an_error_listing_the_files() {
    // The movement folder has an autosave and a manual save from day 1.
    let result = dataset_from("movement", &["[hotseat] 112.GM2", "start.GM2", "[hotseat] 111.GM2"]);
    assert_eq!(
        result,
        Err(DatasetError::DuplicateDays(vec![DayFiles {
            date: "Month 1, Week 1, Day 1".into(),
            files: vec!["[hotseat] 111.GM2".into(), "start.GM2".into()],
        }]))
    );
}

#[test]
fn every_duplicated_day_is_listed_in_date_order() {
    let read = |file: &str| std::fs::read(test_data("experience").join(file)).unwrap();
    let mut builder = Builder::new();
    for (name, file) in [
        ("d3 b", "[hotseat] 113.GM2"),
        ("d1", "[hotseat] 111.GM2"),
        ("d3 a", "[hotseat] 113.GM2"),
        ("d2", "[hotseat] 112.GM2"),
        ("w2 b", "[hotseat] 121.GM2"),
        ("w2 a", "[hotseat] 121.GM2"),
        ("w2 c", "[hotseat] 121.GM2"),
    ] {
        builder.add_file(name, &read(file));
    }
    let Err(error) = builder.finish() else {
        panic!("expected an error")
    };
    let DatasetError::DuplicateDays(days) = &error else {
        panic!("expected DuplicateDays, got {error:?}")
    };
    let found: Vec<(&str, Vec<&str>)> = days
        .iter()
        .map(|d| (d.date.as_str(), d.files.iter().map(String::as_str).collect()))
        .collect();
    assert_eq!(
        found,
        [
            ("Month 1, Week 1, Day 3", vec!["d3 a", "d3 b"]),
            ("Month 1, Week 2, Day 1", vec!["w2 a", "w2 b", "w2 c"])
        ]
    );
    // The message names every file, so the user knows what to remove.
    let message = error.to_string();
    for file in ["d3 a", "d3 b", "w2 a", "w2 b", "w2 c"] {
        assert!(message.contains(file), "{message}");
    }
    assert!(!message.contains("d1") && !message.contains("d2"), "{message}");
}

#[test]
fn error_messages_name_the_files() {
    let mixed = DatasetError::MixedGames(vec![
        GameFiles {
            map_name: "A".into(),
            map_size: "S".into(),
            underground: true,
            files: vec!["a1".into(), "a2".into()],
        },
        GameFiles {
            map_name: "B".into(),
            map_size: "M".into(),
            underground: false,
            files: vec!["b1".into()],
        },
    ]);
    assert_eq!(
        mixed.to_string(),
        "the saves come from 2 different games; select the saves of one game:\n\
         - map \"A\" (S with underground): a1, a2\n\
         - map \"B\" (M): b1"
    );
    let unreadable = DatasetError::Unreadable(vec![h3dataset::UnreadableFile {
        file: "x".into(),
        reason: "bad".into(),
    }]);
    assert_eq!(
        unreadable.to_string(),
        "these files could not be read as saves:\n- x: bad"
    );
}

#[test]
fn json_has_the_shape_the_frontend_expects() {
    let dataset = dataset_from("resources", &["[hotseat] 112.GM8", "[hotseat] 113.GM5"]).unwrap();
    let json = serde_json::to_value(&dataset).unwrap();
    assert_eq!(json["missingDays"], json!([]));
    assert_eq!(json["missingDaysWarning"], Value::Null);
    let keys = |v: &Value| v.as_object().unwrap().keys().cloned().collect::<BTreeSet<_>>();
    let set = |names: &[&str]| names.iter().map(|s| (*s).to_string()).collect::<BTreeSet<_>>();
    assert_eq!(
        keys(&json),
        set(&[
            "map",
            "days",
            "missingDays",
            "missingDaysWarning",
            "playerStats",
            "heroStats",
            "players",
            "heroes"
        ])
    );
    assert_eq!(
        keys(&json["map"]),
        set(&["name", "description", "size", "tiles", "underground"])
    );
    assert_eq!(
        keys(&json["days"][0]),
        set(&["day", "month", "week", "dayOfWeek", "label", "file"])
    );
    assert_eq!(
        keys(&json["playerStats"][0]),
        set(&["id", "name", "group", "unit", "description"])
    );
    assert_eq!(json["playerStats"][0]["unit"], "count");
    assert_eq!(json["playerStats"][0]["description"], Value::Null);
    let explored = json["playerStats"]
        .as_array()
        .unwrap()
        .iter()
        .find(|s| s["id"] == "mapExplored")
        .unwrap();
    assert_eq!(
        (&explored["group"], &explored["unit"]),
        (&json!("Map"), &json!("percent"))
    );
    assert_eq!(
        keys(&json["players"][0]),
        set(&[
            "id",
            "name",
            "color",
            "eliminatedDay",
            "values",
            "labels",
            "icons",
            "creatures"
        ])
    );
    assert_eq!(keys(&json["heroes"][0]), set(&["id", "name", "owner", "values"]));
    assert_eq!(json["map"]["size"], "S");
    assert_eq!(
        json["days"][1],
        json!({"day": 3, "month": 1, "week": 1, "dayOfWeek": 3, "label": "1-1-3", "file": "[hotseat] 113.GM5"})
    );
    let blue = json["players"]
        .as_array()
        .unwrap()
        .iter()
        .find(|p| p["id"] == "blue")
        .unwrap();
    assert_eq!(blue["name"], "Blue");
    assert_eq!(blue["color"], "#3050f8");
    assert_eq!(blue["eliminatedDay"], 3);
    assert_eq!(blue["values"]["gold"], json!([6700.0, 0.0]));
    // A name on the day Blue has a best creature (as read from the save; info.txt does not list
    // the armies), null the day Blue is out of the game.
    assert_eq!(blue["values"]["bestCreature"], json!([356.0, 0.0]));
    assert_eq!(blue["labels"]["bestCreature"], json!(["Air Elemental", null]));
    assert_eq!(blue["icons"]["bestCreature"], json!(["creatures/AirElemental", null]));
    // A list of creatures on the day Blue is in the game, null the day Blue is out.
    assert_eq!(keys(&blue["creatures"][0][0]), set(&["name", "icon", "count", "value"]));
    assert_eq!(blue["creatures"][0][0]["name"], "Air Elemental");
    assert_eq!(blue["creatures"][1], Value::Null);
    let red = json["players"]
        .as_array()
        .unwrap()
        .iter()
        .find(|p| p["id"] == "red")
        .unwrap();
    assert_eq!(red["eliminatedDay"], Value::Null);
}

#[test]
fn errors_serialize_with_a_kind_and_details() {
    let error = DatasetError::DuplicateDays(vec![DayFiles {
        date: "Month 1, Week 1, Day 1".into(),
        files: vec!["a".into(), "b".into()],
    }]);
    assert_eq!(
        serde_json::to_value(&error).unwrap(),
        json!({"kind": "duplicateDays", "details": [{"date": "Month 1, Week 1, Day 1", "files": ["a", "b"]}]})
    );
    assert_eq!(
        serde_json::to_value(DatasetError::NoSaves).unwrap(),
        json!({"kind": "noSaves"})
    );
    let mixed = DatasetError::MixedGames(vec![GameFiles {
        map_name: "A".into(),
        map_size: "S".into(),
        underground: false,
        files: vec![],
    }]);
    assert_eq!(
        serde_json::to_value(&mixed).unwrap(),
        json!({"kind": "mixedGames", "details": [{"mapName": "A", "mapSize": "S", "underground": false, "files": []}]})
    );
}

fn experience_files(days: &[&str]) -> Vec<String> {
    days.iter().map(|d| format!("[hotseat] {d}.GM2")).collect()
}

#[test]
fn missing_days_are_on_the_x_axis_with_no_values() {
    // Days 2, 5 and 6 have no save.
    let files = experience_files(&["111", "113", "114", "117", "121"]);
    let names: Vec<&str> = files.iter().map(String::as_str).collect();
    let dataset = dataset_from("experience", &names).unwrap();
    check_shape(&dataset);
    let days: Vec<(u32, Option<&str>)> = dataset.days.iter().map(|d| (d.day, d.file.as_deref())).collect();
    assert_eq!(
        days,
        [
            (1, Some("[hotseat] 111.GM2")),
            (2, None),
            (3, Some("[hotseat] 113.GM2")),
            (4, Some("[hotseat] 114.GM2")),
            (5, None),
            (6, None),
            (7, Some("[hotseat] 117.GM2")),
            (8, Some("[hotseat] 121.GM2")),
        ]
    );
    let labels: Vec<&str> = dataset.days.iter().map(|d| d.label.as_str()).collect();
    assert_eq!(
        labels,
        ["1-1-1", "1-1-2", "1-1-3", "1-1-4", "1-1-5", "1-1-6", "1-1-7", "1-2-1"]
    );
    // Values from info.txt on the days with a save, nothing on the others.
    let giselle = dataset.heroes.iter().find(|h| h.name == "Giselle").unwrap();
    let level = |v: [Option<u32>; 8]| v.map(|x| x.map(f64::from)).to_vec();
    assert_eq!(
        giselle.values["level"],
        level([Some(2), None, Some(9), Some(10), None, None, Some(16), Some(18)])
    );
    let purple = Some("purple".to_string());
    assert_eq!(
        giselle.owner,
        [
            purple.clone(),
            None,
            purple.clone(),
            purple.clone(),
            None,
            None,
            purple.clone(),
            purple
        ]
    );
    assert_eq!(
        values(&dataset, "teal", "totalExperience"),
        level([
            Some(1800),
            None,
            Some(61_800),
            Some(91_800),
            None,
            None,
            Some(112_800),
            Some(120_720)
        ])
    );
    // A gap is not an elimination.
    assert!(dataset.players.iter().all(|p| p.eliminated_day.is_none()));
}

#[test]
fn missing_days_are_listed_as_runs_with_a_warning() {
    let files = experience_files(&["111", "113", "114", "117", "121"]);
    let names: Vec<&str> = files.iter().map(String::as_str).collect();
    let dataset = dataset_from("experience", &names).unwrap();
    assert_eq!(
        dataset.missing_days,
        [
            DayRange {
                first: 2,
                last: 2,
                label: "Month 1, Week 1, Day 2".into()
            },
            DayRange {
                first: 5,
                last: 6,
                label: "Month 1, Week 1, Day 5 to Month 1, Week 1, Day 6".into()
            },
        ]
    );
    assert_eq!(
        dataset.missing_days_warning.as_deref(),
        Some(
            "There are no saves for 3 days between the first and the last save:\n\
             - Month 1, Week 1, Day 2\n\
             - Month 1, Week 1, Day 5 to Month 1, Week 1, Day 6\n\
             These days are left empty in the charts. Continue?"
        )
    );
    // One missing day, across the end of a week.
    let files = experience_files(&["116", "121"]);
    let names: Vec<&str> = files.iter().map(String::as_str).collect();
    let dataset = dataset_from("experience", &names).unwrap();
    check_shape(&dataset);
    assert_eq!(
        dataset.missing_days,
        [DayRange {
            first: 7,
            last: 7,
            label: "Month 1, Week 1, Day 7".into()
        }]
    );
    assert!(
        dataset
            .missing_days_warning
            .unwrap()
            .starts_with("There are no saves for 1 day between")
    );
}

#[test]
fn consecutive_saves_have_no_missing_days() {
    // Day 7 to day 8 crosses into week 2 without a gap.
    let files = experience_files(&["116", "117", "121"]);
    let names: Vec<&str> = files.iter().map(String::as_str).collect();
    let dataset = dataset_from("experience", &names).unwrap();
    assert_eq!(dataset.missing_days, []);
    assert_eq!(dataset.missing_days_warning, None);
    assert_eq!(dataset.days.len(), 3);
}

#[test]
fn elimination_is_the_first_saved_day_out_of_the_game() {
    // Day 2 is missing; blue, tan and orange are out of the game on day 3.
    let dataset = dataset_from("resources", &["[hotseat] 111.GM8", "[hotseat] 113.GM5"]).unwrap();
    check_shape(&dataset);
    for id in ["blue", "tan", "orange"] {
        assert_eq!(player(&dataset, id).eliminated_day, Some(3), "{id}");
    }
    // Every value is 0 on the day of the elimination.
    assert_eq!(values(&dataset, "blue", "gold"), [Some(3400.0), None, Some(0.0)]);
    for row in player(&dataset, "tan").values.values() {
        assert_eq!(row[2], Some(0.0));
    }
    assert_eq!(values(&dataset, "red", "gold"), [Some(2500.0), None, Some(10_700.0)]);
    // No creature to name on the day of the elimination.
    assert_eq!(values(&dataset, "blue", "bestCreature")[2], Some(0.0));
    assert_eq!(labels(&dataset, "blue", "bestCreature")[2], None);
}

/// A parsed save with its date changed, for spans the test saves do not have.
fn save_on(date: Date) -> h3save::SaveFile {
    let mut save = h3save::SaveFile::read(test_data("experience").join("[hotseat] 111.GM2")).unwrap();
    save.date = date;
    save
}

#[test]
fn a_span_of_at_most_max_days_is_allowed() {
    let mut builder = Builder::new();
    builder.add_save("first", &save_on(Date::FIRST));
    builder.add_save("last", &save_on(Date::from_days_elapsed(MAX_DAYS - 1).unwrap()));
    let dataset = builder.finish().unwrap();
    assert_eq!(dataset.days.len(), usize::try_from(MAX_DAYS).unwrap());
    assert_eq!(
        dataset.missing_days,
        [DayRange {
            first: 2,
            last: MAX_DAYS - 1,
            label: "Month 1, Week 1, Day 2 to Month 120, Week 4, Day 6".into()
        }]
    );
    check_shape(&dataset);
}

#[test]
fn a_longer_span_is_an_error_naming_the_first_and_last_save() {
    let mut builder = Builder::new();
    builder.add_save("last", &save_on(Date::from_days_elapsed(MAX_DAYS).unwrap()));
    builder.add_save("first", &save_on(Date::FIRST));
    let error = builder.finish().unwrap_err();
    assert_eq!(
        error,
        DatasetError::TooManyDays {
            days: MAX_DAYS + 1,
            first: DayFiles {
                date: "Month 1, Week 1, Day 1".into(),
                files: vec!["first".into()]
            },
            last: DayFiles {
                date: "Month 121, Week 1, Day 1".into(),
                files: vec!["last".into()]
            },
        }
    );
    let message = error.to_string();
    assert!(
        message.contains("first") && message.contains("last") && message.contains("3361 days"),
        "{message}"
    );
    assert_eq!(
        serde_json::to_value(&error).unwrap(),
        json!({"kind": "tooManyDays", "details": {
            "days": 3361,
            "first": {"date": "Month 1, Week 1, Day 1", "files": ["first"]},
            "last": {"date": "Month 121, Week 1, Day 1", "files": ["last"]},
        }})
    );
}

#[test]
fn missing_days_serialize_with_null_files() {
    let dataset = dataset_from("resources", &["[hotseat] 111.GM8", "[hotseat] 113.GM5"]).unwrap();
    let json = serde_json::to_value(&dataset).unwrap();
    assert_eq!(json["days"][1]["file"], Value::Null);
    assert_eq!(
        json["missingDays"],
        json!([{"first": 2, "last": 2, "label": "Month 1, Week 1, Day 2"}])
    );
    assert!(
        json["missingDaysWarning"]
            .as_str()
            .unwrap()
            .contains("Month 1, Week 1, Day 2")
    );
}

#[test]
fn map_explored_is_the_share_of_the_whole_map_each_player_has_seen() {
    // test_data/map_visibility: 2592 tiles on two levels; see its info.txt.
    let files = ["[hotseat] 111.GM5", "[hotseat] 112.GM5", "[hotseat] 113.GM5"];
    let dataset = dataset_from("map_visibility", &files).unwrap();
    check_shape(&dataset);
    let percent = |tiles: [u32; 3]| tiles.map(|t| Some(f64::from(t) / 2592.0 * 100.0)).to_vec();
    assert_eq!(values(&dataset, "red", "mapExplored"), percent([97, 137, 177]));
    assert_eq!(values(&dataset, "blue", "mapExplored"), percent([137; 3]));
    assert_eq!(values(&dataset, "tan", "mapExplored"), percent([225; 3]));
    assert_eq!(values(&dataset, "green", "mapExplored"), percent([349; 3]));
    assert_eq!(values(&dataset, "orange", "mapExplored"), percent([577, 990, 1265]));
    let stat = dataset.player_stats.iter().find(|s| s.id == "mapExplored").unwrap();
    assert_eq!(
        (stat.name, stat.group, stat.unit),
        ("Map explored", "Map", h3dataset::Unit::Percent)
    );
}

#[test]
fn best_creature_is_the_highest_ai_value_with_the_creature_named() {
    // test_data/creatures: every player has the creatures of a town, one to seven of each level.
    let dataset = dataset_from("creatures", &["[hotseat] 111.GM8", "[hotseat] 112.GM8"]).unwrap();
    check_shape(&dataset);
    let expected = [
        ("red", 8776, "Archangel"),
        ("blue", 8613, "Gold Dragon"),
        ("tan", 7500, "Titan"),
        ("green", 7115, "Arch Devil"),
        ("orange", 4696, "Ghost Dragon"),
        ("purple", 8721, "Black Dragon"),
        ("teal", 6168, "Ancient Behemoth"),
        ("pink", 78_845, "Azure Dragon"),
    ];
    for (id, value, name) in expected {
        assert_eq!(values(&dataset, id, "bestCreature"), some(&[value, value]), "{id}");
        assert_eq!(
            labels(&dataset, id, "bestCreature"),
            named(&[Some(name), Some(name)]),
            "{id}"
        );
    }
    let icon = &player(&dataset, "purple").icons["bestCreature"];
    assert_eq!(
        icon,
        &named(&[Some("creatures/BlackDragon"), Some("creatures/BlackDragon")])
    );
    let stat = dataset.player_stats.iter().find(|s| s.id == "bestCreature").unwrap();
    assert_eq!(
        (stat.name, stat.group, stat.unit),
        ("Best creature", "Army", h3dataset::Unit::Count)
    );
    // Right after kingdom army strength.
    let ids: Vec<&str> = dataset.player_stats.iter().map(|s| s.id).collect();
    let army = ids.iter().position(|&id| id == "armyStrength").unwrap();
    assert_eq!(ids[army + 1], "bestCreature");
}

#[test]
fn best_creature_of_the_town_additions() {
    let bulwark = dataset_from("bulwark", &["test-bulwark.GM2"]).unwrap();
    check_shape(&bulwark);
    assert_eq!(values(&bulwark, "red", "bestCreature"), some(&[4180]));
    assert_eq!(labels(&bulwark, "red", "bestCreature"), named(&[Some("Jotunn")]));
    assert_eq!(values(&bulwark, "blue", "bestCreature"), some(&[6694]));
    assert_eq!(
        labels(&bulwark, "blue", "bestCreature"),
        named(&[Some("Jotunn Warlord")])
    );
    let factory = dataset_from("factory", &["test-factory.GM3"]).unwrap();
    check_shape(&factory);
    for (id, value, name) in [
        ("red", 3574, "Couatl"),
        ("blue", 5341, "Crimson Couatl"),
        ("tan", 6433, "Juggernaut"),
    ] {
        assert_eq!(values(&factory, id, "bestCreature"), some(&[value]), "{id}");
        assert_eq!(labels(&factory, id, "bestCreature"), named(&[Some(name)]), "{id}");
    }
}

#[test]
fn a_player_with_no_creatures_has_a_best_creature_of_0_and_no_name() {
    // test_data/hota_1_7: on the last day Green has a town with no garrison and no heroes.
    let dataset = dataset_from("hota_1_7", &["[hotseat] 111.GM7", "[hotseat] 317.GM4"]).unwrap();
    check_shape(&dataset);
    let green_values = values(&dataset, "green", "bestCreature");
    let green_labels = labels(&dataset, "green", "bestCreature");
    assert_eq!(green_values.first(), Some(&Some(1350.0)));
    assert_eq!(green_labels.first(), Some(&Some("Wyvern".to_string())));
    assert_eq!(green_values.last(), Some(&Some(0.0)));
    assert_eq!(green_labels.last(), Some(&None));
    assert_eq!(player(&dataset, "green").icons["bestCreature"].last(), Some(&None));
    // The days between the two saves have neither a value nor a name.
    assert!(green_values[1..green_values.len() - 1].iter().all(Option::is_none));
    assert!(green_labels[1..green_labels.len() - 1].iter().all(Option::is_none));
    assert_eq!(values(&dataset, "orange", "bestCreature").last(), Some(&Some(8721.0)));
    assert_eq!(
        labels(&dataset, "orange", "bestCreature").last(),
        Some(&Some("Black Dragon".to_string()))
    );
}

#[test]
fn every_creature_with_a_name_has_a_picture_in_the_site() {
    // The pictures the data set names, as web/public/assets/<icon>.png.
    let assets = Path::new(env!("CARGO_MANIFEST_DIR")).join("../../web/public/assets");
    let mut missing = Vec::new();
    for &creature in h3save::Creature::ALL {
        if creature.display_name().is_some() {
            let file = assets.join(format!("creatures/{}.png", creature.name().unwrap()));
            if !file.is_file() {
                missing.push(file);
            }
        }
    }
    assert!(missing.is_empty(), "no picture: {missing:?}");
    let pictures = std::fs::read_dir(assets.join("creatures"))
        .unwrap()
        .filter(|f| f.as_ref().unwrap().path().extension().is_some_and(|e| e == "png"))
        .count();
    assert_eq!(
        pictures,
        h3save::Creature::ALL.len() - 1,
        "one picture per creature, none extra"
    );
}

/// The four `artifacts` saves, days 1 to 4.
fn artifacts_game() -> Dataset {
    let files = [
        "[hotseat] 111.GM8",
        "[hotseat] 112.GM8",
        "[hotseat] 113.GM8",
        "[hotseat] 114.GM8",
    ];
    let dataset = dataset_from("artifacts", &files).unwrap();
    check_shape(&dataset);
    dataset
}

const CLASSES: [&str; 6] = ["Treasure", "Minor", "Major", "Relic", "Combination", "Scrolls"];

#[test]
fn artifact_statistics_follow_kingdom() {
    let dataset = artifacts_game();
    let ids: Vec<&str> = dataset.player_stats.iter().map(|s| s.id).collect();
    let towns = ids.iter().position(|&id| id == "towns").unwrap();
    let map = ids.iter().position(|&id| id == "mapExplored").unwrap();
    let expected: Vec<String> = CLASSES
        .iter()
        .flat_map(|c| {
            [
                format!("artifactValue{c}"),
                format!("artifactCount{c}"),
                format!("bestArtifact{c}"),
            ]
        })
        .collect();
    assert_eq!(ids[towns + 1..map], expected);
    let stat = |id: &str| dataset.player_stats.iter().find(|s| s.id == id).unwrap();
    for (class, lower) in CLASSES
        .iter()
        .zip(["treasure", "minor", "major", "relic", "combination", "scrolls"])
    {
        let value = stat(&format!("artifactValue{class}"));
        let count = stat(&format!("artifactCount{class}"));
        let best = stat(&format!("bestArtifact{class}"));
        assert_eq!(value.name, format!("Artifact value ({lower})"));
        assert_eq!(count.name, format!("Artifact count ({lower})"));
        assert_eq!(best.name, format!("Best artifact ({lower})"));
        for s in [value, count, best] {
            assert_eq!((s.group, s.unit), ("Artifacts", h3dataset::Unit::Count), "{}", s.id);
        }
        assert_eq!(
            value.description,
            Some("Cost of the heroes' artifacts; scrolls by spell level.")
        );
        assert_eq!(count.description, Some("Artifacts the heroes wear or carry."));
        assert_eq!(best.description, Some("Each player's most valuable artifact."));
    }
}

/// The value, count, best value and best artifact's name of one class for a player on a day.
fn artifact_class(dataset: &Dataset, id: &str, day: usize, class: &str) -> (f64, f64, f64, Option<String>) {
    let p = player(dataset, id);
    (
        p.values[&format!("artifactValue{class}")][day].unwrap(),
        p.values[&format!("artifactCount{class}")][day].unwrap(),
        p.values[&format!("bestArtifact{class}")][day].unwrap(),
        p.labels[&format!("bestArtifact{class}")][day].clone(),
    )
}

#[test]
fn artifact_values_per_class() {
    // Red on day 2, from test_data/artifacts/info.txt. War machines and the spell book do not
    // count, and the slots a combination artifact blocks are empty.
    let dataset = artifacts_game();
    let day = 1;
    let class = |c| artifact_class(&dataset, "red", day, c);
    let name = |n: &str| Some(n.to_string());
    // Mephala's Necklace of Swiftness.
    assert_eq!(class("Treasure"), (5000.0, 1.0, 5000.0, name("Necklace of Swiftness")));
    // Mephala's Crown of the Supreme Magi 5000 and Boots of Speed 6000, Piquedram's
    // Equestrian's Gloves 3000: 14,000.
    assert_eq!(class("Minor"), (14000.0, 3.0, 6000.0, name("Boots of Speed")));
    // Mephala: Cape of Velocity 10000, Ogre's Club of Havoc 5000, Targ of the Rampaging Ogre
    // 5000, Tunic of the Cyclops King 5000, Ring of Oblivion 7500, Cape of Silence 7500 (40,000).
    // Piquedram: Ambassador's Sash, Statesman's Medal, Diplomat's Ring, Ring of the Wayfarer,
    // 5000 each (20,000). Fiona: Surcoat of Counterpoise 4000, Garniture of Interference 2000
    // (6,000). 66,000 in 12.
    assert_eq!(class("Major"), (66000.0, 12.0, 10000.0, name("Cape of Velocity")));
    // Fiona's Boots of Polarity.
    assert_eq!(class("Relic"), (6000.0, 1.0, 6000.0, name("Boots of Polarity")));
    // Orrin: Admiral's Hat 25000, Cornucopia 20000, Bow of the Sharpshooter 12000, Ironfist of
    // the Ogre 20000, Golden Goose 22500, Wizard's Well 3000, Ring of the Magi 3000, Diplomat's
    // Cloak 15000, Pendant of Reflection 12000: 132,500 in 9, each once.
    assert_eq!(class("Combination"), (132_500.0, 9.0, 25000.0, name("Admiral's Hat")));
    // No scrolls: 0, and no name.
    assert_eq!(class("Scrolls"), (0.0, 0.0, 0.0, None));
    assert_eq!(player(&dataset, "red").icons["bestArtifactScrolls"][day], None);
    assert_eq!(
        player(&dataset, "red").icons["bestArtifactMajor"][day].as_deref(),
        Some("artifacts/CapeOfVelocity.gif")
    );
    // Day 1: only war machines and spell books.
    for c in CLASSES {
        assert_eq!(artifact_class(&dataset, "red", 0, c), (0.0, 0.0, 0.0, None), "{c}");
    }
}

#[test]
fn scrolls_are_valued_by_spell_level() {
    let dataset = artifacts_game();
    // Green on day 2: Neela's scrolls. Clone 8000 and Counterstrike 8000 (level 4), Cure, Curse
    // and Dispel 500 each (level 1), Death Ripple, Disguise and Disrupting Ray 2000 each (level
    // 2), Destroy Undead 3000 (level 3), Dimension Door 20000: 46,500 in 10.
    assert_eq!(
        artifact_class(&dataset, "green", 1, "Scrolls"),
        (
            46500.0,
            10.0,
            20000.0,
            Some("Spell scroll (Dimension Door)".to_string())
        )
    );
    assert_eq!(
        player(&dataset, "green").icons["bestArtifactScrolls"][1].as_deref(),
        Some("artifacts/SpellScroll.webp")
    );
    // Teal on day 2. Tyris: Summon Boat 500, Teleport 3000, Town Portal 20000, View Air 500,
    // View Earth 500, Visions 2000, Summon Water Elemental 10000, Water Walk 20000, Weakness
    // 2000 (58,500). Rissa: Magic Mirror 10000, Meteor Shower 8000, Mirth 3000, Misfortune 3000,
    // Prayer 8000, Precision 2000, Protection from Earth 3000, from Water 500, from Air 2000,
    // from Fire 500 (40,000). 98,500 in 19. Town Portal and Water Walk tie; the lower spell ID,
    // Water Walk, is named.
    assert_eq!(
        artifact_class(&dataset, "teal", 1, "Scrolls"),
        (98500.0, 19.0, 20000.0, Some("Spell scroll (Water Walk)".to_string()))
    );
}

#[test]
fn equal_best_artifacts_name_the_lowest_artifact_id() {
    let dataset = artifacts_game();
    // Purple on day 2: Sorsha's four tomes are relics at 20,000 each; the Tome of Fire Magic has
    // the lowest ID (86), though Sorsha carries the Tome of Earth Magic (89) after it.
    assert_eq!(
        artifact_class(&dataset, "purple", 1, "Relic").3.as_deref(),
        Some("Tome of Fire Magic")
    );
    // Blue on day 2: Valeska's Armageddon's Blade (128) and Horn of the Abyss (161), 50,000 each.
    assert_eq!(
        artifact_class(&dataset, "blue", 1, "Relic").3.as_deref(),
        Some("Armageddon's Blade")
    );
}

#[test]
fn every_counted_artifact_has_a_picture_in_the_site() {
    // The pictures the data set names, as web/public/assets/<icon>.
    let assets = Path::new(env!("CARGO_MANIFEST_DIR")).join("../../web/public/assets");
    let mut expected = BTreeSet::new();
    for &artifact in h3save::Artifact::ALL {
        let entry = h3save::ArtifactEntry {
            artifact,
            scroll_spell_id: u32::MAX,
        };
        if let Some(icon) = entry.chart_icon() {
            expected.insert(icon);
        }
    }
    let scroll = h3save::ArtifactEntry {
        artifact: h3save::Artifact::SPELL_SCROLL,
        scroll_spell_id: u32::from(h3save::Spell::ARMAGEDDON.0),
    };
    expected.insert(scroll.chart_icon().unwrap());
    assert_eq!(expected.len(), 157, "156 artifacts and the scroll");
    let missing: Vec<&String> = expected.iter().filter(|icon| !assets.join(icon).is_file()).collect();
    assert!(missing.is_empty(), "no picture: {missing:?}");
    let pictures: BTreeSet<String> = std::fs::read_dir(assets.join("artifacts"))
        .unwrap()
        .map(|f| f.unwrap().file_name().into_string().unwrap())
        .filter(|name| name != "SOURCE.md")
        .map(|name| format!("artifacts/{name}"))
        .collect();
    assert_eq!(
        pictures, expected,
        "one picture per counted artifact and the scroll, none extra"
    );
}

#[test]
fn creatures_are_listed_with_names_and_pictures() {
    let dataset = dataset_from("creatures", &["[hotseat] 111.GM8", "[hotseat] 112.GM8"]).unwrap();
    let red = player(&dataset, "red");
    let day1 = red.creatures[0].as_ref().unwrap();
    assert_eq!(day1.len(), 14);
    assert_eq!(
        day1[0],
        CreatureCount {
            name: "Archangel".to_string(),
            icon: Some("creatures/ArchAngel".to_string()),
            count: 7,
            value: 8776,
        }
    );
}

#[test]
fn creatures_follow_the_days() {
    let dataset = long_game();
    for p in &dataset.players {
        assert_eq!(p.creatures.len(), dataset.days.len(), "{}", p.id);
        for (day, creatures) in dataset.days.iter().zip(&p.creatures) {
            if day.file.is_none() {
                assert!(creatures.is_none(), "{} on day {}", p.id, day.day);
            }
        }
        if let Some(out) = p.eliminated_day {
            let mut saved_before = None;
            for (day, creatures) in dataset.days.iter().zip(&p.creatures) {
                if day.day >= out {
                    assert!(creatures.is_none(), "{} on day {} after going out", p.id, day.day);
                } else if day.file.is_some() {
                    saved_before = Some(creatures);
                }
            }
            assert!(
                saved_before.unwrap().is_some(),
                "{} on the saved day before going out",
                p.id
            );
        }
    }
    assert!(
        dataset.players.iter().any(|p| p.eliminated_day.is_some()),
        "a player goes out"
    );
}

#[test]
fn a_player_without_creatures_has_an_empty_list() {
    let mut save = h3save::SaveFile::read(test_data("creatures").join("[hotseat] 111.GM8")).unwrap();
    for hero in save.heroes.iter_mut().filter(|h| h.player == 0) {
        hero.creatures = [h3save::Creature::EMPTY; h3save::creatures::MAX_STACKS];
        hero.creature_count = [0; h3save::creatures::MAX_STACKS];
    }
    for town in save.towns.iter_mut().filter(|t| t.owner == 0) {
        town.creatures = [h3save::Creature::EMPTY; h3save::creatures::MAX_STACKS];
        town.creature_count = [0; h3save::creatures::MAX_STACKS];
    }
    let mut builder = Builder::new();
    builder.add_save("cleared", &save);
    let dataset = builder.finish().unwrap();
    assert_eq!(player(&dataset, "red").creatures, vec![Some(vec![])]);
}

#[test]
fn creatures_are_null_on_days_without_a_save() {
    // Every other save of the long game: a day without a save between each two.
    let mut names: Vec<String> = std::fs::read_dir(test_data("long_game"))
        .unwrap()
        .map(|e| e.unwrap().file_name().into_string().unwrap())
        .filter(|n| n.contains(".GM"))
        .collect();
    names.sort();
    let names: Vec<&str> = names.iter().step_by(2).map(String::as_str).collect();
    let dataset = dataset_from("long_game", &names).unwrap();
    assert!(dataset.days.iter().any(|d| d.file.is_none()), "some days have no save");
    for p in &dataset.players {
        for (day, creatures) in dataset.days.iter().zip(&p.creatures) {
            let out = p.eliminated_day.is_some_and(|out| day.day >= out);
            assert_eq!(
                creatures.is_some(),
                day.file.is_some() && !out,
                "{} on day {}",
                p.id,
                day.day
            );
        }
    }
}

#[test]
fn creatures_are_null_before_the_player_is_in_the_game() {
    // No save in test_data has a player who joins after the first day, so Red is taken out of
    // the first save: its heroes and towns have no owner there.
    let mut first = h3save::SaveFile::read(test_data("creatures").join("[hotseat] 111.GM8")).unwrap();
    for hero in first.heroes.iter_mut().filter(|h| h.player == 0) {
        hero.player = 0xFF;
    }
    for town in first.towns.iter_mut().filter(|t| t.owner == 0) {
        town.owner = 0xFF;
    }
    let second = h3save::SaveFile::read(test_data("creatures").join("[hotseat] 112.GM8")).unwrap();
    let mut builder = Builder::new();
    builder.add_save("first", &first);
    builder.add_save("second", &second);
    let dataset = builder.finish().unwrap();
    let red = player(&dataset, "red");
    assert_eq!(red.eliminated_day, None);
    assert_eq!(red.creatures.len(), 2);
    assert_eq!(red.creatures[0], None);
    assert_eq!(red.creatures[1].as_ref().map(Vec::len), Some(14));
}

#[test]
fn each_creature_has_its_value_per_creature() {
    let dataset = dataset_from("creatures", &["[hotseat] 111.GM8", "[hotseat] 112.GM8"]).unwrap();
    let mut checked = 0;
    for p in &dataset.players {
        for list in p.creatures.iter().flatten() {
            for entry in list {
                let creature = h3save::Creature::ALL
                    .iter()
                    .find(|c| c.display_name().as_deref() == Some(entry.name.as_str()))
                    .unwrap_or_else(|| panic!("no creature named {}", entry.name));
                assert_eq!(Some(entry.value), creature.ai_value(), "{}", entry.name);
                checked += 1;
            }
            let values: Vec<u32> = list.iter().map(|c| c.value).collect();
            assert!(values.windows(2).all(|w| w[0] >= w[1]), "{}: {values:?}", p.id);
        }
    }
    assert!(checked > 200, "{checked} creatures checked");
}
