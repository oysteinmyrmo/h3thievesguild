//! The handicap calculation, checked against the C++ Handicap tool in homm3webtools.

use h3calc::{Amounts, Difficulty, HandicapError, HandicapInput, HandicapResult, InGameHandicap, Transfer, calculate};
use serde::Deserialize;

const DIFFICULTIES: [Difficulty; 5] = [
    Difficulty::Easy,
    Difficulty::Normal,
    Difficulty::Hard,
    Difficulty::Expert,
    Difficulty::Impossible,
];

#[derive(Deserialize)]
struct Golden {
    cases: Vec<GoldenCase>,
}

#[derive(Deserialize)]
struct GoldenCase {
    id: String,
    difficulty: Difficulty,
    handicaps: Vec<u8>,
    /// In-game handicap steps: 0 none, 1 mild, 2 severe.
    #[serde(rename = "inGame")]
    in_game: Vec<u8>,
    players: Vec<GoldenAmounts>,
    transfers: Vec<GoldenTransfer>,
}

#[derive(Deserialize)]
struct GoldenAmounts {
    gold: i32,
    normal: i32,
    magic: i32,
}

#[derive(Deserialize)]
struct GoldenTransfer {
    from: usize,
    to: usize,
    gold: i32,
    normal: i32,
    magic: i32,
}

fn run(difficulty: Difficulty, handicaps: &[u8], in_game_handicaps: &[InGameHandicap]) -> HandicapResult {
    calculate(&HandicapInput {
        difficulty,
        handicaps: handicaps.to_vec(),
        in_game_handicaps: in_game_handicaps.to_vec(),
    })
    .unwrap()
}

/// No in-game handicap for any of `count` players.
fn none(count: usize) -> Vec<InGameHandicap> {
    vec![InGameHandicap::None; count]
}

fn in_game(step: u8) -> InGameHandicap {
    match step {
        0 => InGameHandicap::None,
        1 => InGameHandicap::Mild,
        2 => InGameHandicap::Severe,
        _ => panic!("no in-game handicap step {step}"),
    }
}

#[test]
fn matches_the_cpp_tool_for_every_golden_case() {
    let golden: Golden = serde_json::from_str(include_str!("golden/handicap.json")).unwrap();
    assert_eq!(golden.cases.len(), 56);
    for case in golden.cases {
        let in_game: Vec<InGameHandicap> = case.in_game.iter().map(|&step| in_game(step)).collect();
        let result = run(case.difficulty, &case.handicaps, &in_game);
        let players: Vec<Amounts> = result.players.iter().map(|p| p.resources).collect();
        let expected: Vec<Amounts> = case
            .players
            .iter()
            .map(|p| Amounts {
                gold: p.gold,
                normal: p.normal,
                magic: p.magic,
            })
            .collect();
        assert_eq!(players, expected, "players of {}", case.id);
        let transfers: Vec<Transfer> = case
            .transfers
            .iter()
            .map(|t| Transfer {
                from: t.from,
                to: t.to,
                amounts: Amounts {
                    gold: t.gold,
                    normal: t.normal,
                    magic: t.magic,
                },
            })
            .collect();
        assert_eq!(result.transfers, transfers, "transfers of {}", case.id);
        for (player, &handicap) in result.players.iter().zip(&case.handicaps) {
            assert_eq!(player.marketplace, handicap > 0, "marketplace in {}", case.id);
        }
    }
}

#[test]
fn red_sends_blue_one_of_each_from_rounding() {
    let result = run(Difficulty::Expert, &[6, 2, 10], &none(3));
    // As the golden value says. Phase 2 removes this transfer.
    assert_eq!(
        result.players[0].resources,
        Amounts {
            gold: 6999,
            normal: 14,
            magic: 15
        }
    );
    assert_eq!(
        result.transfers[0],
        Transfer {
            from: 0,
            to: 1,
            amounts: Amounts {
                gold: 1,
                normal: 1,
                magic: 1
            }
        }
    );
}

#[test]
fn impossible_starts_below_zero() {
    let result = run(Difficulty::Impossible, &[0, 0, 0], &none(3));
    for player in &result.players {
        assert_eq!(
            player.resources,
            Amounts {
                gold: -3000,
                normal: -5,
                magic: 0
            }
        );
    }
}

#[test]
fn no_handicaps_mean_no_transfers_and_no_marketplace() {
    for difficulty in DIFFICULTIES {
        for count in 2..=8 {
            let result = run(difficulty, &vec![0; count], &none(count));
            assert_eq!(result.players.len(), count);
            assert!(result.transfers.is_empty(), "{difficulty:?}, {count} players");
            assert!(
                result.players.iter().all(|p| !p.marketplace),
                "{difficulty:?}, {count} players"
            );
        }
    }
}

