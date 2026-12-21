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

test("handicaps give exact shares, with only Tan's transfer", async ({ page }) => {
    await openHandicap(page);
    await setHandicaps(page, [6, 2, 10]);
    await expect(page.getByTestId("result-0")).toContainText("7000 gold");
    await expect(page.getByTestId("result-0")).toContainText("Day 1 marketplace: Yes");
    // No 1-unit transfer from Red, as the C++ tool's float error gives: only Tan's.
    await expect(page.getByTestId("transfer-2-1")).toHaveText(
        "Transfer to Blue (Player 2): 5320 gold, 11 normal resource, 12 magic resource",
    );
    await expect(page.locator("[data-testid^=transfer-]")).toHaveCount(1);
});

test("Impossible shares nothing, and says so", async ({ page }) => {
    const note = page.getByText("Everyone starts with nothing at Impossible, so nothing is shared.");
    await openHandicap(page);
    await setHandicaps(page, [0, 2, 5]);
    await expect(page.locator("[data-testid^=transfer-]")).not.toHaveCount(0);
    await expect(note).toHaveCount(0);
    await page.getByTestId("difficulty").selectOption("impossible");
    await expect(note).toBeVisible();
    await expect(page.locator("[data-testid^=transfer-]")).toHaveCount(0);
    for (const i of [0, 1, 2]) {
        const result = page.getByTestId(`result-${i}`);
        await expect(result).toContainText("0 gold");
        await expect(result).not.toContainText("-");
    }
    await page.getByTestId("difficulty").selectOption("expert");
    await expect(note).toHaveCount(0);
});

test("an in-game handicap cuts the player's start", async ({ page }) => {
    await openHandicap(page);
    const red = page.getByLabel("Red in-game handicap");
    await expect(red).toHaveAttribute("data-testid", "player-in-game-0");
    await expect(red).toHaveValue("none");
    await expect(page.getByText("In-game handicap", { exact: true })).toBeVisible();
    await page.getByTestId("player-in-game-0").selectOption({ label: "Severe handicap" });
    const result = page.getByTestId("result-0");
    await expect(result).toContainText("4000 gold");
    await expect(result).toContainText("9 normal resource");
    await expect(result).toContainText("8 magic resource");
    await expect(result).toContainText("Day 1 marketplace: No");
    await expect(page.getByTestId("result-1")).toContainText("7000 gold");
    await expect(page.locator("[data-testid^=transfer-]")).toHaveCount(0);
});

test("the in-game handicap wraps in a narrow space instead of widening the page", async ({ page }) => {
    await openHandicap(page);
    await page.getByTestId("player-count").selectOption("8");
    // The app shell keeps a 960 px minimum width until the phone layout, so give the calculator
    // 360 px of its own, as a phone would.
    const fits = await page.evaluate(() => {
        const main = document.querySelector<HTMLElement>("main")!;
        main.style.width = "360px";
        main.style.boxSizing = "border-box";
        const name = document.querySelector('[data-testid="player-name-5"]')!.getBoundingClientRect();
        const inGame = document.querySelector('[data-testid="player-in-game-5"]')!.getBoundingClientRect();
        return {
            overflow: main.scrollWidth - main.clientWidth,
            inside: inGame.right <= main.getBoundingClientRect().right,
            below: inGame.top >= name.bottom,
        };
    });
    expect(fits).toEqual({ overflow: 0, inside: true, below: true });
});

test("the inputs are remembered, and Reset sets the defaults back", async ({ page }) => {
    await openHandicap(page);
    await page.getByTestId("difficulty").selectOption("hard");
    await page.getByTestId("player-count").selectOption("4");
    await page.getByTestId("player-name-3").fill("Dora");
    await setHandicaps(page, [0, 0, 0, 5]);
    await page.getByTestId("player-in-game-3").selectOption("mild");
    await page.reload();
    await expect(page.getByTestId("result-0")).toBeVisible();
    await expect(page.getByTestId("difficulty")).toHaveValue("hard");
    await expect(page.getByTestId("player-count")).toHaveValue("4");
    await expect(page.getByTestId("player-name-3")).toHaveValue("Dora");
    await expect(page.getByTestId("player-handicap-3")).toHaveValue("0.5");
    await expect(page.getByTestId("player-in-game-3")).toHaveValue("mild");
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
    await page.getByTestId("player-count").selectOption("4");
    await expect(page.getByTestId("player-in-game-3")).toHaveValue("none");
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

test("randomising the turn order keeps each name with its handicap and in-game handicap", async ({ page }) => {
    await openHandicap(page);
    for (const [i, name] of ["Ann", "Ben", "Cid"].entries()) {
        await page.getByTestId(`player-name-${i}`).fill(name);
    }
    await setHandicaps(page, [1, 4, 9]);
    await page.getByTestId("player-in-game-1").selectOption("mild");
    await page.getByTestId("player-in-game-2").selectOption("severe");
    await page.getByTestId("randomise").click();
    const players = [];
    for (const i of [0, 1, 2]) {
        const name = await page.getByTestId(`player-name-${i}`).inputValue();
        const handicap = await page.getByTestId(`player-handicap-${i}`).inputValue();
        const inGame = await page.getByTestId(`player-in-game-${i}`).inputValue();
        players.push(`${name} ${handicap} ${inGame}`);
    }
    expect(players.sort()).toEqual(["Ann 0.1 none", "Ben 0.4 mild", "Cid 0.9 severe"]);
});
