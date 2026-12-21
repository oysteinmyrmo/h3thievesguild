// Generated from the homm3tools C++ sources. Edit by hand from here on.

use crate::id_type;
use crate::spells::Spell;

id_type! {
    /// An artifact ID as stored in the save files.
    Artifact(u32) {
        SPELL_BOOK = 0 => "SpellBook",
        SPELL_SCROLL = 1 => "SpellScroll",
        GRAIL = 2 => "Grail",
        CATAPULT = 3 => "Catapult",
        BALLISTA = 4 => "Ballista",
        AMMO_CART = 5 => "AmmoCart",
        FIRST_AID_TENT = 6 => "FirstAidTent",
        CENTAURS_AXE = 7 => "CentaursAxe",
        BLACKSHARD_OF_THE_DEAD_KNIGHT = 8 => "BlackshardOfTheDeadKnight",
        GREATER_GNOLLS_FLAIL = 9 => "GreaterGnollsFlail",
        OGRES_CLUB_OF_HAVOC = 10 => "OgresClubOfHavoc",
        SWORD_OF_HELLFIRE = 11 => "SwordOfHellfire",
        TITANS_GLADIUS = 12 => "TitansGladius",
        SHIELD_OF_THE_DWARVEN_LORDS = 13 => "ShieldOfTheDwarvenLords",
        SHIELD_OF_THE_YAWNING_DEAD = 14 => "ShieldOfTheYawningDead",
        BUCKLER_OF_THE_GNOLL_KING = 15 => "BucklerOfTheGnollKing",
        TARG_OF_THE_RAMPAGING_OGRE = 16 => "TargOfTheRampagingOgre",
        SHIELD_OF_THE_DAMNED = 17 => "ShieldOfTheDamned",
        SENTINELS_SHIELD = 18 => "SentinelsShield",
        HELM_OF_THE_ALABASTER_UNICORN = 19 => "HelmOfTheAlabasterUnicorn",
        SKULL_HELMET = 20 => "SkullHelmet",
        HELM_OF_CHAOS = 21 => "HelmOfChaos",
        CROWN_OF_THE_SUPREME_MAGI = 22 => "CrownOfTheSupremeMagi",
        HELLSTORM_HELMET = 23 => "HellstormHelmet",
        THUNDER_HELMET = 24 => "ThunderHelmet",
        BREASTPLATE_OF_PETRIFIED_WOOD = 25 => "BreastplateOfPetrifiedWood",
        RIB_CAGE = 26 => "RibCage",
        SCALES_OF_THE_GREATER_BASILISK = 27 => "ScalesOfTheGreaterBasilisk",
        TUNIC_OF_THE_CYCLOPS_KING = 28 => "TunicOfTheCyclopsKing",
        BREASTPLATE_OF_BRIMSTONE = 29 => "BreastplateOfBrimstone",
        TITANS_CUIRASS = 30 => "TitansCuirass",
        ARMOR_OF_WONDER = 31 => "ArmorOfWonder",
        SANDALS_OF_THE_SAINT = 32 => "SandalsOfTheSaint",
        CELESTIAL_NECKLACE_OF_BLISS = 33 => "CelestialNecklaceOfBliss",
        LIONS_SHIELD_OF_COURAGE = 34 => "LionsShieldOfCourage",
        SWORD_OF_JUDGEMENT = 35 => "SwordOfJudgement",
        HELM_OF_HEAVENLY_ENLIGHTENMENT = 36 => "HelmOfHeavenlyEnlightenment",
        QUIET_EYE_OF_THE_DRAGON = 37 => "QuietEyeOfTheDragon",
        RED_DRAGON_FLAME_TONGUE = 38 => "RedDragonFlameTongue",
        DRAGON_SCALE_SHIELD = 39 => "DragonScaleShield",
        DRAGON_SCALE_ARMOR = 40 => "DragonScaleArmor",
        DRAGONBONE_GREAVES = 41 => "DragonboneGreaves",
        DRAGON_WING_TABARD = 42 => "DragonWingTabard",
        NECKLACE_OF_DRAGONTEETH = 43 => "NecklaceOfDragonteeth",
        CROWN_OF_DRAGON_TOOTH = 44 => "CrownOfDragonTooth",
        STILL_EYE_OF_THE_DRAGON = 45 => "StillEyeOfTheDragon",
        CLOVER_OF_FORTUNE = 46 => "CloverOfFortune",
        CARDS_OF_PROPHECY = 47 => "CardsOfProphecy",
        LADYBIRD_OF_LUCK = 48 => "LadybirdOfLuck",
        BADGE_OF_COURAGE = 49 => "BadgeOfCourage",
        CREST_OF_VALOR = 50 => "CrestOfValor",
        GLYPH_OF_GALLANTRY = 51 => "GlyphOfGallantry",
        SPECULUM = 52 => "Speculum",
        SPYGLASS = 53 => "Spyglass",
        AMULET_OF_THE_UNDERTAKER = 54 => "AmuletOfTheUndertaker",
        VAMPIRES_COWL = 55 => "VampiresCowl",
        DEAD_MANS_BOOTS = 56 => "DeadMansBoots",
        /// Resistance
        GARNITURE_OF_INTERFERENCE = 57 => "GarnitureOfInterference",
        /// Resistance
        SURCOAT_OF_COUNTERPOISE = 58 => "SurcoatOfCounterpoise",
        /// Resistance
        BOOTS_OF_POLARITY = 59 => "BootsOfPolarity",
        BOW_OF_ELVEN_CHERRY_WOOD = 60 => "BowOfElvenCherryWood",
        BOWSTRING_OF_THE_UNICORNS_MANE = 61 => "BowstringOfTheUnicornsMane",
        ANGEL_FEATHER_ARROWS = 62 => "AngelFeatherArrows",
        BIRD_OF_PERCEPTION = 63 => "BirdOfPerception",
        STOIC_WATCHMAN = 64 => "StoicWatchman",
        EMBLEM_OF_COGNIZANCE = 65 => "EmblemOfCognizance",
        STATESMANS_MEDAL = 66 => "StatesmansMedal",
        DIPLOMATS_RING = 67 => "DiplomatsRing",
        AMBASSADORS_SASH = 68 => "AmbassadorsSash",
        RING_OF_THE_WAYFARER = 69 => "RingOfTheWayfarer",
        EQUESTRIANS_GLOVES = 70 => "EquestriansGloves",
        NECKLACE_OF_OCEAN_GUIDANCE = 71 => "NecklaceOfOceanGuidance",
        ANGEL_WINGS = 72 => "AngelWings",
        CHARM_OF_MANA = 73 => "CharmOfMana",
        TALISMAN_OF_MANA = 74 => "TalismanOfMana",
        MYSTIC_ORB_OF_MANA = 75 => "MysticOrbOfMana",
        COLLAR_OF_CONJURING = 76 => "CollarOfConjuring",
        RING_OF_CONJURING = 77 => "RingOfConjuring",
        CAPE_OF_CONJURING = 78 => "CapeOfConjuring",
        ORB_OF_THE_FIRMAMENT = 79 => "OrbOfTheFirmament",
        ORB_OF_SILT = 80 => "OrbOfSilt",
        ORB_OF_TEMPESTUOUS_FIRE = 81 => "OrbOfTempestuousFire",
        ORB_OF_DRIVING_RAIN = 82 => "OrbOfDrivingRain",
        RECANTERS_CLOAK = 83 => "RecantersCloak",
        SPIRIT_OF_OPPRESSION = 84 => "SpiritOfOppression",
        HOURGLASS_OF_THE_EVIL_HOUR = 85 => "HourglassOfTheEvilHour",
        TOME_OF_FIRE_MAGIC = 86 => "TomeOfFireMagic",
        TOME_OF_AIR_MAGIC = 87 => "TomeOfAirMagic",
        TOME_OF_WATER_MAGIC = 88 => "TomeOfWaterMagic",
        TOME_OF_EARTH_MAGIC = 89 => "TomeOfEarthMagic",
        BOOTS_OF_LEVITATION = 90 => "BootsOfLevitation",
        GOLDEN_BOW = 91 => "GoldenBow",
        SPHERE_OF_PERMANENCE = 92 => "SphereOfPermanence",
        ORB_OF_VULNERABILITY = 93 => "OrbOfVulnerability",
        RING_OF_VITALITY = 94 => "RingOfVitality",
        RING_OF_LIFE = 95 => "RingOfLife",
        VIAL_OF_LIFEBLOOD = 96 => "VialOfLifeblood",
        NECKLACE_OF_SWIFTNESS = 97 => "NecklaceOfSwiftness",
        BOOTS_OF_SPEED = 98 => "BootsOfSpeed",
        CAPE_OF_VELOCITY = 99 => "CapeOfVelocity",
        PENDANT_OF_DISPASSION = 100 => "PendantOfDispassion",
        PENDANT_OF_SECOND_SIGHT = 101 => "PendantOfSecondSight",
        PENDANT_OF_HOLINESS = 102 => "PendantOfHoliness",
        PENDANT_OF_LIFE = 103 => "PendantOfLife",
        PENDANT_OF_DEATH = 104 => "PendantOfDeath",
        PENDANT_OF_FREE_WILL = 105 => "PendantOfFreeWill",
        PENDANT_OF_NEGATIVITY = 106 => "PendantOfNegativity",
        PENDANT_OF_TOTAL_RECALL = 107 => "PendantOfTotalRecall",
        PENDANT_OF_COURAGE = 108 => "PendantOfCourage",
        EVERFLOWING_CRYSTAL_CLOAK = 109 => "EverflowingCrystalCloak",
        RING_OF_INFINITE_GEMS = 110 => "RingOfInfiniteGems",
        EVERPOURING_VIAL_OF_MERCURY = 111 => "EverpouringVialOfMercury",
        INEXHAUSTIBLE_CART_OF_ORE = 112 => "InexhaustibleCartOfOre",
        EVERSMOKING_RING_OF_SULFUR = 113 => "EversmokingRingOfSulfur",
        INEXHAUSTIBLE_CART_OF_LUMBER = 114 => "InexhaustibleCartOfLumber",
        ENDLESS_SACK_OF_GOLD = 115 => "EndlessSackOfGold",
        ENDLESS_BAG_OF_GOLD = 116 => "EndlessBagOfGold",
        ENDLESS_PURSE_OF_GOLD = 117 => "EndlessPurseOfGold",
        LEGS_OF_LEGION = 118 => "LegsOfLegion",
        LOINS_OF_LEGION = 119 => "LoinsOfLegion",
        TORSO_OF_LEGION = 120 => "TorsoOfLegion",
        ARMS_OF_LEGION = 121 => "ArmsOfLegion",
        HEAD_OF_LEGION = 122 => "HeadOfLegion",
        SEA_CAPTAINS_HAT = 123 => "SeaCaptainsHat",
        SPELLBINDERS_HAT = 124 => "SpellbindersHat",
        SHACKLES_OF_WAR = 125 => "ShacklesOfWar",
        ORB_OF_INHIBITION = 126 => "OrbOfInhibition",
        VIAL_OF_DRAGON_BLOOD = 127 => "VialOfDragonBlood",
        ARMAGEDDONS_BLADE = 128 => "ArmageddonsBlade",
        ANGELIC_ALLIANCE = 129 => "AngelicAlliance",
        CLOAK_OF_THE_UNDEAD_KING = 130 => "CloakOfTheUndeadKing",
        ELIXIR_OF_LIFE = 131 => "ElixirOfLife",
        ARMOR_OF_THE_DAMNED = 132 => "ArmorOfTheDamned",
        STATUE_OF_LEGION = 133 => "StatueOfLegion",
        POWER_OF_THE_DRAGON_FATHER = 134 => "PowerOfTheDragonFather",
        TITANS_THUNDER = 135 => "TitansThunder",
        ADMIRALS_HAT = 136 => "AdmiralsHat",
        BOW_OF_THE_SHARPSHOOTER = 137 => "BowOfTheSharpshooter",
        WIZARDS_WELL = 138 => "WizardsWell",
        RING_OF_THE_MAGI = 139 => "RingOfTheMagi",
        CORNUCOPIA = 140 => "Cornucopia",
        DIPLOMATS_CLOAK = 141 => "DiplomatsCloak",
        PENDANT_OF_REFLECTION = 142 => "PendantOfReflection",
        IRONFIST_OF_THE_OGRE = 143 => "IronfistOfTheOgre",
        CANNON = 146 => "Cannon",
        TRIDENT_OF_DOMINION = 147 => "TridentOfDominion",
        SHIELD_OF_NAVAL_GLORY = 148 => "ShieldOfNavalGlory",
        ROYAL_ARMOR_OF_NIX = 149 => "RoyalArmorOfNix",
        CROWN_OF_THE_FIVE_SEAS = 150 => "CrownOfTheFiveSeas",
        WAYFARERS_BOOTS = 151 => "WayfarersBoots",
        RUNES_OF_IMMINENCY = 152 => "RunesOfImminency",
        DEMONS_HORSESHOE = 153 => "DemonsHorseshoe",
        SHAMANS_PUPPET = 154 => "ShamansPuppet",
        HIDEOUS_MASK = 155 => "HideousMask",
        RING_OF_SUPPRESSION = 156 => "RingOfSuppression",
        PENDANT_OF_DOWNFALL = 157 => "PendantOfDownfall",
        RING_OF_OBLIVION = 158 => "RingOfOblivion",
        CAPE_OF_SILENCE = 159 => "CapeOfSilence",
        /// Combination artifact
        GOLDEN_GOOSE = 160 => "GoldenGoose",
        HORN_OF_THE_ABYSS = 161 => "HornOfTheAbyss",
        CHARM_OF_ECLIPSE = 162 => "CharmOfEclipse",
        SEAL_OF_SUNSET = 163 => "SealOfSunset",
        PLATE_OF_DYING_LIGHT = 164 => "PlateOfDyingLight",
        SLEEPKEEPER = 165 => "Sleepkeeper",
        /// As in the save files
        NONE = 0xFFFF_FFFF => "NONE",
    }
}

