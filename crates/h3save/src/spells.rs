// Generated from the homm3tools C++ sources. Edit by hand from here on.

use crate::id_type;

id_type! {
    /// A spell ID.
    Spell(u8) {
        SUMMON_BOAT = 0 => "SummonBoat",
        SCUTTLE_BOAT = 1 => "ScuttleBoat",
        VISIONS = 2 => "Visions",
        VIEW_EARTH = 3 => "ViewEarth",
        DISGUISE = 4 => "Disguise",
        VIEW_AIR = 5 => "ViewAir",
        FLY = 6 => "Fly",
        WATER_WALK = 7 => "WaterWalk",
        DIMENSION_DOOR = 8 => "DimensionDoor",
        TOWN_PORTAL = 9 => "TownPortal",
        QUICKSAND = 10 => "Quicksand",
        LAND_MINE = 11 => "LandMine",
        FORCE_FIELD = 12 => "ForceField",
        FIRE_WALL = 13 => "FireWall",
        EARTHQUAKE = 14 => "Earthquake",
        MAGIC_ARROW = 15 => "MagicArrow",
        ICE_BOLT = 16 => "IceBolt",
        LIGHTNING_BOLT = 17 => "LightningBolt",
        IMPLOSION = 18 => "Implosion",
        CHAIN_LIGHTNING = 19 => "ChainLightning",
        FROST_RING = 20 => "FrostRing",
        FIREBALL = 21 => "Fireball",
        INFERNO = 22 => "Inferno",
        METEOR_SHOWER = 23 => "MeteorShower",
        DEATH_RIPPLE = 24 => "DeathRipple",
        DESTROY_UNDEAD = 25 => "DestroyUndead",
        ARMAGEDDON = 26 => "Armageddon",
        SHIELD = 27 => "Shield",
        AIR_SHIELD = 28 => "AirShield",
        FIRE_SHIELD = 29 => "FireShield",
        PROTECTION_FROM_AIR = 30 => "ProtectionFromAir",
        PROTECTION_FROM_FIRE = 31 => "ProtectionFromFire",
        PROTECTION_FROM_WATER = 32 => "ProtectionFromWater",
        PROTECTION_FROM_EARTH = 33 => "ProtectionFromEarth",
        ANTI_MAGIC = 34 => "AntiMagic",
        DISPEL = 35 => "Dispel",
        MAGIC_MIRROR = 36 => "MagicMirror",
        CURE = 37 => "Cure",
        RESURRECTION = 38 => "Resurrection",
        ANIMATE_DEAD = 39 => "AnimateDead",
        SACRIFICE = 40 => "Sacrifice",
        BLESS = 41 => "Bless",
        CURSE = 42 => "Curse",
        BLOODLUST = 43 => "Bloodlust",
        PRECISION = 44 => "Precision",
        WEAKNESS = 45 => "Weakness",
        STONE_SKIN = 46 => "StoneSkin",
        DISRUPTING_RAY = 47 => "DisruptingRay",
        PRAYER = 48 => "Prayer",
        MIRTH = 49 => "Mirth",
        SORROW = 50 => "Sorrow",
        FORTUNE = 51 => "Fortune",
        MISFORTUNE = 52 => "Misfortune",
        HASTE = 53 => "Haste",
        SLOW = 54 => "Slow",
        SLAYER = 55 => "Slayer",
        FRENZY = 56 => "Frenzy",
        TITANS_LIGHTNING_BOLT = 57 => "TitansLightningBolt",
        COUNTERSTRIKE = 58 => "Counterstrike",
        BERSERK = 59 => "Berserk",
        HYPNOTIZE = 60 => "Hypnotize",
        FORGETFULNESS = 61 => "Forgetfulness",
        BLIND = 62 => "Blind",
        TELEPORT = 63 => "Teleport",
        REMOVE_OBSTACLE = 64 => "RemoveObstacle",
        CLONE = 65 => "Clone",
        SUMMON_FIRE_ELEMENTAL = 66 => "SummonFireElemental",
        SUMMON_EARTH_ELEMENTAL = 67 => "SummonEarthElemental",
        SUMMON_WATER_ELEMENTAL = 68 => "SummonWaterElemental",
        SUMMON_AIR_ELEMENTAL = 69 => "SummonAirElemental",
    }
}

