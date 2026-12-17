// The Sleepkeeper, a HotA relic. In `artifacts-sleepkeeper`, it lies on the map in 111, and
// Red's Tyris wears it in the first misc slot in 112.

mod common;

use common::{data_dir, find_hero, open};
use h3save::{Artifact, ArtifactClass, ArtifactSlotType};

#[test]
fn tyris_wears_the_sleepkeeper_once_picked_up() {
    let before = open(&data_dir("artifacts-sleepkeeper/[hotseat] 111.GM2"));
    let after = open(&data_dir("artifacts-sleepkeeper/[hotseat] 112.GM2"));
    assert_eq!(find_hero(&before, "Tyris").misc01(), Artifact::NONE);
    assert_eq!(find_hero(&after, "Tyris").misc01(), Artifact::SLEEPKEEPER);
}

#[test]
fn the_sleepkeeper_is_a_misc_relic_costing_50000() {
    let details = Artifact::SLEEPKEEPER.details().unwrap();
    assert_eq!(details.class, ArtifactClass::Relic);
    assert_eq!(details.slot_type, ArtifactSlotType::Misc);
    assert_eq!(details.cost, 50000);
}

#[test]
fn the_sleepkeeper_has_a_name() {
    assert_eq!(Artifact::SLEEPKEEPER.name(), Some("Sleepkeeper"));
}