id_type! {
    /// Where on a hero an artifact resides.
    ArtifactSlot(u8) {
        HELM = 0 => "Helm",
        CLOAK = 1 => "Cloak",
        NECK = 2 => "Neck",
        WEAPON = 3 => "Weapon",
        SHIELD = 4 => "Shield",
        ARMOR = 5 => "Armor",
        /// Left on the Hero screen (right hand).
        RING_LEFT = 6 => "RingLeft",
        /// Right on the Hero screem (left hand).
        RING_RIGHT = 7 => "RingRight",
        BOOTS = 8 => "Boots",
        MISC01 = 9 => "Misc01",
        MISC02 = 10 => "Misc02",
        MISC03 = 11 => "Misc03",
        MISC04 = 12 => "Misc04",
        BALLISTA = 13 => "Ballista",
        AMMO_CART = 14 => "AmmoCart",
        FIRST_AID_TENT = 15 => "FirstAidTent",
        CATAPULT = 16 => "Catapult",
        SPELL_BOOK = 17 => "SpellBook",
        MISC05 = 18 => "Misc05",
        INVENTORY01 = 19 => "Inventory01",
        INVENTORY02 = 20 => "Inventory02",
        INVENTORY03 = 21 => "Inventory03",
        INVENTORY04 = 22 => "Inventory04",
        INVENTORY05 = 23 => "Inventory05",
        INVENTORY06 = 24 => "Inventory06",
        INVENTORY07 = 25 => "Inventory07",
        INVENTORY08 = 26 => "Inventory08",
        INVENTORY09 = 27 => "Inventory09",
        INVENTORY10 = 28 => "Inventory10",
        INVENTORY11 = 29 => "Inventory11",
        INVENTORY12 = 30 => "Inventory12",
        INVENTORY13 = 31 => "Inventory13",
        INVENTORY14 = 32 => "Inventory14",
        INVENTORY15 = 33 => "Inventory15",
        INVENTORY16 = 34 => "Inventory16",
        INVENTORY17 = 35 => "Inventory17",
        INVENTORY18 = 36 => "Inventory18",
        INVENTORY19 = 37 => "Inventory19",
        INVENTORY20 = 38 => "Inventory20",
        INVENTORY21 = 39 => "Inventory21",
        INVENTORY22 = 40 => "Inventory22",
        INVENTORY23 = 41 => "Inventory23",
        INVENTORY24 = 42 => "Inventory24",
        INVENTORY25 = 43 => "Inventory25",
        INVENTORY26 = 44 => "Inventory26",
        INVENTORY27 = 45 => "Inventory27",
        INVENTORY28 = 46 => "Inventory28",
        INVENTORY29 = 47 => "Inventory29",
        INVENTORY30 = 48 => "Inventory30",
        INVENTORY31 = 49 => "Inventory31",
        INVENTORY32 = 50 => "Inventory32",
        INVENTORY33 = 51 => "Inventory33",
        INVENTORY34 = 52 => "Inventory34",
        INVENTORY35 = 53 => "Inventory35",
        INVENTORY36 = 54 => "Inventory36",
        INVENTORY37 = 55 => "Inventory37",
        INVENTORY38 = 56 => "Inventory38",
        INVENTORY39 = 57 => "Inventory39",
        INVENTORY40 = 58 => "Inventory40",
        INVENTORY41 = 59 => "Inventory41",
        INVENTORY42 = 60 => "Inventory42",
        INVENTORY43 = 61 => "Inventory43",
        INVENTORY44 = 62 => "Inventory44",
        INVENTORY45 = 63 => "Inventory45",
        INVENTORY46 = 64 => "Inventory46",
        INVENTORY47 = 65 => "Inventory47",
        INVENTORY48 = 66 => "Inventory48",
        INVENTORY49 = 67 => "Inventory49",
        INVENTORY50 = 68 => "Inventory50",
        INVENTORY51 = 69 => "Inventory51",
        INVENTORY52 = 70 => "Inventory52",
        INVENTORY53 = 71 => "Inventory53",
        INVENTORY54 = 72 => "Inventory54",
        INVENTORY55 = 73 => "Inventory55",
        INVENTORY56 = 74 => "Inventory56",
        INVENTORY57 = 75 => "Inventory57",
        INVENTORY58 = 76 => "Inventory58",
        INVENTORY59 = 77 => "Inventory59",
        INVENTORY60 = 78 => "Inventory60",
        INVENTORY61 = 79 => "Inventory61",
        INVENTORY62 = 80 => "Inventory62",
        INVENTORY63 = 81 => "Inventory63",
        INVENTORY64 = 82 => "Inventory64",
    }
}