/// Every difficulty, 2 to 8 players, and 500 handicap sets each from a fixed-seed generator.
fn setups() -> Vec<(Difficulty, Vec<u8>)> {
    let mut state: u64 = 0x5eed_1234_abcd_0001;
    let mut next = move || {
        // Knuth's MMIX linear congruential generator.
        state = state
            .wrapping_mul(6_364_136_223_846_793_005)
            .wrapping_add(1_442_695_040_888_963_407);
        u8::try_from((state >> 33) % 11).unwrap()
    };
    let mut setups = Vec::new();
    for difficulty in DIFFICULTIES {
        for count in 2..=8 {
            for _ in 0..500 {
                setups.push((difficulty, (0..count).map(|_| next()).collect()));
            }
        }
    }
    setups
}

/// The total a player starts with before handicaps: start gold - 3000, normal * 2 - 5, magic * 4.
fn start(difficulty: Difficulty) -> Amounts {
    let (gold, normal, magic) = match difficulty {
        Difficulty::Easy => (30000, 30, 15),
        Difficulty::Normal => (20000, 20, 10),
        Difficulty::Hard => (15000, 15, 7),
        Difficulty::Expert => (10000, 10, 4),
        Difficulty::Impossible => (0, 0, 0),
    };
    Amounts {
        gold: gold - 3000,
        normal: normal * 2 - 5,
        magic: magic * 4,
    }
}

