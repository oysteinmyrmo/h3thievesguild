//! A town's mage guild: its spells level by level, and the state of spell research.
//!
//! Every level is filled at the start of the game, built or not, up to the town's highest level,
//! so the guild a town would have without research is known from the first day. What was
//! researched, and when, comes from comparing one day's save with the next.
//!
//! Not read yet, for lack of test saves: Tower's Library slot, Conflux's Aurora Borealis,
//! spells banned on the map, and how many times a slot has been researched.

use crate::id_type;
use crate::reader::{ReadResult, Reader};
use crate::spells::Spell;

/// Levels of a mage guild.
pub const GUILD_LEVELS: usize = 5;

/// Spell slots stored per guild level. Only the first [`SPELLS_PER_LEVEL`] are used in the saves
/// read so far; the others hold leftover bytes.
pub const GUILD_SLOTS: usize = 6;

/// Spells taught by guild levels 1 to 5, without Tower's Library.
pub const SPELLS_PER_LEVEL: [u8; GUILD_LEVELS] = [5, 4, 3, 2, 1];

/// Bytes in the set of spells that have been in the guild or offered by research: one bit per
/// spell ID.
pub const SEEN_SIZE: usize = 9;

/// Offset from the end of the town's name to the spells shown per level.
pub const SHOWN_OFFSET: usize = 84;
/// Offset from the end of the town's name to the guild's spells.
pub const SPELLS_OFFSET: usize = 113;
/// Offset from the end of the town's name to the set of spells that have been seen.
pub const SEEN_OFFSET: usize = 320;
/// Offset from the end of the town's name to the state of each slot.
pub const STATES_OFFSET: usize = 329;
/// Offset from the end of the town's name to the byte that is 1 on a day the town researched.
pub const RESEARCHED_TODAY_OFFSET: usize = 469;
/// Offset from the end of the town's name to the original spell of the slot under research.
pub const ORIGINAL_SPELL_OFFSET: usize = 470;

id_type! {
    /// The research state of a guild slot.
    SlotState(u32) {
        /// Research finalized, or no spell in the slot. The spell can no longer be replaced.
        FINAL = 0 => "Final",
        /// The spell can be replaced by research.
        OPEN = 1 => "Open",
        /// Researched, but not finalized: heroes cannot learn the spell yet, and the slot can be
        /// researched again. Only one slot of a town is in this state at a time.
        RESEARCHING = 2 => "Researching",
    }
}

impl Default for SlotState {
    fn default() -> Self {
        SlotState::FINAL
    }
}

/// One slot of a guild level.
#[derive(Clone, Copy, Debug, Default, PartialEq, Eq)]
pub struct GuildSlot {
    /// The spell, or `None` when the stored value is not a spell ID. Only meaningful for the
    /// slots [`GuildLevel::slots`] returns.
    pub spell: Option<Spell>,
    /// Whether research can still replace the spell.
    pub state: SlotState,
}

/// One level of a mage guild.
#[derive(Clone, Copy, Debug, Default, PartialEq, Eq)]
pub struct GuildLevel {
    /// Spells shown: 0 until the level is built, then all of the level's spells.
    pub shown: u8,
    /// Every stored slot, including those that do not belong to the level.
    pub all_slots: [GuildSlot; GUILD_SLOTS],
    /// Spells the level teaches, from [`SPELLS_PER_LEVEL`].
    size: u8,
}

impl GuildLevel {
    /// Whether the level has been built.
    #[must_use]
    pub fn is_built(&self) -> bool {
        self.shown > 0
    }

    /// The level's slots in the order the guild shows them, built or not. Empty for a level above
    /// the town's highest. A level not yet built still holds the spells it will teach.
    #[must_use]
    pub fn slots(&self) -> &[GuildSlot] {
        let size = if self.is_built() { self.shown } else { self.size };
        let size = usize::from(size).min(GUILD_SLOTS);
        let slots = self.all_slots.get(..size).unwrap_or_default();
        // A level above the town's highest holds no spell, not even in its first slot.
        let end = slots
            .iter()
            .position(|slot| slot.spell.is_none())
            .unwrap_or(slots.len());
        slots.get(..end).unwrap_or_default()
    }

