/* One Trip, Guaranteed — content: furniture, jobs, routes, upgrades.
   Item parts are authored with the origin at the bottom-centre of the item, y up, in metres.
   b:[cx, cy, w, h] box · c:[cx, cy, r] circle · p:[[x,y]...] convex polygon (counter-clockwise). */
(function () {
  'use strict';
  const OT = (window.OT = window.OT || {});

  // tough = shock (m/s) an item shrugs off · frag = damage per m/s beyond that
  // cap = kilograms it can carry on top before it starts to crush
  const I = (name, w, h, mass, fee, tough, frag, cap, parts, extra) =>
    Object.assign({ name, w, h, mass, fee, tough, frag, cap, parts }, extra || {});

  OT.ITEMS = {
    box_s: I('Small box', 0.45, 0.4, 10, 15, 3.0, 0.12, 70, [{ b: [0, 0.2, 0.45, 0.4] }],
      { labels: ['MISC', 'SHOES', 'CABLES', 'JUNK', 'BATH'] }),
    box_m: I('Medium box', 0.6, 0.5, 16, 20, 3.0, 0.12, 90, [{ b: [0, 0.25, 0.6, 0.5] }],
      { labels: ['KITCHEN', 'CLOTHES', 'DESK', 'TOYS', 'LINENS'] }),
    box_books: I('Box of books', 0.55, 0.45, 32, 25, 4.0, 0.08, 180, [{ b: [0, 0.225, 0.55, 0.45] }],
      { labels: ['BOOKS'] }),
    box_dishes: I('Box of dishes', 0.5, 0.42, 14, 45, 2.0, 0.2, 40, [{ b: [0, 0.21, 0.5, 0.42] }],
      { labels: ['FRAGILE'], fragile: true }),
    mattress: I('Mattress', 1.95, 0.26, 24, 40, 9, 0.02, 600, [{ b: [0, 0.13, 1.95, 0.26] }],
      { soft: true, fric: 0.85 }),
    couch: I('Couch', 2.0, 0.68, 58, 70, 5, 0.06, 350,
      [{ b: [0, 0.21, 2.0, 0.42] }, { b: [-0.88, 0.34, 0.24, 0.68] }, { b: [0.88, 0.34, 0.24, 0.68] }],
      { soft: true, fric: 0.75 }),
    armchair: I('Armchair', 0.95, 0.62, 26, 40, 5, 0.06, 250,
      [{ b: [0, 0.2, 0.95, 0.4] }, { b: [-0.385, 0.31, 0.18, 0.62] }, { b: [0.385, 0.31, 0.18, 0.62] }],
      { soft: true, fric: 0.75 }),
    fridge: I('Fridge', 0.72, 1.7, 82, 90, 2.6, 0.12, 220, [{ b: [0, 0.85, 0.72, 1.7] }]),
    washer: I('Washing machine', 0.68, 0.86, 68, 70, 3.0, 0.1, 260, [{ b: [0, 0.43, 0.68, 0.86] }]),
    tv: I('Flat-screen TV', 1.25, 0.74, 11, 120, 1.8, 0.25, 30, [{ b: [0, 0.37, 1.25, 0.74] }],
      { fragile: true }),
    lamp: I('Floor lamp', 0.4, 1.7, 5, 35, 1.8, 0.22, 12,
      [{ b: [0, 0.03, 0.36, 0.06] }, { b: [0, 0.75, 0.05, 1.4] },
       { p: [[-0.2, 1.4], [0.2, 1.4], [0.13, 1.7], [-0.13, 1.7]] }],
      { fragile: true }),
    bookshelf: I('Bookshelf', 0.8, 1.8, 34, 50, 3.0, 0.1, 220, [{ b: [0, 0.9, 0.8, 1.8] }]),
    table: I('Dining table', 1.4, 0.76, 28, 60, 2.6, 0.14, 140,
      [{ b: [0, 0.725, 1.4, 0.07] }, { b: [-0.62, 0.345, 0.07, 0.69] }, { b: [0.62, 0.345, 0.07, 0.69] }]),
    chair: I('Chair', 0.44, 0.93, 5, 20, 2.2, 0.2, 90,
      [{ b: [0, 0.45, 0.44, 0.05] }, { b: [-0.19, 0.21, 0.045, 0.43] }, { b: [0.19, 0.21, 0.045, 0.43] },
       { b: [-0.2, 0.7, 0.045, 0.46] }]),
    plant: I('Ficus', 0.6, 1.08, 9, 30, 2.0, 0.2, 12,
      [{ p: [[-0.14, 0], [0.14, 0], [0.19, 0.34], [-0.19, 0.34]] }, { b: [0, 0.45, 0.05, 0.25] },
       { c: [0, 0.78, 0.3] }],
      { fragile: true }),
    tank: I('Fish tank', 0.8, 0.48, 42, 110, 1.6, 0.25, 50, [{ b: [0, 0.24, 0.8, 0.48] }], { fragile: true }),
    mirror: I('Mirror', 0.62, 1.55, 12, 85, 1.5, 0.3, 20, [{ b: [0, 0.775, 0.62, 1.55] }], { fragile: true }),
    piano: I('Upright piano', 1.48, 1.24, 190, 220, 2.4, 0.12, 180, [{ b: [0, 0.62, 1.48, 1.24] }]),
    bike: I('Bicycle', 1.7, 1.0, 12, 45, 2.6, 0.15, 30,
      [{ c: [-0.52, 0.33, 0.33] }, { c: [0.52, 0.33, 0.33] },
       { p: [[-0.5, 0.4], [0.5, 0.4], [0.45, 0.98], [-0.25, 0.92]] }]),
    microwave: I('Microwave', 0.52, 0.32, 13, 30, 2.0, 0.2, 70, [{ b: [0, 0.16, 0.52, 0.32] }]),
    dresser: I('Dresser', 1.0, 0.82, 44, 55, 3.0, 0.1, 240, [{ b: [0, 0.41, 1.0, 0.82] }]),
    nightstand: I('Nightstand', 0.48, 0.56, 11, 20, 3.0, 0.1, 140, [{ b: [0, 0.28, 0.48, 0.56] }]),
    rug: I('Rolled rug', 2.1, 0.24, 14, 25, 9, 0.01, 500, [{ b: [0, 0.12, 2.1, 0.24] }], { soft: true, fric: 0.8 }),
    ball: I('Yoga ball', 0.64, 0.64, 1.4, 10, 20, 0, 600, [{ c: [0, 0.32, 0.32] }], { rest: 0.72, soft: true }),
    clock: I('Grandfather clock', 0.5, 1.95, 38, 130, 1.8, 0.2, 30, [{ b: [0, 0.975, 0.5, 1.95] }],
      { fragile: true }),
    gnome: I('Garden gnome', 0.3, 0.56, 7, 60, 1.8, 0.25, 15,
      [{ b: [0, 0.16, 0.3, 0.32] }, { p: [[-0.13, 0.32], [0.13, 0.32], [0, 0.56]] }], { fragile: true }),
    canoe: I('Canoe', 3.4, 0.42, 30, 80, 3.0, 0.08, 120,
      [{ p: [[-1.7, 0.42], [-1.3, 0.05], [-0.8, 0], [0.8, 0], [1.3, 0.05], [1.7, 0.42]] }]),
    guitar: I('Guitar', 0.4, 1.03, 3, 65, 1.8, 0.22, 10,
      [{ c: [0, 0.2, 0.2] }, { c: [0, 0.43, 0.15] }, { b: [0, 0.78, 0.06, 0.5] }], { fragile: true }),
    vase: I('Porcelain vase', 0.28, 0.5, 4, 150, 1.3, 0.35, 10,
      [{ p: [[-0.07, 0], [0.07, 0], [0.14, 0.22], [0.08, 0.5], [-0.08, 0.5], [-0.14, 0.22]] }],
      { fragile: true }),
    painting: I('Framed painting', 0.9, 0.7, 6, 95, 1.6, 0.25, 14, [{ b: [0, 0.35, 0.9, 0.7] }], { fragile: true }),
  };

  /* Route language (metres):
     fN flat · p pothole · P crater · b speed bump · r railroad crossing · uN:H climb · dN:H descent
     cN cobblestones · wN roadwork plates · s drainage dip · k kerb drop · L traffic light · q duck crossing
     t< sharp turn (load thrown toward the tailgate) · t> sharp turn (load thrown toward the cab) */
  OT.JOBS = [
    {
      title: 'Studio on Elm Street', client: 'Priya', shirt: '#d9596b', sky: 0,
      quote: 'One studio. Second floor. “It is honestly not much stuff.”',
      dest: 'Maple Court', straps: 2, callout: 60,
      items: ['mattress', 'box_m', 'box_books', 'chair', 'microwave', 'box_s', 'lamp'],
      extras: [['plant', 'Oh! And Ferdinand. He is a ficus. He hates drafts.']],
      lines: ['Careful, that one has my good pans.', 'I labelled everything. Mostly.', 'You sure this fits in one trip?'],
      route: 'f30 p f30 b f35 L f35 p f22 p f35 u30:1.6 f8 d30:1.6 f30 b f35',
    },
    {
      title: 'One-bedroom walk-up', client: 'Mr. Kowalczyk', shirt: '#4d6fa8', sky: 1,
      quote: 'One bedroom, third floor, no elevator. “The fridge stays. Probably.”',
      dest: 'Birch Avenue', straps: 3, callout: 80,
      items: ['couch', 'mattress', 'dresser', 'nightstand', 'box_m', 'box_dishes', 'tv', 'box_m', 'lamp'],
      extras: [['fridge', 'So the fridge is mine after all. Surprise.'],
               ['bike', 'And the bicycle. It does not fold, I checked.']],
      lines: ['Thirty years I have owned this couch.', 'The television is new. Very new.', 'My nephew said you do it in one trip.'],
      route: 'f30 p f25 r f35 L f28 u40:2.6 d40:2.6 f22 P f28 t< f20 b f22 q f30 p f6 p f35 L f35',
    },
    {
      title: 'The student house', client: 'Four roommates', shirt: '#e0a530', sky: 2,
      quote: 'Four roommates, one lease ending at noon, zero boxes packed yesterday.',
      dest: 'College Hill', straps: 3, callout: 90,
      items: ['mattress', 'table', 'chair', 'chair', 'bookshelf', 'box_s', 'box_books', 'guitar', 'box_s',
              'mattress', 'tank', 'ball', 'box_m'],
      extras: [['armchair', 'We found this chair on the street. It is coming.'],
               ['rug', 'Rug! Almost forgot the rug.'],
               ['microwave', 'Whose microwave is this? Never mind. Take it.']],
      lines: ['The fish is named Kevin.', 'Dude, careful with the guitar.', 'Is the ball inflated? It was easier that way.'],
      route: 'f28 w38 f18 t> f22 P f14 p f26 s f26 L f22 r f22 u35:3 f12 d35:3 t< f18 q f26 b f6 b f35',
    },
    {
      title: 'The antique dealer', client: 'Mme. Fontaine', shirt: '#7b5aa6', sky: 3,
      quote: 'A dealer downsizing her shop. Every piece is “irreplaceable”. Every street is cobbled.',
      dest: 'Old Quarter', straps: 3, callout: 110,
      items: ['dresser', 'clock', 'mirror', 'armchair', 'painting', 'box_dishes', 'table', 'vase', 'lamp',
              'box_dishes', 'nightstand'],
      extras: [['gnome', 'And Gustave. He has guarded this shop since 1962.'],
               ['mirror', 'The second mirror. They are a pair, they travel together.'],
               ['rug', 'One rug. Persian. Use it wisely, young person.']],
      lines: ['That clock survived two wars.', 'Do not let the vase touch anything. Or anyone.', 'I shall be watching from the window.'],
      route: 'f28 c55 f14 L f20 p f18 c40 t< f22 r f20 q f28 k f18 u30:2 d30:2 f14 L f22 c45 b f30',
    },
    {
      title: 'The whole family home', client: 'The Hendersons', shirt: '#3f9a78', sky: 4,
      quote: 'Four bedrooms, a garage, and a canoe. “The last guy said it would take three trips.”',
      dest: 'Lakeview Drive', straps: 4, callout: 150,
      items: ['couch', 'fridge', 'mattress', 'washer', 'table', 'chair', 'chair', 'bookshelf', 'box_m', 'box_books',
              'tv', 'mattress', 'box_s', 'box_dishes', 'bike', 'plant', 'box_m', 'tank'],
      extras: [['piano', 'Grandma’s piano. It goes where we go.'],
               ['canoe', 'The canoe! You cannot move to a lake without the canoe.'],
               ['gnome', 'The kids want the gnome up front where he can see.'],
               ['ball', 'And this. Do not ask.']],
      lines: ['Is there a weight limit on that thing?', 'The kids packed their own boxes. Sorry.', 'We believe in you. Mostly.'],
      route: 'f28 P f18 w45 t> f18 r f22 u45:4 f10 d45:4 L f22 s f18 q f22 c45 p f8 P f8 p f22 t< f6 t> f18 b f5 b f5 b f28 L f28 k f35',
    },
  ];

  OT.RENT = 1600;

  OT.UPGRADES = [
    { id: 'strap', name: 'Extra ratchet strap', cost: 55, max: 3,
      desc: 'One more strap in the toolbox, every job from now on.' },
    { id: 'hd', name: 'Heavy-duty webbing', cost: 130, max: 1,
      desc: 'Straps take twice the pull before they snap.' },
    { id: 'susp', name: 'Suspension rebuild', cost: 190, max: 1,
      desc: 'New springs and shocks. Bumps land softer and the bed stops pogoing.' },
    { id: 'liner', name: 'Rubber bed liner', cost: 80, max: 1,
      desc: 'Cargo grips the bed floor instead of skating across it.' },
    { id: 'gate', name: 'Tailgate cage', cost: 95, max: 1,
      desc: 'A welded mesh extension. The tailgate stands twice as tall.' },
    { id: 'rack', name: 'Headache rack', cost: 110, max: 1,
      desc: 'A steel frame behind the cab, 60 cm above the roof, with its own tie-down ring.' },
  ];

  OT.SKIES = [
    { top: '#8fcfd6', bot: '#f8e2bd', sun: '#fff3cf', far: '#a9c3cc', near: '#7f9aa9', name: '7:40 am' },
    { top: '#6fb7e6', bot: '#d9eef2', sun: '#ffffff', far: '#9fbfd6', near: '#7693ad', name: '12:10 pm' },
    { top: '#aab4bd', bot: '#dfe3df', sun: '#f1f1ea', far: '#a3adb5', near: '#7d8892', name: '11:05 am' },
    { top: '#e9a46a', bot: '#fbe3b0', sun: '#fff0c0', far: '#c99a86', near: '#93707a', name: '5:30 pm' },
    { top: '#4b4f86', bot: '#f0a27c', sun: '#ffd9a0', far: '#7a6d99', near: '#51507c', name: '8:15 pm' },
  ];
})();