impl Spell {
    /// Level and name, from <https://heroes.thelazy.net/index.php/List_of_spells>.
    fn level_and_name(self) -> Option<(u8, &'static str)> {
        let row = match self {
            Spell::SUMMON_BOAT => (1, "Summon Boat"),
            Spell::SCUTTLE_BOAT => (2, "Scuttle Boat"),
            Spell::VISIONS => (2, "Visions"),
            Spell::VIEW_EARTH => (1, "View Earth"),
            Spell::DISGUISE => (2, "Disguise"),
            Spell::VIEW_AIR => (1, "View Air"),
            Spell::FLY => (5, "Fly"),
            Spell::WATER_WALK => (4, "Water Walk"),
            Spell::DIMENSION_DOOR => (5, "Dimension Door"),
            Spell::TOWN_PORTAL => (4, "Town Portal"),
            Spell::QUICKSAND => (2, "Quicksand"),
            Spell::LAND_MINE => (3, "Land Mine"),
            Spell::FORCE_FIELD => (3, "Force Field"),
            Spell::FIRE_WALL => (2, "Fire Wall"),
            Spell::EARTHQUAKE => (3, "Earthquake"),
            Spell::MAGIC_ARROW => (1, "Magic Arrow"),
            Spell::ICE_BOLT => (2, "Ice Bolt"),
            Spell::LIGHTNING_BOLT => (2, "Lightning Bolt"),
            Spell::IMPLOSION => (5, "Implosion"),
            Spell::CHAIN_LIGHTNING => (4, "Chain Lightning"),
            Spell::FROST_RING => (3, "Frost Ring"),
            Spell::FIREBALL => (3, "Fireball"),
            Spell::INFERNO => (4, "Inferno"),
            Spell::METEOR_SHOWER => (4, "Meteor Shower"),
            Spell::DEATH_RIPPLE => (2, "Death Ripple"),
            Spell::DESTROY_UNDEAD => (3, "Destroy Undead"),
            Spell::ARMAGEDDON => (4, "Armageddon"),
            Spell::SHIELD => (1, "Shield"),
            Spell::AIR_SHIELD => (3, "Air Shield"),
            Spell::FIRE_SHIELD => (4, "Fire Shield"),
            Spell::PROTECTION_FROM_AIR => (2, "Protection from Air"),
            Spell::PROTECTION_FROM_FIRE => (1, "Protection from Fire"),
            Spell::PROTECTION_FROM_WATER => (1, "Protection from Water"),
            Spell::PROTECTION_FROM_EARTH => (3, "Protection from Earth"),
            Spell::ANTI_MAGIC => (3, "Anti-Magic"),
            Spell::DISPEL => (1, "Dispel"),
            Spell::MAGIC_MIRROR => (5, "Magic Mirror"),
            Spell::CURE => (1, "Cure"),
            Spell::RESURRECTION => (4, "Resurrection"),
            Spell::ANIMATE_DEAD => (3, "Animate Dead"),
            Spell::SACRIFICE => (5, "Sacrifice"),
            Spell::BLESS => (1, "Bless"),
            Spell::CURSE => (1, "Curse"),
            Spell::BLOODLUST => (1, "Bloodlust"),
            Spell::PRECISION => (2, "Precision"),
            Spell::WEAKNESS => (2, "Weakness"),
            Spell::STONE_SKIN => (1, "Stone Skin"),
            Spell::DISRUPTING_RAY => (2, "Disrupting Ray"),
            Spell::PRAYER => (4, "Prayer"),
            Spell::MIRTH => (3, "Mirth"),
            Spell::SORROW => (4, "Sorrow"),
            Spell::FORTUNE => (2, "Fortune"),
            Spell::MISFORTUNE => (3, "Misfortune"),
            Spell::HASTE => (1, "Haste"),
            Spell::SLOW => (1, "Slow"),
            Spell::SLAYER => (4, "Slayer"),
            Spell::FRENZY => (4, "Frenzy"),
            Spell::TITANS_LIGHTNING_BOLT => (5, "Titan's Lightning Bolt"),
            Spell::COUNTERSTRIKE => (4, "Counterstrike"),
            Spell::BERSERK => (4, "Berserk"),
            Spell::HYPNOTIZE => (3, "Hypnotize"),
            Spell::FORGETFULNESS => (3, "Forgetfulness"),
            Spell::BLIND => (2, "Blind"),
            Spell::TELEPORT => (3, "Teleport"),
            Spell::REMOVE_OBSTACLE => (2, "Remove Obstacle"),
            Spell::CLONE => (4, "Clone"),
            Spell::SUMMON_FIRE_ELEMENTAL => (5, "Summon Fire Elemental"),
            Spell::SUMMON_EARTH_ELEMENTAL => (5, "Summon Earth Elemental"),
            Spell::SUMMON_WATER_ELEMENTAL => (5, "Summon Water Elemental"),
            Spell::SUMMON_AIR_ELEMENTAL => (5, "Summon Air Elemental"),
            _ => return None,
        };
        Some(row)
    }

    /// The spell's level, 1 to 5, or `None` for an unknown spell.
    #[must_use]
    pub fn level(self) -> Option<u8> {
        self.level_and_name().map(|(level, _)| level)
    }

    /// The name shown in the game, such as "Anti-Magic", or `None` for an unknown spell.
    #[must_use]
    pub fn display_name(self) -> Option<&'static str> {
        self.level_and_name().map(|(_, name)| name)
    }

    /// The AI value of a scroll with this spell, by the spell's level, with HotA's changes,
    /// from the Class section of <https://heroes.thelazy.net/index.php/Artifact>. Not the
    /// scroll's sale price.
    #[must_use]
    pub fn scroll_value(self) -> Option<u32> {
        if matches!(
            self,
            Spell::TOWN_PORTAL | Spell::WATER_WALK | Spell::FLY | Spell::DIMENSION_DOOR
        ) {
            return Some(20000);
        }
        match self.level()? {
            1 => Some(500),
            2 => Some(2000),
            3 => Some(3000),
            4 => Some(8000),
            5 => Some(10000),
            _ => None,
        }
    }
}

/// Number of spells stored per hero.
pub const SPELL_COUNT: usize = 70;
