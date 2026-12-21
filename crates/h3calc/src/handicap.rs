//! Each player's starting resources from their handicap, and the transfers between players.
//!
//! The rules of `calculateResourceAmounts` in `handicap.cpp` of the Handicap tool in homm3webtools
//! (<https://github.com/stephensheehy/homm3webtools>), the one the group is used to. The in-game
//! handicap (No, Mild or Severe handicap in the game's setup screen) is in, as the tool has it: it
//! cuts a player's own start before the handicaps share it out.
//!
//! The C++ works in 32-bit floats. Handicaps are tenths and starts are whole numbers, so every
//! share is an exact fraction, and this works it out exactly in whole numbers instead. Each share
//! is rounded down, and the units left over are handed out one each from the last player in turn
//! order backwards, as the C++ does. So the results always add up to the starts, and float error
//! no longer gives 1-unit transfers or loses units. From Easy to Expert each amount is within 1
//! of the C++'s.
//!
//! A start below 0 counts as 0, as nobody can share what they do not have. Only Impossible has
//! such starts (no gold, less the hero and marketplace), so there every player has 0 of everything
//! and there are no transfers, where the C++ shares the negative starts.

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

/// The handicap chosen for a player in the game's setup screen, which cuts their starting
/// resources by 15% (Mild) or 30% (Severe).
#[cfg_attr(feature = "typescript", derive(tsify::Tsify))]
#[derive(Clone, Copy, Debug, Default, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub enum InGameHandicap {
    #[default]
    None,
    Mild,
    Severe,
}

impl InGameHandicap {
    /// The percentage of the starting resources the player keeps: 100, 85 or 70.
    fn percent(self) -> i64 {
        match self {
            InGameHandicap::None => 100,
            InGameHandicap::Mild => 85,
            InGameHandicap::Severe => 70,
        }
    }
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

/// The difficulty, and each player's handicap in tenths (0 to 10) and in-game handicap, in turn
/// order: one of each per player.
#[cfg_attr(feature = "typescript", derive(tsify::Tsify))]
#[derive(Clone, Debug, PartialEq, Eq, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct HandicapInput {
    pub difficulty: Difficulty,
    pub handicaps: Vec<u8>,
    pub in_game_handicaps: Vec<InGameHandicap>,
}

/// Why an input cannot be calculated.
#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub enum HandicapError {
    /// Not 2 to 8 players.
    PlayerCount(usize),
    /// A handicap above 10 tenths.
    Handicap(u8),
    /// Not one in-game handicap per handicap.
    InGameHandicapCount { handicaps: usize, in_game: usize },
    /// A number too large to work out. The largest value is about 5 × 10⁸, so this never happens.
    Overflow,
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
            HandicapError::InGameHandicapCount { handicaps, in_game } => write!(
                f,
                "Each player needs one in-game handicap: {handicaps} handicaps but {in_game} in-game handicaps."
            ),
            HandicapError::Overflow => write!(f, "The numbers are too large to work out."),
        }
    }
}

impl std::error::Error for HandicapError {}

/// Works out each player's starting resources and the transfers between them.
///
/// # Errors
///
/// When there are not 2 to 8 players, not one in-game handicap per handicap, or a handicap is
/// above 10 tenths.
pub fn calculate(input: &HandicapInput) -> Result<HandicapResult, HandicapError> {
    let count = input.handicaps.len();
    if !(2..=MAX_PLAYERS).contains(&count) {
        return Err(HandicapError::PlayerCount(count));
    }
    if input.in_game_handicaps.len() != count {
        return Err(HandicapError::InGameHandicapCount {
            handicaps: count,
            in_game: input.in_game_handicaps.len(),
        });
    }
    if let Some(&tenths) = input.handicaps.iter().find(|&&tenths| tenths > 10) {
        return Err(HandicapError::Handicap(tenths));
    }
    let tenths: Vec<i64> = input.handicaps.iter().map(|&tenths| i64::from(tenths)).collect();

    // Each player's own start of each resource: gold, normal and magic.
    let mut resource_starts: [Vec<i64>; 3] = Default::default();
    for &in_game in &input.in_game_handicaps {
        for (list, start) in resource_starts.iter_mut().zip(starts(input.difficulty, in_game)?) {
            list.push(start);
        }
    }

    let resource = |starts: &[i64]| -> Result<_, HandicapError> {
        let amounts = shares(starts, &tenths)?;
        let moved = transfers(starts, &amounts)?;
        Ok((amounts, moved))
    };
    let [gold, normal, magic] = &resource_starts;
    let (gold, normal, magic) = (resource(gold)?, resource(normal)?, resource(magic)?);

    let mut result = HandicapResult {
        players: Vec::with_capacity(count),
        transfers: Vec::new(),
    };
    for (player, (&tenths, ((&g, &n), &m))) in input
        .handicaps
        .iter()
        .zip(gold.0.iter().zip(&normal.0).zip(&magic.0))
        .enumerate()
    {
        result.players.push(PlayerResult {
            marketplace: tenths > 0,
            resources: amounts(g, n, m)?,
        });
        let rows = gold.1.get(player).zip(normal.1.get(player)).zip(magic.1.get(player));
        let Some(((gold_row, normal_row), magic_row)) = rows else {
            continue;
        };
        for (to, ((&g, &n), &m)) in gold_row.iter().zip(normal_row).zip(magic_row).enumerate() {
            if g > 0 || n > 0 || m > 0 {
                result.transfers.push(Transfer {
                    from: player,
                    to,
                    amounts: amounts(g, n, m)?,
                });
            }
        }
    }
    Ok(result)
}

