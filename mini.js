/* One-piece puzzles: collect stars / capture all black pieces, with optional "danger" (attacked squares) */
var Mini = (function () {
  var F = 'abcdefgh';
  function xy(s) { return [F.indexOf(s[0]), +s[1] - 1]; }
  function name(x, y) { return F[x] + (y + 1); }
  var DIRS = {
    r: [[1, 0], [-1, 0], [0, 1], [0, -1]],
    b: [[1, 1], [1, -1], [-1, 1], [-1, -1]],
    n: [[1, 2], [2, 1], [2, -1], [1, -2], [-1, -2], [-2, -1], [-2, 1], [-1, 2]],
  };
  DIRS.q = DIRS.r.concat(DIRS.b); DIRS.k = DIRS.q;
  var SLIDE = { r: 1, b: 1, q: 1 };

  // moves of a white piece `t` at square s; black = {sq: type}
  function moves(t, s, black) {
    var p = xy(s), out = [], x, y;
    if (t === 'p') {
      x = p[0]; y = p[1];
      if (y < 7 && !black[name(x, y + 1)]) {
        out.push(name(x, y + 1));
        if (y === 1 && !black[name(x, y + 2)]) out.push(name(x, y + 2));
      }
      [-1, 1].forEach(function (d) { if (x + d >= 0 && x + d < 8 && y < 7 && black[name(x + d, y + 1)]) out.push(name(x + d, y + 1)); });
      return out;
    }
    DIRS[t].forEach(function (d) {
      x = p[0] + d[0]; y = p[1] + d[1];
      while (x >= 0 && x < 8 && y >= 0 && y < 8) {
        var n = name(x, y); out.push(n);
        if (black[n] || !SLIDE[t]) break;
        x += d[0]; y += d[1];
      }
    });
    return out;
  }
  // squares attacked by black pieces (black pawns attack downwards)
  function attacked(black) {
    var a = {};
    for (var s in black) {
      var t = black[s], p = xy(s);
      if (t === 'p') { [-1, 1].forEach(function (d) { var x = p[0] + d, y = p[1] - 1; if (x >= 0 && x < 8 && y >= 0) a[name(x, y)] = 1; }); continue; }
      var others = {}; for (var o in black) if (o !== s) others[o] = 1;
      moves(t, s, others).forEach(function (m) { a[m] = 1; });
    }
    return a;
  }
  // apply a move: returns new state or {dead:true}
  function step(lv, st, to) {
    var black = Object.assign({}, st.black), stars = st.stars.slice(), t = st.t;
    delete black[to];
    var si = stars.indexOf(to); if (si >= 0) stars.splice(si, 1);
    if (t === 'p' && to[1] === '8') t = 'q';
    if (lv.safe && attacked(black)[to]) return { dead: true, at: to };
    return { t: t, at: to, black: black, stars: stars };
  }
  function done(st) { return !st.stars.length && !Object.keys(st.black).length; }
  function init(lv) { return { t: lv.piece, at: lv.at, black: Object.assign({}, lv.black || {}), stars: (lv.stars || []).slice() }; }
  function key(st) { return st.t + st.at + '|' + Object.keys(st.black).sort().join() + '|' + st.stars.slice().sort().join(); }
  // fewest moves to solve (BFS); -1 if impossible
  function optimal(lv, from) {
    var start = from || init(lv), q = [[start, 0]], seen = {}; seen[key(start)] = 1;
    while (q.length) {
      var cur = q.shift(), st = cur[0];
      if (done(st)) return cur[1];
      var ms = moves(st.t, st.at, st.black);
      for (var i = 0; i < ms.length; i++) {
        var nx = step(lv, st, ms[i]); if (nx.dead) continue;
        var k = key(nx); if (seen[k]) continue; seen[k] = 1;
        q.push([nx, cur[1] + 1]);
      }
      if (q.length > 200000) return -1;
    }
    return -1;
  }
  // a best next move (for hints)
  function hint(lv, st) {
    var ms = moves(st.t, st.at, st.black), best = null, bv = 1e9;
    for (var i = 0; i < ms.length; i++) {
      var nx = step(lv, st, ms[i]); if (nx.dead) continue;
      var v = done(nx) ? 0 : optimal(lv, nx); if (v < 0) continue;
      if (v < bv) { bv = v; best = ms[i]; }
    }
    return best;
  }
  return { moves: moves, attacked: attacked, step: step, done: done, init: init, optimal: optimal, hint: hint };
})();
if (typeof module !== 'undefined') module.exports = Mini;