    /// The level's spells in slot order, built or not.
    pub fn spells(&self) -> impl Iterator<Item = Spell> + '_ {
        self.slots().iter().filter_map(|slot| slot.spell)
    }
}

/// A town's mage guild and its spell research.
#[derive(Clone, Copy, Debug, Default, PartialEq, Eq)]
pub struct MageGuild {
    /// Levels 1 to 5.
    pub levels: [GuildLevel; GUILD_LEVELS],
    /// One bit per spell ID, lowest bit first: the spells that have been in the guild or been
    /// offered by research. Research does not offer them again until every other spell of the
    /// level has been.
    pub seen: [u8; SEEN_SIZE],
    /// Whether the town researched a spell on the day of the save.
    pub researched_today: bool,
    /// The spell that was in the slot under research before the research began, `None` when no
    /// slot is under research.
    pub original_spell: Option<Spell>,
}

impl MageGuild {
    /// Read the guild of the town whose name ends at `name_end`.
    pub(crate) fn read(data: &[u8], name_end: usize) -> ReadResult<MageGuild> {
        let at = |offset: usize| Reader::at(data, name_end.saturating_add(offset));
        let shown: [u8; GUILD_LEVELS] = at(SHOWN_OFFSET).array()?;
        let spells: [[u32; GUILD_SLOTS]; GUILD_LEVELS] = at(SPELLS_OFFSET).each(|r| r.each(Reader::u32))?;
        let seen = at(SEEN_OFFSET).array()?;
        let states: [[u32; GUILD_SLOTS]; GUILD_LEVELS] = at(STATES_OFFSET).each(|r| r.each(Reader::u32))?;
        let researched_today = at(RESEARCHED_TODAY_OFFSET).u8()? != 0;
        let original_spell = spell(at(ORIGINAL_SPELL_OFFSET).u32()?);

        let mut levels = [GuildLevel::default(); GUILD_LEVELS];
        let per_level = shown.iter().zip(&spells).zip(&states).zip(SPELLS_PER_LEVEL);
        for (level, (((&shown, spells), states), size)) in levels.iter_mut().zip(per_level) {
            level.shown = shown;
            level.size = size;
            for (slot, (&raw, &state)) in level.all_slots.iter_mut().zip(spells.iter().zip(states)) {
                *slot = GuildSlot {
                    spell: spell(raw),
                    state: SlotState(state),
                };
            }
        }
        Ok(MageGuild {
            levels,
            seen,
            researched_today,
            original_spell,
        })
    }

    /// Whether the spell has been in the guild or been offered by research.
    #[must_use]
    pub fn was_seen(&self, spell: Spell) -> bool {
        let byte = self.seen.get(usize::from(spell.0 / 8)).copied().unwrap_or(0);
        byte.checked_shr(u32::from(spell.0 % 8))
            .is_some_and(|bits| bits & 1 == 1)
    }

    /// Every spell that has been in the guild or been offered by research, by ID.
    pub fn seen_spells(&self) -> impl Iterator<Item = Spell> + '_ {
        (0..=u8::MAX).map(Spell).filter(|&spell| self.was_seen(spell))
    }

    /// The slot under research, as a level index (0 for level 1) and slot index, or `None` when
    /// no slot is.
    #[must_use]
    pub fn researching(&self) -> Option<(usize, usize)> {
        self.levels.iter().enumerate().find_map(|(level, guild_level)| {
            guild_level
                .slots()
                .iter()
                .position(|slot| slot.state == SlotState::RESEARCHING)
                .map(|slot| (level, slot))
        })
    }
}

/// The spell with this stored ID, or `None` for a value that is not a spell ID, such as the
/// `0xFFFFFFFF` of an empty slot.
fn spell(raw: u32) -> Option<Spell> {
    u8::try_from(raw).ok().map(Spell).filter(|spell| spell.is_known())
}
