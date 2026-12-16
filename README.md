# nicole-li7.github.io

Nicole's portfolio, built as a low-poly poker table. Scrolling moves the camera from seat to seat: every project is a hand that's gone all in, then the dealer deals the board for About, Skills and Contact. Live at https://nicole-li7.github.io.

![The table, opening shot](docs/hero.jpg)

## A walk around the table

| | |
|---|---|
| ![A seat: LifeTracker's two hole cards](docs/seat.jpg) | ![About: photo cards and Bean](docs/about.jpg) |
| **The hands.** Each project sits at its own seat. Its chips shove toward the pot and both hole cards flip face up: the project (hearts) and its demo (the same rank in diamonds). Together the hearts are A K Q J 10. | **About.** Photo cards dealt onto the felt, fun facts as chips, and a low-poly Bean (the cat) sitting behind the flop. |
| ![The river: Get in touch](docs/river.jpg) | ![A project page](docs/project.jpg) |
| **Skills and Contact.** Skills are printed on the chips in the pot; the river card is the contact card. | **Project pages.** Green felt, gold printed headings, chips for tags and buttons, notes dealt as cards, and a live demo on a big playing card. |

## Features

**Home page** (`index.html`, `poker.js`, `poker.css`)
- **The table** is a Three.js scene: stadium-shaped felt with printed betting lines, a padded rail with cup holders, chairs on chrome stools, a dealer tray of chip rolls, the deck and a dealer button. Chips are casino "dice" chips with matching edge and top textures.
- **Scroll-driven camera.** Each stop gets a screen of scrolling; the camera rests while that stop's panel is fully visible, and a scroll that ends close to a stop glides onto it. The dots on the right jump to any stop.
- **Five seats, one per project:** LifeTracker, InternScout, Search Algorithm Explorer, Cycle and Robot Router. Clicking a card on the table opens that project's page.
- **The board:** three photo cards for About, a Skills card next to the skill chips, and a Get in touch card.
- **Easter eggs:** click the dealer button to flip it. Five flips in a row, or the Konami code, rains chips onto the table.
- **Phones** get the same table with the cards in a row under it. **No WebGL, or reduced motion turned on:** the same content as a plain scrolling page.

**Project pages** (`projects/`, `style.css`, `site.js`)
- **Live demos** ported to JavaScript from each project's real code: click through LifeTracker, re-rank InternScout postings, solve the 8-puzzle with A* and play tic-tac-toe, Othello and chess against minimax, log a cycle in Cycle, and race two robot "brains" in Robot Router.
- **Write-ups:** "How it works" and "The tricky parts" for every project, plus previous/next links.

**Everywhere**
- **Resume viewer** (`resume.js`): resume links open the resume on the felt with Download PDF and Open in new tab. Cmd-click still opens the PDF directly.

## Running locally

It's a static site with no build step. From this folder:

```
python3 -m http.server
```

Then open http://localhost:8000. Deploys: pushing to `main` publishes to GitHub Pages; `.nojekyll` keeps Pages from processing the files.

To update the resume, replace `Nicole_Li_Resume.pdf` and `resume.jpg` (an image of the first page).

## How it's built

Plain HTML, CSS and JavaScript, no bundler. The only library is [Three.js](https://threejs.org) 0.160, loaded from a CDN through an import map. Fonts are Newsreader, Inter Tight and JetBrains Mono from Google Fonts. Card faces, chip faces and the felt are drawn on canvases at load time, so there are no texture files.

```
index.html          home page: the stops and their text panels
poker.js            the 3D table, camera, card and chip animations, easter eggs
poker.css           home page styles
resume.js           resume viewer, shared by every page
style.css           project page styles
site.js             project pages: chips scattered on the felt
projects/           one page per project, each with its own inline demo script
images/             demo screenshots, About photos, link preview image
docs/               README screenshots
matcha.jpg, arena.jpg   photos used on the About cards and in the LifeTracker demo
Nicole_Li_Resume.pdf, resume.jpg
```
