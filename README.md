# ataxx-game.js

A simple [Ataxx](https://en.wikipedia.org/wiki/Ataxx) game for the browser,
in a single JavaScript file with no dependencies.

## Usage

```html
<div class="ataxx-game"></div>
<script src="ataxx-game.js"></script>
```

Every `.ataxx-game` element becomes an independent game, so a page can host
multiple games at once. The file injects its own CSS, so no stylesheet is
needed. `window.Ataxx` exposes the game logic (`newBoard`, `legalMoves`,
`makeMove`, …) if you want to build on top of it.

## How it works

- 7×7 board, no obstacles. You play **white** (top-right and bottom-left
  corners) and move first; the computer plays **black** (top-left and
  bottom-right corners).
- A move one square away (in any of the 8 directions) **adds** a stone; a
  move two squares away **jumps** (the stone moves instead of being copied).
- Opponent stones adjacent to the destination are converted to your colour.
- A side that has no legal moves passes; the game ends when the board is
  full (or no moves exist at all) or one side has no pieces left. Most
  stones wins.
- The computer currently picks a random legal move. To make it smarter,
  replace `chooseMove()` in `ataxx-game.js` — e.g. with a
  [minimax](https://en.wikipedia.org/wiki/Minimax) search. Move generation
  already skips jumps that a normal move can also reach, which keeps the
  move list small.

## Files

- `ataxx-game.js` — the game (logic + UI + styles).
- `index.html` — demo page with two games on one page.
- `test.js` — headless tests of the game logic (`node test.js`).
- `ui-test.html`, `ui-test-full.html` — DOM tests for headless Chrome.
