//! The rules of the calculators: tools players use before and during a game, apart from saves.
//!
//! The first is [`handicap`]: each player's starting resources from their handicap and in-game
//! handicap, and the transfers between players that get them there.
//!
//! ```
//! use h3calc::{Difficulty, HandicapInput, InGameHandicap, calculate};
//!
//! // Handicaps are in tenths: Red 0.6, Blue 0.2 and Tan 1.0. Nobody has an in-game handicap.
//! let input = HandicapInput {
//!     difficulty: Difficulty::Expert,
//!     handicaps: vec![6, 2, 10],
//!     in_game_handicaps: vec![InGameHandicap::None; 3],
//! };
//! let result = calculate(&input)?;
//! assert_eq!(result.players[0].resources.gold, 7000);
//! # Ok::<(), h3calc::HandicapError>(())
//! ```

// Inputs come from users: the library must not panic on any input. Tests may.
#![cfg_attr(
    not(test),
    deny(
        clippy::indexing_slicing,
        clippy::unwrap_used,
        clippy::expect_used,
        clippy::panic,
        clippy::unreachable,
        clippy::todo,
        clippy::unimplemented,
        clippy::arithmetic_side_effects
    )
)]

pub mod handicap;

pub use handicap::{
    Amounts, Difficulty, HandicapError, HandicapInput, HandicapResult, InGameHandicap, MAX_PLAYERS, PlayerResult,
    Transfer, calculate,
};
