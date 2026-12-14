#!/usr/bin/env node
"use strict";

// Browser checks for the public Morning Starr experience.
// No social account sign-in, messaging, ticket purchase, or production data writes.
const assert = require("node:assert/strict");
const { chromium } = require("playwright");

const baseUrl = process.env.MORNING_STARR_BASE_URL || "http://127.0.0.1:4174/";

async function watchPage(page, label) {
  const errors = [];
  page.on("pageerror", (error) => errors.push(error.message));
  return {
    assertClean() {
      assert.deepEqual(errors, [], `Erreur JavaScript non interceptée sur ${label}.`);
    },
  };
}

async function assertNoHorizontalOverflow(page, label) {
  const diagnostics = await page.evaluate(() => {
    const viewport = document.documentElement.clientWidth;
    const elements = [...document.querySelectorAll("body *")].map((element) => {
      const rect = element.getBoundingClientRect();
      const style = getComputedStyle(element);
      const before = getComputedStyle(element, "::before");
      const after = getComputedStyle(element, "::after");
      const pseudo = (value) => ({
        content: value.content,
        position: value.position,
        left: value.left,
        right: value.right,
        width: value.width,
        transform: value.transform,
      });
      return {
        tag: element.tagName.toLowerCase(),
        id: element.id || "",
        className: typeof element.className === "string" ? element.className : "",
        text: (element.innerText || "").replace(/\\s+/g, " ").slice(0, 100),
        left: Math.round(rect.left),
        right: Math.round(rect.right),
        width: Math.round(rect.width),
        scrollWidth: element.scrollWidth,
        clientWidth: element.clientWidth,
        display: style.display,
        visibility: style.visibility,
        before: pseudo(before),
        after: pseudo(after),
      };
    }).filter((item) =>
      item.display !== "none" &&
      item.visibility !== "hidden" &&
      (item.right > viewport + 2 || item.left < -2 || item.scrollWidth > item.clientWidth + 4)
    ).sort((a, b) => (b.right - viewport) - (a.right - viewport)).slice(0, 15);

    const box = (selector) => {
      const element = document.querySelector(selector);
      if (!element) return null;
      const rect = element.getBoundingClientRect();
      return {
        selector,
        left: Math.round(rect.left),
        right: Math.round(rect.right),
        width: Math.round(rect.width),
        scrollWidth: element.scrollWidth,
        clientWidth: element.clientWidth,
      };
    };
    return {
      viewport,
      windowInnerWidth: window.innerWidth,
      visualViewportWidth: window.visualViewport?.width ?? null,
      screenWidth: window.screen.width,
      documentOffsetWidth: document.documentElement.offsetWidth,
      documentScrollWidth: document.documentElement.scrollWidth,
      bodyClientWidth: document.body.clientWidth,
      bodyScrollWidth: document.body.scrollWidth,
      boxes: [".shell", "header", "#accueil", "#accueil h1", "#accueil .outline", "#accueil .art", ".mobile-ticket"].map(box),
      elements,
    };
  });
  assert(
    diagnostics.documentScrollWidth <= diagnostics.viewport + 2,
    `Débordement horizontal sur ${label}: ${diagnostics.documentScrollWidth}px pour ${diagnostics.viewport}px. Éléments: ${JSON.stringify(diagnostics.elements)}`
  );
}

