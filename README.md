# nicole-li7.github.io

Nicole's portfolio: a clean, editorial layout with a blush-pink accent, serif headings, and gallery-style labels for each project's facts. Live at https://nicole-li7.github.io.

## Demo

![Scrolling through the home page](docs/demo.gif)

Live at https://nicole-li7.github.io. Every project page also has a demo you can play with in the browser.


## Features

**Home page**
- **Intro** - headline, a short bio, and an "at a glance" label (school, class year, city, languages).
- **Selected work** - LifeTracker as a featured project with a screenshot, then InternScout, Search Algorithm Explorer, Cycle, and Robot Router as a list. Each project has a label with its medium and one key fact, plus links to its page and GitHub.
- **Skills** - grouped into languages, frameworks & tools, and concepts.
- **About** - short bio and highlights (hackathon, badminton, physics club).
- **Contact** - email with a copy button, plus resume, GitHub, and LinkedIn links.

**Project pages** (`projects/`)
- **Live demos** - each page has a "try it" demo that runs in the browser, ported to JavaScript from the real project's logic.
- **LifeTracker** - click through all seven pages (To-Do, Weekly Schedule, Calendar, Budget, Gym, School, Memories) with sample data.
- **InternScout** - change term, interests, locations, remote and visa toggles, and a min score; the sample postings re-rank, and clicking one shows its score breakdown.
- **Search Algorithm Explorer** - A* on the 8-puzzle (four heuristics, shuffle, solve, compare all four) and Minimax with alpha-beta on tic-tac-toe.
- **Cycle** - log days on a calendar and watch the period prediction adapt; nothing is saved or sent.
- **Robot Router** - three warehouse robots on a one-lane floor; switch between a greedy brain and the hackathon planner, scrub through time, and compare their scores on the same pods.
- **Write-ups** - every page has "how it works" and "the tricky parts" notes, plus previous/next links between projects.

**Interactions**
- **Resume viewer** - the resume buttons open an in-page dialog with the resume image and a download-PDF button; close with the button, a click outside, or Esc.
- **Copy email** - the contact box copies the email address to the clipboard.
- **Reduced motion** - smooth scrolling and transitions are turned off when the visitor prefers reduced motion.
- **Responsive** - layout adjusts for narrow screens.

## Running locally

It's a static site with no build step. From this folder:

```
python3 -m http.server
```

Then open http://localhost:8000. (Opening `index.html` directly also mostly works.)

Deploys: pushing to `main` publishes to GitHub Pages. `.nojekyll` keeps Pages from processing the files.

To update the resume, replace `Nicole_Li_Resume.pdf` and `resume.jpg` (a rendered image of the first page).

## How it's built

Plain HTML, CSS, and vanilla JavaScript. No framework, no bundler, no dependencies. Fonts are Newsreader (headings), Inter Tight (body) and JetBrains Mono (labels) from Google Fonts. Colors live in CSS variables at the top of `style.css`.

```
index.html          home page
style.css           all styles, home and project pages
site.js             shared by every page: resume viewer + copy-email button
favicon.svg
images/
  lifetracker.png   featured screenshot (taken from the LifeTracker demo's sample data)
projects/
  lifetracker.html  each page has its own inline demo script
  internscout.html
  search.html
  cycle.html
  robots.html
arena.jpg           sample photos in the LifeTracker demo's Memories page
matcha.jpg
Nicole_Li_Resume.pdf
resume.jpg          image shown in the resume viewer
```
