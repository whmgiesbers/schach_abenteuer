/* Schach-Abenteuer engine: small alpha-beta search on top of chess.js (needs global Chess) */
var Engine = (function () {
  var VAL = { p: 100, n: 320, b: 330, r: 500, q: 900, k: 0 };
  var MATE = 100000, INF = 1e9;
  var CAP = 2, PROMO = 16, EP = 8;

  function evaluate(c) {
    var b = c._board(), s = 0, mat = { w: 0, b: 0 }, kings = {};
    for (var i = 0; i < 128; i++) {
      if (i & 0x88) { i += 7; continue; }
      var p = b[i]; if (!p) continue;
      var r = i >> 4, f = i & 15, v = VAL[p.type];
      if (p.type === 'p') {
        var adv = p.color === 'w' ? 6 - r : r - 1;
        v += (f >= 2 && f <= 5) ? adv * adv * 3 + 6 : (adv >= 4 ? adv * adv * 3 : adv * 3); // centre pawns forward, wing pawns stay home
      } else if (p.type === 'n' || p.type === 'b') {
        v += (7 - (Math.abs(3.5 - f) + Math.abs(3.5 - r))) * 4;
        if ((p.color === 'w' && r === 7) || (p.color === 'b' && r === 0)) v -= 10; // develop!
      } else if (p.type === 'q' || p.type === 'r') {
        v += (7 - (Math.abs(3.5 - f) + Math.abs(3.5 - r))) * 1.5;
      } else if (p.type === 'k') { kings[p.color] = i; }
      if (p.type !== 'p' && p.type !== 'k') mat[p.color] += VAL[p.type];
      s += p.color === 'w' ? v : -v;
    }
    // endgame: kings want the centre, and the stronger side wants the enemy king at the edge
    if (mat.w + mat.b < 1700) {
      for (var col in kings) {
        var k = kings[col], kr = k >> 4, kf = k & 15, cd = Math.abs(3.5 - kf) + Math.abs(3.5 - kr);
        var bonus = (7 - cd) * 8;
        s += col === 'w' ? bonus : -bonus;
      }
      if (kings.w !== undefined && kings.b !== undefined) {
        var kd = Math.abs((kings.w >> 4) - (kings.b >> 4)) + Math.abs((kings.w & 15) - (kings.b & 15));
        var lead = mat.w - mat.b;
        if (lead > 300) s += (14 - kd) * 4; else if (lead < -300) s -= (14 - kd) * 4;
      }
    }
    return c._turn() === 'w' ? s : -s;
  }

  function score(m) {
    var v = 0;
    if (m.flags & (CAP | EP)) v += 10 * VAL[m.captured || 'p'] - VAL[m.piece] / 10 + 1000;
    if (m.flags & PROMO) v += 2000;
    return v;
  }
  function order(ms) { return ms.sort(function (a, b) { return score(b) - score(a); }); }

  function quiesce(c, alpha, beta, st, qd) {
    st.nodes++;
    var stand = evaluate(c);
    if (stand >= beta) return stand;
    if (stand > alpha) alpha = stand;
    if (qd > 5) return stand;
    var ms = c._legal(), caps = [];
    for (var i = 0; i < ms.length; i++) if (ms[i].flags & (CAP | EP | PROMO)) caps.push(ms[i]);
    order(caps);
    for (i = 0; i < caps.length; i++) {
      c._make(caps[i]);
      var v = -quiesce(c, -beta, -alpha, st, qd + 1);
      c._undo();
      if (v >= beta) return v;
      if (v > alpha) alpha = v;
    }
    return alpha;
  }

  function search(c, depth, alpha, beta, ply, st, q) {
    st.nodes++;
    var ms = c._legal();
    if (!ms.length) return c._attacked(c._turn()) ? -MATE + ply : 0;
    if (depth <= 0) return q ? quiesce(c, alpha, beta, st, 0) : evaluate(c);
    order(ms);
    var best = -INF;
    for (var i = 0; i < ms.length; i++) {
      c._make(ms[i]);
      var v = -search(c, depth - 1, -beta, -alpha, ply + 1, st, q);
      c._undo();
      if (v > best) best = v;
      if (v > alpha) alpha = v;
      if (alpha >= beta || st.nodes > st.max) break;
    }
    return best;
  }

  // score every root move (full window so noise can be applied fairly)
  function rootScores(c, depth, q, max) {
    var ms = order(c._legal()), st = { nodes: 0, max: max || 400000 }, out = [];
    for (var i = 0; i < ms.length; i++) {
      c._make(ms[i]);
      var v = -search(c, depth - 1, -INF, INF, 1, st, q);
      c._undo();
      out.push({ m: ms[i], v: v });
    }
    return out;
  }

  var LEVELS = {
    1: { depth: 0, noise: 0 },        // random mover
    2: { depth: 1, noise: 220, q: false },
    3: { depth: 2, noise: 90, q: true },
    4: { depth: 2, noise: 20, q: true },
    5: { depth: 3, noise: 0, q: true },
  };

  function toMove(c, m) { return { from: c._alg(m.from), to: c._alg(m.to), promotion: m.promotion || undefined, san: c._san(m) }; }

  function bestMove(fen, level) {
    var c = new Chess(fen), L = LEVELS[level] || LEVELS[3], ms = c._legal();
    if (!ms.length) return null;
    if (!L.depth) {
      // level 1: random, but grabs a free capture now and then and never skips a mate
      var caps = ms.filter(function (m) { return m.flags & CAP; });
      var pick = caps.length && Math.random() < 0.35 ? caps[Math.floor(Math.random() * caps.length)] : ms[Math.floor(Math.random() * ms.length)];
      return toMove(c, pick);
    }
    var sc = rootScores(c, L.depth, L.q, level >= 5 ? 110000 : 60000);
    var best = null, bv = -INF;
    for (var i = 0; i < sc.length; i++) {
      var v = sc[i].v + (L.noise ? (Math.random() * 2 - 1) * L.noise : Math.random() * 4);
      if (sc[i].v > MATE / 2) v += 1e6; // always take a mate it sees
      if (v > bv) { bv = v; best = sc[i].m; }
    }
    return toMove(c, best);
  }

  /* ---- puzzle helpers ---- */
  function mates(c) { // legal moves that give checkmate
    var ms = c._legal(), out = [];
    for (var i = 0; i < ms.length; i++) {
      c._make(ms[i]);
      if (c._attacked(c._turn()) && !c._legal().length) out.push(ms[i]);
      c._undo();
    }
    return out;
  }
  // side to move (defender) gets mated in n of the attacker's moves whatever it does
  function defenderLost(c, n) {
    var ms = c._legal();
    if (!ms.length) return c._attacked(c._turn());
    if (n <= 0) return false;
    for (var i = 0; i < ms.length; i++) {
      c._make(ms[i]);
      var ok = attackerMates(c, n);
      c._undo();
      if (!ok) return false;
    }
    return true;
  }
  function attackerMates(c, n) { // attacker to move can force mate within n moves
    if (n === 1) return mates(c).length > 0;
    var ms = c._legal();
    for (var i = 0; i < ms.length; i++) {
      c._make(ms[i]);
      var ok = defenderLost(c, n - 1);
      c._undo();
      if (ok) return true;
    }
    return false;
  }
  // defender's most stubborn reply (fewest mating answers / longest resistance)
  function bestDefence(fen) {
    var c = new Chess(fen), ms = c._legal(), best = null, bv = INF;
    for (var i = 0; i < ms.length; i++) {
      c._make(ms[i]);
      var v = mates(c).length * 10 - evaluate(c) / 100;
      c._undo();
      if (v < bv) { bv = v; best = ms[i]; }
    }
    return best ? toMove(c, best) : null;
  }
  function materialGain(fen, depth) { // best score for side to move, quiescence included
    var c = new Chess(fen);
    return rootScores(c, depth || 2, true, 300000);
  }

  return { bestMove: bestMove, evaluate: evaluate, mates: mates, attackerMates: attackerMates, defenderLost: defenderLost, bestDefence: bestDefence, rootScores: rootScores, materialGain: materialGain, MATE: MATE };
})();
if (typeof module !== 'undefined') module.exports = Engine;
