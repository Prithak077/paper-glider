# Paper Glider

A one-button game in the style of Flappy Bird. Keep a paper plane in the air and fly it through the gaps between the columns.

**Play it:** https://prithak077.github.io/paper-glider/

## How to play

- **Tap**, **click** or press **Space** (or the up arrow) to fly up.
- Fly through the gaps. Each column you pass scores a point.
- Touching a column, the ground or the top of the screen ends the game.
- The game gets a little faster as your score goes up.
- Your best score is saved in your browser.

## Run it locally

No install needed. Download the project and open `index.html` in a browser.

## How it works

- Everything is drawn on an HTML `<canvas>` with JavaScript. There are no images or libraries.
- A game loop runs on `requestAnimationFrame`. Each frame it updates the positions, then draws the scene.
- Movement uses the real time between frames (`dt`), so the game runs at the same speed on 60 Hz and 120 Hz screens.
- Physics: gravity pulls the plane down every frame. A flap sets its speed upwards.
- Collisions: the plane is treated as a circle and each column as two rectangles. The game checks the distance from the circle's centre to the nearest point of each rectangle.
- The canvas is drawn at the screen's pixel density, so it stays sharp on phones.

## Project structure

```text
paper-glider/
├── index.html
├── style.css
├── game.js
└── README.md
```

## Author

Prithak Luitel · [LinkedIn](https://www.linkedin.com/in/prithakluitel/)