/// Number of artifact slots per hero, worn and backpack.
pub const ARTIFACT_SLOT_COUNT: usize = 83;

/// Artifact class.
#[derive(Copy, Clone, Debug, PartialEq, Eq, Hash)]
pub enum ArtifactClass {
    Other,
    Treasure,
    Minor,
    Major,
    Relic,
    Combination,
}

/// The type of slot an artifact goes in.
#[derive(Copy, Clone, Debug, PartialEq, Eq, Hash)]
pub enum ArtifactSlotType {
    Helm,
    Cloak,
    Neck,
    Weapon,
    Shield,
    Armor,
    Ring,
    Boots,
    Misc,
    Combination,
    Ballista,
    AmmoCart,
    FirstAidTent,
    Catapult,
    SpellBook,
    Backpack,
}

/// Static details of an artifact.
#[derive(Copy, Clone, Debug, PartialEq, Eq)]
pub struct ArtifactDetails {
    pub class: ArtifactClass,
    pub slot_type: ArtifactSlotType,
    pub cost: u32,
}

impl ArtifactDetails {
    #[must_use]
    pub fn is_treasure(&self) -> bool {
        self.class == ArtifactClass::Treasure
    }
    #[must_use]
    pub fn is_minor(&self) -> bool {
        self.class == ArtifactClass::Minor
    }
    #[must_use]
    pub fn is_major(&self) -> bool {
        self.class == ArtifactClass::Major
    }
    #[must_use]
    pub fn is_relic(&self) -> bool {
        self.class == ArtifactClass::Relic
    }
    #[must_use]
    pub fn is_combo(&self) -> bool {
        self.class == ArtifactClass::Combination
    }
}

