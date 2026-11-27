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
  In the UI a move takes two clicks: click one of your pieces to select it
  (a blue ring appears and its destinations are highlighted), then click a
  highlighted destination. Clicking another piece switches the selection;
  clicking the selected piece again or an unhighlighted square cancels it.
- Opponent stones adjacent to the destination are converted to your colour.
- A side that has no legal moves passes; the game ends when the board is
  full (or no moves exist at all) or one side has no pieces left. Most
  stones wins.
- The computer currently picks a random legal move. To make it smarter,
  replace `chooseMove()` in `ataxx-game.js` — e.g. with a
  [minimax](https://en.wikipedia.org/wiki/Minimax) search. `legalMoves()`
  is already deduplicated (one entry per destination square, no jump where
  a normal move reaches the same square); `movesFrom(board, from)` gives
  the per-piece view the UI uses for highlighting.

## Files

- `ataxx-game.js` — the game (logic + UI + styles).
- `index.html` — demo page with two games on one page.
- `test.js` — headless tests of the game logic (`node test.js`).
- `ui-test.html`, `ui-test-full.html` — DOM tests for headless Chrome.
