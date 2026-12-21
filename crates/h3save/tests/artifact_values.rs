// What the artifact charts count: each artifact's class and value, spell scroll values by spell
// level, and the names shown in tooltips.

mod common;

use std::collections::BTreeSet;

use common::{data_dir, find_hero, open};
use h3save::{Artifact, ArtifactClass, ArtifactEntry, ArtifactGroup, Spell};

fn entry(artifact: Artifact) -> ArtifactEntry {
    ArtifactEntry {
        artifact,
        scroll_spell_id: u32::MAX,
    }
}

fn scroll(spell: Spell) -> ArtifactEntry {
    ArtifactEntry {
        artifact: Artifact::SPELL_SCROLL,
        scroll_spell_id: u32::from(spell.0),
    }
}

/// A name with words run together, such as "CentaursAxe": a lower-case letter followed by a capital.
fn runs_words_together(name: &str) -> bool {
    name.chars()
        .zip(name.chars().skip(1))
        .any(|(a, b)| a.is_lowercase() && b.is_uppercase())
}

#[test]
fn diplomats_ring_is_major_and_admirals_hat_a_combination() {
    assert_eq!(Artifact::DIPLOMATS_RING.details().unwrap().class, ArtifactClass::Major);
    assert_eq!(
        Artifact::ADMIRALS_HAT.details().unwrap().class,
        ArtifactClass::Combination
    );
    assert_eq!(
        entry(Artifact::DIPLOMATS_RING).chart_value(),
        Some((ArtifactGroup::Major, 5000))
    );
    assert_eq!(
        entry(Artifact::ADMIRALS_HAT).chart_value(),
        Some((ArtifactGroup::Combination, 25000))
    );
}

#[test]
fn groups_in_class_order() {
    assert_eq!(
        ArtifactGroup::ALL,
        [
            ArtifactGroup::Treasure,
            ArtifactGroup::Minor,
            ArtifactGroup::Major,
            ArtifactGroup::Relic,
            ArtifactGroup::Combination,
            ArtifactGroup::Scrolls,
        ]
    );
}

#[test]
fn misspelled_names_are_fixed() {
    assert_eq!(Artifact::SPIRIT_OF_OPPRESSION.name(), Some("SpiritOfOppression"));
    assert_eq!(Artifact::ORB_OF_THE_FIRMAMENT.name(), Some("OrbOfTheFirmament"));
    assert_eq!(Artifact::VIAL_OF_LIFEBLOOD.name(), Some("VialOfLifeblood"));
}

#[test]
fn scroll_values_by_spell_level() {
    for (spell, level, value) in [
        (Spell::MAGIC_ARROW, 1, 500),
        (Spell::BLESS, 1, 500),
        (Spell::LIGHTNING_BOLT, 2, 2000),
        (Spell::FIREBALL, 3, 3000),
        (Spell::ARMAGEDDON, 4, 8000),
        (Spell::IMPLOSION, 5, 10000),
        (Spell::TOWN_PORTAL, 4, 20000),
        (Spell::WATER_WALK, 4, 20000),
        (Spell::FLY, 5, 20000),
        (Spell::DIMENSION_DOOR, 5, 20000),
    ] {
        assert_eq!(spell.level(), Some(level), "{spell:?}");
        assert_eq!(spell.scroll_value(), Some(value), "{spell:?}");
        assert_eq!(
            scroll(spell).chart_value(),
            Some((ArtifactGroup::Scrolls, value)),
            "{spell:?}"
        );
    }
}

#[test]
fn every_spell_has_a_level_and_a_name() {
    for &spell in Spell::ALL {
        assert!(spell.level().is_some_and(|l| (1..=5).contains(&l)), "{spell:?}");
        let name = spell.display_name().unwrap_or_else(|| panic!("{spell:?} has no name"));
        assert!(!runs_words_together(name), "{spell:?}: {name}");
    }
    assert_eq!(Spell::ANTI_MAGIC.display_name(), Some("Anti-Magic"));
    assert_eq!(
        Spell::TITANS_LIGHTNING_BOLT.display_name(),
        Some("Titan's Lightning Bolt")
    );
    assert_eq!(Spell(200).level(), None);
    assert_eq!(Spell(200).display_name(), None);
    assert_eq!(Spell(200).scroll_value(), None);
}

