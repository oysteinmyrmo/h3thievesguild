//! The statistics in a data set: what each is called and how it is read from a save.

use h3save::player::Player;
use h3save::{ArtifactEntry, ArtifactGroup, Hero, SaveFile};
use serde::Serialize;

/// Describes one statistic, so the frontend can list and label it.
#[cfg_attr(
    feature = "typescript",
    derive(tsify::Tsify),
    tsify(missing_as_null, hashmap_as_object)
)]
#[derive(Clone, Copy, Debug, PartialEq, Eq, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct StatInfo {
    /// Key in the `values` of a player or hero series.
    pub id: &'static str,
    /// Name to show.
    pub name: &'static str,
    /// Category to show it under, such as "Economy". The page lists the categories in the
    /// order they first appear.
    pub group: &'static str,
    /// What the values count.
    pub unit: Unit,
    /// One line saying what the chart shows, under its title. `None` for most statistics.
    pub description: Option<&'static str>,
}

/// What a statistic's values count.
#[cfg_attr(feature = "typescript", derive(tsify::Tsify))]
#[derive(Clone, Copy, Debug, PartialEq, Eq, Serialize)]
#[serde(rename_all = "camelCase")]
pub enum Unit {
    /// Whole things: gold, heroes, levels and so on.
    Count,
    /// A percentage, from 0 to 100.
    Percent,
}

/// A player statistic and how to read it.
pub(crate) struct PlayerStat {
    pub info: StatInfo,
    pub read: fn(&Player, &SaveFile) -> f64,
    /// What to show with the value, such as the creature it is the AI value of. `None` for
    /// statistics that are only a number.
    pub label: Option<fn(&Player, &SaveFile) -> Option<Label>>,
}

/// What to show with a value: a name, and a picture if there is one.
#[derive(Clone, Debug, PartialEq, Eq)]
pub(crate) struct Label {
    pub text: String,
    /// The picture's name, such as "creatures/BlackDragon"; see [`PlayerSeries::icons`].
    ///
    /// [`PlayerSeries::icons`]: crate::PlayerSeries::icons
    pub icon: Option<String>,
}

/// The player's best creature, named and with its picture.
fn best_creature(player: &Player, _: &SaveFile) -> Option<Label> {
    let creature = player.best_creature()?;
    Some(Label {
        text: creature.display_name()?,
        icon: creature.name().map(|name| format!("creatures/{name}")),
    })
}

/// A hero's name, with no picture: there are no hero portraits yet.
fn hero_name(hero: Option<&Hero>) -> Option<Label> {
    hero.map(|hero| Label {
        text: hero.name(),
        icon: None,
    })
}

/// Army strength of a hero, or 0 for no hero.
fn hero_army(hero: Option<&Hero>) -> f64 {
    hero.map_or(0.0, |hero| big(hero.army_strength()))
}

/// A hero statistic and how to read it.
pub(crate) struct HeroStat {
    pub info: StatInfo,
    pub read: fn(&Hero) -> f64,
}

const fn info(id: &'static str, name: &'static str, group: &'static str) -> StatInfo {
    StatInfo {
        id,
        name,
        group,
        unit: Unit::Count,
        description: None,
    }
}

const fn described(id: &'static str, name: &'static str, group: &'static str, description: &'static str) -> StatInfo {
    StatInfo {
        id,
        name,
        group,
        unit: Unit::Count,
        description: Some(description),
    }
}

const fn percent(id: &'static str, name: &'static str, group: &'static str) -> StatInfo {
    StatInfo {
        id,
        name,
        group,
        unit: Unit::Percent,
        description: None,
    }
}

/// The share of the map the player has seen, in percent.
fn map_explored(player: &Player, save: &SaveFile) -> f64 {
    save.visibility.share_seen(player.color()) * 100.0
}

#[expect(
    clippy::cast_precision_loss,
    reason = "values below 2^53 are exact; larger ones only lose precision"
)]
fn big(value: u64) -> f64 {
    value as f64
}