fn add(a: i64, b: i64) -> Result<i64, HandicapError> {
    a.checked_add(b).ok_or(HandicapError::Overflow)
}

fn sub(a: i64, b: i64) -> Result<i64, HandicapError> {
    a.checked_sub(b).ok_or(HandicapError::Overflow)
}

fn mul(a: i64, b: i64) -> Result<i64, HandicapError> {
    a.checked_mul(b).ok_or(HandicapError::Overflow)
}

/// Rounded down, also below 0.
fn div_floor(a: i64, b: i64) -> Result<i64, HandicapError> {
    a.checked_div_euclid(b).ok_or(HandicapError::Overflow)
}

fn sum(values: &[i64]) -> Result<i64, HandicapError> {
    values.iter().try_fold(0, |total, &value| add(total, value))
}

/// What a player starts with before handicaps: gold, normal and magic resource, each at least 0.
fn starts(difficulty: Difficulty, in_game: InGameHandicap) -> Result<[i64; 3], HandicapError> {
    let (gold, normal, magic) = match difficulty {
        Difficulty::Easy => (30000, 30, 15),
        Difficulty::Normal => (20000, 20, 10),
        Difficulty::Hard => (15000, 15, 7),
        Difficulty::Expert => (10000, 10, 4),
        Difficulty::Impossible => (0, 0, 0),
    };
    // Cut by the in-game handicap and rounded down per resource, as the game does. Gold is a
    // multiple of 100, so it needs no rounding.
    let cut = |amount: i64| div_floor(mul(amount, in_game.percent())?, 100);
    Ok([
        // 2500 gold for a hero and 500 for the marketplace.
        sub(cut(gold)?, 3000)?.max(0),
        // 5 wood for the marketplace.
        sub(mul(cut(normal)?, 2)?, 5)?.max(0),
        mul(cut(magic)?, 4)?.max(0),
    ])
}

/// Each player's amount of one resource, from each player's own start and handicap in tenths.
///
/// With handicaps `h = t / 10`, `n` players and pool `Σ start × h`, a player's share is
/// `start × (1 - h) + ((1 - h) + (Σ h - h) / (n - 1)) / n × pool`. Times `D = 100 × n × (n - 1)`
/// it is a whole number, so the shares are worked out exactly and rounded down. They add up to
/// the starts, so the units left over are fewer than the players: they are handed out one each
/// from the last player backwards.
fn shares(starts: &[i64], tenths: &[i64]) -> Result<Vec<i64>, HandicapError> {
    let n = i64::try_from(starts.len()).map_err(|_| HandicapError::Overflow)?;
    let others = sub(n, 1)?;
    let n_others = mul(n, others)?;
    let denominator = mul(100, n_others)?;
    let total_tenths = sum(tenths)?;
    let mut pool = 0;
    for (&start, &t) in starts.iter().zip(tenths) {
        pool = add(pool, mul(start, t)?)?;
    }
    let mut amounts = Vec::with_capacity(starts.len());
    for (&start, &t) in starts.iter().zip(tenths) {
        let kept = sub(10, t)?;
        let base = mul(mul(mul(start, kept)?, 10)?, n_others)?;
        let advantage = add(mul(kept, others)?, sub(total_tenths, t)?)?;
        let share = add(base, mul(advantage, pool)?)?;
        amounts.push(div_floor(share, denominator)?);
    }
    let mut left = sub(sum(starts)?, sum(&amounts)?)?;
    for amount in amounts.iter_mut().rev() {
        if left > 0 {
            *amount = add(*amount, 1)?;
            left = sub(left, 1)?;
        }
    }
    Ok(amounts)
}

/// How much of one resource each player gives each other player: `moved[from][to]`. In turn
/// order, each player with more at their start than in `amounts` gives to each other player in
/// turn order who has less, as much as either allows.
fn transfers(starts: &[i64], amounts: &[i64]) -> Result<Vec<Vec<i64>>, HandicapError> {
    let count = amounts.len();
    let mut accumulated = starts.to_vec();
    let mut moved = vec![vec![0_i64; count]; count];
    for (from, row) in moved.iter_mut().enumerate() {
        let (Some(&given), Some(&wanted)) = (accumulated.get(from), amounts.get(from)) else {
            continue;
        };
        let mut surplus = sub(given, wanted)?;
        for (to, cell) in row.iter_mut().enumerate() {
            if to == from {
                continue;
            }
            let (Some(&has), Some(&wanted)) = (accumulated.get(to), amounts.get(to)) else {
                continue;
            };
            let deficit = sub(wanted, has)?;
            if surplus > 0 && deficit > 0 {
                let amount = surplus.min(deficit);
                *cell = amount;
                surplus = sub(surplus, amount)?;
                if let Some(giver) = accumulated.get_mut(from) {
                    *giver = sub(*giver, amount)?;
                }
                if let Some(receiver) = accumulated.get_mut(to) {
                    *receiver = add(*receiver, amount)?;
                }
            }
        }
    }
    Ok(moved)
}

fn amounts(gold: i64, normal: i64, magic: i64) -> Result<Amounts, HandicapError> {
    let narrow = |value: i64| i32::try_from(value).map_err(|_| HandicapError::Overflow);
    Ok(Amounts {
        gold: narrow(gold)?,
        normal: narrow(normal)?,
        magic: narrow(magic)?,
    })
}
