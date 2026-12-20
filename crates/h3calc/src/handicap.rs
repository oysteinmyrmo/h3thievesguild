//! Each player's starting resources from their handicap, and the transfers between players.
//!
//! A port of `calculateResourceAmounts` in `handicap.cpp` of the Handicap tool in homm3webtools
//! (<https://github.com/stephensheehy/homm3webtools>). The group is used to its numbers, so this
//! first gives exactly the same ones: it uses `f32`, as the C++ does, with the same operations in
//! the same order, including its rounding. The tool's in-game handicap is left out; the group
//! does not use it.

use std::fmt;

use serde::{Deserialize, Serialize};

/// The most players in a game.
pub const MAX_PLAYERS: usize = 8;

/// The difficulty chosen when the game starts, which sets the starting resources.
#[cfg_attr(feature = "typescript", derive(tsify::Tsify))]
#[derive(Clone, Copy, Debug, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub enum Difficulty {
    Easy,
    Normal,
    Hard,
    Expert,
    Impossible,
}

/// Gold, normal resource (wood and ore together) and magic resource (the four rare ones together).
#[cfg_attr(feature = "typescript", derive(tsify::Tsify))]
#[derive(Clone, Copy, Debug, PartialEq, Eq, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct Amounts {
    pub gold: i32,
    pub normal: i32,
    pub magic: i32,
}

/// One player's result.
#[cfg_attr(feature = "typescript", derive(tsify::Tsify))]
#[derive(Clone, Debug, PartialEq, Eq, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct PlayerResult {
    /// Whether the player builds a marketplace on day 1: yes when their handicap is above 0.
    pub marketplace: bool,
    /// What the player starts with once the transfers are done.
    pub resources: Amounts,
}

/// `from` gives `to` the amounts; both are indexes in turn order.
#[cfg_attr(feature = "typescript", derive(tsify::Tsify))]
#[derive(Clone, Copy, Debug, PartialEq, Eq, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct Transfer {
    pub from: usize,
    pub to: usize,
    pub amounts: Amounts,
}

/// The players' results in turn order, and the transfers in the order the C++ tool finds them:
/// by giver, then by receiver.
#[cfg_attr(feature = "typescript", derive(tsify::Tsify))]
#[derive(Clone, Debug, PartialEq, Eq, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct HandicapResult {
    pub players: Vec<PlayerResult>,
    pub transfers: Vec<Transfer>,
}

/// The difficulty, and each player's handicap in tenths (0 to 10), in turn order.
#[cfg_attr(feature = "typescript", derive(tsify::Tsify))]
#[derive(Clone, Debug, PartialEq, Eq, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct HandicapInput {
    pub difficulty: Difficulty,
    pub handicaps: Vec<u8>,
}

/// Why an input cannot be calculated.
#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub enum HandicapError {
    /// Not 2 to 8 players.
    PlayerCount(usize),
    /// A handicap above 10 tenths.
    Handicap(u8),
}

impl fmt::Display for HandicapError {
    fn fmt(&self, f: &mut fmt::Formatter<'_>) -> fmt::Result {
        match self {
            HandicapError::PlayerCount(count) => {
                write!(f, "A game has 2 to {MAX_PLAYERS} players, not {count}.")
            }
            HandicapError::Handicap(tenths) => {
                write!(f, "A handicap is 0.0 to 1.0, not {}.{}.", tenths / 10, tenths % 10)
            }
        }
    }
}

impl std::error::Error for HandicapError {}

/// Works out each player's starting resources and the transfers between them.
///
/// # Errors
///
/// When there are not 2 to 8 players, or a handicap is above 10 tenths.
pub fn calculate(input: &HandicapInput) -> Result<HandicapResult, HandicapError> {
    let count = input.handicaps.len();
    let players = u8::try_from(count)
        .ok()
        .filter(|players| (2..=8).contains(players))
        .ok_or(HandicapError::PlayerCount(count))?;
    if let Some(&tenths) = input.handicaps.iter().find(|&&tenths| tenths > 10) {
        return Err(HandicapError::Handicap(tenths));
    }
    // The same as the C++'s `floor(h * 10.0f) / 10.0f` on its slider's value.
    let handicaps: Vec<f32> = input.handicaps.iter().map(|&tenths| f32::from(tenths) / 10.0).collect();
    let advantages = normalised_advantages(&handicaps, f32::from(players));

    let [gold, normal, magic] = starts(input.difficulty).map(|start| {
        let amounts = shares(start, &handicaps, &advantages);
        let transfers = transfers(start, &amounts);
        (amounts, transfers)
    });

    let mut result = HandicapResult {
        players: Vec::with_capacity(count),
        transfers: Vec::new(),
    };
    for (player, (&tenths, ((g, n), m))) in input
        .handicaps
        .iter()
        .zip(gold.0.iter().zip(&normal.0).zip(&magic.0))
        .enumerate()
    {
        result.players.push(PlayerResult {
            marketplace: tenths > 0,
            resources: amounts(*g, *n, *m),
        });
        let rows = gold.1.get(player).zip(normal.1.get(player)).zip(magic.1.get(player));
        let Some(((gold_row, normal_row), magic_row)) = rows else {
            continue;
        };
        for (to, ((&g, &n), &m)) in gold_row.iter().zip(normal_row).zip(magic_row).enumerate() {
            if g > 0.0 || n > 0.0 || m > 0.0 {
                result.transfers.push(Transfer {
                    from: player,
                    to,
                    amounts: amounts(g, n, m),
                });
            }
        }
    }
    Ok(result)
}