fn on_map(player: &Player, save: &SaveFile) -> f64 {
    save.players
        .get(player.color().index())
        .map_or(0.0, |data| f64::from(data.hero_count))
}

fn total_levels(player: &Player, _: &SaveFile) -> f64 {
    player.heroes().iter().map(|h| f64::from(h.level)).sum()
}

fn highest_level(player: &Player, _: &SaveFile) -> f64 {
    player.heroes().iter().map(|h| f64::from(h.level)).fold(0.0, f64::max)
}

fn total_experience(player: &Player, _: &SaveFile) -> f64 {
    player.heroes().iter().map(|h| f64::from(h.experience)).sum()
}

fn count(n: usize) -> f64 {
    u32::try_from(n).map_or(f64::from(u32::MAX), f64::from)
}

const ARTIFACT_VALUE: &str = "Cost of the heroes' artifacts; scrolls by spell level.";
const ARTIFACT_COUNT: &str = "Artifacts the heroes wear or carry.";
const BEST_ARTIFACT: &str = "Each player's most valuable artifact.";

/// The artifacts of a class that the player's heroes wear or carry, with their values.
fn artifacts(player: &Player, group: ArtifactGroup) -> impl Iterator<Item = (ArtifactEntry, u32)> + '_ {
    player
        .heroes()
        .iter()
        .flat_map(|hero| hero.artifacts.iter())
        .filter_map(move |entry| match entry.chart_value() {
            Some((g, value)) if g == group => Some((*entry, value)),
            _ => None,
        })
}

fn artifact_value(player: &Player, group: ArtifactGroup) -> f64 {
    big(artifacts(player, group).fold(0u64, |sum, (_, value)| sum.saturating_add(u64::from(value))))
}

fn artifact_count(player: &Player, group: ArtifactGroup) -> f64 {
    count(artifacts(player, group).count())
}

/// The most valuable artifact of a class. On a tie, the lowest artifact ID, then for scrolls the
/// lowest spell ID, so the same artifact is named whatever order the heroes carry them in.
fn best_artifact(player: &Player, group: ArtifactGroup) -> Option<(ArtifactEntry, u32)> {
    artifacts(player, group).max_by_key(|(entry, value)| {
        (
            *value,
            std::cmp::Reverse(entry.artifact),
            std::cmp::Reverse(entry.scroll_spell_id),
        )
    })
}

fn best_artifact_value(player: &Player, group: ArtifactGroup) -> f64 {
    best_artifact(player, group).map_or(0.0, |(_, value)| f64::from(value))
}

/// The best artifact of a class, named and with its picture.
fn best_artifact_label(player: &Player, group: ArtifactGroup) -> Option<Label> {
    let (entry, _) = best_artifact(player, group)?;
    Some(Label {
        text: entry.chart_name()?,
        icon: entry.chart_icon(),
    })
}

