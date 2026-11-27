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
`makeMove`, `evaluate`, `search`, `chooseMove`, …) if you want to build on
top of it.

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
- The computer searches with [minimax and alpha–beta
  pruning](https://en.wikipedia.org/wiki/Alpha%E2%80%93beta_pruning) to
  depth 4 (`DEPTH` in `ataxx-game.js`) — an even depth, so the search ends
  after the opponent's reply and never assumes the computer gets the last
  capture. Moves are tried captures-first to maximise pruning. Positions
  are scored by `evaluate()` (stone count plus growth potential: the empty
  neighbours of your stones minus the opponent's, which slightly favours
  the edge); terminal positions are scaled ×1000 so a decided game always
  beats a good-looking heuristic. Ties are broken at random, and the
  tie list is kept honest by searching the root moves with the window
  `(bestScore − 1, ∞)`, since an alpha–beta upper bound can otherwise make
  an inferior move look tied with the best one. In tests the computer wins
  ~100% of games against a random opponent (avg ~30 plies, vs ~70 for
  random vs random), and a search takes well under the 500 ms "thinking"
  delay (worst case ~10 ms). To make it stronger, raise `DEPTH` or make
  `evaluate()` richer.
- `legalMoves()` is deduplicated (one entry per destination square, no
  jump where a normal move reaches the same square), which keeps the
  search small; `movesFrom(board, from)` gives the per-piece view the UI
  uses for highlighting.

## Files

- `ataxx-game.js` — the game (logic + UI + styles).
- `index.html` — demo page with two games on one page.
- `test.js` — headless tests of the game logic (`node test.js`).
- `ui-test.html`, `ui-test-full.html` — DOM tests for headless Chrome.
