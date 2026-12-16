/* Worlds and levels of the Schach-Abenteuer. Texts in German, kept short for young readers. */
var BOTS = {
  1: { name: 'Schnecki', icon: '🐌', say: 'Schnecki die Schnecke ist langsam und macht viele Fehler. Kannst du sie schachmatt setzen?' },
  2: { name: 'Hoppel', icon: '🐰', say: 'Hoppel der Hase hüpft wild herum. Pass auf deine Figuren auf!' },
  3: { name: 'Bello', icon: '🐶', say: 'Bello der Hund schnappt sich gern freie Figuren. Schütze deine Figuren!' },
  4: { name: 'Professor Eule', icon: '🦉', say: 'Professor Eule denkt gut nach. Spiel klug und schau dir jeden Zug genau an.' },
  5: { name: 'Drache Feuerzahn', icon: '🐉', say: 'Der Drache Feuerzahn ist der stärkste Gegner. Wer ihn besiegt, ist ein echter Schach-Meister!' },
};

var PIECES = {
  r: { name: 'Toni Turm', art: 'der Turm', say: 'Ich bin Toni, der Turm. Ich fahre gerade: nach vorne, nach hinten und zur Seite. So weit ich will!' },
  b: { name: 'Lilli Läufer', art: 'der Läufer', say: 'Ich bin Lilli, der Läufer. Ich laufe schräg, so weit ich will. Ich bleibe immer auf meiner Farbe.' },
  q: { name: 'Dora Dame', art: 'die Dame', say: 'Ich bin Dora, die Dame. Ich bin die stärkste Figur! Ich kann gerade und schräg ziehen, so weit ich will.' },
  k: { name: 'Kurt König', art: 'der König', say: 'Ich bin Kurt, der König. Ich gehe nur einen Schritt, aber in jede Richtung. Ich bin die wichtigste Figur!' },
  n: { name: 'Sprungi Springer', art: 'der Springer', say: 'Ich bin Sprungi, der Springer. Ich springe wie ein L: zwei Felder geradeaus und eins zur Seite. Ich kann sogar über andere Figuren springen!' },
  p: { name: 'Benni Bauer', art: 'der Bauer', say: 'Ich bin Benni, der Bauer. Ich gehe nur nach vorne, ein Feld. Beim ersten Zug darf ich zwei Felder. Ich schlage schräg nach vorne. Wenn ich ganz oben ankomme, werde ich eine Dame!' },
};