/// Statistics of each player, in the order the frontend should list them.
pub(crate) const PLAYER_STATS: &[PlayerStat] = &[
    PlayerStat {
        info: info("gold", "Gold", "Economy"),
        read: |p, _| f64::from(p.gold()),
        label: None,
    },
    PlayerStat {
        info: info("wood", "Wood", "Economy"),
        read: |p, _| f64::from(p.wood()),
        label: None,
    },
    PlayerStat {
        info: info("ore", "Ore", "Economy"),
        read: |p, _| f64::from(p.ore()),
        label: None,
    },
    PlayerStat {
        info: info("mercury", "Mercury", "Economy"),
        read: |p, _| f64::from(p.mercury()),
        label: None,
    },
    PlayerStat {
        info: info("sulfur", "Sulfur", "Economy"),
        read: |p, _| f64::from(p.sulfur()),
        label: None,
    },
    PlayerStat {
        info: info("crystal", "Crystal", "Economy"),
        read: |p, _| f64::from(p.crystal()),
        label: None,
    },
    PlayerStat {
        info: info("gems", "Gems", "Economy"),
        read: |p, _| f64::from(p.gems()),
        label: None,
    },
    PlayerStat {
        info: info("armyStrength", "Kingdom army strength", "Army"),
        read: |p, _| big(p.kingdom_army_strength()),
        label: None,
    },
    PlayerStat {
        info: info("bestCreature", "Best creature", "Army"),
        read: |p, _| f64::from(p.best_creature_ai_value()),
        label: Some(best_creature),
    },
    PlayerStat {
        info: described(
            "strongestHeroArmyValue",
            "Strongest hero army strength",
            "Army",
            "Each player's highest hero army strength.",
        ),
        read: |p, _| hero_army(p.strongest_hero()),
        label: Some(|p, _| hero_name(p.strongest_hero())),
    },
    PlayerStat {
        info: described(
            "mainHeroArmyValue",
            "Main hero army strength",
            "Army",
            "Army strength of each player's most experienced hero.",
        ),
        read: |p, _| hero_army(p.main_hero()),
        label: Some(|p, _| hero_name(p.main_hero())),
    },
    PlayerStat {
        info: info("heroes", "Heroes", "Kingdom"),
        read: |p, _| count(p.heroes().len()),
        label: None,
    },
    PlayerStat {
        info: info("heroesOnMap", "Heroes on the map", "Kingdom"),
        read: on_map,
        label: None,
    },
    PlayerStat {
        info: info("totalHeroLevels", "Total hero levels", "Kingdom"),
        read: total_levels,
        label: None,
    },
    PlayerStat {
        info: info("highestHeroLevel", "Highest hero level", "Kingdom"),
        read: highest_level,
        label: None,
    },
    PlayerStat {
        info: info("totalExperience", "Total experience", "Kingdom"),
        read: total_experience,
        label: None,
    },
    PlayerStat {
        info: info("towns", "Towns", "Kingdom"),
        read: |p, _| count(p.towns().len()),
        label: None,
    },
    PlayerStat {
        info: described(
            "artifactValueTreasure",
            "Artifact value (treasure)",
            "Artifacts",
            ARTIFACT_VALUE,
        ),
        read: |p, _| artifact_value(p, ArtifactGroup::Treasure),
        label: None,
    },
    PlayerStat {
        info: described(
            "artifactCountTreasure",
            "Artifact count (treasure)",
            "Artifacts",
            ARTIFACT_COUNT,
        ),
        read: |p, _| artifact_count(p, ArtifactGroup::Treasure),
        label: None,
    },
    PlayerStat {
        info: described(
            "bestArtifactTreasure",
            "Best artifact (treasure)",
            "Artifacts",
            BEST_ARTIFACT,
        ),
        read: |p, _| best_artifact_value(p, ArtifactGroup::Treasure),
        label: Some(|p, _| best_artifact_label(p, ArtifactGroup::Treasure)),
    },
    PlayerStat {
        info: described(
            "artifactValueMinor",
            "Artifact value (minor)",
            "Artifacts",
            ARTIFACT_VALUE,
        ),
        read: |p, _| artifact_value(p, ArtifactGroup::Minor),
        label: None,
    },
    PlayerStat {
        info: described(
            "artifactCountMinor",
            "Artifact count (minor)",
            "Artifacts",
            ARTIFACT_COUNT,
        ),
        read: |p, _| artifact_count(p, ArtifactGroup::Minor),
        label: None,
    },
    PlayerStat {
        info: described("bestArtifactMinor", "Best artifact (minor)", "Artifacts", BEST_ARTIFACT),
        read: |p, _| best_artifact_value(p, ArtifactGroup::Minor),
        label: Some(|p, _| best_artifact_label(p, ArtifactGroup::Minor)),
    },
    PlayerStat {
        info: described(
            "artifactValueMajor",
            "Artifact value (major)",
            "Artifacts",
            ARTIFACT_VALUE,
        ),
        read: |p, _| artifact_value(p, ArtifactGroup::Major),
        label: None,
    },
    PlayerStat {
        info: described(
            "artifactCountMajor",
            "Artifact count (major)",
            "Artifacts",
            ARTIFACT_COUNT,
        ),
        read: |p, _| artifact_count(p, ArtifactGroup::Major),
        label: None,
    },
    PlayerStat {
        info: described("bestArtifactMajor", "Best artifact (major)", "Artifacts", BEST_ARTIFACT),
        read: |p, _| best_artifact_value(p, ArtifactGroup::Major),
        label: Some(|p, _| best_artifact_label(p, ArtifactGroup::Major)),
    },
    PlayerStat {
        info: described(
            "artifactValueRelic",
            "Artifact value (relic)",
            "Artifacts",
            ARTIFACT_VALUE,
        ),
        read: |p, _| artifact_value(p, ArtifactGroup::Relic),
        label: None,
    },
    PlayerStat {
        info: described(
            "artifactCountRelic",
            "Artifact count (relic)",
            "Artifacts",
            ARTIFACT_COUNT,
        ),
        read: |p, _| artifact_count(p, ArtifactGroup::Relic),
        label: None,
    },
    PlayerStat {
        info: described("bestArtifactRelic", "Best artifact (relic)", "Artifacts", BEST_ARTIFACT),
        read: |p, _| best_artifact_value(p, ArtifactGroup::Relic),
        label: Some(|p, _| best_artifact_label(p, ArtifactGroup::Relic)),
    },
    PlayerStat {
        info: described(
            "artifactValueCombination",
            "Artifact value (combination)",
            "Artifacts",
            ARTIFACT_VALUE,
        ),
        read: |p, _| artifact_value(p, ArtifactGroup::Combination),
        label: None,
    },
    PlayerStat {
        info: described(
            "artifactCountCombination",
            "Artifact count (combination)",
            "Artifacts",
            ARTIFACT_COUNT,
        ),
        read: |p, _| artifact_count(p, ArtifactGroup::Combination),
        label: None,
    },
    PlayerStat {
        info: described(
            "bestArtifactCombination",
            "Best artifact (combination)",
            "Artifacts",
            BEST_ARTIFACT,
        ),
        read: |p, _| best_artifact_value(p, ArtifactGroup::Combination),
        label: Some(|p, _| best_artifact_label(p, ArtifactGroup::Combination)),
    },
    PlayerStat {
        info: described(
            "artifactValueScrolls",
            "Artifact value (scrolls)",
            "Artifacts",
            ARTIFACT_VALUE,
        ),
        read: |p, _| artifact_value(p, ArtifactGroup::Scrolls),
        label: None,
    },
    PlayerStat {
        info: described(
            "artifactCountScrolls",
            "Artifact count (scrolls)",
            "Artifacts",
            ARTIFACT_COUNT,
        ),
        read: |p, _| artifact_count(p, ArtifactGroup::Scrolls),
        label: None,
    },
    PlayerStat {
        info: described(
            "bestArtifactScrolls",
            "Best artifact (scrolls)",
            "Artifacts",
            BEST_ARTIFACT,
        ),
        read: |p, _| best_artifact_value(p, ArtifactGroup::Scrolls),
        label: Some(|p, _| best_artifact_label(p, ArtifactGroup::Scrolls)),
    },
    PlayerStat {
        info: percent("mapExplored", "Map explored", "Map"),
        read: map_explored,
        label: None,
    },
];

/// Statistics of each hero.
pub(crate) const HERO_STATS: &[HeroStat] = &[
    HeroStat {
        info: info("level", "Level", "Hero"),
        read: |h| f64::from(h.level),
    },
    HeroStat {
        info: info("experience", "Experience", "Hero"),
        read: |h| f64::from(h.experience),
    },
    HeroStat {
        info: info("attack", "Attack", "Primary skills"),
        read: |h| f64::from(h.attack),
    },
    HeroStat {
        info: info("defense", "Defense", "Primary skills"),
        read: |h| f64::from(h.defense),
    },
    HeroStat {
        info: info("power", "Spell power", "Primary skills"),
        read: |h| f64::from(h.power),
    },
    HeroStat {
        info: info("knowledge", "Knowledge", "Primary skills"),
        read: |h| f64::from(h.knowledge),
    },
    HeroStat {
        info: info("armyStrength", "Army strength", "Army"),
        read: |h| big(h.army_strength()),
    },
];
