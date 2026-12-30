# Web fonts

Optional recipe for a website with its own fonts. Until a font arrives, the browser draws the text in another one. The words then change their width, so a menu can jump a little on every page change. This recipe keeps the text still.

Adopt it when the project loads web fonts and is not a Next.js app: `next/font` already preloads the fonts and matches the stand-in font. It matters most on sites with full page loads, such as Astro without client-side navigation, because there every page change draws the header again.

It has three parts. Use all of them; each covers a case that the others miss.

| Part | What it does | When it helps |
| --- | --- | --- |
| Preload | The browser asks for the fonts together with the page, not after reading the styles. | First visit |
| Matching stand-in | Arial, scaled to the font's measures, stands in until the font arrives. | Slow connection |
| Long caching | The browser keeps the font files and does not ask about them again. | Every later page |

## Astro

Astro's built-in fonts do the first two parts. Name the fonts in `astro.config.mjs`:

```js
import { defineConfig, fontProviders } from 'astro/config'

export default defineConfig({
  fonts: [
    {
      provider: fontProviders.fontsource(),
      name: 'Inter',
      cssVariable: '--font-text',
      weights: ['100 900'],
      styles: ['normal'],
      subsets: ['latin', 'latin-ext'],
      fallbacks: ['Arial', 'sans-serif'],
    },
  ],
})
```

Then put each font into the `<head>` of the shared layout and use its variable in the styles (`font-family: var(--font-text)`):

```astro
---
import { Font } from 'astro:assets'

const { lang } = Astro.props
const subsets = [{ subset: 'latin' }, ...(lang === 'cs' ? [{ subset: 'latin-ext' }] : [])]
---

<Font cssVariable="--font-text" preload={subsets} />
```

- Preload only what the top of the page uses: the subsets of its language, and no weights or styles that appear only further down. Every extra file delays the others. Czech needs `latin-ext`; English and German do not.
- End `fallbacks` with a generic name such as `sans-serif`. Without it, Astro makes no matching stand-in.
- Fonts from a provider are downloaded during the build. For your own files, or a build without network access, use `fontProviders.local()`.

## Other frameworks

1. **Preload** each file in the `<head>`. Take its address from the bundler (in Vite, import the file with `?url`), so that it matches the one in the styles. Keep `crossorigin`: without it the browser downloads the font twice.

   ```html
   <link rel="preload" href="/assets/inter-latin.woff2" as="font" type="font/woff2" crossorigin>
   ```

2. **Matching stand-in:** declare it and name it right after the font, as in `font-family: 'Inter Variable', 'Inter Stand-in', sans-serif`. These are the values for two common fonts; a tool such as [Capsize](https://seek-oss.github.io/capsize/) calculates others.

   ```css
   @font-face {
     font-family: 'Inter Stand-in';
     src: local('Arial');
     size-adjust: 107.12%;
     ascent-override: 90.44%;
     descent-override: 22.52%;
     line-gap-override: 0%;
   }

   @font-face {
     font-family: 'Roboto Condensed Stand-in';
     src: local('Arial');
     size-adjust: 88.83%;
     ascent-override: 104.44%;
     descent-override: 27.48%;
     line-gap-override: 0%;
   }
   ```

## Long caching

Look at the `Cache-Control` header of a font file on the deployed site. It should be `public, max-age=31536000, immutable`. Set it only for folders whose file names change with their contents, such as Astro's `/_astro/`; anywhere else, visitors would keep an old file for a year.

Cloudflare's static hosting answers `max-age=0, must-revalidate` by default, so the browser asks about every font on every page. Change it in `public/_headers`:

```text
/_astro/*
  Cache-Control: public, max-age=31536000, immutable
```

## Tests

- Every page's HTML preloads the fonts of its header, in each language.
- Every preloaded file answers 200 with the long caching header.
- The browser downloads each font file once. A second download means that the preload's address or `crossorigin` is wrong.

To see the movement itself, delay the font files by a second and compare the positions of the menu's items before and after `document.fonts.ready`.

## Limits

- The stand-in is matched to the font's regular weight. In bold text it comes close but still moves; only a font that arrives in time prevents that. This is why the preload matters most for a bold menu.
- A device without Arial, such as most Android phones, uses its own font until yours arrives.

## Evidence

Checked in December 2026.

- **Eucal**, an Astro 7 site on Cloudflare, uses all three parts, written by hand as under [Other frameworks](#other-frameworks). Before, its menu moved by up to 5 pixels on every page change; now its positions are the same from the first frame, also on a slowed connection.
- **Astro's built-in fonts** ran in a small Astro 7.5.3 site. They wrote the same stand-in values as above. With the fonts delayed by a second, a bold menu moved by up to 20 pixels, against 63 without a matching stand-in; the height of a paragraph did not change in either case.
- Browser: Chromium only. Other hosts than Cloudflare are untested.
