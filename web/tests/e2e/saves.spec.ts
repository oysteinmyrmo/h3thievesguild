import { expect, test, type Page } from "@playwright/test";
import { readFileSync, readdirSync } from "node:fs";
import type { Download } from "@playwright/test";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const testData = join(dirname(fileURLToPath(import.meta.url)), "..", "..", "..", "test_data");

/** A test save as a file to choose, under its own name or the one given. */
function save(folder: string, file: string, name = file) {
    return { name, mimeType: "application/octet-stream", buffer: readFileSync(join(testData, folder, file)) };
}

const RESOURCES = [save("resources", "[hotseat] 111.GM8"), save("resources", "[hotseat] 112.GM8"), save("resources", "[hotseat] 113.GM5")];

const ARTIFACTS = ["[hotseat] 111.GM8", "[hotseat] 112.GM8", "[hotseat] 113.GM8", "[hotseat] 114.GM8"].map((f) => save("artifacts", f));

async function choose(page: Page, files: ReturnType<typeof save>[]) {
    await page.getByTestId("file-input").setInputFiles(files);
}

/** The category of each chart of the test saves. */
const CATEGORY: Record<string, string> = {
    gold: "Economy",
    resources: "Economy",
    armyStrength: "Army",
    bestCreature: "Army",
    strongestHeroArmyValue: "Army",
    mainHeroArmyValue: "Army",
    mapExplored: "Map",
    artifactValue: "Artifacts",
    artifactCount: "Artifacts",
    bestArtifact: "Artifacts",
    ...Object.fromEntries(
        ["heroes", "heroesOnMap", "totalHeroLevels", "highestHeroLevel", "totalExperience", "towns"].map((id) => [id, "Kingdom"]),
    ),
};

/** Show a chart by choosing its category, then the chart, as a user would. */
async function showChart(page: Page, id: string) {
    await page.getByTestId("category-select").selectOption(CATEGORY[id]!);
    await page.getByTestId("chart-select").selectOption(id);
    await expect(page.getByTestId(`table-${id}`)).toHaveCount(1);
}

test.beforeEach(async ({ page }) => {
    await page.goto("/");
    await page.evaluate(() => localStorage.clear());
    await page.goto("/#/saves");
});

test("the page has the menu and asks for saves", async ({ page }) => {
    await expect(page).toHaveTitle("Thieves' Guild");
    const menu = page.getByRole("navigation", { name: "Main" });
    await expect(menu.getByRole("link", { name: "Save games" })).toHaveAttribute("aria-current", "page");
    await expect(menu.getByRole("link", { name: "Calculators" })).toHaveAttribute("href", "#/calculators");
    await expect(menu.getByRole("link", { name: "Calculators" })).not.toHaveAttribute("aria-current");
    await expect(menu.getByText("Coming soon")).toHaveCount(0);
    await expect(page.getByTestId("empty")).toBeVisible();
});

test("loading a game shows the map, the players and the first chart, large", async ({ page }) => {
    await choose(page, RESOURCES);
    await expect(page.getByTestId("map-name")).toHaveText("SaveGameTester_Resources");
    await expect(page.getByTestId("day-span")).toHaveText("1-1-1 to 1-1-3 (3 days)");
    await expect(page.getByRole("group", { name: "Players shown in the charts" }).getByRole("button")).toHaveCount(8);
    await expect(page.getByTestId("chip-blue")).toContainText("out on day 3");
    // One chart at a time: the first one, Gold, drawn.
    await expect(page.getByTestId("category-select")).toHaveValue("Economy");
    await expect(page.getByTestId("chart-select")).toHaveValue("gold");
    await expect(page.getByRole("heading", { name: "Gold", level: 2 })).toBeVisible();
    await expect(page.getByTestId("chart-gold").locator("canvas").first()).toBeVisible();
    await expect(page.locator("[data-testid^=table-]")).toHaveCount(1);
    // The values, as the table behind the chart: blue's gold from info.txt, 0 on day 3 when
    // blue is out of the game.
    const gold = page.getByTestId("table-gold");
    await expect(gold.locator("tbody tr").nth(0)).toContainText("3,400");
    await expect(gold.locator("tbody tr").nth(2).locator("td").nth(1)).toHaveText("0");
});