/// What each player starts with before handicaps: gold, normal and magic resource.
fn starts(difficulty: Difficulty) -> [f32; 3] {
    let (gold, normal, magic): (f32, f32, f32) = match difficulty {
        Difficulty::Easy => (30000.0, 30.0, 15.0),
        Difficulty::Normal => (20000.0, 20.0, 10.0),
        Difficulty::Hard => (15000.0, 15.0, 7.0),
        Difficulty::Expert => (10000.0, 10.0, 4.0),
        Difficulty::Impossible => (0.0, 0.0, 0.0),
    };
    // The C++ multiplies each by the in-game handicap factor first, which is 1 here. Every
    // value is a whole number well within `f32`, so these steps are exact, as they are in the
    // C++'s `double` arithmetic.
    [
        // 2500 gold for a hero and 500 for the marketplace.
        gold - 3000.0,
        // 5 wood for the marketplace.
        normal.floor() * 2.0 - 5.0,
        magic.floor() * 4.0,
    ]
}

/// Each player's share of the handicap pool: their own handicap given back, plus the other
/// players' handicaps averaged, divided by the number of players.
fn normalised_advantages(handicaps: &[f32], players: f32) -> Vec<f32> {
    let total = handicaps.iter().fold(0.0_f32, |total, handicap| total + handicap);
    handicaps
        .iter()
        .map(|handicap| {
            let advantage = 1.0 - handicap;
            let others = total - handicap;
            let total_advantage = advantage + others / (players - 1.0);
            total_advantage / players
        })
        .collect()
}

/// Each player's amount of one resource, rounded down, with the rounded-off fractions handed
/// out one unit at a time from the last player backwards while more than 0.99 is left.
fn shares(start: f32, handicaps: &[f32], advantages: &[f32]) -> Vec<f32> {
    let pool = handicaps.iter().fold(0.0_f32, |pool, handicap| pool + start * handicap);
    let mut remainder = 0.0_f32;
    let mut amounts: Vec<f32> = handicaps
        .iter()
        .zip(advantages)
        .map(|(handicap, advantage)| {
            let base = start - start * handicap;
            let amount = base + advantage * pool;
            // `%` on floats is C's `fmod`.
            remainder += amount % 1.0;
            amount.floor()
        })
        .collect();
    for amount in amounts.iter_mut().rev() {
        if remainder > 0.99 {
            *amount += 1.0;
            remainder -= 1.0;
        }
    }
    amounts
}

/// How much of one resource each player gives each other player: `moved[from][to]`. In turn
/// order, each player with more at the start than in `amounts` gives to each other player in
/// turn order who has less, as much as either allows.
fn transfers(start: f32, amounts: &[f32]) -> Vec<Vec<f32>> {
    let count = amounts.len();
    let mut accumulated = vec![start; count];
    let mut moved = vec![vec![0.0_f32; count]; count];
    for (from, row) in moved.iter_mut().enumerate() {
        let (Some(&given), Some(&wanted)) = (accumulated.get(from), amounts.get(from)) else {
            continue;
        };
        let mut surplus = given - wanted;
        for (to, cell) in row.iter_mut().enumerate() {
            if to == from {
                continue;
            }
            let (Some(&has), Some(&wanted)) = (accumulated.get(to), amounts.get(to)) else {
                continue;
            };
            let deficit = wanted - has;
            if surplus > 0.0 && deficit > 0.0 {
                // As `std::min(surplus, deficit)`.
                let amount = if deficit < surplus { deficit } else { surplus };
                *cell = amount;
                surplus -= amount;
                if let Some(giver) = accumulated.get_mut(from) {
                    *giver -= amount;
                }
                if let Some(receiver) = accumulated.get_mut(to) {
                    *receiver += amount;
                }
            }
        }
    }
    moved
}

#[expect(
    clippy::cast_possible_truncation,
    reason = "the amounts are whole numbers within ±100000, which `i32` holds exactly"
)]
fn amounts(gold: f32, normal: f32, magic: f32) -> Amounts {
    Amounts {
        gold: gold as i32,
        normal: normal as i32,
        magic: magic as i32,
    }
}
