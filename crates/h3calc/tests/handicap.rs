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
}

#[derive(Deserialize)]
struct GoldenAmounts {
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
fn stays_within_one_unit_of_the_cpp_tool() {
    let golden: Golden = serde_json::from_str(include_str!("golden/handicap.json")).unwrap();
    assert_eq!(golden.cases.len(), 56);
    for case in golden.cases {
        let in_game: Vec<InGameHandicap> = case.in_game.iter().map(|&step| in_game(step)).collect();
        let result = run(case.difficulty, &case.handicaps, &in_game);
        assert_eq!(result.players.len(), case.players.len(), "players of {}", case.id);
        for (player, &handicap) in result.players.iter().zip(&case.handicaps) {
            assert_eq!(player.marketplace, handicap > 0, "marketplace in {}", case.id);
        }
        // Every start is below 0 at Impossible and counts as 0, so nothing is shared. The C++
        // shares the negative starts.
        if case.difficulty == Difficulty::Impossible {
            for player in &result.players {
                assert_eq!(player.resources, NOTHING, "players of {}", case.id);
            }
            assert!(result.transfers.is_empty(), "transfers of {}", case.id);
            continue;
        }
        // Transfers are not compared: the C++'s float error can add 1-unit ones.
        for (i, (player, cpp)) in result.players.iter().zip(&case.players).enumerate() {
            let ours = player.resources;
            for (part, ours, cpp) in [
                ("gold", ours.gold, cpp.gold),
                ("normal", ours.normal, cpp.normal),
                ("magic", ours.magic, cpp.magic),
            ] {
                assert!(
                    (ours - cpp).abs() <= 1,
                    "{} player {i} {part}: {ours}, the C++ {cpp}",
                    case.id
                );
            }
        }
    }
}

#[test]
fn expert_one_unit_case_has_only_tans_transfer() {
    let result = run(Difficulty::Expert, &[6, 2, 10], &none(3));
    let players: Vec<Amounts> = result.players.iter().map(|p| p.resources).collect();
    assert_eq!(
        players,
        [
            Amounts {
                gold: 7000,
                normal: 15,
                magic: 16
            },
            Amounts {
                gold: 12320,
                normal: 26,
                magic: 28
            },
            Amounts {
                gold: 1680,
                normal: 4,
                magic: 4
            },
        ]
    );
    assert_eq!(
        result.transfers,
        [Transfer {
            from: 2,
            to: 1,
            amounts: Amounts {
                gold: 5320,
                normal: 11,
                magic: 12
            }
        }]
    );
}

#[test]
fn severe_rounds_each_resource_down() {
    let result = run(Difficulty::Hard, &[0, 0], &[InGameHandicap::Severe; 2]);
    for player in &result.players {
        // Hard normal: 15 × 0.7 = 10.5, rounded down to 10, so 10 × 2 - 5 = 15.
        assert_eq!(
            player.resources,
            Amounts {
                gold: 7500,
                normal: 15,
                magic: 16
            }
        );
    }
    assert!(result.transfers.is_empty());
}

const NOTHING: Amounts = Amounts {
    gold: 0,
    normal: 0,
    magic: 0,
};

#[test]
fn impossible_shares_nothing() {
    let result = run(
        Difficulty::Impossible,
        &[0, 2, 5],
        &[InGameHandicap::None, InGameHandicap::Mild, InGameHandicap::Severe],
    );
    assert_eq!(result.players.len(), 3);
    for player in &result.players {
        assert_eq!(player.resources, NOTHING);
    }
    assert!(result.transfers.is_empty());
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

/// Every difficulty, 2 to 8 players, and 500 sets of handicaps and in-game handicaps each from a
/// fixed-seed generator.
fn setups() -> Vec<(Difficulty, Vec<u8>, Vec<InGameHandicap>)> {
    let mut state: u64 = 0x5eed_1234_abcd_0001;
    let mut next = move |below: u64| {
        // Knuth's MMIX linear congruential generator.
        state = state
            .wrapping_mul(6_364_136_223_846_793_005)
            .wrapping_add(1_442_695_040_888_963_407);
        u8::try_from((state >> 33) % below).unwrap()
    };
    let mut setups = Vec::new();
    for difficulty in DIFFICULTIES {
        for count in 2..=8 {
            for _ in 0..500 {
                let handicaps = (0..count).map(|_| next(11)).collect();
                let in_game = (0..count).map(|_| in_game(next(3))).collect();
                setups.push((difficulty, handicaps, in_game));
            }
        }
    }
    setups
}

/// What a player starts with before handicaps: start gold × factor - 3000, ⌊normal × factor⌋ × 2
/// - 5, ⌊magic × factor⌋ × 4, with factor 1, 0.85 or 0.7, and 0 for any below 0.
fn start(difficulty: Difficulty, in_game: InGameHandicap) -> Amounts {
    let (gold, normal, magic) = match difficulty {
        Difficulty::Easy => (30000, 30, 15),
        Difficulty::Normal => (20000, 20, 10),
        Difficulty::Hard => (15000, 15, 7),
        Difficulty::Expert => (10000, 10, 4),
        Difficulty::Impossible => (0, 0, 0),
    };
    let percent = match in_game {
        InGameHandicap::None => 100,
        InGameHandicap::Mild => 85,
        InGameHandicap::Severe => 70,
    };
    Amounts {
        gold: (gold * percent / 100 - 3000).max(0),
        normal: (normal * percent / 100 * 2 - 5).max(0),
        magic: (magic * percent / 100 * 4).max(0),
    }
}

fn sum(amounts: impl Iterator<Item = Amounts>) -> Amounts {
    amounts.fold(
        Amounts {
            gold: 0,
            normal: 0,
            magic: 0,
        },
        |sum, a| Amounts {
            gold: sum.gold + a.gold,
            normal: sum.normal + a.normal,
            magic: sum.magic + a.magic,
        },
    )
}

#[test]
fn results_add_up() {
    for (difficulty, handicaps, in_game) in setups() {
        let result = run(difficulty, &handicaps, &in_game);
        let starts = sum(in_game.iter().map(|&h| start(difficulty, h)));
        let results = sum(result.players.iter().map(|p| p.resources));
        assert_eq!(results, starts, "{difficulty:?} {handicaps:?} {in_game:?}");
    }
}

#[test]
fn nobody_both_sends_and_receives_a_resource() {
    for (difficulty, handicaps, in_game) in setups() {
        let result = run(difficulty, &handicaps, &in_game);
        let parts: [fn(&Amounts) -> i32; 3] = [|a| a.gold, |a| a.normal, |a| a.magic];
        for part in parts {
            let moving: Vec<&Transfer> = result.transfers.iter().filter(|t| part(&t.amounts) > 0).collect();
            for sent in &moving {
                assert!(
                    moving.iter().all(|received| received.to != sent.from),
                    "{difficulty:?} {handicaps:?} {in_game:?}: player {} sends and receives",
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
