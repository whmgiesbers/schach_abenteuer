importScripts('lib/chess.js', 'engine.js');
onmessage = e => { const { id, fen, level } = e.data; let move = null; try { move = Engine.bestMove(fen, level); } catch (err) {} postMessage({ id, move }); };