impl Artifact {
    /// Class, slot type and cost, from <https://heroes.thelazy.net/index.php/List_of_artifacts>.
    #[must_use]
    #[expect(
        clippy::match_same_arms,
        clippy::too_many_lines,
        reason = "a data table: one row per artifact, kept in source order rather than merged by value"
    )]
    pub fn details(self) -> Option<ArtifactDetails> {
        use ArtifactClass as C;
        use ArtifactSlotType as S;
        let (class, slot_type, cost) = match self {
            Artifact::CAPE_OF_CONJURING => (C::Treasure, S::Cloak, 1500),
            Artifact::DRAGON_WING_TABARD => (C::Minor, S::Cloak, 4000),
            Artifact::VAMPIRES_COWL => (C::Minor, S::Cloak, 4000),
            Artifact::SURCOAT_OF_COUNTERPOISE => (C::Major, S::Cloak, 4000),
            Artifact::AMBASSADORS_SASH => (C::Major, S::Cloak, 5000),
            Artifact::EVERFLOWING_CRYSTAL_CLOAK => (C::Major, S::Cloak, 5000),
            Artifact::RECANTERS_CLOAK => (C::Major, S::Cloak, 8000),
            Artifact::CAPE_OF_VELOCITY => (C::Major, S::Cloak, 10000),
            Artifact::ANGEL_WINGS => (C::Relic, S::Cloak, 20000),
            Artifact::CAPE_OF_SILENCE => (C::Major, S::Cloak, 7500),
            Artifact::DRAGONBONE_GREAVES => (C::Treasure, S::Boots, 2000),
            Artifact::BOOTS_OF_SPEED => (C::Minor, S::Boots, 6000),
            Artifact::DEAD_MANS_BOOTS => (C::Major, S::Boots, 6000),
            Artifact::BOOTS_OF_POLARITY => (C::Relic, S::Boots, 6000),
            Artifact::SANDALS_OF_THE_SAINT => (C::Relic, S::Boots, 8000),
            Artifact::BOOTS_OF_LEVITATION => (C::Relic, S::Boots, 10000),
            Artifact::WAYFARERS_BOOTS => (C::Major, S::Boots, 5000),
            Artifact::HELM_OF_THE_ALABASTER_UNICORN => (C::Treasure, S::Helm, 1000),
            Artifact::SKULL_HELMET => (C::Treasure, S::Helm, 3000),
            Artifact::HELM_OF_CHAOS => (C::Minor, S::Helm, 4000),
            Artifact::CROWN_OF_THE_SUPREME_MAGI => (C::Minor, S::Helm, 5000),
            Artifact::HELLSTORM_HELMET => (C::Major, S::Helm, 6000),
            Artifact::CROWN_OF_DRAGON_TOOTH => (C::Relic, S::Helm, 8000),
            Artifact::THUNDER_HELMET => (C::Relic, S::Helm, 10000),
            Artifact::SEA_CAPTAINS_HAT => (C::Relic, S::Helm, 15000),
            Artifact::HELM_OF_HEAVENLY_ENLIGHTENMENT => (C::Relic, S::Helm, 24000),
            Artifact::SPELLBINDERS_HAT => (C::Relic, S::Helm, 30000),
            Artifact::CROWN_OF_THE_FIVE_SEAS => (C::Major, S::Helm, 7000),
            Artifact::SHIELD_OF_THE_DWARVEN_LORDS => (C::Treasure, S::Shield, 2000),
            Artifact::SHIELD_OF_THE_YAWNING_DEAD => (C::Minor, S::Shield, 3000),
            Artifact::BUCKLER_OF_THE_GNOLL_KING => (C::Minor, S::Shield, 4000),
            Artifact::TARG_OF_THE_RAMPAGING_OGRE => (C::Major, S::Shield, 5000),
            Artifact::SHIELD_OF_THE_DAMNED => (C::Major, S::Shield, 6000),
            Artifact::DRAGON_SCALE_SHIELD => (C::Major, S::Shield, 6000),
            Artifact::LIONS_SHIELD_OF_COURAGE => (C::Relic, S::Shield, 16000),
            Artifact::SENTINELS_SHIELD => (C::Relic, S::Shield, 10000),
            Artifact::SHIELD_OF_NAVAL_GLORY => (C::Major, S::Shield, 7000),
            Artifact::CHARM_OF_MANA => (C::Treasure, S::Misc, 500),
            Artifact::TALISMAN_OF_MANA => (C::Treasure, S::Misc, 1000),
            Artifact::MYSTIC_ORB_OF_MANA => (C::Treasure, S::Misc, 1500),
            Artifact::ORB_OF_SILT => (C::Major, S::Misc, 6000),
            Artifact::ORB_OF_THE_FIRMAMENT => (C::Major, S::Misc, 6000),
            Artifact::ORB_OF_DRIVING_RAIN => (C::Major, S::Misc, 6000),
            Artifact::ORB_OF_TEMPESTUOUS_FIRE => (C::Major, S::Misc, 6000),
            Artifact::TOME_OF_EARTH_MAGIC => (C::Relic, S::Misc, 20000),
            Artifact::TOME_OF_AIR_MAGIC => (C::Relic, S::Misc, 20000),
            Artifact::TOME_OF_WATER_MAGIC => (C::Relic, S::Misc, 20000),
            Artifact::TOME_OF_FIRE_MAGIC => (C::Relic, S::Misc, 20000),
            Artifact::SPHERE_OF_PERMANENCE => (C::Major, S::Misc, 7500),
            Artifact::ORB_OF_INHIBITION => (C::Relic, S::Misc, 20000),
            Artifact::ORB_OF_VULNERABILITY => (C::Relic, S::Misc, 25000),
            Artifact::BIRD_OF_PERCEPTION => (C::Treasure, S::Misc, 1000),
            Artifact::STOIC_WATCHMAN => (C::Treasure, S::Misc, 2000),
            Artifact::EMBLEM_OF_COGNIZANCE => (C::Minor, S::Misc, 3000),
            Artifact::CLOVER_OF_FORTUNE => (C::Treasure, S::Misc, 1000),
            Artifact::LADYBIRD_OF_LUCK => (C::Treasure, S::Misc, 1000),
            Artifact::CARDS_OF_PROPHECY => (C::Treasure, S::Misc, 1000),
            Artifact::HOURGLASS_OF_THE_EVIL_HOUR => (C::Treasure, S::Misc, 2000),
            Artifact::GLYPH_OF_GALLANTRY => (C::Treasure, S::Misc, 1000),
            Artifact::CREST_OF_VALOR => (C::Treasure, S::Misc, 1000),
            Artifact::BADGE_OF_COURAGE => (C::Treasure, S::Misc, 1000),
            Artifact::SPIRIT_OF_OPPRESSION => (C::Treasure, S::Misc, 2000),
            Artifact::SPYGLASS => (C::Treasure, S::Misc, 1000),
            Artifact::SPECULUM => (C::Treasure, S::Misc, 1000),
            Artifact::GOLDEN_BOW => (C::Major, S::Misc, 8000),
            Artifact::BOW_OF_ELVEN_CHERRY_WOOD => (C::Treasure, S::Misc, 2000),
            Artifact::BOWSTRING_OF_THE_UNICORNS_MANE => (C::Minor, S::Misc, 4000),
            Artifact::ANGEL_FEATHER_ARROWS => (C::Major, S::Misc, 6000),
            Artifact::VIAL_OF_LIFEBLOOD => (C::Major, S::Misc, 10000),
            Artifact::ENDLESS_PURSE_OF_GOLD => (C::Major, S::Misc, 5000),
            Artifact::ENDLESS_BAG_OF_GOLD => (C::Major, S::Misc, 7500),
            Artifact::ENDLESS_SACK_OF_GOLD => (C::Relic, S::Misc, 10000),
            Artifact::INEXHAUSTIBLE_CART_OF_LUMBER => (C::Minor, S::Misc, 5000),
            Artifact::INEXHAUSTIBLE_CART_OF_ORE => (C::Minor, S::Misc, 5000),
            Artifact::EVERPOURING_VIAL_OF_MERCURY => (C::Major, S::Misc, 5000),
            Artifact::LEGS_OF_LEGION => (C::Treasure, S::Misc, 5000),
            Artifact::LOINS_OF_LEGION => (C::Minor, S::Misc, 5000),
            Artifact::TORSO_OF_LEGION => (C::Minor, S::Misc, 5000),
            Artifact::ARMS_OF_LEGION => (C::Major, S::Misc, 5000),
            Artifact::HEAD_OF_LEGION => (C::Major, S::Misc, 5000),
            Artifact::SHACKLES_OF_WAR => (C::Major, S::Misc, 5000),
            Artifact::VIAL_OF_DRAGON_BLOOD => (C::Relic, S::Misc, 20000),
            Artifact::HIDEOUS_MASK => (C::Minor, S::Misc, 4000),
            Artifact::RUNES_OF_IMMINENCY => (C::Treasure, S::Misc, 2000),
            Artifact::DEMONS_HORSESHOE => (C::Treasure, S::Misc, 2000),
            Artifact::SHAMANS_PUPPET => (C::Minor, S::Misc, 4000),
            Artifact::CHARM_OF_ECLIPSE => (C::Minor, S::Misc, 5000),
            Artifact::HORN_OF_THE_ABYSS => (C::Relic, S::Misc, 50000),
            Artifact::PENDANT_OF_DISPASSION => (C::Treasure, S::Neck, 1000),
            Artifact::PENDANT_OF_FREE_WILL => (C::Treasure, S::Neck, 1000),
            Artifact::PENDANT_OF_LIFE => (C::Treasure, S::Neck, 2500),
            Artifact::PENDANT_OF_DEATH => (C::Treasure, S::Neck, 2500),
            Artifact::PENDANT_OF_TOTAL_RECALL => (C::Treasure, S::Neck, 3000),
            Artifact::PENDANT_OF_HOLINESS => (C::Treasure, S::Neck, 1000),
            Artifact::PENDANT_OF_SECOND_SIGHT => (C::Major, S::Neck, 5000),
            Artifact::PENDANT_OF_NEGATIVITY => (C::Major, S::Neck, 5000),
            Artifact::COLLAR_OF_CONJURING => (C::Treasure, S::Neck, 500),
            Artifact::AMULET_OF_THE_UNDERTAKER => (C::Treasure, S::Neck, 2000),
            Artifact::GARNITURE_OF_INTERFERENCE => (C::Major, S::Neck, 2000),
            Artifact::STATESMANS_MEDAL => (C::Major, S::Neck, 5000),
            Artifact::NECKLACE_OF_SWIFTNESS => (C::Treasure, S::Neck, 5000),
            Artifact::PENDANT_OF_COURAGE => (C::Major, S::Neck, 7000),
            Artifact::NECKLACE_OF_DRAGONTEETH => (C::Major, S::Neck, 6000),
            Artifact::NECKLACE_OF_OCEAN_GUIDANCE => (C::Major, S::Neck, 10000),
            Artifact::CELESTIAL_NECKLACE_OF_BLISS => (C::Relic, S::Neck, 12000),
            Artifact::PENDANT_OF_DOWNFALL => (C::Major, S::Neck, 7000),
            Artifact::CENTAURS_AXE => (C::Treasure, S::Weapon, 2000),
            Artifact::BLACKSHARD_OF_THE_DEAD_KNIGHT => (C::Minor, S::Weapon, 3000),
            Artifact::GREATER_GNOLLS_FLAIL => (C::Minor, S::Weapon, 4000),
            Artifact::OGRES_CLUB_OF_HAVOC => (C::Major, S::Weapon, 5000),
            Artifact::SWORD_OF_HELLFIRE => (C::Major, S::Weapon, 6000),
            Artifact::RED_DRAGON_FLAME_TONGUE => (C::Minor, S::Weapon, 4000),
            Artifact::TITANS_GLADIUS => (C::Relic, S::Weapon, 10000),
            Artifact::SWORD_OF_JUDGEMENT => (C::Relic, S::Weapon, 20000),
            Artifact::ARMAGEDDONS_BLADE => (C::Relic, S::Weapon, 50000),
            Artifact::TRIDENT_OF_DOMINION => (C::Major, S::Weapon, 7000),
            Artifact::RING_OF_CONJURING => (C::Treasure, S::Ring, 1000),
            Artifact::STILL_EYE_OF_THE_DRAGON => (C::Treasure, S::Ring, 2000),
            Artifact::QUIET_EYE_OF_THE_DRAGON => (C::Treasure, S::Ring, 2000),
            Artifact::EQUESTRIANS_GLOVES => (C::Minor, S::Ring, 3000),
            Artifact::DIPLOMATS_RING => (C::Major, S::Ring, 5000),
            Artifact::RING_OF_THE_WAYFARER => (C::Major, S::Ring, 5000),
            Artifact::RING_OF_VITALITY => (C::Treasure, S::Ring, 5000),
            Artifact::RING_OF_LIFE => (C::Minor, S::Ring, 5000),
            Artifact::RING_OF_INFINITE_GEMS => (C::Major, S::Ring, 5000),
            Artifact::EVERSMOKING_RING_OF_SULFUR => (C::Major, S::Ring, 5000),
            Artifact::RING_OF_SUPPRESSION => (C::Treasure, S::Ring, 4000),
            Artifact::RING_OF_OBLIVION => (C::Major, S::Ring, 7500),
            Artifact::SEAL_OF_SUNSET => (C::Minor, S::Ring, 5000),
            Artifact::BREASTPLATE_OF_PETRIFIED_WOOD => (C::Treasure, S::Armor, 1000),
            Artifact::RIB_CAGE => (C::Minor, S::Armor, 3000),
            Artifact::SCALES_OF_THE_GREATER_BASILISK => (C::Minor, S::Armor, 4000),
            Artifact::TUNIC_OF_THE_CYCLOPS_KING => (C::Major, S::Armor, 5000),
            Artifact::BREASTPLATE_OF_BRIMSTONE => (C::Major, S::Armor, 6000),
            Artifact::ARMOR_OF_WONDER => (C::Minor, S::Armor, 4000),
            Artifact::DRAGON_SCALE_ARMOR => (C::Relic, S::Armor, 8000),
            Artifact::TITANS_CUIRASS => (C::Relic, S::Armor, 10000),
            Artifact::ROYAL_ARMOR_OF_NIX => (C::Major, S::Armor, 7000),
            Artifact::PLATE_OF_DYING_LIGHT => (C::Relic, S::Armor, 10000),
            Artifact::SLEEPKEEPER => (C::Relic, S::Misc, 50000),
            Artifact::CLOAK_OF_THE_UNDEAD_KING => (C::Combination, S::Combination, 12000),
            Artifact::DIPLOMATS_CLOAK => (C::Combination, S::Combination, 15000),
            Artifact::ADMIRALS_HAT => (C::Combination, S::Combination, 25000),
            Artifact::WIZARDS_WELL => (C::Combination, S::Combination, 3000),
            Artifact::BOW_OF_THE_SHARPSHOOTER => (C::Combination, S::Combination, 12000),
            Artifact::ELIXIR_OF_LIFE => (C::Combination, S::Combination, 20000),
            Artifact::CORNUCOPIA => (C::Combination, S::Combination, 20000),
            Artifact::STATUE_OF_LEGION => (C::Combination, S::Combination, 25000),
            Artifact::GOLDEN_GOOSE => (C::Combination, S::Combination, 22500),
            Artifact::PENDANT_OF_REFLECTION => (C::Combination, S::Combination, 12000),
            Artifact::TITANS_THUNDER => (C::Combination, S::Combination, 40000),
            Artifact::ANGELIC_ALLIANCE => (C::Combination, S::Combination, 84000),
            Artifact::IRONFIST_OF_THE_OGRE => (C::Combination, S::Combination, 20000),
            Artifact::RING_OF_THE_MAGI => (C::Combination, S::Combination, 3000),
            Artifact::ARMOR_OF_THE_DAMNED => (C::Combination, S::Combination, 12000),
            Artifact::POWER_OF_THE_DRAGON_FATHER => (C::Combination, S::Combination, 42000),
            Artifact::SPELL_SCROLL => (C::Other, S::Misc, 2500),
            Artifact::CATAPULT => (C::Other, S::Catapult, 0),
            Artifact::BALLISTA => (C::Other, S::Ballista, 0),
            Artifact::CANNON => (C::Other, S::Ballista, 0),
            Artifact::FIRST_AID_TENT => (C::Other, S::FirstAidTent, 0),
            Artifact::AMMO_CART => (C::Other, S::AmmoCart, 0),
            Artifact::SPELL_BOOK => (C::Other, S::SpellBook, 0),
            _ => return None,
        };
        Some(ArtifactDetails { class, slot_type, cost })
    }

    /// The name shown in the game, from the Class section of
    /// <https://heroes.thelazy.net/index.php/Artifact>, or `None` for `NONE` and unknown IDs.
    #[must_use]
    #[expect(clippy::too_many_lines, reason = "a data table: one row per artifact")]
    pub fn display_name(self) -> Option<&'static str> {
        let name = match self {
            Artifact::SPELL_BOOK => "Spell book",
            Artifact::SPELL_SCROLL => "Spell scroll",
            Artifact::GRAIL => "Grail",
            Artifact::CATAPULT => "Catapult",
            Artifact::BALLISTA => "Ballista",
            Artifact::AMMO_CART => "Ammo cart",
            Artifact::FIRST_AID_TENT => "First aid tent",
            Artifact::CENTAURS_AXE => "Centaur's Axe",
            Artifact::BLACKSHARD_OF_THE_DEAD_KNIGHT => "Blackshard of the Dead Knight",
            Artifact::GREATER_GNOLLS_FLAIL => "Greater Gnoll's Flail",
            Artifact::OGRES_CLUB_OF_HAVOC => "Ogre's Club of Havoc",
            Artifact::SWORD_OF_HELLFIRE => "Sword of Hellfire",
            Artifact::TITANS_GLADIUS => "Titan's Gladius",
            Artifact::SHIELD_OF_THE_DWARVEN_LORDS => "Shield of the Dwarven Lords",
            Artifact::SHIELD_OF_THE_YAWNING_DEAD => "Shield of the Yawning Dead",
            Artifact::BUCKLER_OF_THE_GNOLL_KING => "Buckler of the Gnoll King",
            Artifact::TARG_OF_THE_RAMPAGING_OGRE => "Targ of the Rampaging Ogre",
            Artifact::SHIELD_OF_THE_DAMNED => "Shield of the Damned",
            Artifact::SENTINELS_SHIELD => "Sentinel's Shield",
            Artifact::HELM_OF_THE_ALABASTER_UNICORN => "Helm of the Alabaster Unicorn",
            Artifact::SKULL_HELMET => "Skull Helmet",
            Artifact::HELM_OF_CHAOS => "Helm of Chaos",
            Artifact::CROWN_OF_THE_SUPREME_MAGI => "Crown of the Supreme Magi",
            Artifact::HELLSTORM_HELMET => "Hellstorm Helmet",
            Artifact::THUNDER_HELMET => "Thunder Helmet",
            Artifact::BREASTPLATE_OF_PETRIFIED_WOOD => "Breastplate of Petrified Wood",
            Artifact::RIB_CAGE => "Rib Cage",
            Artifact::SCALES_OF_THE_GREATER_BASILISK => "Scales of the Greater Basilisk",
            Artifact::TUNIC_OF_THE_CYCLOPS_KING => "Tunic of the Cyclops King",
            Artifact::BREASTPLATE_OF_BRIMSTONE => "Breastplate of Brimstone",
            Artifact::TITANS_CUIRASS => "Titan's Cuirass",
            Artifact::ARMOR_OF_WONDER => "Armor of Wonder",
            Artifact::SANDALS_OF_THE_SAINT => "Sandals of the Saint",
            Artifact::CELESTIAL_NECKLACE_OF_BLISS => "Celestial Necklace of Bliss",
            Artifact::LIONS_SHIELD_OF_COURAGE => "Lion's Shield of Courage",
            Artifact::SWORD_OF_JUDGEMENT => "Sword of Judgement",
            Artifact::HELM_OF_HEAVENLY_ENLIGHTENMENT => "Helm of Heavenly Enlightenment",
            Artifact::QUIET_EYE_OF_THE_DRAGON => "Quiet Eye of the Dragon",
            Artifact::RED_DRAGON_FLAME_TONGUE => "Red Dragon Flame Tongue",
            Artifact::DRAGON_SCALE_SHIELD => "Dragon Scale Shield",
            Artifact::DRAGON_SCALE_ARMOR => "Dragon Scale Armor",
            Artifact::DRAGONBONE_GREAVES => "Dragonbone Greaves",
            Artifact::DRAGON_WING_TABARD => "Dragon Wing Tabard",
            Artifact::NECKLACE_OF_DRAGONTEETH => "Necklace of Dragonteeth",
            Artifact::CROWN_OF_DRAGON_TOOTH => "Crown of Dragontooth",
            Artifact::STILL_EYE_OF_THE_DRAGON => "Still Eye of the Dragon",
            Artifact::CLOVER_OF_FORTUNE => "Clover of Fortune",
            Artifact::CARDS_OF_PROPHECY => "Cards of Prophecy",
            Artifact::LADYBIRD_OF_LUCK => "Ladybird of Luck",
            Artifact::BADGE_OF_COURAGE => "Badge of Courage",
            Artifact::CREST_OF_VALOR => "Crest of Valor",
            Artifact::GLYPH_OF_GALLANTRY => "Glyph of Gallantry",
            Artifact::SPECULUM => "Speculum",
            Artifact::SPYGLASS => "Spyglass",
            Artifact::AMULET_OF_THE_UNDERTAKER => "Amulet of the Undertaker",
            Artifact::VAMPIRES_COWL => "Vampire's Cowl",
            Artifact::DEAD_MANS_BOOTS => "Dead Man's Boots",
            Artifact::GARNITURE_OF_INTERFERENCE => "Garniture of Interference",
            Artifact::SURCOAT_OF_COUNTERPOISE => "Surcoat of Counterpoise",
            Artifact::BOOTS_OF_POLARITY => "Boots of Polarity",
            Artifact::BOW_OF_ELVEN_CHERRY_WOOD => "Bow of Elven Cherrywood",
            Artifact::BOWSTRING_OF_THE_UNICORNS_MANE => "Bowstring of the Unicorn's Mane",
            Artifact::ANGEL_FEATHER_ARROWS => "Angel Feather Arrows",
            Artifact::BIRD_OF_PERCEPTION => "Bird of Perception",
            Artifact::STOIC_WATCHMAN => "Stoic Watchman",
            Artifact::EMBLEM_OF_COGNIZANCE => "Emblem of Cognizance",
            Artifact::STATESMANS_MEDAL => "Statesman's Medal",
            Artifact::DIPLOMATS_RING => "Diplomat's Ring",
            Artifact::AMBASSADORS_SASH => "Ambassador's Sash",
            Artifact::RING_OF_THE_WAYFARER => "Ring of the Wayfarer",
            Artifact::EQUESTRIANS_GLOVES => "Equestrian's Gloves",
            Artifact::NECKLACE_OF_OCEAN_GUIDANCE => "Necklace of Ocean Guidance",
            Artifact::ANGEL_WINGS => "Angel Wings",
            Artifact::CHARM_OF_MANA => "Charm of Mana",
            Artifact::TALISMAN_OF_MANA => "Talisman of Mana",
            Artifact::MYSTIC_ORB_OF_MANA => "Mystic Orb of Mana",
            Artifact::COLLAR_OF_CONJURING => "Collar of Conjuring",
            Artifact::RING_OF_CONJURING => "Ring of Conjuring",
            Artifact::CAPE_OF_CONJURING => "Cape of Conjuring",
            Artifact::ORB_OF_THE_FIRMAMENT => "Orb of the Firmament",
            Artifact::ORB_OF_SILT => "Orb of Silt",
            Artifact::ORB_OF_TEMPESTUOUS_FIRE => "Orb of Tempestuous Fire",
            Artifact::ORB_OF_DRIVING_RAIN => "Orb of Driving Rain",
            Artifact::RECANTERS_CLOAK => "Recanter's Cloak",
            Artifact::SPIRIT_OF_OPPRESSION => "Spirit of Oppression",
            Artifact::HOURGLASS_OF_THE_EVIL_HOUR => "Hourglass of the Evil Hour",
            Artifact::TOME_OF_FIRE_MAGIC => "Tome of Fire Magic",
            Artifact::TOME_OF_AIR_MAGIC => "Tome of Air Magic",
            Artifact::TOME_OF_WATER_MAGIC => "Tome of Water Magic",
            Artifact::TOME_OF_EARTH_MAGIC => "Tome of Earth Magic",
            Artifact::BOOTS_OF_LEVITATION => "Boots of Levitation",
            Artifact::GOLDEN_BOW => "Golden Bow",
            Artifact::SPHERE_OF_PERMANENCE => "Sphere of Permanence",
            Artifact::ORB_OF_VULNERABILITY => "Orb of Vulnerability",
            Artifact::RING_OF_VITALITY => "Ring of Vitality",
            Artifact::RING_OF_LIFE => "Ring of Life",
            Artifact::VIAL_OF_LIFEBLOOD => "Vial of Lifeblood",
            Artifact::NECKLACE_OF_SWIFTNESS => "Necklace of Swiftness",
            Artifact::BOOTS_OF_SPEED => "Boots of Speed",
            Artifact::CAPE_OF_VELOCITY => "Cape of Velocity",
            Artifact::PENDANT_OF_DISPASSION => "Pendant of Dispassion",
            Artifact::PENDANT_OF_SECOND_SIGHT => "Pendant of Second Sight",
            Artifact::PENDANT_OF_HOLINESS => "Pendant of Holiness",
            Artifact::PENDANT_OF_LIFE => "Pendant of Life",
            Artifact::PENDANT_OF_DEATH => "Pendant of Death",
            Artifact::PENDANT_OF_FREE_WILL => "Pendant of Free Will",
            Artifact::PENDANT_OF_NEGATIVITY => "Pendant of Negativity",
            Artifact::PENDANT_OF_TOTAL_RECALL => "Pendant of Total Recall",
            Artifact::PENDANT_OF_COURAGE => "Pendant of Courage",
            Artifact::EVERFLOWING_CRYSTAL_CLOAK => "Everflowing Crystal Cloak",
            Artifact::RING_OF_INFINITE_GEMS => "Ring of Infinite Gems",
            Artifact::EVERPOURING_VIAL_OF_MERCURY => "Everpouring Vial of Mercury",
            Artifact::INEXHAUSTIBLE_CART_OF_ORE => "Inexhaustible Cart of Ore",
            Artifact::EVERSMOKING_RING_OF_SULFUR => "Eversmoking Ring of Sulfur",
            Artifact::INEXHAUSTIBLE_CART_OF_LUMBER => "Inexhaustible Cart of Lumber",
            Artifact::ENDLESS_SACK_OF_GOLD => "Endless Sack of Gold",
            Artifact::ENDLESS_BAG_OF_GOLD => "Endless Bag of Gold",
            Artifact::ENDLESS_PURSE_OF_GOLD => "Endless Purse of Gold",
            Artifact::LEGS_OF_LEGION => "Legs of Legion",
            Artifact::LOINS_OF_LEGION => "Loins of Legion",
            Artifact::TORSO_OF_LEGION => "Torso of Legion",
            Artifact::ARMS_OF_LEGION => "Arms of Legion",
            Artifact::HEAD_OF_LEGION => "Head of Legion",
            Artifact::SEA_CAPTAINS_HAT => "Sea Captain's Hat",
            Artifact::SPELLBINDERS_HAT => "Spellbinder's Hat",
            Artifact::SHACKLES_OF_WAR => "Shackles of War",
            Artifact::ORB_OF_INHIBITION => "Orb of Inhibition",
            Artifact::VIAL_OF_DRAGON_BLOOD => "Vial of Dragon Blood",
            Artifact::ARMAGEDDONS_BLADE => "Armageddon's Blade",
            Artifact::ANGELIC_ALLIANCE => "Angelic Alliance",
            Artifact::CLOAK_OF_THE_UNDEAD_KING => "Cloak of the Undead King",
            Artifact::ELIXIR_OF_LIFE => "Elixir of Life",
            Artifact::ARMOR_OF_THE_DAMNED => "Armor of the Damned",
            Artifact::STATUE_OF_LEGION => "Statue of Legion",
            Artifact::POWER_OF_THE_DRAGON_FATHER => "Power of the Dragon Father",
            Artifact::TITANS_THUNDER => "Titan's Thunder",
            Artifact::ADMIRALS_HAT => "Admiral's Hat",
            Artifact::BOW_OF_THE_SHARPSHOOTER => "Bow of the Sharpshooter",
            Artifact::WIZARDS_WELL => "Wizard's Well",
            Artifact::RING_OF_THE_MAGI => "Ring of the Magi",
            Artifact::CORNUCOPIA => "Cornucopia",
            Artifact::DIPLOMATS_CLOAK => "Diplomat's Cloak",
            Artifact::PENDANT_OF_REFLECTION => "Pendant of Reflection",
            Artifact::IRONFIST_OF_THE_OGRE => "Ironfist of the Ogre",
            Artifact::CANNON => "Cannon",
            Artifact::TRIDENT_OF_DOMINION => "Trident of Dominion",
            Artifact::SHIELD_OF_NAVAL_GLORY => "Shield of Naval Glory",
            Artifact::ROYAL_ARMOR_OF_NIX => "Royal Armor of Nix",
            Artifact::CROWN_OF_THE_FIVE_SEAS => "Crown of the Five Seas",
            Artifact::WAYFARERS_BOOTS => "Wayfarer's Boots",
            Artifact::RUNES_OF_IMMINENCY => "Runes of Imminency",
            Artifact::DEMONS_HORSESHOE => "Demon's Horseshoe",
            Artifact::SHAMANS_PUPPET => "Shaman's Puppet",
            Artifact::HIDEOUS_MASK => "Hideous Mask",
            Artifact::RING_OF_SUPPRESSION => "Ring of Suppression",
            Artifact::PENDANT_OF_DOWNFALL => "Pendant of Downfall",
            Artifact::RING_OF_OBLIVION => "Ring of Oblivion",
            Artifact::CAPE_OF_SILENCE => "Cape of Silence",
            Artifact::GOLDEN_GOOSE => "Golden Goose",
            Artifact::HORN_OF_THE_ABYSS => "Horn of the Abyss",
            Artifact::CHARM_OF_ECLIPSE => "Charm of Eclipse",
            Artifact::SEAL_OF_SUNSET => "Seal of Sunset",
            Artifact::PLATE_OF_DYING_LIGHT => "Plate of Dying Light",
            Artifact::SLEEPKEEPER => "Sleepkeeper",
            _ => return None,
        };
        Some(name)
    }
}