/// Setups whose results add up to less than the starts, and by how much: the rounded-off
/// fractions add up to a whole unit, but float error leaves the sum at 0.99 or less, so the
/// last unit is never handed out. Phase 2 fixes these. Impossible is checked on its own, below.
const KNOWN_SHORT: &[(Difficulty, &[u8], Amounts)] = &[
    (
        Difficulty::Easy,
        &[5, 6, 10, 6, 3, 5],
        Amounts {
            gold: 1,
            normal: 0,
            magic: 0,
        },
    ),
    (
        Difficulty::Easy,
        &[10, 7, 10, 10, 10, 1],
        Amounts {
            gold: 1,
            normal: 0,
            magic: 0,
        },
    ),
    (
        Difficulty::Easy,
        &[6, 1, 5, 9, 9, 10, 1],
        Amounts {
            gold: 1,
            normal: 0,
            magic: 0,
        },
    ),
    (
        Difficulty::Easy,
        &[6, 8, 5, 6, 10, 2, 0],
        Amounts {
            gold: 1,
            normal: 0,
            magic: 0,
        },
    ),
    (
        Difficulty::Easy,
        &[9, 7, 6, 4, 8, 9, 3],
        Amounts {
            gold: 1,
            normal: 0,
            magic: 0,
        },
    ),
    (
        Difficulty::Easy,
        &[1, 10, 10, 7, 9, 6, 6],
        Amounts {
            gold: 1,
            normal: 0,
            magic: 0,
        },
    ),
    (
        Difficulty::Easy,
        &[2, 2, 6, 5, 6, 5, 6],
        Amounts {
            gold: 1,
            normal: 0,
            magic: 0,
        },
    ),
    (
        Difficulty::Easy,
        &[5, 10, 9, 1, 3, 3, 6],
        Amounts {
            gold: 1,
            normal: 0,
            magic: 0,
        },
    ),
    (
        Difficulty::Easy,
        &[6, 2, 6, 0, 10, 6, 6],
        Amounts {
            gold: 1,
            normal: 0,
            magic: 0,
        },
    ),
    (
        Difficulty::Easy,
        &[6, 6, 3, 2, 9, 10, 5],
        Amounts {
            gold: 1,
            normal: 0,
            magic: 0,
        },
    ),
    (
        Difficulty::Easy,
        &[10, 2, 7, 2, 3, 6, 6],
        Amounts {
            gold: 1,
            normal: 0,
            magic: 0,
        },
    ),
    (
        Difficulty::Easy,
        &[6, 9, 7, 4, 10, 4, 6],
        Amounts {
            gold: 1,
            normal: 0,
            magic: 0,
        },
    ),
    (
        Difficulty::Easy,
        &[10, 5, 3, 3, 6, 0, 10],
        Amounts {
            gold: 1,
            normal: 0,
            magic: 0,
        },
    ),
    (
        Difficulty::Easy,
        &[3, 9, 6, 1, 6, 8, 8],
        Amounts {
            gold: 1,
            normal: 0,
            magic: 0,
        },
    ),
    (
        Difficulty::Easy,
        &[6, 3, 3, 9, 10, 2, 3],
        Amounts {
            gold: 1,
            normal: 0,
            magic: 0,
        },
    ),
    (
        Difficulty::Easy,
        &[3, 8, 1, 10, 5, 1, 9],
        Amounts {
            gold: 1,
            normal: 0,
            magic: 0,
        },
    ),
    (
        Difficulty::Easy,
        &[1, 2, 7, 5, 6, 6, 5],
        Amounts {
            gold: 1,
            normal: 0,
            magic: 0,
        },
    ),
    (
        Difficulty::Easy,
        &[8, 10, 4, 9, 4, 7, 2],
        Amounts {
            gold: 1,
            normal: 0,
            magic: 0,
        },
    ),
    (
        Difficulty::Easy,
        &[6, 7, 9, 5, 8, 0, 9],
        Amounts {
            gold: 1,
            normal: 0,
            magic: 0,
        },
    ),
    (
        Difficulty::Easy,
        &[9, 9, 3, 6, 1, 0, 6],
        Amounts {
            gold: 1,
            normal: 0,
            magic: 0,
        },
    ),
    (
        Difficulty::Easy,
        &[10, 9, 0, 6, 3, 0, 9],
        Amounts {
            gold: 1,
            normal: 0,
            magic: 0,
        },
    ),
    (
        Difficulty::Easy,
        &[3, 8, 10, 8, 7, 7, 6],
        Amounts {
            gold: 1,
            normal: 0,
            magic: 0,
        },
    ),
    (
        Difficulty::Easy,
        &[6, 5, 9, 3, 10, 2, 1],
        Amounts {
            gold: 1,
            normal: 0,
            magic: 0,
        },
    ),
    (
        Difficulty::Easy,
        &[9, 6, 3, 10, 8, 3, 9],
        Amounts {
            gold: 1,
            normal: 0,
            magic: 0,
        },
    ),
    (
        Difficulty::Easy,
        &[0, 9, 6, 7, 1, 9, 5],
        Amounts {
            gold: 1,
            normal: 0,
            magic: 0,
        },
    ),
    (
        Difficulty::Easy,
        &[2, 7, 10, 1, 6, 8, 10],
        Amounts {
            gold: 1,
            normal: 0,
            magic: 0,
        },
    ),
    (
        Difficulty::Easy,
        &[8, 2, 2, 1, 6, 6, 7],
        Amounts {
            gold: 1,
            normal: 0,
            magic: 0,
        },
    ),
    (
        Difficulty::Easy,
        &[5, 7, 4, 5, 9, 1, 6],
        Amounts {
            gold: 1,
            normal: 0,
            magic: 0,
        },
    ),
    (
        Difficulty::Easy,
        &[4, 6, 1, 1, 8, 6, 6, 2],
        Amounts {
            gold: 1,
            normal: 0,
            magic: 0,
        },
    ),
    (
        Difficulty::Easy,
        &[8, 3, 5, 10, 6, 9, 2, 7],
        Amounts {
            gold: 1,
            normal: 0,
            magic: 0,
        },
    ),
    (
        Difficulty::Easy,
        &[7, 9, 2, 8, 10, 3, 10, 6],
        Amounts {
            gold: 1,
            normal: 0,
            magic: 0,
        },
    ),
    (
        Difficulty::Easy,
        &[1, 3, 3, 9, 10, 3, 8, 10],
        Amounts {
            gold: 1,
            normal: 0,
            magic: 0,
        },
    ),
    (
        Difficulty::Easy,
        &[10, 1, 3, 10, 9, 3, 9, 10],
        Amounts {
            gold: 1,
            normal: 0,
            magic: 0,
        },
    ),
    (
        Difficulty::Easy,
        &[5, 10, 8, 2, 8, 3, 7, 2],
        Amounts {
            gold: 1,
            normal: 0,
            magic: 0,
        },
    ),
    (
        Difficulty::Easy,
        &[6, 7, 5, 5, 7, 5, 6, 6],
        Amounts {
            gold: 1,
            normal: 0,
            magic: 0,
        },
    ),
    (
        Difficulty::Easy,
        &[9, 8, 6, 10, 3, 3, 6, 5],
        Amounts {
            gold: 1,
            normal: 0,
            magic: 0,
        },
    ),
    (
        Difficulty::Easy,
        &[0, 0, 10, 8, 6, 1, 6, 0],
        Amounts {
            gold: 1,
            normal: 0,
            magic: 0,
        },
    ),
    (
        Difficulty::Easy,
        &[8, 10, 5, 8, 1, 6, 1, 2],
        Amounts {
            gold: 1,
            normal: 0,
            magic: 0,
        },
    ),
    (
        Difficulty::Easy,
        &[3, 10, 1, 6, 10, 0, 6, 3],
        Amounts {
            gold: 1,
            normal: 0,
            magic: 0,
        },
    ),
    (
        Difficulty::Easy,
        &[2, 10, 9, 5, 9, 2, 10, 1],
        Amounts {
            gold: 1,
            normal: 0,
            magic: 0,
        },
    ),
    (
        Difficulty::Easy,
        &[9, 3, 9, 5, 4, 2, 5, 10],
        Amounts {
            gold: 1,
            normal: 0,
            magic: 0,
        },
    ),
    (
        Difficulty::Easy,
        &[3, 9, 3, 10, 1, 1, 8, 9],
        Amounts {
            gold: 1,
            normal: 0,
            magic: 0,
        },
    ),
    (
        Difficulty::Easy,
        &[4, 5, 4, 5, 10, 3, 6, 10],
        Amounts {
            gold: 1,
            normal: 0,
            magic: 0,
        },
    ),
];

