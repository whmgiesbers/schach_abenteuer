/* Bauernkrieg: only pawns. First pawn to reach the other side wins. No moves left = lost. */
var PawnWar = (function () {
  var F = 'abcdefgh';
  function start() {
    var w = {}, b = {};
    for (var i = 0; i < 8; i++) { w[F[i] + '2'] = 1; b[F[i] + '7'] = 1; }
    return { w: w, b: b, turn: 'w' };
  }
  function moves(st) {
    var me = st[st.turn], op = st[st.turn === 'w' ? 'b' : 'w'], dir = st.turn === 'w' ? 1 : -1, out = [];
    for (var s in me) {
      var x = F.indexOf(s[0]), y = +s[1] - 1, ny = y + dir;
      if (ny < 0 || ny > 7) continue;
      var one = F[x] + (ny + 1);
      if (!me[one] && !op[one]) {
        out.push([s, one]);
        var home = st.turn === 'w' ? 1 : 6, two = F[x] + (y + 2 * dir + 1);
        if (y === home && !me[two] && !op[two]) out.push([s, two]);
      }
      [-1, 1].forEach(function (d) { var c = F[x + d] && F[x + d] + (ny + 1); if (c && op[c]) out.push([s, c]); });
    }
    return out;
  }
  function play(st, m) {
    var n = { w: Object.assign({}, st.w), b: Object.assign({}, st.b), turn: st.turn === 'w' ? 'b' : 'w' };
    var me = n[st.turn], op = n[n.turn];
    delete me[m[0]]; delete op[m[1]]; me[m[1]] = 1;
    return n;
  }
  // 'w' or 'b' if someone has won, else null (checked for the side that just moved)
  function winner(st) {
    for (var s in st.w) if (s[1] === '8') return 'w';
    for (s in st.b) if (s[1] === '1') return 'b';
    if (!Object.keys(st.w).length) return 'b';
    if (!Object.keys(st.b).length) return 'w';
    if (!moves(st).length) return st.turn === 'w' ? 'b' : 'w';
    return null;
  }
  function evalFor(st, side) {
    var v = 0, op = side === 'w' ? 'b' : 'w';
    function score(col) {
      var me = st[col], them = st[col === 'w' ? 'b' : 'w'], t = 0;
      for (var s in me) {
        var x = F.indexOf(s[0]), y = +s[1] - 1, adv = col === 'w' ? y - 1 : 6 - y;
        t += 100 + adv * adv * 6;
        var passed = true; // no enemy pawn in front on same/adjacent files
        for (var o in them) { var ox = F.indexOf(o[0]), oy = +o[1] - 1; if (Math.abs(ox - x) <= 1 && (col === 'w' ? oy > y : oy < y)) { passed = false; break; } }
        if (passed) t += 40 + adv * 25;
      }
      return t;
    }
    v = score(side) - score(op);
    return v;
  }
  function search(st, depth, a, b) {
    var w = winner(st);
    if (w) return w === st.turn ? 100000 + depth : -100000 - depth;
    if (!depth) return evalFor(st, st.turn);
    var ms = moves(st), best = -1e9;
    for (var i = 0; i < ms.length; i++) {
      var v = -search(play(st, ms[i]), depth - 1, -b, -a);
      if (v > best) best = v; if (v > a) a = v; if (a >= b) break;
    }
    return best;
  }
  function aiMove(st, depth, noise) {
    var ms = moves(st), best = null, bv = -1e12;
    for (var i = 0; i < ms.length; i++) {
      var v = -search(play(st, ms[i]), depth - 1, -1e9, 1e9);
      if (Math.abs(v) < 90000) v += (Math.random() * 2 - 1) * noise;
      if (v > bv) { bv = v; best = ms[i]; }
    }
    return best;
  }
  return { start: start, moves: moves, play: play, winner: winner, aiMove: aiMove };
})();
if (typeof module !== 'undefined') module.exports = PawnWar;