#[test]
fn every_artifact_has_a_name() {
    for &artifact in Artifact::ALL.iter().filter(|&&a| a != Artifact::NONE) {
        let name = artifact
            .display_name()
            .unwrap_or_else(|| panic!("{artifact:?} has no name"));
        assert!(!runs_words_together(name), "{artifact:?}: {name}");
    }
    assert_eq!(Artifact::CENTAURS_AXE.display_name(), Some("Centaur's Axe"));
    assert_eq!(
        Artifact::BLACKSHARD_OF_THE_DEAD_KNIGHT.display_name(),
        Some("Blackshard of the Dead Knight")
    );
    assert_eq!(Artifact::NONE.display_name(), None);
    assert_eq!(Artifact(9999).display_name(), None);
}

#[test]
fn not_counted() {
    for artifact in [
        Artifact::CATAPULT,
        Artifact::BALLISTA,
        Artifact::AMMO_CART,
        Artifact::FIRST_AID_TENT,
        Artifact::CANNON,
        Artifact::SPELL_BOOK,
        Artifact::GRAIL,
        Artifact::NONE,
        Artifact(9999),
    ] {
        assert_eq!(entry(artifact).chart_value(), None, "{artifact:?}");
        assert_eq!(entry(artifact).chart_icon(), None, "{artifact:?}");
    }
    let unknown_spell = ArtifactEntry {
        artifact: Artifact::SPELL_SCROLL,
        scroll_spell_id: 200,
    };
    assert_eq!(unknown_spell.chart_value(), None);
    let no_spell = entry(Artifact::SPELL_SCROLL);
    assert_eq!(no_spell.chart_value(), None);
}

#[test]
fn chart_names_and_icons() {
    let axe = entry(Artifact::CENTAURS_AXE);
    assert_eq!(axe.chart_value(), Some((ArtifactGroup::Treasure, 2000)));
    assert_eq!(axe.chart_name().as_deref(), Some("Centaur's Axe"));
    assert_eq!(axe.chart_icon().as_deref(), Some("artifacts/CentaursAxe.gif"));

    let armageddon = scroll(Spell::ARMAGEDDON);
    assert_eq!(armageddon.chart_name().as_deref(), Some("Spell scroll (Armageddon)"));
    assert_eq!(armageddon.chart_icon().as_deref(), Some("artifacts/SpellScroll.webp"));
}

#[test]
fn pendant_of_holiness_costs_1000() {
    assert_eq!(Artifact::PENDANT_OF_HOLINESS.details().unwrap().cost, 1000);
}

#[test]
fn every_scroll_spell_is_in_the_artifacts_saves() {
    let mut spells = BTreeSet::new();
    for day in 111..=114 {
        let save = open(&data_dir(&format!("artifacts/[hotseat] {day}.GM8")));
        for hero in &save.heroes {
            for e in hero.artifacts.iter().filter(|e| e.artifact == Artifact::SPELL_SCROLL) {
                spells.insert(e.scroll_spell_id);
                assert!(e.chart_value().is_some(), "{} {:?}", hero.name(), e);
            }
        }
    }
    let expected: BTreeSet<u32> = Spell::ALL
        .iter()
        .filter(|&&s| s != Spell::TITANS_LIGHTNING_BOLT)
        .map(|s| u32::from(s.0))
        .collect();
    assert_eq!(expected.len(), 69);
    assert_eq!(spells, expected);
}

#[test]
fn a_combination_counts_once() {
    let save = open(&data_dir("artifacts/[hotseat] 112.GM8"));
    let orrin = find_hero(&save, "Orrin");
    let combinations: Vec<Artifact> = orrin
        .artifacts
        .iter()
        .filter(|e| matches!(e.chart_value(), Some((ArtifactGroup::Combination, _))))
        .map(|e| e.artifact)
        .collect();
    let count = |a| combinations.iter().filter(|&&c| c == a).count();
    assert_eq!(count(Artifact::ADMIRALS_HAT), 1);
    assert_eq!(count(Artifact::CORNUCOPIA), 1);
    assert_eq!(count(Artifact::BOW_OF_THE_SHARPSHOOTER), 1);
}
