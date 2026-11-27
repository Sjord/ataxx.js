// Headless test of the ataxx game logic (run: node test.js)
const A = require('./ataxx-game.js');
const { N, EMPTY, WHITE, BLACK } = A;

function idx2(x, y) { return y * 7 + x; }

let failures = 0;
function check(cond, msg) {
  if (!cond) { failures++; console.log('FAIL: ' + msg); }
}

// Initial position
{
  const b = A.newBoard();
  check(b.stones[idx2(0, 0)] === BLACK, 'black at top-left');
  check(b.stones[idx2(6, 6)] === BLACK, 'black at bottom-right');
  check(b.stones[idx2(6, 0)] === WHITE, 'white at top-right');
  check(b.stones[idx2(0, 6)] === WHITE, 'white at bottom-left');
  check(b.turn === WHITE, 'white moves first');
  check(A.count(b, WHITE) === 2 && A.count(b, BLACK) === 2, 'two stones each');
  check(A.result(b) === null, 'game not over at start');
}

// A normal move adds a stone (the original stays).
{
  const b = A.newBoard();
  A.makeMove(b, { from: -1, to: idx2(5, 1) }); // white from (6,0) to (5,1)
  check(b.stones[idx2(6, 0)] === WHITE, 'original stone stays');
  check(b.stones[idx2(5, 1)] === WHITE, 'stone added at destination');
  check(A.count(b, WHITE) === 3, 'white has three stones');
  check(b.turn === BLACK, 'turn passed to black');
}

// A jump move removes the source stone.
{
  const b = A.newBoard();
  b.turn = BLACK;
  A.makeMove(b, { from: idx2(0, 0), to: idx2(2, 2) }); // black jumps (0,0)->(2,2)
  check(b.stones[idx2(0, 0)] === EMPTY, 'source cleared after jump');
  check(b.stones[idx2(2, 2)] === BLACK, 'stone at destination');
  check(A.count(b, BLACK) === 2, 'black still has two stones');
}

// Opponent stones adjacent to the destination are converted.
{
  const b = A.newBoard();
  b.stones = new Array(N).fill(EMPTY);
  b.stones[idx2(0, 0)] = BLACK;
  b.stones[idx2(0, 1)] = BLACK;
  b.stones[idx2(0, 2)] = WHITE;
  b.stones[idx2(6, 0)] = WHITE;
  b.stones[idx2(0, 6)] = WHITE;
  b.turn = BLACK;
  // normal move: black stone adjacent to (1,1) exists ((0,0) and (0,1))
  A.makeMove(b, { from: -1, to: idx2(1, 1) });
  check(b.stones[idx2(1, 1)] === BLACK, 'black placed at (1,1)');
  check(b.stones[idx2(0, 2)] === BLACK, 'white (0,2) converted to black');
  check(b.stones[idx2(6, 0)] === WHITE, 'white (6,0) untouched');
  check(A.count(b, BLACK) === 4 && A.count(b, WHITE) === 2, 'counts after conversion');
}

// Move generation at the start: 6 normal moves, 10 jumps, no duplicates.
{
  const b = A.newBoard();
  const w = A.legalMoves(b);
  check(w.some(m => m.to === idx2(5, 0) && m.from === -1), 'normal move to (5,0)');
  check(w.some(m => m.to === idx2(4, 0)), 'jump to (4,0)');
  check(w.some(m => m.to === idx2(4, 2)), 'diagonal jump to (4,2)');
  check(w.length === 2 * 3 + 2 * 5, 'white start: 6 normal + 10 jump moves');
  const byTo = {};
  for (const m of w) (byTo[m.to] = byTo[m.to] || []).push(m);
  for (const to in byTo) {
    if (byTo[to].some(m => m.from === -1))
      check(byTo[to].length === 1, 'no jump duplicates normal move to ' + to);
  }
}

// Pass: a side with no moves does not get the turn.
{
  const b = A.newBoard();
  b.stones = new Array(N).fill(EMPTY);
  // Black is boxed in by two layers of white: no moves for black
  // (nothing empty within two squares).
  b.stones[idx2(3, 3)] = BLACK;
  for (let y = 1; y <= 5; y++) for (let x = 1; x <= 5; x++) {
    if (x === 3 && y === 3) continue;
    b.stones[idx2(x, y)] = WHITE;
  }
  b.stones[idx2(0, 0)] = WHITE; // white can move
  b.turn = WHITE;
  check(!A.hasMoves(b, BLACK), 'boxed-in black has no moves');
  A.makeMove(b, A.legalMoves(b)[0]); // white moves
  check(b.turn === WHITE, 'turn stays with white after black can pass');
}

// Random playouts: games end, moves are legal, invariants hold.
{
  let totalPlies = 0, winsW = 0, winsB = 0, draws = 0;
  for (let game = 0; game < 300; game++) {
    const b = A.newBoard();
    let guard = 0;
    while (A.result(b) === null && guard++ < 1000) {
      const moves = A.legalMoves(b);
      check(moves.length > 0, 'legal moves exist while game is ongoing');
      const m = moves[Math.floor(Math.random() * moves.length)];
      check(b.stones[m.to] === EMPTY, 'destination is empty');
      if (m.from >= 0) {
        check(b.stones[m.from] === b.turn, 'jump source is a stone of mover');
        const dx = Math.abs((m.from % 7) - (m.to % 7));
        const dy = Math.abs(((m.from / 7) | 0) - ((m.to / 7) | 0));
        check(Math.max(dx, dy) === 2, 'jump is exactly two squares');
      }
      A.makeMove(b, m);
    }
    check(guard < 1000, 'game ' + game + ' ended before move cap');
    totalPlies += guard;
    const r = A.result(b);
    if (r.winner === WHITE) winsW++;
    else if (r.winner === BLACK) winsB++;
    else draws++;
  }
  console.log(`avg game length: ${(totalPlies / 300).toFixed(1)} plies, ` +
    `white ${winsW}, black ${winsB}, draws ${draws}`);
}

if (failures) {
  console.log(failures + ' failure(s)');
  process.exit(1);
} else {
  console.log('all tests passed');
}