#[test]
fn the_results_add_up_to_the_starts() {
    let setups = setups();
    // A stale entry, one no sampled setup gives, would otherwise pass unnoticed.
    for (difficulty, handicaps, _) in KNOWN_SHORT {
        assert!(
            setups
                .iter()
                .any(|(d, h)| d == difficulty && h.as_slice() == *handicaps),
            "KNOWN_SHORT has {difficulty:?} {handicaps:?}, which is not a sampled setup"
        );
    }
    for (difficulty, handicaps) in setups {
        let result = run(difficulty, &handicaps, &none(handicaps.len()));
        let count = i32::try_from(handicaps.len()).unwrap();
        let start = start(difficulty);
        let total = result.players.iter().fold(
            Amounts {
                gold: 0,
                normal: 0,
                magic: 0,
            },
            |sum, p| Amounts {
                gold: sum.gold + p.resources.gold,
                normal: sum.normal + p.resources.normal,
                magic: sum.magic + p.resources.magic,
            },
        );
        let shortfall = Amounts {
            gold: start.gold * count - total.gold,
            normal: start.normal * count - total.normal,
            magic: start.magic * count - total.magic,
        };
        if difficulty == Difficulty::Impossible {
            // Every amount is 0 or below, so its rounded-off fraction is negative, the sum never
            // reaches 0.99, and nothing is handed out: each player may lose up to one unit.
            // Phase 2 fixes this.
            for short in [shortfall.gold, shortfall.normal, shortfall.magic] {
                assert!(
                    (0..count).contains(&short),
                    "{difficulty:?} {handicaps:?}: {shortfall:?}"
                );
            }
            continue;
        }
        let known = KNOWN_SHORT
            .iter()
            .find(|(d, h, _)| *d == difficulty && *h == handicaps.as_slice())
            .map_or(
                Amounts {
                    gold: 0,
                    normal: 0,
                    magic: 0,
                },
                |(_, _, short)| *short,
            );
        assert_eq!(shortfall, known, "{difficulty:?} {handicaps:?}");
    }
}

#[test]
fn nobody_both_sends_and_receives_a_resource() {
    for (difficulty, handicaps) in setups() {
        let result = run(difficulty, &handicaps, &none(handicaps.len()));
        let parts: [fn(&Amounts) -> i32; 3] = [|a| a.gold, |a| a.normal, |a| a.magic];
        for part in parts {
            let moving: Vec<&Transfer> = result.transfers.iter().filter(|t| part(&t.amounts) > 0).collect();
            for sent in &moving {
                assert!(
                    moving.iter().all(|received| received.to != sent.from),
                    "{difficulty:?} {handicaps:?}: player {} sends and receives",
                    sent.from
                );
            }
        }
    }
}

#[test]
fn player_count_and_handicap_are_checked() {
    let check = |handicaps: Vec<u8>| {
        calculate(&HandicapInput {
            difficulty: Difficulty::Expert,
            in_game_handicaps: none(handicaps.len()),
            handicaps,
        })
    };
    assert_eq!(check(vec![0]), Err(HandicapError::PlayerCount(1)));
    assert_eq!(check(vec![0; 9]), Err(HandicapError::PlayerCount(9)));
    assert_eq!(check(vec![0, 11]), Err(HandicapError::Handicap(11)));
    assert_eq!(
        HandicapError::PlayerCount(1).to_string(),
        "A game has 2 to 8 players, not 1."
    );
    assert_eq!(
        HandicapError::Handicap(11).to_string(),
        "A handicap is 0.0 to 1.0, not 1.1."
    );
    assert!(check(vec![10, 10]).is_ok());
}

#[test]
fn different_lengths_are_an_error() {
    let result = calculate(&HandicapInput {
        difficulty: Difficulty::Expert,
        handicaps: vec![0, 2, 5],
        in_game_handicaps: none(2),
    });
    assert_eq!(
        result,
        Err(HandicapError::InGameHandicapCount {
            handicaps: 3,
            in_game: 2
        })
    );
    assert_eq!(
        HandicapError::InGameHandicapCount {
            handicaps: 3,
            in_game: 2
        }
        .to_string(),
        "Each player needs one in-game handicap: 3 handicaps but 2 in-game handicaps."
    );
}
