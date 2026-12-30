import { test, expect } from "@playwright/test";

test.describe("Cross-browser smoke (Firefox & WebKit)", () => {
  test("renders standalone /signin, blocks private /today, toggles dark theme cleanly", async ({ page }) => {
    const consoleErrors: string[] = [];
    page.on("console", (msg) => {
      if (msg.type() === "error") consoleErrors.push(msg.text());
    });

    await page.goto("/signin");
    await expect(page.getByRole("heading", { level: 1 })).toContainText("Calm clarity");
    await expect(page.getByRole("button", { name: /Continue with Google/i })).toBeVisible();

    // Verify theme toggle (M17) works without errors
    await page.getByRole("button", { name: /Switch to dark theme/i }).click();
    await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
    await page.getByRole("button", { name: /Switch to light theme/i }).click();
    await expect(page.locator("html")).toHaveAttribute("data-theme", "light");

    // Verify unauthenticated /today fails closed
    await page.goto("/today");
    await expect(page.getByText("Sign in required")).toBeVisible();

    // Verify zero horizontal overflow on 390px mobile
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/signin");
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth + 1
    );
    expect(overflow).toBe(false);

    // Filter benign emulator abort logs only
    const fatal = consoleErrors.filter(
      (e) => !/ERR_ABORTED|NS_BINDING_ABORTED|Cancelled|offline/i.test(e)
    );
    expect(fatal).toEqual([]);
  });
});
