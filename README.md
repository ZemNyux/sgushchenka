# Sgushchyónka — A Taste of Childhood

A nostalgic, scroll-driven WebGL story about a familiar blue tin of sweetened condensed milk. Explore its origins, ingredients, recipes, and a little bit of childhood magic across six interactive chapters.

![Project cover](preview/cover.png)

**[Watch the project demo](preview/demo.mp4)** · **[View the postcard export](preview/postcard.png)**

## Run locally

Requirements: Node.js `20.19+` or `22.12+`, and a browser with WebGL 2 support.

```bash
npm ci
npm run dev
```

Open [http://127.0.0.1:5190](http://127.0.0.1:5190). The site is served locally; opening `index.html` directly from disk will not load its modules and assets correctly.

To create and preview a production build:

```bash
npm run build
npm run preview
```

## The experience

| Chapter | Explore |
| --- | --- |
| **The tin** | Rotate the can and open the story from a sunny meadow. |
| **Milk & sugar** | Learn how condensed milk is made and compare nutrition per 100 g or per 380 g tin. |
| **A little history** | Unfold the label and inspect its reverse. |
| **One more spoonful?** | Lift and lower a spoonful of condensed milk. |
| **Recipes** | Browse recipes for thin pancakes, syrniki, and iced coffee. |
| **To the last drop** | Turn the can and export your chosen view as a 3024 × 1890 PNG postcard. |

### Controls

- Scroll, use the mouse wheel, or press **↑ / ↓** and **Page Up / Page Down** to move between chapters.
- Press **Home** or **End** to jump to the beginning or end.
- Drag or click the can to rotate it. **← / →** rotate the can when focused or switch between recipes.
- Use **Tab**, **Enter**, and **Space** to navigate and activate controls.
- Press **Esc** to close a recipe or fold the label back.
- Use the pause button to stop ambient motion. The experience also respects `prefers-reduced-motion`.

## Built with

- **Three.js** for a custom WebGL 2 product scene, can geometry, and GLSL materials.
- **GSAP** and **ScrollTrigger** for chapter transitions and scroll-synchronized motion.
- **Vite** for local development and production builds.

One WebGL renderer is shared across the chapters. The can, spoon, and liquid details are assembled in code; optimized images and fonts are served locally with the project.

## Project layout

```text
.
├── index.html          # Responsive frame around the experience
├── story.html          # The six-chapter experience
├── src/
│   ├── main.js          # Interaction and animation orchestration
│   ├── can.js           # Can geometry and Three.js scene
│   ├── shaders.js       # Custom material shaders
│   ├── chapters.js      # Chapter poses and scroll transitions
│   ├── recipes.js       # Nutrition facts and recipe interactions
│   ├── postcard.js      # PNG postcard export
│   ├── spoon.js
│   └── sugar.js
├── public/images/       # Optimized images used by the site
├── artwork/             # Source artwork and generation prompts
├── preview/             # Cover, demo, and postcard preview
└── qa/                  # Browser, accessibility, and release checks
```

## Scripts

| Command | Description |
| --- | --- |
| `npm run dev` | Start the local Vite development server. |
| `npm run build` | Build the site into `dist/`. |
| `npm run preview` | Serve the production build locally. |
| `npm run check` | Run browser checks against a running local server. |
| `npm run check:a11y` | Run accessibility checks against a running local server. |
| `npm run check:release` | Build the site and run release checks against the build. |
| `node qa/performance.mjs` | Measure WebGL render intervals on the current machine. |
| `npm run film` | Record the site in Chrome and encode the demo with FFmpeg. |
| `npm run assets` | Re-encode source artwork for the site. |

The browser checks use Chrome. Set `QA_URL` to test a different local server URL.

## Visual references

The project draws on the history of the blue-and-white condensed milk label and its geometric ornament. Read more about the label's designer in the [Alekseevskoye article](https://alekseevskoe.com/news/kto-pridumal-dizayn-etiketki-sgushchennogo-moloka/); dates differ across sources, so the experience refers to the decade rather than a specific year. Other visual references include [Agrumea Farm](https://www.awwwards.com/sites/agrumea-farm), [Santioni Spirits](https://www.awwwards.com/sites/santioni-spirits), and [Hilo Studio's Tabasco project](https://hilostudiolab.com/en/projects/tabasco).

This is an independent visual concept, not an official product or brand website. The label, brand marks, and product information are illustrative; verify them with the relevant rights holders before any commercial use.