/// The classes the artifact charts show, in the order they are listed. Spell scrolls have no
/// class in the game, so they get one of their own here.
#[derive(Copy, Clone, Debug, PartialEq, Eq, Hash)]
pub enum ArtifactGroup {
    Treasure,
    Minor,
    Major,
    Relic,
    Combination,
    Scrolls,
}

impl ArtifactGroup {
    /// Every group, in class order.
    pub const ALL: [ArtifactGroup; 6] = [
        ArtifactGroup::Treasure,
        ArtifactGroup::Minor,
        ArtifactGroup::Major,
        ArtifactGroup::Relic,
        ArtifactGroup::Combination,
        ArtifactGroup::Scrolls,
    ];
}

/// One artifact slot in a hero record.
#[derive(Copy, Clone, Debug, PartialEq, Eq, Hash)]
pub struct ArtifactEntry {
    pub artifact: Artifact,
    /// Spell ID if the artifact is a spell scroll, otherwise `u32::MAX`.
    pub scroll_spell_id: u32,
}

impl Default for ArtifactEntry {
    fn default() -> Self {
        ArtifactEntry {
            artifact: Artifact::NONE,
            scroll_spell_id: u32::MAX,
        }
    }
}

impl ArtifactEntry {
    #[must_use]
    pub fn is_empty(&self) -> bool {
        self.artifact == Artifact::NONE
    }

