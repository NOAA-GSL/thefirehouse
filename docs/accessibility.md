# Accessibility

WCAG 2.1 AA / Section 508 is a hard requirement (creative brief §9.2), and the
translucent surface treatment is exactly where that usually goes wrong. The rule
the design holds to is **glass provides depth, never contrast**: the page backdrop
is deliberately bounded, and every panel alpha is chosen so text clears AA against
the worst-case composite rather than against the panel colour. Blur is decoration
on top of a surface that already passes.

Three fallbacks drop to fully opaque surfaces — `prefers-reduced-transparency`,
`prefers-contrast: more`, and `@supports not (backdrop-filter)`.

Two audits, complementary:

```bash
node scripts/check-contrast.mjs      # the token system, incl. UI contrast (1.4.11)
```

```js
// scripts/audit-contrast-live.js — paste into the browser console
fhAudit();                 // current theme
await fhAuditBothThemes(); // light and dark
```

The static script proves the palette is sound and runs without a browser. The live
walk reads computed styles off real DOM nodes and catches what a token audit cannot
— cascade bugs, hardcoded component colours, unaccounted translucent ancestors. Run
both; they have caught different things.

Current state (14 November): the token audit passes. The live walk passes on every
route in dark, at rest and with `prefers-contrast: more` or
`prefers-reduced-transparency: reduce`. In light it flags the landing page only: the
coverage map's GACC codes, drawn with a halo over the basemap tiles, and, except with
reduced transparency, the hero and stats band, whose dark background is an image. The
walk can't see the halo and tiles, or the image (the known limitation at the top of
`scripts/audit-contrast-live.js`). Measured against the background pixels as drawn,
the hero's and stats' text is 6.45:1 at the lowest (AA needs 4.5:1); the codes'
contrast against their halo wasn't measured. The walk flags the same on the plugin's
landing page, explorer and quick look, inside GSL's header and footer, and nothing
more. Phase 6's admin screens were reviewed by the Section 508 specialist change by
change, not audited as a whole; Phase 8's screen-reader audit covers them. So with
Phase 7a's survey form at `/firehouse/submit/` and its Settings section: the form has
no React counterpart, so `npm run reference` and `plugin:compare` don't cover it; the
Section 508 specialist reviewed it in its pull requests (#62, #68), and the audit
includes it. Phase 7b's Analyze results, on FireHouse → Synthesis, and its prompt on
Settings went to the AI service's reviewers in their pull requests (#71, #76); the
Section 508 specialist reviewed them at Phase 7b's close (#78), whose fixes are in, and
the audit includes them too.
