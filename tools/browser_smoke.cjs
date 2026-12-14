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
        overflowX: style.overflowX,
        display: style.display,
        visibility: style.visibility,
        before: pseudo(before),
        after: pseudo(after),
      };
    }).filter((item) =>
      item.display !== "none" &&
      item.visibility !== "hidden" &&
      (item.right > viewport + 2 ||
       item.left < -2 ||
       (item.scrollWidth > item.clientWidth + 4 && !["auto", "scroll"].includes(item.overflowX)))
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
    assert.equal(await home.locator("#langSelect").inputValue(), "fr", "Le français doit être la langue initiale.");
    assert((await home.locator("#enterButton").getAttribute("class") || "").includes("ready"), "L'entrée doit être accessible sans choix préalable de langue.");
    await home.locator("#enterButton").click();
    await home.waitForFunction(
      () => getComputedStyle(document.querySelector("#appContainer")).display !== "none",
      null,
      { timeout: 10_000 }
    );
    assert(await home.locator(".ms-nav-links .ms-nav-cta").isVisible(), "Le lien du centre officiel n'est pas visible.");
    assert(await home.locator(".ms-hero").isVisible(), "La nouvelle présentation Morning Starr n'est pas visible.");
    assert(await home.locator("#ms-category-nav").isVisible(), "La navigation des rubriques n'est pas visible.");
    assert(await home.locator("#ms-hero-title").innerText().then((text) => /Morning Starr.*Morgan/s.test(text)), "Le titre principal de l'artiste est absent.");
    for (const id of ["header-social", "header-edu", "header-loc", "header-innov", "header-specimen", "header-news"]) {
      assert(await home.locator(`.ms-category-nav a[href="#${id}"]`).count(), `La rubrique ${id} n'est pas accessible depuis la navigation.`);
    }
    await assertNoHorizontalOverflow(home, "la page principale");

    const firstCard = home.locator("#socialGrid .card").first();
    await firstCard.waitFor({ state: "visible" });
    await firstCard.focus();
    await firstCard.press("Enter");
    assert(await home.locator("#detailView").isVisible(), "La fiche d'un élément ne s'ouvre pas au clavier.");
    assert(await home.locator("#ms-home").isHidden(), "La couverture doit se masquer pendant l'ouverture d'une fiche.");
    assert(await home.locator("#ms-category-nav").isHidden(), "La navigation des rubriques doit se masquer dans une fiche.");
    assert(await home.locator(".ms-featured-event").isHidden(), "L'événement vedette doit se masquer pendant l'ouverture d'une fiche.");
    await home.locator("#backBtn").click();
    await home.waitForFunction(() => {
      const hero = document.querySelector("#ms-home");
      const sectionNav = document.querySelector("#ms-category-nav");
      return hero && sectionNav &&
        getComputedStyle(hero).display === "grid" &&
        getComputedStyle(sectionNav).display === "flex";
    }, null, { timeout: 5_000 });
    assert(await home.locator("#ms-home").isVisible(), "La couverture ne revient pas avec le bouton Retour.");
    assert(await home.locator("#ms-category-nav").isVisible(), "La navigation ne revient pas avec le bouton Retour.");
    assert(await home.locator(".ms-featured-event").isVisible(), "L'événement vedette ne revient pas avec le bouton Retour.");
    homeErrors.assertClean();

    await home.locator(".ms-nav-links .ms-nav-cta").click();
    await home.waitForURL("**/hub/");
    assert(await home.getByRole("heading", { name: /Un seul univers/i }).isVisible(), "Le hub officiel ne s'ouvre pas.");
    for (const href of [
      "https://www.instagram.com/morganmorgunshted/",
      "https://www.tiktok.com/@bigmorning_starr",
      "https://www.youtube.com/channel/UCoSHC89t7-sZjrKKsbKDx9w",
      "https://kkamako69-source.github.io/punchi-battle/?utm_source=morning_starr_hub&utm_medium=owned_media&utm_campaign=community",
      "../smoke-party/",
    ]) {
      assert(await home.locator(`a[href="${href}"]`).count(), `Lien du hub absent: ${href}`);
    }
    assert(
      !(await home.getByText(/compte Instagram d'origine est momentanément indisponible/i).count()),
      "Le hub ne doit plus afficher un ancien statut Instagram."
    );
    assert(await home.getByRole("heading", { name: "Instagram", exact: true }).isVisible(), "La carte Instagram n'est pas visible dans le hub.");
    await assertNoHorizontalOverflow(home, "le centre officiel");
    homeErrors.assertClean();

    // Lingala option -> localized interface controls.
    const lingala = await context.newPage();
    const lingalaErrors = await watchPage(lingala, "Morning Starr en Lingala");
    await lingala.emulateMedia({ reducedMotion: "reduce" });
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
    assert((await lingala.locator("#ms-hero-lead").innerText()).startsWith("Mokili"), "Le texte principal du hero n'est pas traduit en Lingala.");
    assert.equal(await lingala.locator('[data-ms-copy="navHub"]').innerText(), "Esika ya officiel ↗");
    assert.equal(await lingala.locator("#particleContainer .particle").count(), 0, "Les particules doivent être désactivées en mode réduction des animations.");
    await assertNoHorizontalOverflow(lingala, "l'introduction Lingala");
    lingalaErrors.assertClean();

    // English landing copy remains available through the language gate.
    const english = await context.newPage();
    const englishErrors = await watchPage(english, "Morning Starr in English");
    await english.goto(baseUrl, { waitUntil: "domcontentloaded", timeout: 60_000 });
    await english.locator("#langSelect").selectOption("en");
    await english.locator("#enterButton").click();
    await english.waitForFunction(
      () => getComputedStyle(document.querySelector("#appContainer")).display !== "none",
      null,
      { timeout: 10_000 }
    );
    assert((await english.locator("#ms-hero-lead").innerText()).startsWith("A universe"), "The English hero copy is not localized.");
    assert.equal(await english.locator('[data-ms-copy="navHub"]').innerText(), "Official hub ↗");
    await assertNoHorizontalOverflow(english, "the English landing page");
    englishErrors.assertClean();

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
