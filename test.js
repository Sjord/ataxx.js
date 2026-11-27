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

// A normal move (distance 1) adds a stone: the source stays.
{
  const b = A.newBoard();
  A.makeMove(b, { from: idx2(6, 0), to: idx2(5, 1) });
  check(b.stones[idx2(6, 0)] === WHITE, 'source stays on a normal move');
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
  A.makeMove(b, { from: idx2(0, 0), to: idx2(1, 1) }); // normal move
  check(b.stones[idx2(1, 1)] === BLACK, 'black placed at (1,1)');
  check(b.stones[idx2(0, 2)] === BLACK, 'white (0,2) converted to black');
  check(b.stones[idx2(6, 0)] === WHITE, 'white (6,0) untouched');
  check(A.count(b, BLACK) === 4 && A.count(b, WHITE) === 2, 'counts after conversion');
}

// Move generation at the start: each corner stone has 3 normal moves
// (adjacent empty squares) and 5 jumps (distance two) — 8 each, 16 total.
{
  const b = A.newBoard();
  const w = A.legalMoves(b);
  check(w.some(m => m.to === idx2(5, 0) && m.from === idx2(6, 0)), 'normal move to (5,0)');
  check(w.some(m => m.to === idx2(4, 0) && m.from === idx2(6, 0)), 'jump to (4,0)');
  check(w.some(m => m.to === idx2(4, 2) && m.from === idx2(6, 0)), 'diagonal jump to (4,2)');
  check(w.length === 2 * 3 + 2 * 5, 'white start: 6 normal + 10 jump moves');
  // legalMoves is the union of movesFrom over the side's stones
  let union = 0;
  for (let i = 0; i < A.N; i++)
    if (b.stones[i] === A.WHITE) union += A.movesFrom(b, i).length;
  check(union === w.length, 'legalMoves is the union of movesFrom');
  // movesFrom for a stone that does not belong to the side to move
  check(A.movesFrom(b, idx2(0, 0)).length === 0, 'movesFrom rejects the opponent');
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

// hasMoves: no normal move (nothing adjacent) but a jump is still legal.
{
  const b = A.newBoard();
  b.stones = new Array(N).fill(EMPTY);
  b.stones[idx2(3, 3)] = BLACK;
  for (let y = 2; y <= 4; y++) for (let x = 2; x <= 4; x++) {
    if (x === 3 && y === 3) continue;
    b.stones[idx2(x, y)] = WHITE; // ring at distance one: no normal moves
  }
  check(A.hasMoves(b, BLACK), 'jump-only black still has moves');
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
      const mover = b.turn;
      const m = moves[Math.floor(Math.random() * moves.length)];
      check(b.stones[m.from] === mover, 'source is a stone of the mover');
      check(b.stones[m.to] === EMPTY, 'destination is empty');
      const dist = Math.max(
        Math.abs((m.from % 7) - (m.to % 7)),
        Math.abs(((m.from / 7) | 0) - ((m.to / 7) | 0)));
      check(dist === 1 || dist === 2, 'move is one or two squares');
      A.makeMove(b, m);
      if (dist === 1) check(b.stones[m.from] === mover, 'normal move keeps the source');
      else check(b.stones[m.from] === EMPTY, 'jump clears the source');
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

// The search prefers a move that decides the game over a good-looking one.
{
  const b = A.newBoard();
  b.stones = new Array(N).fill(EMPTY);
  b.stones[idx2(0, 0)] = BLACK;
  b.stones[idx2(6, 6)] = BLACK;
  b.stones[idx2(1, 1)] = WHITE;
  b.stones[idx2(2, 1)] = WHITE;
  b.stones[idx2(1, 2)] = WHITE;
  b.turn = BLACK;
  // Only the jump (0,0) -> (2,2) converts all three white stones at once
  // (their only common neighbour), ending the game immediately.
  const m = A.chooseMove(b);
  check(m.to === idx2(2, 2),
    'search picks the move that ends the game (got ' +
    '(' + (m.to % 7) + ',' + ((m.to / 7) | 0) + ')');
}

// chooseMove plays legal moves, and searched games end and are fair.
{
  let totalPlies = 0, winsW = 0, winsB = 0, draws = 0;
  for (let game = 0; game < 10; game++) {
    const b = A.newBoard();
    let guard = 0;
    while (A.result(b) === null && guard++ < 1000) {
      const mover = b.turn;
      const m = A.chooseMove(b);
      check(b.stones[m.from] === mover, 'search: source is a stone of the mover');
      check(b.stones[m.to] === EMPTY, 'search: destination is empty');
      A.makeMove(b, m);
    }
    check(guard < 1000, 'searched game ' + game + ' ended before move cap');
    totalPlies += guard;
    const r = A.result(b);
    if (r.winner === WHITE) winsW++;
    else if (r.winner === BLACK) winsB++;
    else draws++;
  }
  console.log(`search vs search: avg ${(totalPlies / 10).toFixed(1)} plies, ` +
    `white ${winsW}, black ${winsB}, draws ${draws}`);
}

// The computer (search) beats a random opponent in the same colour seat.
{
  let wins = 0, losses = 0;
  for (let g = 0; g < 100; g++) {
    const b = A.newBoard();
    let guard = 0;
    while (A.result(b) === null && guard++ < 1000) {
      if (b.turn === BLACK) A.makeMove(b, A.chooseMove(b));
      else {
        const ms = A.legalMoves(b);
        A.makeMove(b, ms[Math.floor(Math.random() * ms.length)]);
      }
    }
    const r = A.result(b);
    if (r.winner === BLACK) wins++;
    else if (r.winner === WHITE) losses++;
  }
  console.log(`search vs random: computer wins ${wins}, loses ${losses}`);
  check(wins >= 70, 'search wins at least 70% of games vs a random opponent');
}

// Regression: chooseMove must only ever play a truly best move. The old
// root window (alpha, ∞) returned upper bounds that happened to equal the
// best score for inferior moves and added them to the tied list (~55% of
// samples before the fix); with the (bestScore - 1, ∞) window every
// score of bestScore or higher comes back exact.
{
  function midgame(k) {
    const b = A.newBoard();
    let n = 0;
    while (n++ < k && A.result(b) === null)
      A.makeMove(b, A.legalMoves(b)[Math.floor(Math.random() * A.legalMoves(b).length)]);
    return b;
  }
  let bad = 0, samples = 0;
  for (let p = 0; p < 25; p++) {
    const b = midgame(8 + 30 * Math.random());
    if (A.result(b)) continue;
    const side = b.turn;
    const moves = A.legalMoves(b);
    // Exact score of each root move: a ±1e9 window can never cut off,
    // and matches the depth chooseMove(b, 2) searches to.
    const scores = moves.map(m => {
      const nb = { stones: b.stones.slice(), turn: b.turn };
      A.makeMove(nb, m);
      return A.search(nb, 1, -1e9, 1e9, side);
    });
    const best = Math.max(...scores);
    for (let s = 0; s < 5; s++) {
      const m = A.chooseMove(b, 2);
      samples++;
      const i = moves.findIndex(x => x.from === m.from && x.to === m.to);
      if (scores[i] < best) bad++;
    }
  }
  console.log(`tie regression: ${samples} chooseMove samples, ${bad} not truly best`);
  check(bad === 0, 'chooseMove only plays truly best moves');
}

// The search stays fast enough to play in the browser (500 ms think delay).
{
  function midgame(k) {
    const b = A.newBoard();
    let n = 0;
    while (n++ < k && A.result(b) === null)
      A.makeMove(b, A.legalMoves(b)[Math.floor(Math.random() * A.legalMoves(b).length)]);
    return b;
  }
  let worst = 0;
  for (let t = 0; t < 10; t++) {
    const b = midgame(10 + 30 * Math.random());
    if (A.result(b)) continue;
    const t0 = process.hrtime.bigint();
    A.chooseMove(b);
    worst = Math.max(worst, Number(process.hrtime.bigint() - t0) / 1e6);
  }
  console.log(`search time: worst ${worst.toFixed(0)} ms over 10 midgame positions`);
  check(worst < 250, 'search stays within the think delay (worst ' + worst.toFixed(0) + ' ms)');
}

if (failures) {
  console.log(failures + ' failure(s)');
  process.exit(1);
} else {
  console.log('all tests passed');
}
