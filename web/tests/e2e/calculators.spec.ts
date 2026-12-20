import { expect, test, type Page } from "@playwright/test";

test.beforeEach(async ({ page }) => {
    await page.goto("/");
    await page.evaluate(() => localStorage.clear());
});

/** Open the Handicap calculator and wait for its first results. */
async function openHandicap(page: Page) {
    await page.goto("/#/calculators/handicap");
    await expect(page.getByTestId("result-0")).toBeVisible();
}

async function setHandicaps(page: Page, tenths: number[]) {
    for (const [i, t] of tenths.entries()) {
        await page.getByTestId(`player-handicap-${i}`).selectOption((t / 10).toFixed(1));
    }
}

test("the sidebar opens the calculators, which list Handicap", async ({ page }) => {
    await page.goto("/#/saves");
    const menu = page.getByRole("navigation", { name: "Main" });
    await menu.getByRole("link", { name: "Calculators" }).click();
    await expect(page).toHaveURL(/#\/calculators$/);
    await expect(page.getByRole("heading", { name: "Calculators", level: 1 })).toBeVisible();
    await expect(menu.getByRole("link", { name: "Calculators" })).toHaveAttribute("aria-current", "page");
    // Only built calculators are listed: no "coming soon" entries.
    const list = page.getByRole("main").getByRole("listitem");
    await expect(list).toHaveCount(1);
    await expect(list.getByRole("link")).toHaveText(["Handicap"]);
    await page.getByRole("link", { name: "Handicap" }).click();
    await expect(page).toHaveURL(/#\/calculators\/handicap$/);
    await expect(page.getByRole("heading", { name: "Handicap", level: 1 })).toBeVisible();
    await expect(menu.getByRole("link", { name: "Calculators" })).toHaveAttribute("aria-current", "page");
    await expect(page.getByText("Based on the Handicap tool in homm3webtools by Stephen Sheehy.")).toBeVisible();
});

test("an unknown calculator shows the list", async ({ page }) => {
    await page.goto("/#/calculators/nothing");
    await expect(page.getByRole("heading", { name: "Calculators", level: 1 })).toBeVisible();
    await expect(page.getByRole("link", { name: "Handicap" })).toBeVisible();
});

test("the defaults are Expert and three players, with no marketplace and no transfers", async ({ page }) => {
    await openHandicap(page);
    await expect(page.getByTestId("difficulty")).toHaveValue("expert");
    await expect(page.getByTestId("player-count")).toHaveValue("3");
    await expect(page.locator("[data-testid^=player-name-]")).toHaveCount(3);
    await expect(page.locator("[data-testid^=result-]")).toHaveCount(3);
    for (const i of [0, 1, 2]) {
        const result = page.getByTestId(`result-${i}`);
        await expect(result).toContainText("Day 1 marketplace: No");
        await expect(result).toContainText("7000 gold");
        await expect(result).toContainText("15 normal resource");
        await expect(result).toContainText("16 magic resource");
    }
    await expect(page.getByTestId("result-0")).toContainText("Player 1 (Red)");
    await expect(page.locator("[data-testid^=transfer-]")).toHaveCount(0);
});

test("handicaps give the C++ tool's results and transfers", async ({ page }) => {
    await openHandicap(page);
    await setHandicaps(page, [6, 2, 10]);
    await expect(page.getByTestId("result-0")).toContainText("6999 gold");
    await expect(page.getByTestId("result-0")).toContainText("Day 1 marketplace: Yes");
    // Red's 1-unit transfer from rounding, which phase 2 removes, and Tan's real one.
    await expect(page.getByTestId("transfer-0-1")).toHaveText(
        "Transfer to Blue (Player 2): 1 gold, 1 normal resource, 1 magic resource",
    );
    await expect(page.getByTestId("transfer-2-1")).toHaveText(
        "Transfer to Blue (Player 2): 5320 gold, 11 normal resource, 12 magic resource",
    );
    await expect(page.locator("[data-testid^=transfer-]")).toHaveCount(2);
});

test("the inputs are remembered, and Reset sets the defaults back", async ({ page }) => {
    await openHandicap(page);
    await page.getByTestId("difficulty").selectOption("hard");
    await page.getByTestId("player-count").selectOption("4");
    await page.getByTestId("player-name-3").fill("Dora");
    await setHandicaps(page, [0, 0, 0, 5]);
    await page.reload();
    await expect(page.getByTestId("result-0")).toBeVisible();
    await expect(page.getByTestId("difficulty")).toHaveValue("hard");
    await expect(page.getByTestId("player-count")).toHaveValue("4");
    await expect(page.getByTestId("player-name-3")).toHaveValue("Dora");
    await expect(page.getByTestId("player-handicap-3")).toHaveValue("0.5");
    await expect(page.getByTestId("result-3")).toContainText("Dora (Green)");
    // Fewer players and back keeps the players in between.
    await page.getByTestId("player-count").selectOption("2");
    await expect(page.locator("[data-testid^=player-name-]")).toHaveCount(2);
    await page.getByTestId("player-count").selectOption("4");
    await expect(page.getByTestId("player-name-3")).toHaveValue("Dora");
    await page.getByTestId("reset").click();
    await expect(page.getByTestId("difficulty")).toHaveValue("expert");
    await expect(page.getByTestId("player-count")).toHaveValue("3");
    await expect(page.getByTestId("player-name-0")).toHaveValue("Player 1");
    await expect(page.getByTestId("player-handicap-0")).toHaveValue("0.0");
    await page.reload();
    await expect(page.getByTestId("result-0")).toBeVisible();
    await expect(page.getByTestId("difficulty")).toHaveValue("expert");
});

test("a name shows as typed, markup and braces included", async ({ page }) => {
    await openHandicap(page);
    await page.getByTestId("player-name-1").fill("<b>{x}</b>");
    await setHandicaps(page, [6, 0, 0]);
    await expect(page.getByTestId("result-1")).toContainText("<b>{x}</b> (Blue)");
    await expect(page.getByTestId("transfer-0-1")).toContainText("Transfer to Blue (<b>{x}</b>)");
    await expect(page.getByTestId("result-1").locator("b")).toHaveCount(0);
});

test("randomising the turn order keeps each name with its handicap", async ({ page }) => {
    await openHandicap(page);
    for (const [i, name] of ["Ann", "Ben", "Cid"].entries()) {
        await page.getByTestId(`player-name-${i}`).fill(name);
    }
    await setHandicaps(page, [1, 4, 9]);
    await page.getByTestId("randomise").click();
    const pairs = [];
    for (const i of [0, 1, 2]) {
        const name = await page.getByTestId(`player-name-${i}`).inputValue();
        const handicap = await page.getByTestId(`player-handicap-${i}`).inputValue();
        pairs.push(`${name} ${handicap}`);
    }
    expect(pairs.sort()).toEqual(["Ann 0.1", "Ben 0.4", "Cid 0.9"]);
});