(async () => {
  const browser = await chromium.launch({ headless: true });
  try {
    const context = await browser.newContext({
      viewport: { width: 390, height: 844 },
      isMobile: true,
      hasTouch: true,
    });

    // French intro -> home page -> official hub.
    const home = await context.newPage();
    const homeErrors = await watchPage(home, "Morning Starr");
    const homeResponse = await home.goto(baseUrl, { waitUntil: "domcontentloaded", timeout: 60_000 });
    assert(homeResponse && homeResponse.ok(), "Le site Morning Starr ne répond pas.");
    await home.locator("#introScreen").waitFor({ state: "visible" });
    assert.equal(await home.locator("#langSelect").inputValue(), "fr", "Le français doit être sélectionné par défaut.");
    assert(await home.locator("#enterButton").evaluate((element) => element.classList.contains("ready")), "L'entrée doit être disponible dès la première visite.");
    assert.equal(await home.locator("#enterButton").innerText(), "ENTRER DANS L’UNIVERS");
    assert.equal(await home.locator(".ms-hero").count(), 1, "Le hero éditorial doit être présent.");
    assert.equal(await home.locator(".ms-section-nav a").count(), 5, "La navigation par rubriques doit être disponible.");
    assert.equal(
      await home.locator('link[rel="stylesheet"][href="assets/morning-starr-pro.css"]').count(),
      1,
      "La feuille de style éditoriale Morning Starr n'est pas référencée."
    );
    await home.waitForFunction(
      () => Boolean(document.querySelector('link[href="assets/morning-starr-pro.css"]')?.sheet),
      null,
      { timeout: 10_000 }
    );
    const displayFont = await home.locator("#animatedTitle").evaluate((element) =>
      getComputedStyle(element).fontFamily
    );
    assert.match(displayFont, /Space Grotesk/i, "La typographie de marque doit utiliser Space Grotesk.");
    await home.locator("#enterButton").click();
    await home.waitForFunction(
      () => getComputedStyle(document.querySelector("#appContainer")).display !== "none",
      null,
      { timeout: 10_000 }
    );
    assert(await home.locator(".ms-hero-secondary").isVisible(), "Le lien du centre officiel du hero n'est pas visible.");
    await assertNoHorizontalOverflow(home, "la page principale");
    await home.setViewportSize({ width: 320, height: 740 });
    await assertNoHorizontalOverflow(home, "la page principale sur écran 320px");
    await home.setViewportSize({ width: 390, height: 844 });

    // Keyboard can open a card; the section navigation restores the main view.
    const firstCard = home.locator("#socialGrid .card").first();
    assert.equal(await firstCard.getAttribute("role"), "button");
    assert.equal(await firstCard.getAttribute("tabindex"), "0");
    await firstCard.focus();
    await firstCard.press("Enter");
    assert.equal(await home.locator("#detailView").evaluate((node) => getComputedStyle(node).display), "block");
    await home.locator('.ms-section-nav a[href="#header-social"]').click();
    assert.notEqual(await home.locator("#detailView").evaluate((node) => getComputedStyle(node).display), "block");
    assert(await home.locator("#header-social").isVisible(), "La navigation doit ramener aux rubriques.");
    homeErrors.assertClean();

    await home.locator(".ms-hero-secondary").click();
    await home.waitForURL("**/hub/");
    assert(await home.getByRole("heading", { name: /Un seul univers/i }).isVisible(), "Le hub officiel ne s'ouvre pas.");
    for (const href of [
      "https://www.tiktok.com/@bigmorning_starr",
      "https://www.youtube.com/channel/UCoSHC89t7-sZjrKKsbKDx9w",
      "https://kkamako69-source.github.io/punchi-battle/?utm_source=morning_starr_hub&utm_medium=owned_media&utm_campaign=community",
      "../smoke-party/",
    ]) {
      assert(await home.locator(`a[href="${href}"]`).count(), `Lien du hub absent: ${href}`);
    }
    await assertNoHorizontalOverflow(home, "le centre officiel");
    homeErrors.assertClean();

    // Lingala option -> localized interface controls.
    const lingala = await context.newPage();
    const lingalaErrors = await watchPage(lingala, "Morning Starr en Lingala");
    await lingala.goto(baseUrl, { waitUntil: "domcontentloaded", timeout: 60_000 });
    await lingala.locator("#langSelect").selectOption("ln");
    assert.equal(await lingala.locator("#enterButton").innerText(), "KOTA");
    await lingala.locator("#enterButton").click();
    await lingala.waitForFunction(
      () => getComputedStyle(document.querySelector("#appContainer")).display !== "none",
      null,
      { timeout: 10_000 }
    );
    assert.equal(await lingala.locator("#backBtn").innerText(), "ZONGA");
    await assertNoHorizontalOverflow(lingala, "l'introduction Lingala");
    lingalaErrors.assertClean();

    // Smoke Party mobile menu and ticket information (do not activate WhatsApp purchase links).
    const event = await context.newPage();
    const eventErrors = await watchPage(event, "Smoke Party");
    const eventResponse = await event.goto(baseUrl + "smoke-party/", {
      waitUntil: "domcontentloaded",
      timeout: 60_000,
    });
    assert(eventResponse && eventResponse.ok(), "La page Smoke Party ne répond pas.");
    await event.locator("#menuToggle").click();
    assert.equal(await event.locator("#menuToggle").getAttribute("aria-expanded"), "true");
    await event.getByRole("link", { name: "Tickets", exact: true }).click();
    await event.waitForURL("**/#tickets");
    assert.equal(await event.locator("#menuToggle").getAttribute("aria-expanded"), "false");
    assert(await event.getByText("2 000 FCFA", { exact: true }).isVisible(), "Tarif Standard absent.");
    assert(await event.getByText("5 000 FCFA", { exact: true }).isVisible(), "Tarif VIP absent.");
    await assertNoHorizontalOverflow(event, "la billetterie Smoke Party");
    eventErrors.assertClean();

    console.log(
      "OK : intro française, hub et liens, contrôles Lingala, menu mobile Smoke Party, " +
      "tarifs Standard/VIP et absence d'erreurs JavaScript / débordement horizontal. " +
      "Aucune connexion sociale ni commande n'a été effectuée."
    );
  } finally {
    await browser.close();
  }
})().catch((error) => {
  console.error("ÉCHEC du test navigateur Morning Starr :", error);
  process.exitCode = 1;
});
