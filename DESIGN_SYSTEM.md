# Morning Starr Morgan — design system

## Brand direction

Morning Starr is an artist and creative universe spanning music, fashion, visual art, research and community. Its interface should feel like a premium independent-artist portfolio: cinematic but readable, expressive but disciplined, futuristic without looking like a game dashboard.

The visual identity keeps the established nocturnal canvas, cyan, gold and rose accents, while reducing constant animation, excessive glow and repeated sci-fi typography.

## Design tokens

| Role | Token | Value |
|---|---|---|
| Canvas | `--clr-bg` | `#07090e` |
| Card surface | `--clr-bg-card` | `#121923` |
| Signal cyan | `--clr-accent` | `#57e5df` |
| Warm highlight | `--clr-gold` | `#e7c27a` |
| Rose accent | `--clr-rose` | `#e66b91` |
| Main text | `--clr-text` | `#f4f1eb` |

## Typography and hierarchy

- Space Grotesk carries navigation, headings and interface text.
- Playfair Display is reserved for quotes and expressive editorial moments.
- Headings use concise line lengths and strong negative tracking.
- Section headings remain small, uppercase and consistently spaced; content titles do the visual work.

## Page patterns

- The language selector remains available in French, English and Lingala; French is preselected so first-time visitors can enter without an extra selection step.
- The official home keeps the Smoke Party feature but presents it as an editorial event card rather than a competing banner.
- Content sections use a consistent two-column desktop grid and a single-column mobile layout.
- Detail views use one clear surface, image, title, source link and supporting content.
- The official link hub remains the canonical destination for social links and projects.

## Responsive and accessible behavior

- The home page is tested at 390px and 320px widths.
- Cards and the event feature must not force horizontal scrolling.
- Focus indicators use the warm gold brand token.
- Continuous shimmer and pulsing on the intro logo/title are removed; reduced-motion preferences remain supported.
- The existing navigation, language switching, link destinations, event menu, and ticket price content are not changed by the visual layer.

## Implementation

`brand-experience.css` is the single loaded identity layer after the inline foundation styles. It centralizes the editorial home, navigation, event card and responsive system without changing the translation data, page routing, event links or social destinations. Keep new layout rules in this file instead of adding more scattered inline styles.

## Regression checks

The Playwright smoke test verifies stylesheet loading, the Space Grotesk display font, French/Lingala entry, the official hub links, Smoke Party navigation and ticket details, no JavaScript errors, and no horizontal overflow at 390px and 320px.


## Editorial landing and section navigation

- The home page opens with a short editorial hero using the official monogram rather than an invented portrait.
- The section bar links to social channels, innovation, discoveries, knowledge and Smoke Party.
- If a visitor opens a detail card and then chooses a section link, the detail view is closed before the anchor navigation.
- Cards can be opened by mouse, Enter or Space; their images are lazy-loaded and decoded asynchronously.
- Particle decoration is reduced and disabled when the device requests reduced motion.