var WORLDS = [
  { id: 'turm', name: 'Turm-Tal', piece: 'r', color: '#3f86d8', levels: [
    { id: 'r1', type: 'stars', piece: 'r', at: 'a1', stars: ['a5'], say: 'Das ist der Turm. Er fährt gerade. Tippe auf den Turm und fahre zum Stern!' },
    { id: 'r2', type: 'stars', piece: 'r', at: 'a1', stars: ['a6', 'f6'], say: 'Sammle beide Sterne ein. Versuche es mit wenigen Zügen!' },
    { id: 'r3', type: 'stars', piece: 'r', at: 'd4', stars: ['d8', 'h8', 'h1', 'a1'], say: 'Fahre im Kreis und sammle alle Sterne!' },
    { id: 'r4', type: 'capture', piece: 'r', at: 'a1', black: { a6: 'p', e6: 'p', e2: 'p' }, say: 'Der Turm kann schwarze Figuren schlagen. Schlage alle schwarzen Bauern!' },
    { id: 'r5', type: 'capture', piece: 'r', at: 'h1', black: { h5: 'p', c5: 'p', c8: 'p', f8: 'p' }, say: 'Schlage alle Bauern. Fahre den kürzesten Weg!' },
  ]},
  { id: 'laeufer', name: 'Läufer-Wald', piece: 'b', color: '#2f9d62', levels: [
    { id: 'b1', type: 'stars', piece: 'b', at: 'c1', stars: ['f4'], say: 'Das ist der Läufer. Er läuft schräg. Laufe zum Stern!' },
    { id: 'b2', type: 'stars', piece: 'b', at: 'c1', stars: ['e3', 'h6', 'f8'], say: 'Sammle alle Sterne. Der Läufer bleibt immer auf seiner Farbe.' },
    { id: 'b3', type: 'stars', piece: 'b', at: 'f1', stars: ['b5', 'e8', 'h5', 'd1'], say: 'Dieser Läufer wohnt auf den hellen Feldern. Hole alle Sterne!' },
    { id: 'b4', type: 'capture', piece: 'b', at: 'c1', black: { e3: 'p', g5: 'p', d8: 'p', a5: 'p' }, say: 'Schlage alle schwarzen Bauern!' },
    { id: 'b5', type: 'capture', piece: 'b', at: 'a1', black: { d4: 'p', g7: 'p', e5: 'n' }, safe: true, say: 'Achtung! Rote Felder sind gefährlich. Dort wird dein Läufer geschlagen. Schlage alles, ohne auf ein rotes Feld zu ziehen!' },
  ]},
  { id: 'dame', name: 'Damen-Palast', piece: 'q', color: '#9d5bd2', levels: [
    { id: 'q1', type: 'stars', piece: 'q', at: 'd1', stars: ['d6', 'a3', 'h3'], say: 'Das ist die Dame. Sie kann gerade und schräg ziehen. Sammle die Sterne!' },
    { id: 'q2', type: 'stars', piece: 'q', at: 'd1', stars: ['a4', 'e8', 'h5', 'h1', 'b7'], say: 'Fünf Sterne! Finde einen schnellen Weg.' },
    { id: 'q3', type: 'capture', piece: 'q', at: 'd1', black: { d5: 'p', b7: 'p', g4: 'p', f8: 'p', a2: 'p' }, say: 'Die Dame hat Hunger! Schlage alle Bauern.' },
    { id: 'q4', type: 'capture', piece: 'q', at: 'a1', black: { c6: 'p', b7: 'p', f6: 'n', h3: 'p' }, safe: true, say: 'Vorsicht vor den roten Feldern! Schlage alle Figuren in der richtigen Reihenfolge.' },
  ]},
  { id: 'koenig', name: 'Königs-Burg', piece: 'k', color: '#d99a1c', levels: [
    { id: 'k1', type: 'stars', piece: 'k', at: 'e1', stars: ['e3', 'g3'], say: 'Das ist der König. Er geht nur einen Schritt, in jede Richtung. Hole die Sterne!' },
    { id: 'k2', type: 'stars', piece: 'k', at: 'e1', stars: ['c2', 'a4', 'd6', 'f4'], say: 'Der König geht spazieren. Sammle alle Sterne!' },
    { id: 'k3', type: 'capture', piece: 'k', at: 'e1', black: { d3: 'p', b3: 'p', c5: 'p' }, say: 'Auch der König kann schlagen. Schlage die Bauern!' },
    { id: 'k4', type: 'capture', piece: 'k', at: 'e1', black: { d3: 'p', e4: 'p', g4: 'p' }, safe: true, say: 'Der König darf nie auf ein rotes Feld. Welchen Bauern schlägst du zuerst?' },
  ]},
  { id: 'springer', name: 'Springer-Berge', piece: 'n', color: '#d6562f', levels: [
    { id: 'n1', type: 'stars', piece: 'n', at: 'b1', stars: ['c3'], say: 'Das ist der Springer. Er springt wie ein L: zwei geradeaus, eins zur Seite. Springe zum Stern!' },
    { id: 'n2', type: 'stars', piece: 'n', at: 'b1', stars: ['c3', 'e4', 'f6'], say: 'Hüpf, hüpf! Sammle alle Sterne.' },
    { id: 'n3', type: 'stars', piece: 'n', at: 'g1', stars: ['h3', 'f4', 'd5', 'b6'], say: 'Springe von Stern zu Stern!' },
    { id: 'n4', type: 'capture', piece: 'n', at: 'b1', black: { d2: 'p', b3: 'p', c5: 'p', e6: 'p' }, say: 'Der Springer schlägt dort, wo er landet. Schlage alle Bauern!' },
    { id: 'n5', type: 'capture', piece: 'n', at: 'a1', black: { c2: 'p', d4: 'p', f5: 'p', e7: 'p' }, safe: true, say: 'Springe nicht auf rote Felder! Schlage alle Bauern.' },
  ]},
  { id: 'bauer', name: 'Bauern-Hof', piece: 'p', color: '#9a7440', levels: [
    { id: 'p1', type: 'stars', piece: 'p', at: 'e2', stars: ['e4', 'e6'], say: 'Das ist der Bauer. Er geht nur nach vorne. Am Anfang darf er zwei Felder gehen!' },
    { id: 'p2', type: 'capture', piece: 'p', at: 'b2', black: { c3: 'p', d4: 'n', c5: 'b' }, say: 'Der Bauer schlägt schräg nach vorne. Schlage alles!' },
    { id: 'p3', type: 'stars', piece: 'p', at: 'c5', stars: ['c8', 'h3', 'a3'], say: 'Wenn der Bauer ganz oben ankommt, wird er eine Dame! Hole dann alle Sterne.' },
    { id: 'p4', type: 'capture', piece: 'p', at: 'd5', black: { e6: 'p', d8: 'n', a5: 'r', b2: 'p' }, say: 'Schlage, verwandle dich in eine Dame und schlage dann alles!' },
    { id: 'pw', type: 'pawnwar', say: 'Bauernkrieg! Nur Bauern spielen mit. Wer zuerst die andere Seite erreicht, gewinnt.', trophy: 'pawnwar' },
  ]},
  { id: 'schach', name: 'Schach-Insel', color: '#d84c78', levels: [
    { id: 'c1', type: 'puzzle', set: 'check1', goal: 'check', count: 3, say: 'Schach heißt: Du greifst den König an. Gib dem schwarzen König Schach!' },
    { id: 'c2', type: 'puzzle', set: 'check2', goal: 'check', count: 3, say: 'Gib Schach! Welche Figur kann den König angreifen?' },
    { id: 'c3', type: 'puzzle', set: 'check3', goal: 'check', count: 3, say: 'Mehr Figuren auf dem Brett. Finde ein Schach!' },
    { id: 'bot1', type: 'bot', level: 1, boss: true },
  ]},
  { id: 'matt', name: 'Matt-Mühle', color: '#22898a', levels: [
    { id: 'm1', type: 'puzzle', set: 'mate1a', goal: 'mate', count: 3, say: 'Schachmatt heißt: Der König steht im Schach und kann nicht mehr fliehen. Setze ihn matt, mit einem Zug!' },
    { id: 'm2', type: 'puzzle', set: 'mate1b', goal: 'mate', count: 3, say: 'Setze den König mit der Dame matt!' },
    { id: 'm3', type: 'puzzle', set: 'mate1c', goal: 'mate', count: 3, say: 'Zwei Türme sind stark! Finde das Matt.' },
    { id: 'm4', type: 'puzzle', set: 'mate1d', goal: 'mate', count: 3, say: 'Der König versteckt sich hinter seinen Bauern. Finde das Matt!' },
    { id: 'm5', type: 'puzzle', set: 'mate1e', goal: 'mate', count: 3, say: 'Viele Figuren! Schau genau hin und finde das Matt.' },
    { id: 'bot2', type: 'bot', level: 2, boss: true },
  ]},
  { id: 'taktik', name: 'Taktik-Turm', color: '#4f5fcc', levels: [
    { id: 't1', type: 'puzzle', set: 'free1', goal: 'best', count: 3, say: 'Eine schwarze Figur ist nicht geschützt. Schlage sie, ohne etwas zu verlieren!' },
    { id: 't2', type: 'puzzle', set: 'free2', goal: 'best', count: 3, say: 'Finde die freie Figur und schnapp sie dir!' },
    { id: 't3', type: 'puzzle', set: 'fork1', goal: 'best', count: 3, say: 'Die Springer-Gabel! Gib Schach und greife gleichzeitig die Dame an.', trophy: 'fork' },
    { id: 't4', type: 'puzzle', set: 'fork2', goal: 'best', count: 3, say: 'Noch mehr Gabeln! Finde den Springer-Sprung, der zwei Figuren angreift.' },
    { id: 'bot3', type: 'bot', level: 3, boss: true },
  ]},
  { id: 'gipfel', name: 'Meister-Gipfel', color: '#c23b3b', levels: [
    { id: 'g1', type: 'puzzle', set: 'mate2a', goal: 'mate2', count: 3, say: 'Matt in zwei Zügen! Dein erster Zug bereitet das Matt vor.' },
    { id: 'g2', type: 'puzzle', set: 'mate2b', goal: 'mate2', count: 3, say: 'Noch einmal Matt in zwei. Denk zwei Züge voraus!' },
    { id: 'g3', type: 'qmate', fen: '8/8/3k4/8/8/8/8/1Q2K3 w - - 0 1', say: 'Setze den König nur mit Dame und König matt. Aber Vorsicht: kein Patt!', trophy: 'qmate' },
    { id: 'bot4', type: 'bot', level: 4, boss: true },
    { id: 'bot5', type: 'bot', level: 5, boss: true, needs: 'bot4' },
  ]},
];

