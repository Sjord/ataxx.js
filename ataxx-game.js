/**
 * ataxx-game.js — a simple Ataxx game for the browser.
 *
 * Usage:
 *   <div class="ataxx-game"></div>
 *   <script src="ataxx-game.js"></script>
 *
 * Every .ataxx-game element becomes an independent game. The human plays
 * white (top-right and bottom-left corners) and moves first; the computer
 * plays black (top-left and bottom-right corners) and makes random but
 * legal moves. Replace chooseMove() to make the computer smarter.
 */
(function () {
  'use strict';

  /* ------------------------------------------------------------------ *
   * Game rules (pure logic, no DOM)
   * ------------------------------------------------------------------ */

  const SIZE = 7, N = SIZE * SIZE;
  const EMPTY = 0, WHITE = 1, BLACK = 2;

  const opp = p => (p === WHITE ? BLACK : WHITE);

  // Chebyshev-distance-1 offsets: normal moves.
  const SINGLE_OFFSETS = [
    [-1,-1],[-1,0],[-1,1],[0,-1],[0,1],[1,-1],[1,0],[1,1],
  ];
  // Chebyshev-distance-2 offsets: jump moves.
  const DOUBLE_OFFSETS = [
    [-2,-2],[-2,-1],[-2,0],[-2,1],[-2,2],
    [-1,-2],           [-1,2],
    [ 0,-2],           [ 0,2],
    [ 1,-2],           [ 1,2],
    [ 2,-2],[ 2,-1],[ 2,0],[ 2,1],[ 2,2],
  ];

  function idx(x, y) { return y * SIZE + x; }

  function newBoard() {
    const stones = new Array(N).fill(EMPTY);
    stones[idx(0, 0)] = BLACK;  // top-left
    stones[idx(6, 6)] = BLACK;  // bottom-right
    stones[idx(6, 0)] = WHITE;  // top-right
    stones[idx(0, 6)] = WHITE;  // bottom-left
    return { stones, turn: WHITE }; // white (the human) moves first
  }

  // Squares of a given type in the 8-neighbourhood of sq.
  function adjacent(sq, type, stones) {
    const x = sq % SIZE, y = (sq / SIZE) | 0;
    const out = [];
    for (const [dx, dy] of SINGLE_OFFSETS) {
      const nx = x + dx, ny = y + dy;
      if (nx < 0 || nx >= SIZE || ny < 0 || ny >= SIZE) continue;
      if (stones[idx(nx, ny)] === type) out.push(idx(nx, ny));
    }
    return out;
  }

  // All legal moves for the side to move.
  // A move is { from, to }; from === -1 means a normal (1-step) move.
  // Jumps to a square that a normal move can also reach are omitted.
  function legalMoves(board) {
    const side = board.turn, stones = board.stones;
    const moves = [];
    for (let to = 0; to < N; to++) {
      if (stones[to] !== EMPTY) continue;
      if (adjacent(to, side, stones).length > 0) {
        moves.push({ from: -1, to });
      } else {
        const x = to % SIZE, y = (to / SIZE) | 0;
        for (const [dx, dy] of DOUBLE_OFFSETS) {
          const nx = x + dx, ny = y + dy;
          if (nx < 0 || nx >= SIZE || ny < 0 || ny >= SIZE) continue;
          const from = idx(nx, ny);
          if (stones[from] === side) moves.push({ from, to });
        }
      }
    }
    return moves;
  }

  function hasMoves(board, side) {
    const saved = board.turn;
    board.turn = side;
    const result = legalMoves(board).length > 0;
    board.turn = saved;
    return result;
  }

  // Apply a move (mutates board). The turn passes to the opponent,
  // or stays with the mover if the opponent has no legal moves.
  function makeMove(board, move) {
    const side = board.turn, stones = board.stones;
    if (move.from >= 0) stones[move.from] = EMPTY; // jump: remove source
    stones[move.to] = side;                        // add/leave stone at target
    for (const sq of adjacent(move.to, opp(side), stones)) stones[sq] = side;
    board.turn = hasMoves(board, opp(side)) ? opp(side) : side;
  }

  function count(board, side) {
    let c = 0;
    for (const s of board.stones) if (s === side) c++;
    return c;
  }

  // null while the game is ongoing, otherwise { winner }.
  // The game ends when the board is full (or no moves exist at all) or
  // when one side has no pieces left.
  function result(board) {
    const w = count(board, WHITE), b = count(board, BLACK);
    if (w === 0 || b === 0) return { winner: w > b ? WHITE : BLACK };
    const full = board.stones.every(s => s !== EMPTY);
    if (!full && (hasMoves(board, WHITE) || hasMoves(board, BLACK))) return null;
    return { winner: w > b ? WHITE : b > w ? BLACK : null };
  }

  /* ------------------------------------------------------------------ *
   * Computer player: a random legal move. Replace to make it smarter.
   * ------------------------------------------------------------------ */

  function chooseMove(board) {
    const moves = legalMoves(board);
    return moves[Math.floor(Math.random() * moves.length)];
  }

  /* ------------------------------------------------------------------ *
   * Browser UI
   * ------------------------------------------------------------------ */

  const STYLE = `
.ataxx-game{display:inline-block;text-align:center;font-family:system-ui,-apple-system,sans-serif;color:#333;padding:12px;background:#f6f4f0;border-radius:10px;box-shadow:0 2px 8px rgba(0,0,0,.15);margin:8px;vertical-align:top}
.ataxx-board{display:grid;grid-template-columns:repeat(7,44px);grid-template-rows:repeat(7,44px);gap:3px;background:#4a4a4a;padding:6px;border-radius:8px;justify-content:center;margin:0 auto}
.ataxx-cell{position:relative;background:#d9d4c5;border-radius:4px}
.ataxx-piece{position:absolute;inset:8%;border-radius:50%}
.ataxx-black{background:radial-gradient(circle at 35% 30%,#555,#000)}
.ataxx-white{background:radial-gradient(circle at 35% 30%,#fff,#cfcfcf);box-shadow:inset 0 0 0 1px #999}
.ataxx-hint::after{content:'';position:absolute;left:50%;top:50%;width:10px;height:10px;margin:-5px 0 0 -5px;border-radius:50%;background:rgba(0,0,0,.25)}
.ataxx-cell.ataxx-legal{cursor:pointer}
.ataxx-cell.ataxx-legal:hover{background:#c9c2ab}
.ataxx-status{margin:8px 0 4px;font-size:14px;min-height:18px}
.ataxx-score{font-size:13px;color:#666;margin-bottom:8px}
.ataxx-new-game{font-size:13px;padding:4px 14px;border:1px solid #bbb;border-radius:6px;background:#fff;cursor:pointer}
.ataxx-new-game:hover{background:#eee}`;

  let styleInjected = false;
  function injectStyle() {
    if (styleInjected || !document.head) return;
    const tag = document.createElement('style');
    tag.textContent = STYLE;
    document.head.appendChild(tag);
    styleInjected = true;
  }

  function createGame(el) {
    const cells = [];
    const boardEl = document.createElement('div');
    boardEl.className = 'ataxx-board';
    for (let i = 0; i < N; i++) {
      const cell = document.createElement('div');
      cell.className = 'ataxx-cell';
      cell.addEventListener('click', () => onCellClick(i));
      boardEl.appendChild(cell);
      cells.push(cell);
    }
    const statusEl = document.createElement('div');
    statusEl.className = 'ataxx-status';
    const scoreEl = document.createElement('div');
    scoreEl.className = 'ataxx-score';
    const button = document.createElement('button');
    button.className = 'ataxx-new-game';
    button.textContent = 'New game';
    button.addEventListener('click', () => startGame());
    el.appendChild(boardEl);
    el.appendChild(statusEl);
    el.appendChild(scoreEl);
    el.appendChild(button);

    let board = null;
    let busy = false; // true while the computer is "thinking"

    function render() {
      // Squares the human can move to (shown as hint dots).
      const legal = (!busy && board.turn === WHITE && !result(board))
        ? new Set(legalMoves(board).map(m => m.to))
        : new Set();
      for (let i = 0; i < N; i++) {
        const s = board.stones[i];
        cells[i].className = 'ataxx-cell'
          + (s === WHITE ? ' ataxx-white' : s === BLACK ? ' ataxx-black' : '')
          + (legal.has(i) ? ' ataxx-hint ataxx-legal' : '');
        cells[i].textContent = '';
        if (s !== EMPTY) {
          const piece = document.createElement('div');
          piece.className = 'ataxx-piece ' + (s === WHITE ? 'ataxx-white' : 'ataxx-black');
          cells[i].appendChild(piece);
        }
      }
      scoreEl.textContent = 'You (white) ' + count(board, WHITE)
        + ' — Computer (black) ' + count(board, BLACK);
    }

    function onCellClick(i) {
      if (busy || board.turn !== WHITE || result(board)) return;
      const moves = legalMoves(board);
      // A normal move to the clicked square always beats a jump there.
      const move = moves.find(m => m.to === i && m.from === -1)
        || moves.find(m => m.to === i);
      if (!move) return;
      busy = true;
      makeMove(board, move);
      if (board.turn === WHITE) statusEl.textContent = 'Computer has no moves — it passes.';
      render();
      syncTurn();
    }

    function computerMove() {
      busy = true;
      statusEl.textContent = 'Computer is thinking…';
      setTimeout(() => {
        const mover = board.turn;
        makeMove(board, chooseMove(board));
        render();
        if (board.turn === mover) statusEl.textContent = 'You have no moves — you pass.';
        syncTurn();
      }, 500);
    }

    // Drive the game: end it, let the computer move (possibly several
    // times in a row after passes), or hand over to the human.
    function syncTurn() {
      const r = result(board);
      if (r) {
        busy = false;
        render();
        statusEl.textContent = r.winner === WHITE ? 'You win! 🎉'
          : r.winner === BLACK ? 'The computer wins.'
          : 'Draw.';
        return;
      }
      if (board.turn === BLACK) computerMove();
      else {
        busy = false;
        if (statusEl.textContent === 'Computer is thinking…')
          statusEl.textContent = 'Your turn';
        render();
      }
    }

    function startGame() {
      board = newBoard();
      busy = false;
      statusEl.textContent = 'Your turn';
      render();
      syncTurn();
    }

    injectStyle();
    startGame();

    return {
      // Access to the game state, handy for testing / a smarter AI.
      get board() { return board; },
      restart: startGame,
    };
  }

  /* ------------------------------------------------------------------ */

  const Ataxx = { SIZE, N, EMPTY, WHITE, BLACK, newBoard, legalMoves, hasMoves, makeMove, count, result, chooseMove, createGame };

  if (typeof window !== 'undefined') {
    window.Ataxx = Ataxx;
    function init() {
      document.querySelectorAll('.ataxx-game').forEach(el => createGame(el));
    }
    if (document.readyState === 'loading')
      document.addEventListener('DOMContentLoaded', init);
    else init();
  }
  if (typeof module !== 'undefined' && module.exports) module.exports = Ataxx; // for node tests
})();