test("the dropdowns choose the category and the chart, and Back returns to the one before", async ({ page }) => {
    await choose(page, RESOURCES);
    const category = page.getByTestId("category-select");
    const chart = page.getByTestId("chart-select");
    await expect(category.locator("option")).toHaveText(["Economy", "Army", "Kingdom", "Artifacts", "Map"]);
    // The chart dropdown lists the charts of the chosen category only.
    await expect(chart.locator("option")).toHaveText(["Gold", "Resources"]);
    await chart.selectOption("resources");
    await expect(page).toHaveURL(/#\/saves\/resources$/);
    await expect(page.getByRole("heading", { name: "Resources", level: 2, exact: true })).toBeVisible();
    // A new category starts at its first chart.
    await category.selectOption("Kingdom");
    await expect(page).toHaveURL(/#\/saves\/heroes$/);
    await expect(chart.locator("option")).toHaveText([
        "Heroes", "Heroes on the map", "Total hero levels", "Highest hero level", "Total experience", "Towns",
    ]);
    await category.selectOption("Army");
    await expect(chart.locator("option")).toHaveText([
        "Kingdom army strength", "Best creature", "Strongest hero army strength", "Main hero army strength", "Army composition",
    ]);
    await expect(page.getByTestId("table-armyStrength")).toHaveCount(1);
    await page.goBack();
    await expect(page).toHaveURL(/#\/saves\/heroes$/);
    await expect(category).toHaveValue("Kingdom");
    // A chart can be linked to, and an unknown one shows the first.
    await page.goto("/#/saves/towns");
    await expect(chart).toHaveValue("towns");
    await page.goto("/#/saves/nonsense");
    await expect(chart).toHaveValue("gold");
});

test("a player chip hides and shows the player in every chart", async ({ page }) => {
    await choose(page, RESOURCES);
    const chip = page.getByTestId("chip-blue");
    await expect(chip).toHaveAttribute("aria-pressed", "true");
    await chip.click();
    await expect(chip).toHaveAttribute("aria-pressed", "false");
    await expect(page.getByTestId("table-gold").locator("thead th")).not.toContainText(["Blue"]);
    await showChart(page, "resources");
    await expect(page.getByTestId("table-resources").locator("thead th")).toHaveCount(8);
    await chip.click();
    await expect(page.getByTestId("table-resources").locator("thead th")).toHaveCount(9);
});

test("two saves from the same day are an error naming both files", async ({ page }) => {
    await choose(page, [save("resources", "[hotseat] 111.GM8", "a.GM8"), save("resources", "[hotseat] 111.GM8", "b.GM8")]);
    const error = page.getByTestId("error");
    await expect(error).toHaveAttribute("data-kind", "duplicateDays");
    await expect(error).toContainText("Month 1, Week 1, Day 1: a.GM8, b.GM8");
    await expect(page.getByTestId("map-name")).toHaveCount(0);
});

test("saves from different games are an error naming each map", async ({ page }) => {
    await choose(page, [RESOURCES[0]!, save("towns", "[hotseat] 111.GM2")]);
    const error = page.getByTestId("error");
    await expect(error).toHaveAttribute("data-kind", "mixedGames");
    await expect(error).toContainText("SaveGameTester_Resources");
    await expect(error).toContainText("[hotseat] 111.GM2");
});

test("files that are not saves are an error naming them", async ({ page }) => {
    await choose(page, [RESOURCES[0]!, { name: "notes.txt", mimeType: "text/plain", buffer: Buffer.from("hello") }]);
    const error = page.getByTestId("error");
    await expect(error).toHaveAttribute("data-kind", "unreadable");
    await expect(error).toContainText("notes.txt");
});

test("a missing day asks before showing the game", async ({ page }) => {
    await choose(page, [RESOURCES[0]!, RESOURCES[2]!]);
    const dialog = page.getByTestId("missing-days-dialog");
    await expect(dialog).toBeVisible();
    await expect(dialog).toContainText("Month 1, Week 1, Day 2");
    await dialog.getByRole("button", { name: "Cancel" }).click();
    await expect(dialog).toHaveCount(0);
    await expect(page.getByTestId("map-name")).toHaveCount(0);

    await choose(page, [RESOURCES[0]!, RESOURCES[2]!]);
    await page.getByTestId("missing-days-dialog").getByRole("button", { name: "Continue" }).click();
    await expect(page.getByTestId("map-name")).toBeVisible();
    await expect(page.getByTestId("missing-days")).toHaveText("1 day without a save");
    await expect(page.getByTestId("table-gold").locator("tbody tr").nth(1)).toContainText("—");
});

test("the last game is remembered across a reload until cleared", async ({ page }) => {
    await choose(page, RESOURCES);
    await expect(page.getByTestId("map-name")).toBeVisible();
    await page.reload();
    await expect(page.getByTestId("map-name")).toHaveText("SaveGameTester_Resources");
    await expect(page.getByTestId("restored")).toBeVisible();
    await page.getByRole("button", { name: "Clear" }).click();
    await expect(page.getByTestId("empty")).toBeVisible();
    await page.reload();
    await expect(page.getByTestId("empty")).toBeVisible();
});

test("a new load replaces an error and the previous game", async ({ page }) => {
    await choose(page, [{ name: "notes.txt", mimeType: "text/plain", buffer: Buffer.from("hello") }]);
    await expect(page.getByTestId("error")).toBeVisible();
    await choose(page, [save("experience", "[hotseat] 111.GM2"), save("experience", "[hotseat] 112.GM2")]);
    await expect(page.getByTestId("error")).toHaveCount(0);
    await expect(page.getByTestId("map-name")).toHaveText("SaveGameTester_Experience");
    await expect(page.getByRole("group", { name: "Players shown in the charts" }).getByRole("button")).toHaveCount(2);
});

test("players can be named, with any characters, and the charts use the names", async ({ page }) => {
    await choose(page, RESOURCES);
    await page.getByTestId("name-players").click();
    const dialog = page.getByTestId("name-players-dialog");
    await expect(dialog).toBeVisible();
    await expect(dialog.getByTestId("name-red")).toHaveAttribute("placeholder", "Red");
    const odd = `Ålesund {a} <b>&"'`;
    await dialog.getByTestId("name-red").fill(odd);
    await dialog.getByTestId("name-blue").fill("Bob");
    await dialog.getByRole("button", { name: "Save", exact: true }).click();
    await expect(dialog).toHaveCount(0);

    // Chips show only the name; the colour is in the dot and the tooltip.
    await expect(page.getByTestId("chip-name-red")).toHaveText(odd);
    await expect(page.getByTestId("chip-red")).not.toContainText("Red");
    await expect(page.getByTestId("chip-red")).toHaveAttribute("title", `Hide ${odd} (Red)`);
    await expect(page.getByTestId("chip-name-blue")).toHaveText("Bob");
    await expect(page.getByTestId("chip-name-tan")).toHaveText("Tan");
    // Every chart's data uses the names.
    const header = page.getByTestId("table-gold").locator("thead th");
    await expect(header).toHaveText(["Day", odd, "Bob", "Tan", "Green", "Orange", "Purple", "Teal", "Pink"]);
    await showChart(page, "towns");
    await expect(page.getByTestId("table-towns").locator("thead th").nth(1)).toHaveText(odd);
    await expect(page.getByTestId("table-towns").locator("thead th").nth(2)).toHaveText("Bob");
});

test("player names are remembered, and an empty name gives back the colour", async ({ page }) => {
    await choose(page, RESOURCES);
    await page.getByTestId("name-players").click();
    await page.getByTestId("name-teal").fill("Tea Lady");
    await page.getByTestId("name-pink").fill("Pinky");
    await page.getByTestId("name-players-dialog").getByRole("button", { name: "Save", exact: true }).click();
    await page.reload();
    await expect(page.getByTestId("chip-name-teal")).toHaveText("Tea Lady");
    await expect(page.getByTestId("chip-name-pink")).toHaveText("Pinky");

    // The dialog starts from the current names; emptying one, or Cancel, behave as expected.
    await page.getByTestId("name-players").click();
    await expect(page.getByTestId("name-teal")).toHaveValue("Tea Lady");
    await page.getByTestId("name-teal").fill("");
    await page.getByTestId("name-pink").fill("   ");
    await page.getByTestId("name-players-dialog").getByRole("button", { name: "Save", exact: true }).click();
    await expect(page.getByTestId("chip-name-teal")).toHaveText("Teal");
    await expect(page.getByTestId("chip-name-pink")).toHaveText("Pink");

    await page.getByTestId("name-players").click();
    await page.getByTestId("name-red").fill("Not saved");
    await page.getByTestId("name-players-dialog").getByRole("button", { name: "Cancel", exact: true }).click();
    await expect(page.getByTestId("chip-name-red")).toHaveText("Red");
});

test("a new game starts without names", async ({ page }) => {
    await choose(page, RESOURCES);
    await page.getByTestId("name-players").click();
    await page.getByTestId("name-purple").fill("Violet");
    await page.getByTestId("name-players-dialog").getByRole("button", { name: "Save", exact: true }).click();
    await expect(page.getByTestId("chip-name-purple")).toHaveText("Violet");
    await choose(page, [save("experience", "[hotseat] 111.GM2"), save("experience", "[hotseat] 112.GM2")]);
    await expect(page.getByTestId("map-name")).toHaveText("SaveGameTester_Experience");
    await expect(page.getByTestId("chip-name-purple")).toHaveText("Purple");
});

test("the arrows step to the previous and next chart, across categories and wrapping around", async ({ page }) => {
    await choose(page, RESOURCES);
    const previous = page.getByTestId("previous-chart");
    const next = page.getByTestId("next-chart");
    // The arrows name the charts they lead to, with the category when it is another one.
    await expect(previous).toContainText("Previous");
    await expect(previous).toContainText("Map explored (Map)");
    await expect(next).toContainText("Next");
    await expect(next).toContainText("Resources");
    // The arrows keep their size whatever the names.
    const sizes = async () => [await previous.boundingBox(), await next.boundingBox()].map((b) => [b!.width, b!.height]);
    const before = await sizes();
    expect(before[0]).toEqual(before[1]);
    await next.click();
    await expect(page).toHaveURL(/#\/saves\/resources$/);
    await previous.click();
    await previous.click();
    await expect(page).toHaveURL(/#\/saves\/mapExplored$/);
    await expect(page.getByTestId("category-select")).toHaveValue("Map");
    await next.click();
    await expect(page).toHaveURL(/#\/saves\/gold$/);
    // From the last chart of a category to the first of the next.
    await showChart(page, "resources");
    await expect(next).toContainText("Kingdom army strength (Army)");
    expect(await sizes()).toEqual(before);
    await next.click();
    await expect(page.getByTestId("category-select")).toHaveValue("Army");
    await expect(page.getByTestId("table-armyStrength")).toHaveCount(1);
    // The arrow keys do the same, once the page has caught up with the URL.
    await page.locator("body").click({ position: { x: 1, y: 1 } });
    await page.keyboard.press("ArrowRight");
    await expect(page.getByTestId("table-bestCreature")).toHaveCount(1);
    await page.keyboard.press("ArrowRight");
    await expect(page.getByTestId("table-strongestHeroArmyValue")).toHaveCount(1);
    await page.keyboard.press("ArrowRight");
    await expect(page.getByTestId("table-mainHeroArmyValue")).toHaveCount(1);
    // On to Army composition, which is no chart, then into the next category, and back.
    await page.keyboard.press("ArrowRight");
    await expect(page.getByRole("heading", { name: "Army composition", level: 2 })).toBeVisible();
    await page.keyboard.press("ArrowRight");
    await expect(page.getByTestId("table-heroes")).toHaveCount(1);
    await expect(page).toHaveURL(/#\/saves\/heroes$/);
    await expect(page.getByTestId("category-select")).toHaveValue("Kingdom");
    await page.keyboard.press("ArrowLeft");
    await expect(page.getByRole("heading", { name: "Army composition", level: 2 })).toBeVisible();
    await expect(page.getByTestId("category-select")).toHaveValue("Army");
    await page.keyboard.press("ArrowLeft");
    await expect(page.getByTestId("table-mainHeroArmyValue")).toHaveCount(1);
    await expect(page.getByTestId("category-select")).toHaveValue("Army");
    await page.keyboard.press("ArrowLeft");
    await expect(page.getByTestId("table-strongestHeroArmyValue")).toHaveCount(1);
    // Arrow keys in a dropdown are for the dropdown. (Map has one chart, so the chart dropdown
    // has nowhere to go; some browsers change a dropdown's value with the arrow keys.)
    await showChart(page, "mapExplored");
    await page.getByTestId("chart-select").focus();
    await page.keyboard.press("ArrowRight");
    await expect(page.getByTestId("table-mapExplored")).toHaveCount(1);
});

test("the arrow keys still step through the charts after ticking a resource", async ({ page }) => {
    await choose(page, RESOURCES);
    await showChart(page, "resources");
    await page.getByTestId("resource-ore").uncheck();
    // A click leaves the box focused, except in WebKit (as in Safari): focus it to be sure.
    await page.getByTestId("resource-ore").focus();
    await expect(page.getByTestId("resource-ore")).toBeFocused();
    await page.keyboard.press("ArrowRight");
    await expect(page.getByTestId("table-armyStrength")).toHaveCount(1);
    await expect(page).toHaveURL(/#\/saves\/armyStrength$/);
    await page.keyboard.press("ArrowLeft");
    await expect(page.getByTestId("table-resources")).toHaveCount(1);
});

test("Previous and Next stay in place on the Resources chart, below its checkboxes", async ({ page }) => {
    await choose(page, RESOURCES);
    const stepper = page.getByRole("navigation", { name: "Charts" });
    const top = async () => (await stepper.boundingBox())!.y;
    const onGold = await top();
    await showChart(page, "resources");
    expect(await top()).toBe(onGold);
    // The chart gives up the checkboxes' height, so it stays clear of them.
    const picker = (await page.getByRole("group", { name: "Resources to add up", exact: true }).boundingBox())!;
    const chart = (await page.getByTestId("chart-resources").boundingBox())!;
    expect(chart.y).toBeGreaterThanOrEqual(picker.y + picker.height);
    expect(chart.height).toBeGreaterThan(200);
    // Also with nothing ticked.
    for (const id of ["wood", "mercury", "ore", "sulfur", "crystal", "gems"]) {
        await page.getByTestId(`resource-${id}`).uncheck();
    }
    await expect(page.getByTestId("no-resources")).toBeVisible();
    expect(await top()).toBe(onGold);
});

test("the x-axis shows day numbers or dates, and the choice is remembered", async ({ page }) => {
    await choose(page, RESOURCES);
    await expect(page.getByTestId("table-gold").locator("tbody th")).toHaveText(["1", "2", "3"]);
    const select = page.getByTestId("x-axis");
    await expect(select).toHaveValue("day");
    await select.selectOption("date");
    await expect(page.getByTestId("table-gold").locator("tbody th")).toHaveText(["1-1-1", "1-1-2", "1-1-3"]);
    // Arrow keys in the dropdown are for the dropdown, not for stepping through the charts.
    // (The last option is chosen, so this one leaves it as it is.)
    await select.press("ArrowRight");
    await expect(page.getByTestId("table-gold")).toHaveCount(1);
    await page.reload();
    await expect(page.getByTestId("x-axis")).toHaveValue("date");
    await showChart(page, "resources");
    await expect(page.getByTestId("table-resources").locator("tbody th")).toHaveText(["1-1-1", "1-1-2", "1-1-3"]);
});

/** The bytes of a download. */
async function bytes(download: Download): Promise<Buffer> {
    return readFileSync(await download.path());
}

/** WebKit in Playwright suggests download names with spaces turned into underscores. */
function expectFileName(download: Download, name: string) {
    expect(download.suggestedFilename().replaceAll(" ", "_")).toBe(name.replaceAll(" ", "_"));
}

const PNG_SIGNATURE = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);

/** Width and height of a PNG image, from its header. */
function pngSize(png: Buffer): [number, number] {
    return [png.readUInt32BE(16), png.readUInt32BE(20)];
}

test("the chart shown downloads as a PNG image", async ({ page }) => {
    await choose(page, RESOURCES);
    await showChart(page, "resources");
    let wait = page.waitForEvent("download");
    await page.getByTestId("download-chart").click();
    let file = await wait;
    expectFileName(file, "SaveGameTester_Resources - Resources.png");
    let png = await bytes(file);
    expect(png.subarray(0, 8)).toEqual(PNG_SIGNATURE);
    // Drawn at a fixed size, twice over for sharpness, whatever the size of the window.
    expect(pngSize(png)).toEqual([3200, 1800]);

    await showChart(page, "gold");
    wait = page.waitForEvent("download");
    await page.getByTestId("download-chart").click();
    file = await wait;
    expectFileName(file, "SaveGameTester_Resources - Gold.png");
    png = await bytes(file);
    expect(png.subarray(0, 8)).toEqual(PNG_SIGNATURE);
    expect(pngSize(png)).toEqual([3200, 1800]);
});

test("all charts download as PNG images in one ZIP file", async ({ page }) => {
    await choose(page, RESOURCES);
    const wait = page.waitForEvent("download");
    await page.getByTestId("download-all").click();
    const file = await wait;
    expectFileName(file, "SaveGameTester_Resources - charts.zip");
    const zip = await bytes(file);
    // Read the central directory: one PNG image per chart.
    const end = zip.length - 22;
    expect(zip.readUInt32LE(end)).toBe(0x06054b50);
    // The six resources are one Resources chart; the two hero army charts are new; the three
    // artifact charts each once.
    expect(zip.readUInt16LE(end + 10)).toBe(16);
    let pos = zip.readUInt32LE(end + 16);
    const names: string[] = [];
    for (let i = 0; i < 16; i++) {
        const nameLength = zip.readUInt16LE(pos + 28);
        const local = zip.readUInt32LE(pos + 42);
        names.push(zip.subarray(pos + 46, pos + 46 + nameLength).toString("utf8"));
        const dataStart = local + 30 + zip.readUInt16LE(local + 26) + zip.readUInt16LE(local + 28);
        expect(zip.subarray(dataStart, dataStart + 8)).toEqual(PNG_SIGNATURE);
        pos += 46 + nameLength;
    }
    expect(names).toContain("SaveGameTester_Resources - Gold.png");
    expect(names).toContain("SaveGameTester_Resources - Kingdom army strength.png");
    expect(names).toContain("SaveGameTester_Resources - Best creature.png");
    expect(names).toContain("SaveGameTester_Resources - Main hero army strength.png");
    expect(new Set(names).size).toBe(16);
    expect(names).toContain("SaveGameTester_Resources - Resources.png");
    expect(names).not.toContain("SaveGameTester_Resources - Wood.png");
    await expect(page.getByTestId("download-all")).toBeEnabled();
});

test("every chart switches to stacked shares, and stays so", async ({ page }) => {
    await choose(page, RESOURCES);
    const type = page.getByTestId("chart-type");
    await expect(type).toHaveValue("lines");
    await type.selectOption("share");
    // Day 1: red has 2,500 of the 23,600 gold all players have (info.txt).
    const gold = page.getByTestId("table-gold");
    await expect(gold.locator("caption")).toContainText("share of the total");
    await expect(gold.locator("tbody tr").nth(0).locator("td").nth(0)).toHaveText("10.6%");
    // Every day's shares add up to 100%, in every chart.
    for (const id of ["gold", "resources", "heroes"]) {
        await showChart(page, id);
        const cells = await page.getByTestId(`table-${id}`).locator("tbody tr").nth(1).locator("td").allTextContents();
        expect(cells).toHaveLength(8);
        const total = cells.reduce((sum, text) => sum + parseFloat(text), 0);
        expect(Math.abs(total - 100), `${id}: ${cells.join(" ")}`).toBeLessThan(0.5);
    }
    // With wood alone ticked: no one has any wood on day 1, so there is no share to show; red
    // has 15 of the 37 wood on day 2.
    await showChart(page, "resources");
    for (const id of ["mercury", "ore", "sulfur", "crystal", "gems"]) {
        await page.getByTestId(`resource-${id}`).uncheck();
    }
    const wood = page.getByTestId("table-resources").locator("tbody tr");
    await expect(wood.nth(0).locator("td")).toHaveText(Array(8).fill("—"));
    await expect(wood.nth(1).locator("td").nth(0)).toHaveText("40.5%");
    await page.reload();
    await expect(page.getByTestId("chart-type")).toHaveValue("share");
    await page.getByTestId("chart-type").selectOption("lines");
    await showChart(page, "gold");
    await expect(page.getByTestId("table-gold").locator("tbody tr").nth(0)).toContainText("2,500");
});

test("the theme follows the system, or is light or dark as chosen, and is remembered", async ({ page }) => {
    const background = () => page.evaluate(() => getComputedStyle(document.body).backgroundColor);
    const LIGHT = "rgb(245, 245, 247)";
    const DARK = "rgb(22, 23, 26)";
    const pressed = (mode: string) => expect(page.getByTestId(`theme-${mode}`)).toHaveAttribute("aria-pressed", "true");

    await page.emulateMedia({ colorScheme: "light" });
    await pressed("system");
    expect(await background()).toBe(LIGHT);
    await page.emulateMedia({ colorScheme: "dark" });
    await expect.poll(background).toBe(DARK);

    // Light or dark whatever the system says.
    await page.getByTestId("theme-light").click();
    await pressed("light");
    await expect(page.locator("html")).toHaveAttribute("data-theme", "light");
    await expect.poll(background).toBe(LIGHT);
    await page.getByTestId("theme-dark").click();
    await page.emulateMedia({ colorScheme: "light" });
    await expect.poll(background).toBe(DARK);

    // Remembered, and the charts are drawn in the chosen theme.
    await page.reload();
    await pressed("dark");
    await expect.poll(background).toBe(DARK);
    await choose(page, RESOURCES);
    await expect(page.getByTestId("chart-gold").locator("canvas").first()).toBeVisible();

    // Back to the system's choice.
    await page.getByTestId("theme-system").click();
    await expect(page.locator("html")).not.toHaveAttribute("data-theme", /.*/);
    await expect.poll(background).toBe(LIGHT);
});

test("the Map category shows how much of the map each player has explored", async ({ page }) => {
    // test_data/map_visibility: a small map with an underground level, 2592 tiles; see its info.txt.
    const files = ["[hotseat] 111.GM5", "[hotseat] 112.GM5", "[hotseat] 113.GM5"].map((f) => save("map_visibility", f));
    await choose(page, files);
    await page.getByTestId("category-select").selectOption("Map");
    await expect(page.getByTestId("chart-select").locator("option")).toHaveText(["Map explored"]);
    const rows = page.getByTestId("table-mapExplored").locator("tbody tr");
    // Red: 97, 137 and 177 tiles. Orange: 577, 990 and 1265 tiles.
    await expect(rows.nth(0).locator("td")).toHaveText(["3.7%", "5.3%", "8.7%", "13.5%", "22.3%"]);
    await expect(rows.nth(1).locator("td").nth(0)).toHaveText("5.3%");
    await expect(rows.nth(2).locator("td").nth(0)).toHaveText("6.8%");
    await expect(rows.nth(2).locator("td").nth(4)).toHaveText("48.8%");
});

test("the Army category shows each player's best creature, named", async ({ page }) => {
    // test_data/creatures: each player has a town's creatures; Pink also has Azure Dragons.
    await choose(page, [save("creatures", "[hotseat] 111.GM8"), save("creatures", "[hotseat] 112.GM8")]);
    await page.getByTestId("category-select").selectOption("Army");
    await expect(page.getByTestId("chart-select").locator("option")).toHaveText([
        "Kingdom army strength",
        "Best creature",
        "Strongest hero army strength",
        "Main hero army strength",
        "Army composition",
    ]);
    await showChart(page, "bestCreature");
    await expect(page.getByRole("heading", { name: "Best creature", level: 2 })).toBeVisible();
    const cells = page.getByTestId("table-bestCreature").locator("tbody tr").nth(0).locator("td");
    await expect(cells).toHaveText([
        "8,776 (Archangel)",
        "8,613 (Gold Dragon)",
        "7,500 (Titan)",
        "7,115 (Arch Devil)",
        "4,696 (Ghost Dragon)",
        "8,721 (Black Dragon)",
        "6,168 (Ancient Behemoth)",
        "78,845 (Azure Dragon)",
    ]);
    // The tooltip shows each creature's picture, then its name, then its AI value.
    const chart = page.getByTestId("chart-bestCreature");
    await chart.hover();
    await expect(chart.getByText("Black Dragon", { exact: true })).toBeVisible();
    // A grid of the player, the picture, and the name with the value, so the pictures line up.
    const grid = chart.locator(".tooltip-grid > span");
    await expect(grid).toHaveCount(24);
    await expect(grid.nth(0)).toHaveText("Red:");
    await expect(grid.nth(2)).toHaveText("Archangel 8,776");
    await expect(grid.nth(17)).toHaveText("Black Dragon 8,721");
    const columns = await chart.locator("img.tooltip-icon").evaluateAll((imgs) => imgs.map((i) => i.getBoundingClientRect().left));
    expect(new Set(columns).size).toBe(1);
    const pictures = chart.locator("img.tooltip-icon");
    await expect(pictures).toHaveCount(8);
    await expect(pictures.first()).toHaveAttribute("src", "assets/creatures/ArchAngel.png");
    // Every picture is in the built site and has loaded.
    await expect
        .poll(() => pictures.evaluateAll((imgs) => imgs.map((i) => (i as HTMLImageElement).naturalWidth)))
        .toEqual(Array(8).fill(32));
});

test("the Army category shows each player's strongest and main hero army strength, with the hero named", async ({ page }) => {
    // test_data/kingdom_army_strength: Green, Orange and Purple have one hero each; see info.txt.
    const files = ["111", "112", "113", "114", "115"].map((n) => save("kingdom_army_strength", `[hotseat] ${n}.GM3`));
    await choose(page, files);
    await showChart(page, "mainHeroArmyValue");
    await expect(page.getByRole("heading", { name: "Main hero army strength", level: 2 })).toBeVisible();
    await expect(page.getByTestId("chart-description")).toHaveText("Army strength of each player's most experienced hero.");
    // Green is the first player in the table.
    const main = page.getByTestId("table-mainHeroArmyValue").locator("tbody tr");
    await expect(main.nth(0).locator("td").nth(0)).toHaveText("5,019 (Rion)");
    // The tooltip names the hero.
    const chart = page.getByTestId("chart-mainHeroArmyValue");
    await chart.hover();
    await expect(chart.getByText("Rion", { exact: true })).toBeVisible();
    // On day 5 Rion is in the garrison: 1 angel and 14 halberdiers, unscaled.
    await showChart(page, "strongestHeroArmyValue");
    await expect(page.getByTestId("chart-description")).toHaveText("Each player's highest hero army strength.");
    const strongest = page.getByTestId("table-strongestHeroArmyValue").locator("tbody tr");
    await expect(strongest.nth(4).locator("td").nth(0)).toHaveText("6,629 (Rion)");
    // Charts without a description show none.
    await showChart(page, "armyStrength");
    await expect(page.getByTestId("chart-description")).toHaveCount(0);
});

test("a game remembered before chart descriptions shows its charts without one", async ({ page }) => {
    const files = ["111", "112", "113", "114", "115"].map((n) => save("kingdom_army_strength", `[hotseat] ${n}.GM3`));
    await choose(page, files);
    await showChart(page, "mainHeroArmyValue");
    await expect(page.getByTestId("chart-description")).toHaveCount(1);
    // Remove the field from the remembered game, as a game stored before this feature has none.
    const stripped = await page.evaluate(() => {
        const key = "h3thievesguild.lastGame.v1";
        const game = JSON.parse(localStorage.getItem(key)!);
        for (const stat of [...game.dataset.playerStats, ...game.dataset.heroStats]) {
            delete stat.description;
        }
        localStorage.setItem(key, JSON.stringify(game));
        return game.dataset.playerStats.some((s: object) => "description" in s);
    });
    expect(stripped).toBe(false);
    await page.reload();
    await expect(page.getByTestId("table-mainHeroArmyValue")).toHaveCount(1);
    await expect(page.getByRole("heading", { name: "Main hero army strength", level: 2 })).toBeVisible();
    await expect(page.getByTestId("table-mainHeroArmyValue").locator("tbody tr").nth(0).locator("td").nth(0)).toHaveText("5,019 (Rion)");
    await expect(page.getByTestId("chart-description")).toHaveCount(0);
});

test("every row of a tooltip with pictures is a picture's height, also a row without one", async ({ page }) => {
    await choose(page, RESOURCES);
    await expect(page.getByTestId("table-gold")).toHaveCount(1);
    // No player in the test saves is out before the last day, so make Blue's gold on day 3
    // missing in the remembered game, as for a player out of the game: a dash, no picture.
    await page.evaluate(() => {
        const key = "h3thievesguild.lastGame.v1";
        const game = JSON.parse(localStorage.getItem(key)!);
        game.dataset.players.find((p: { id: string }) => p.id === "blue").values.gold[2] = null;
        localStorage.setItem(key, JSON.stringify(game));
    });
    await page.reload();
    await expect(page.getByTestId("table-gold").locator("tbody tr").nth(2).locator("td").nth(1)).toHaveText("—");
    const chart = page.getByTestId("chart-gold");
    const box = (await chart.boundingBox())!;
    await chart.hover({ position: { x: box.width * 0.85, y: box.height / 2 } });
    await expect(chart.getByText("Day 3: Month 1, Week 1, Day 3")).toBeVisible();
    await expect(chart.locator("img.tooltip-icon")).toHaveCount(7);
    // The rows are evenly spaced, so they do not shift as the pointer moves from day to day.
    const tops = await chart
        .locator(".tooltip-grid > span:nth-child(3n + 1)")
        .evaluateAll((names) => names.map((n) => n.getBoundingClientRect().top));
    expect(tops).toHaveLength(8);
    const gaps = tops.slice(1).map((top, i) => Math.round(top - tops[i]!));
    expect(gaps).toEqual(Array(7).fill(32 + 2));
});

/** The Army composition columns, one per player shown. */
const COLUMNS = 'section[data-testid^="composition-"]';

const CREATURES = [save("creatures", "[hotseat] 111.GM8"), save("creatures", "[hotseat] 112.GM8")];

/** Every save of the seven-player long game. */
function longGame() {
    return readdirSync(join(testData, "long_game"))
        .filter((f) => f.includes(".GM"))
        .sort()
        .map((f) => save("long_game", f));
}

test("Army composition shows each player's creatures for a day", async ({ page }) => {
    // test_data/creatures: each player has a town's creatures, count equal to level.
    await page.setViewportSize({ width: 1024, height: 768 });
    await choose(page, CREATURES);
    await showChart(page, "mainHeroArmyValue");
    await page.getByTestId("next-chart").click();
    await expect(page.getByRole("heading", { name: "Army composition", level: 2 })).toBeVisible();
    await expect(page).toHaveURL(/#\/saves\/armyComposition$/);
    // A column per player, each creature a row with its picture, name and count: the top 7 at
    // first, and a line for the rest.
    await expect(page.locator(COLUMNS)).toHaveCount(8);
    const red = page.getByTestId("composition-red");
    await expect(red.locator("li")).toHaveCount(7);
    await expect(page.getByTestId("composition-more-red")).toHaveText("and 7 more");
    const first = red.locator("li").first();
    await expect(first.locator("img")).toHaveAttribute("alt", "Archangel");
    await expect(first).toContainText("7");
    await expect(first.locator("img")).toHaveAttribute("src", "assets/creatures/ArchAngel.png");
    await expect.poll(() => first.locator("img").evaluate((i) => (i as HTMLImageElement).naturalWidth)).toBe(32);
    // The day steps over the saved days, starting on the last.
    const shownDay = page.getByTestId("day-shown");
    const previous = page.getByTestId("previous-day");
    const next = page.getByTestId("next-day");
    await expect(shownDay).toHaveText("Day 2");
    await expect(next).toBeDisabled();
    await previous.click();
    await expect(shownDay).toHaveText("Day 1");
    await expect(previous).toBeDisabled();
    await next.click();
    await expect(shownDay).toHaveText("Day 2");
    await expect(next).toBeDisabled();
    // No chart to save or to change, but all the charts can still be saved.
    await expect(page.getByTestId("download-chart")).toHaveCount(0);
    await expect(page.getByTestId("chart-type")).toHaveCount(0);
    await expect(page.getByTestId("x-axis")).toHaveCount(0);
    await expect(page.getByTestId("download-all")).toBeVisible();
    // A hidden player has no column.
    await page.getByTestId("chip-red").click();
    await expect(page.locator(COLUMNS)).toHaveCount(7);
    await expect(red).toHaveCount(0);
    await page.getByTestId("chip-red").click();
    await expect(page.locator(COLUMNS).first()).toHaveAttribute("data-testid", "composition-red");
    // Eight columns fit within the page: it does not scroll sideways.
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
    // In a space narrower than a column's usual width, the columns shrink to fit it.
    const fits = await page.evaluate(() => {
        const grid = document.querySelector<HTMLElement>('[data-testid="composition-red"]')!.parentElement!;
        grid.style.width = "150px";
        const right = grid.getBoundingClientRect().right;
        return [...grid.children].every((column) => column.getBoundingClientRect().right <= right + 0.5);
    });
    expect(fits).toBe(true);
});

test("Army composition shows the top creatures, in the order chosen, and remembers the choice", async ({ page }) => {
    await choose(page, CREATURES);
    // Each heading shows the player's Kingdom army strength that day, as its chart does.
    await showChart(page, "armyStrength");
    const strength = await page.getByTestId("table-armyStrength").locator("tbody tr").nth(1).locator("td").nth(0).textContent();
    await page.getByTestId("chart-select").selectOption("armyComposition");
    await expect(page.getByTestId("composition-strength-red")).toHaveText(strength!);
    // The name is in the page's text colour, the dot in the player's.
    const red = page.getByTestId("composition-red");
    const colours = await red.locator("h3").evaluate((heading) => {
        const probe = document.createElement("span");
        probe.style.color = getComputedStyle(document.documentElement).getPropertyValue("--text");
        document.body.append(probe);
        const text = getComputedStyle(probe).color;
        probe.remove();
        return {
            text,
            name: getComputedStyle(heading.querySelector(".name")!).color,
            dot: getComputedStyle(heading.querySelector(".dot")!).backgroundColor,
        };
    });
    expect(colours.name).toBe(colours.text);
    expect(colours.dot).toBe("rgb(248, 0, 0)");
    const show = page.getByTestId("composition-top");
    const order = page.getByTestId("composition-order");
    await expect(show.locator("option")).toHaveText(["Top 3", "Top 7", "Top 10", "Top 15", "Top 20", "All"]);
    await expect(order.locator("option")).toHaveText(["Best creature", "Highest value"]);
    await expect(show).toHaveValue("7");
    await expect(order).toHaveValue("best");
    await expect(page.getByText("Show", { exact: true })).toBeVisible();
    await expect(page.getByText("Order by", { exact: true })).toBeVisible();
    // All shows every creature, with no line for the rest.
    await show.selectOption({ label: "All" });
    await expect(red.locator("li")).toHaveCount(14);
    await expect(page.getByTestId("composition-more-red")).toHaveCount(0);
    // By Highest value (count × value per creature), Pink's 1,234 Sea Dogs come before her 2 Azure Dragons.
    const pink = page.getByTestId("composition-pink").locator("li");
    await expect(pink.first().locator("img")).toHaveAttribute("alt", "Azure Dragon");
    await order.selectOption({ label: "Highest value" });
    await expect(pink.first().locator("img")).toHaveAttribute("alt", "Sea Dog");
    await expect(pink.first()).toContainText("1,234");
    // Changing either leaves the day where it was.
    await page.getByTestId("previous-day").click();
    await expect(page.getByTestId("day-shown")).toHaveText("Day 1");
    await show.selectOption({ label: "Top 3" });
    await expect(red.locator("li")).toHaveCount(3);
    await expect(page.getByTestId("composition-more-red")).toHaveText("and 11 more");
    await order.selectOption({ label: "Best creature" });
    await expect(pink.first().locator("img")).toHaveAttribute("alt", "Azure Dragon");
    await expect(page.getByTestId("day-shown")).toHaveText("Day 1");
    // The choice is remembered.
    await page.reload();
    await expect(page.getByTestId("composition-top")).toHaveValue("3");
    await expect(page.getByTestId("composition-red").locator("li")).toHaveCount(3);
});

test("Army composition rows are a picture and a count, the name on hover", async ({ page }) => {
    await page.setViewportSize({ width: 1024, height: 768 });
    await choose(page, CREATURES);
    await showChart(page, "mainHeroArmyValue");
    await page.getByTestId("next-chart").click();
    await page.getByTestId("composition-top").selectOption({ label: "All" });
    const first = page.getByTestId("composition-red").locator("li").first();
    const picture = first.locator("img");
    await expect(picture).toHaveAttribute("alt", "Archangel");
    // The name shows in our own tooltip on hover, not the browser's.
    await expect(picture).not.toHaveAttribute("title");
    // The name is not written out in the row: only the count is.
    await expect(first).toHaveText("7");
    await expect(page.getByTestId("composition-red").locator("li")).toHaveCount(14);
    // The heading is two lines: the dot and name, then the strength.
    const heading = page.getByTestId("composition-red").locator("h3");
    const name = heading.getByText("Red", { exact: true });
    const strength = page.getByTestId("composition-strength-red");
    expect((await strength.boundingBox())!.y).toBeGreaterThan((await name.boundingBox())!.y + 8);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
});

test("Army composition columns are narrow, and still fit a five-digit count", async ({ page }) => {
    await page.setViewportSize({ width: 1024, height: 768 });
    await choose(page, CREATURES);
    await showChart(page, "mainHeroArmyValue");
    // Give Red 12,345 Archangels on the last day in the remembered game.
    await page.evaluate(() => {
        const key = "h3thievesguild.lastGame.v1";
        const game = JSON.parse(localStorage.getItem(key)!);
        game.dataset.players.find((p: { id: string }) => p.id === "red").creatures[1][0].count = 12345;
        localStorage.setItem(key, JSON.stringify(game));
    });
    await page.reload();
    await page.getByTestId("next-chart").click();
    await expect(page.getByRole("heading", { name: "Army composition", level: 2 })).toBeVisible();
    const first = page.getByTestId("composition-red").locator("li").first();
    await expect(first).toHaveText("12,345");
    // Four columns across at 1024 px.
    const tops = await page.locator(COLUMNS).evaluateAll((columns) => columns.map((c) => c.getBoundingClientRect().top));
    expect(tops.filter((top) => top === tops[0])).toHaveLength(4);
    // At the narrowest a column gets, the picture and the count fit on one line.
    const fits = await page.evaluate(() => {
        const grid = document.querySelector<HTMLElement>('[data-testid="composition-red"]')!.parentElement!;
        grid.style.width = "84px";
        const row = document.querySelector<HTMLElement>('[data-testid="composition-red"] li')!;
        const column = row.closest("section")!.getBoundingClientRect();
        return { width: Math.round(column.width), overflow: row.scrollWidth - row.clientWidth, height: row.getBoundingClientRect().height };
    });
    expect(fits).toEqual({ width: 84, overflow: 0, height: 32 });
    // Eight columns across at 1400 px.
    await page.reload();
    await page.setViewportSize({ width: 1400, height: 900 });
    await expect(page.locator(COLUMNS)).toHaveCount(8);
    const wide = await page.locator(COLUMNS).evaluateAll((columns) => columns.map((c) => c.getBoundingClientRect().top));
    expect(new Set(wide).size).toBe(1);
});

test("an Army composition picture names its creature at once on hover, with the count beside it", async ({ page }) => {
    await page.setViewportSize({ width: 1024, height: 768 });
    await choose(page, CREATURES);
    await showChart(page, "mainHeroArmyValue");
    await page.getByTestId("next-chart").click();
    const first = page.getByTestId("composition-red").locator("li").first();
    const picture = first.locator("img");
    await expect(picture).toHaveAttribute("alt", "Archangel");
    // Our own tooltip, not the browser's, which waits about a second.
    await expect(page.locator('[title="Archangel"]')).toHaveCount(0);
    await picture.hover();
    const tip = page.getByRole("tooltip");
    await expect(tip).toBeVisible({ timeout: 100 });
    await expect(tip).toHaveText("Archangel");
    // Above the picture, and inside the window.
    const tipBox = (await tip.boundingBox())!;
    const pictureBox = (await picture.boundingBox())!;
    expect(tipBox.y + tipBox.height).toBeLessThanOrEqual(pictureBox.y + 0.5);
    expect(tipBox.x).toBeGreaterThanOrEqual(0);
    // The count sits right after its picture, not at the far edge of the column.
    const countBox = (await first.locator(".count").boundingBox())!;
    expect(countBox.x - (pictureBox.x + pictureBox.width)).toBeLessThanOrEqual(10);
    // Moving off the picture hides the tooltip.
    await page.mouse.move(1, 1);
    await expect(tip).toHaveCount(0);
    // A picture at the window's very edge keeps its tooltip inside the window.
    await picture.evaluate((img) => {
        const grid = img.closest("section")!.parentElement!;
        grid.style.transform = `translateX(${2 - img.getBoundingClientRect().left}px)`;
    });
    await picture.hover();
    const edgeTip = (await page.getByRole("tooltip").boundingBox())!;
    expect(edgeTip.x).toBeGreaterThanOrEqual(0);
});

test("an Army composition creature without a picture shows its name, cut short to fit", async ({ page }) => {
    await choose(page, CREATURES);
    await showChart(page, "mainHeroArmyValue");
    await page.evaluate(() => {
        const key = "h3thievesguild.lastGame.v1";
        const game = JSON.parse(localStorage.getItem(key)!);
        const first = game.dataset.players.find((p: { id: string }) => p.id === "red").creatures[1][0];
        first.icon = null;
        first.name = "A creature with a very long name indeed";
        localStorage.setItem(key, JSON.stringify(game));
    });
    await page.reload();
    await page.getByTestId("next-chart").click();
    const box = page.getByTestId("composition-red").locator("li").first().locator(".no-picture");
    await expect(box).toHaveText("A creature with a very long name indeed");
    await expect(box).toHaveAttribute("title", "A creature with a very long name indeed");
    // One line, cut short with "…": text-overflow works only on a block, not on a flex box.
    const style = await box.evaluate((b) => {
        const s = getComputedStyle(b);
        const inside = b.closest("li")!.getBoundingClientRect().right <= b.closest("section")!.getBoundingClientRect().right + 0.5;
        return { display: s.display, textOverflow: s.textOverflow, whiteSpace: s.whiteSpace, cut: b.scrollWidth > b.clientWidth, height: b.getBoundingClientRect().height, inside };
    });
    expect(style).toEqual({ display: "block", textOverflow: "ellipsis", whiteSpace: "nowrap", cut: true, height: 32, inside: true });
});

test("the Kingdom army strength strip chooses the Army composition day", async ({ page }) => {
    await page.setViewportSize({ width: 1024, height: 768 });
    await choose(page, longGame());
    await showChart(page, "mainHeroArmyValue");
    await page.getByTestId("next-chart").click();
    await expect(page.getByRole("heading", { name: "Army composition", level: 2 })).toBeVisible();
    const strip = page.getByTestId("strength-strip");
    const shownDay = page.getByTestId("day-shown");
    await expect(shownDay).toHaveText("Day 63");
    // A line per player shown, and a line on the day shown, as the chart holds them.
    const errors: string[] = [];
    page.on("pageerror", (error) => errors.push(error.message));
    await expect(strip).toHaveAttribute("data-series", "red,blue,tan,green,orange,purple,teal");
    await expect(strip).toHaveAttribute("data-day-line", "62");
    // For screen readers, the day as the page shows it.
    await expect(strip).toHaveAttribute("aria-valuetext", "Day 63");
    // A right-click does not choose a day.
    const box = (await strip.boundingBox())!;
    const y = box.y + box.height / 2;
    await page.mouse.click(box.x + 4, y, { button: "right" });
    await page.keyboard.press("Escape");
    await expect(shownDay).toHaveText("Day 63");
    // Clicking near the left edge shows the first day, and the day line moves there.
    await page.mouse.click(box.x + 4, y);
    await expect(shownDay).toHaveText("Day 1");
    await expect(strip).toHaveAttribute("data-day-line", "0");
    await expect(strip).toHaveAttribute("aria-valuetext", "Day 1");
    // Dragging to the right moves the day forward, the columns following.
    const dayNumber = async () => Number((await shownDay.textContent())!.replace("Day ", ""));
    await page.mouse.move(box.x + 4, y);
    await page.mouse.down();
    await page.mouse.move(box.x + box.width * 0.3, y, { steps: 5 });
    await expect.poll(dayNumber).toBeGreaterThan(5);
    const partway = await dayNumber();
    await page.mouse.move(box.x + box.width * 0.7, y, { steps: 5 });
    await page.mouse.up();
    await expect.poll(dayNumber).toBeGreaterThan(partway);
    const dragged = await dayNumber();
    // With the strip focused, the arrow keys step through the days, not the charts.
    await strip.focus();
    await page.keyboard.press("ArrowLeft");
    await expect(shownDay).toHaveText(`Day ${dragged - 1}`);
    await page.keyboard.press("ArrowRight");
    await page.keyboard.press("ArrowRight");
    await expect(shownDay).toHaveText(`Day ${dragged + 1}`);
    await expect(page.getByRole("heading", { name: "Army composition", level: 2 })).toBeVisible();
    // Home and End go to the first and last saved day, as for any slider.
    await page.keyboard.press("Home");
    await expect(shownDay).toHaveText("Day 1");
    await page.keyboard.press("End");
    await expect(shownDay).toHaveText("Day 63");
    await expect(strip).toHaveAttribute("data-day-line", "62");
    // Anywhere else, they still step through the charts.
    await page.locator("body").click({ position: { x: 1, y: 1 } });
    await page.keyboard.press("ArrowRight");
    await expect(page.getByTestId("table-heroes")).toHaveCount(1);
    await page.keyboard.press("ArrowLeft");
    await expect(page.getByRole("heading", { name: "Army composition", level: 2 })).toBeVisible();
    // Hiding a player takes their line off the strip as well as their column.
    await page.getByTestId("chip-red").click();
    await expect(strip).toHaveAttribute("data-series", "blue,tan,green,orange,purple,teal");
    await expect(page.getByTestId("composition-red")).toHaveCount(0);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
    // With every player hidden, only the day line is left.
    for (const id of ["blue", "tan", "green", "orange", "purple", "teal"]) {
        await page.getByTestId(`chip-${id}`).click();
    }
    await expect(strip).toHaveAttribute("data-series", "");
    await expect(strip).toHaveAttribute("data-day-line", "62");
    await expect(page.locator(COLUMNS)).toHaveCount(0);
    expect(errors).toEqual([]);
});

test("the Resources chart sums the ticked resources", async ({ page }) => {
    await choose(page, RESOURCES);
    await page.getByTestId("category-select").selectOption("Economy");
    await expect(page.getByTestId("chart-select").locator("option")).toHaveText(["Gold", "Resources"]);
    // Gold's tooltip has the gold picture by each player's gold.
    await page.getByTestId("chart-gold").hover();
    await expect(page.getByTestId("chart-gold").locator("img.tooltip-icon")).toHaveCount(8);
    await showChart(page, "resources");
    await expect(page.getByRole("heading", { name: "Resources", level: 2, exact: true })).toBeVisible();

    // Six boxes in the game's order, all ticked at first.
    const picker = page.getByRole("group", { name: "Resources to add up", exact: true });
    await expect(picker.locator("label")).toHaveText(["Wood", "Mercury", "Ore", "Sulfur", "Crystal", "Gems"]);
    const boxes = picker.getByRole("checkbox");
    await expect(boxes).toHaveCount(6);
    for (const box of await boxes.all()) {
        await expect(box).toBeChecked();
    }
    // Every picture is in the built site and has loaded.
    // (Through a CSS selector: evaluateAll through the role locator crashes Firefox's page.)
    const images = page.locator('[role="group"][aria-label="Resources to add up"] img');
    const widths = () => images.evaluateAll((imgs) => imgs.map((i) => (i as HTMLImageElement).naturalWidth));
    await expect.poll(async () => (await widths()).filter((w) => w > 0)).toHaveLength(6);

    // Red's resources on day 1 (info.txt): 5 mercury and 5 ore, then wood and ore alone: 5.
    const redDay1 = page.getByTestId("table-resources").locator("tbody tr").nth(0).locator("td").nth(0);
    await expect(redDay1).toHaveText("10");
    for (const id of ["mercury", "sulfur", "crystal", "gems"]) {
        await page.getByTestId(`resource-${id}`).uncheck();
    }
    await expect(redDay1).toHaveText("5");

    // The tooltip puts each player on one line: the total, then the ticked resources only, in
    // game order, each with its picture and count.
    const chart = page.getByTestId("chart-resources");
    await chart.hover();
    const pictures = chart.locator("img.tooltip-icon");
    await expect(pictures).toHaveCount(16);
    const sources = await pictures.evaluateAll((imgs) => imgs.map((i) => i.getAttribute("src")));
    expect([...new Set(sources)]).toEqual(["assets/resources/wood.webp", "assets/resources/ore.webp"]);
    expect(sources.slice(0, 2)).toEqual(["assets/resources/wood.webp", "assets/resources/ore.webp"]);
    // Red's name, total, pictures and counts share a line; blue's line is below it.
    const cells = chart.locator(".tooltip-resources > span");
    await expect(cells).toHaveCount(8 * 6);
    await expect(cells.nth(0)).toHaveText("Red:");
    const middles = await cells.evaluateAll((spans) =>
        spans.map((s) => {
            const r = s.getBoundingClientRect();
            return Math.round(r.top + r.height / 2);
        }),
    );
    const red = middles.slice(0, 6);
    expect(Math.max(...red) - Math.min(...red)).toBeLessThanOrEqual(2);
    expect(middles[6]!).toBeGreaterThan(red[0]! + 16);

    // Nothing ticked: a message in place of the chart, and no image to save.
    await page.getByTestId("resource-wood").uncheck();
    await page.getByTestId("resource-ore").uncheck();
    await expect(page.getByTestId("no-resources")).toHaveText("Tick a resource to show it");
    await expect(page.getByTestId("chart-resources")).toHaveCount(0);
    await expect(page.getByTestId("download-chart")).toBeDisabled();
    await expect(page.getByTestId("download-all")).toBeEnabled();

    // The choice is remembered.
    await page.getByTestId("resource-ore").check();
    await page.reload();
    await expect(page.getByTestId("resource-ore")).toBeChecked();
    for (const id of ["wood", "mercury", "sulfur", "crystal", "gems"]) {
        await expect(page.getByTestId(`resource-${id}`)).not.toBeChecked();
    }
    await expect(redDay1).toHaveText("5");
    await expect(page.getByTestId("download-chart")).toBeEnabled();

    // An address naming a single resource, from before there was a Resources chart, shows Resources.
    await page.goto("/#/saves/gold");
    await expect(page.getByTestId("chart-select")).toHaveValue("gold");
    await page.goto("/#/saves/wood");
    await expect(page.getByTestId("chart-select")).toHaveValue("resources");
    await expect(page.getByTestId("table-resources")).toHaveCount(1);
});

test("the Artifacts category shows the ticked classes", async ({ page }) => {
    await choose(page, ARTIFACTS);
    const category = page.getByTestId("category-select");
    await expect(category.locator("option")).toHaveText(["Economy", "Army", "Kingdom", "Artifacts", "Map"]);
    await category.selectOption("Artifacts");
    await expect(page).toHaveURL(/#\/saves\/artifactValue$/);
    await expect(page.getByTestId("chart-select").locator("option")).toHaveText(["Artifact value", "Artifact count", "Best artifact"]);
    await expect(page.getByTestId("chart-description")).toHaveText("Cost of the heroes' artifacts; scrolls by spell level.");

    // Six boxes in class order, all ticked but Combination, without pictures.
    const picker = page.getByRole("group", { name: "Artifact classes to show", exact: true });
    await expect(picker.locator("label")).toHaveText(["Treasure", "Minor", "Major", "Relic", "Combination", "Spell scrolls"]);
    await expect(picker.locator("img")).toHaveCount(0);
    for (const id of ["treasure", "minor", "major", "relic", "scrolls"]) {
        await expect(page.getByTestId(`artifact-class-${id}`)).toBeChecked();
    }
    await expect(page.getByTestId("artifact-class-combination")).not.toBeChecked();

    // Red on day 2 (info.txt): treasure 5,000, minor 14,000, major 66,000, relic 6,000.
    const redDay2 = page.getByTestId("table-artifactValue").locator("tbody tr").nth(1).locator("td").nth(0);
    await expect(redDay2).toHaveText("91,000");
    for (const id of ["treasure", "minor", "major", "scrolls"]) {
        await page.getByTestId(`artifact-class-${id}`).uncheck();
    }
    await expect(redDay2).toHaveText("6,000");

    // After ticking a box, the arrow keys still step through the charts.
    await page.getByTestId("artifact-class-major").check();
    await page.getByTestId("artifact-class-major").focus();
    await page.keyboard.press("ArrowRight");
    await expect(page.getByTestId("table-artifactCount")).toHaveCount(1);
    await expect(page).toHaveURL(/#\/saves\/artifactCount$/);
    // The boxes are shared by the three charts.
    await expect(page.getByTestId("artifact-class-major")).toBeChecked();
    await expect(page.getByTestId("artifact-class-treasure")).not.toBeChecked();
    await page.getByTestId("artifact-class-major").uncheck();

    // Nothing ticked: a message in place of the chart, and no image to save.
    await page.getByTestId("artifact-class-relic").uncheck();
    await expect(page.getByTestId("no-artifact-classes")).toHaveText("Tick a class to show it");
    await expect(page.getByTestId("chart-artifactCount")).toHaveCount(0);
    await expect(page.getByTestId("download-chart")).toBeDisabled();
    await expect(page.getByTestId("download-all")).toBeEnabled();

    // Best artifact names each player's best and shows its picture, loaded.
    for (const id of ["treasure", "minor", "major", "relic", "scrolls"]) {
        await page.getByTestId(`artifact-class-${id}`).check();
    }
    await page.getByTestId("chart-select").selectOption("bestArtifact");
    await expect(page.getByTestId("table-bestArtifact")).toHaveCount(1);
    const chart = page.getByTestId("chart-bestArtifact");
    await chart.hover();
    const pictures = chart.locator('img.tooltip-icon[src^="assets/artifacts/"]');
    await expect.poll(() => pictures.count()).toBeGreaterThan(0);
    await expect
        .poll(async () => (await pictures.evaluateAll((imgs) => imgs.map((i) => (i as HTMLImageElement).naturalWidth))).filter((w) => w > 0).length)
        .toBeGreaterThan(0);
});