var TROPHIES = [
  { id: 'first', icon: '⭐', name: 'Erster Stern', how: 'Schaffe dein erstes Level.' },
  { id: 'perfect', icon: '🌟', name: 'Perfekt!', how: 'Hole 3 Sterne in einem Level.' },
  { id: 's25', icon: '✨', name: '25 Sterne', how: 'Sammle 25 Sterne.' },
  { id: 's60', icon: '💫', name: '60 Sterne', how: 'Sammle 60 Sterne.' },
  { id: 's120', icon: '🌠', name: '120 Sterne', how: 'Sammle 120 Sterne.' },
  { id: 'allpieces', icon: '♞', name: 'Alle Figuren', how: 'Schalte alle sechs Figuren frei.' },
  { id: 'pawnwar', icon: '🌾', name: 'Bauern-Sieger', how: 'Gewinne den Bauernkrieg.' },
  { id: 'check', icon: '⚡', name: 'Schach!', how: 'Gib zum ersten Mal Schach.' },
  { id: 'mate', icon: '👑', name: 'Schachmatt!', how: 'Setze zum ersten Mal matt.' },
  { id: 'fork', icon: '🍴', name: 'Gabel-Meister', how: 'Schaffe die Springer-Gabel.' },
  { id: 'qmate', icon: '♛', name: 'Damen-Matt', how: 'Setze mit Dame und König matt.' },
  { id: 'bot1', icon: '🐌', name: 'Schnecki besiegt', how: 'Gewinne gegen Schnecki.' },
  { id: 'bot2', icon: '🐰', name: 'Hoppel besiegt', how: 'Gewinne gegen Hoppel.' },
  { id: 'bot3', icon: '🐶', name: 'Bello besiegt', how: 'Gewinne gegen Bello.' },
  { id: 'bot4', icon: '🦉', name: 'Eule besiegt', how: 'Gewinne gegen Professor Eule.' },
  { id: 'bot5', icon: '🐉', name: 'Drachen-Bezwinger', how: 'Besiege den Drachen Feuerzahn.' },
  { id: 'days3', icon: '📅', name: 'Fleißig', how: 'Spiele an 3 verschiedenen Tagen.' },
  { id: 'days7', icon: '🏅', name: 'Super fleißig', how: 'Spiele an 7 verschiedenen Tagen.' },
].concat(WORLDS.map(function (w) { return { id: 'all_' + w.id, icon: '🏆', name: 'Alle Sterne: ' + w.name, how: 'Hole alle Sterne in ' + w.name + '.' }; }));