    /// The spell on a spell scroll, or `None` for anything else.
    fn scroll_spell(self) -> Option<Spell> {
        if self.artifact != Artifact::SPELL_SCROLL {
            return None;
        }
        u8::try_from(self.scroll_spell_id).ok().map(Spell)
    }

    /// The group and value the artifact charts count this artifact under: a scroll by its
    /// spell's level, anything else by its cost. `None` for what the charts leave out: war
    /// machines, the spell book, the Grail, unknown artifacts and scrolls with unknown spells.
    /// The slots a combination artifact blocks read as empty, so it counts once.
    #[must_use]
    pub fn chart_value(&self) -> Option<(ArtifactGroup, u32)> {
        if self.artifact == Artifact::SPELL_SCROLL {
            let spell = self.scroll_spell()?;
            return spell.scroll_value().map(|value| (ArtifactGroup::Scrolls, value));
        }
        let details = self.artifact.details()?;
        let group = match details.class {
            ArtifactClass::Treasure => ArtifactGroup::Treasure,
            ArtifactClass::Minor => ArtifactGroup::Minor,
            ArtifactClass::Major => ArtifactGroup::Major,
            ArtifactClass::Relic => ArtifactGroup::Relic,
            ArtifactClass::Combination => ArtifactGroup::Combination,
            ArtifactClass::Other => return None,
        };
        Some((group, details.cost))
    }

    /// The name the charts show: the artifact's, or "Spell scroll (Armageddon)" for a scroll.
    #[must_use]
    pub fn chart_name(&self) -> Option<String> {
        if self.artifact == Artifact::SPELL_SCROLL {
            let spell = self.scroll_spell()?.display_name()?;
            return Some(format!("Spell scroll ({spell})"));
        }
        self.artifact.display_name().map(String::from)
    }

    /// The picture the charts show, under the site's assets, for anything the charts count.
    #[must_use]
    pub fn chart_icon(&self) -> Option<String> {
        self.chart_value()?;
        if self.artifact == Artifact::SPELL_SCROLL {
            return Some("artifacts/SpellScroll.webp".to_owned());
        }
        self.artifact.name().map(|name| format!("artifacts/{name}.gif"))
    }
}
