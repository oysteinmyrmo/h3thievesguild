import { expect, test, type Page } from "@playwright/test";
import { readFileSync } from "node:fs";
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
        "Kingdom army strength", "Best creature", "Strongest hero army strength", "Main hero army strength",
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
    // From the last Army chart into the next category, and back.
    await page.keyboard.press("ArrowRight");
    await expect(page.getByTestId("table-heroes")).toHaveCount(1);
    await expect(page).toHaveURL(/#\/saves\/heroes$/);
    await expect(page.getByTestId("category-select")).toHaveValue("Kingdom");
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
