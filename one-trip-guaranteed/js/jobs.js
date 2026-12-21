// The campaign: five moves, each with a client, a pile of furniture that
// arrives in waves, a route across town, and a fee.
import { S, L, R } from './route.js';

export const JOBS = [
  {
    id: 'studio', rough: 0.7, title: 'The Studio Sublet', client: 'Dana', theme: 'morning', fee: 450, seed: 11,
    blurb: 'A grad student, a fourth-floor studio, and a promise you made on the phone before asking any questions.',
    quote: '“It’s a studio. There’s barely anything. One trip, like the ad says, right?”',
    waves: [
      ['mattressTwin', 'boxM', 'boxM', 'boxBooks', 'miniFridge', 'lamp'],
      ['armchair', 'tv', 'boxFragile', 'chair', 'boxS'],
    ],
    lines: ['That’s basically everything!', 'Okay, and the stuff from the closet. THAT’S everything.'],
    surprise: 'plant', surpriseLine: 'WAIT! Ferdinand! I can’t leave Ferdinand!',
    route: [S(70, { potholes: 1 }), R(16), S(110, { potholes: 2, bump: 62 }), L(16), S(120, { light: 72, potholes: 1 }), R(14), S(90)],
  },
  {
    id: 'onebed', rough: 0.85, title: 'The One-Bedroom', client: 'Marcus', theme: 'noon', fee: 900, seed: 23,
    blurb: 'The last movers quoted three trips. You quoted one. Marcus has it in writing.',
    quote: '“I printed your ad. See? ‘Guaranteed.’ It’s laminated now.”',
    waves: [
      ['loveseat', 'mattressQueen', 'dresser', 'boxL', 'boxM'],
      ['tv', 'chair', 'chair', 'microwave', 'boxFragile', 'boxBooks', 'lamp'],
    ],
    lines: ['Living room and bedroom. Easy.', 'Kitchen’s done! Careful, that box clinks.'],
    surprise: 'washer', surpriseLine: 'Oh — the washer’s mine too. It’s in the basement. Was.',
    route: [S(60), L(15), S(100, { potholes: 2, light: 62 }), R(13), S(130, { rail: 48, potholes: 2, cart: 104 }), R(13),
      S(90, { bump: [30, 62] }), L(12), S(140, { van: 62, potholes: 2 }), L(14), S(110, { light: 64 }), R(14), S(70)],
  },
  {
    id: 'collector', rough: 0.95, title: 'The Collector', client: 'Mrs. Abernathy', theme: 'overcast', fee: 1450, seed: 37,
    blurb: 'Old town. Cobblestones. A woman who describes every single item as “irreplaceable.”',
    quote: '“Everything is irreplaceable, dear. I have the appraisals right here.”',
    waves: [
      ['clock', 'mirror', 'armchair', 'dresser', 'boxFragile', 'boxFragile', 'lamp', 'rug'],
      ['aquarium', 'guitar', 'boxFragile', 'speaker', 'speaker', 'lamp', 'boxBooks', 'boxBooks', 'desk'],
    ],
    lines: ['Start with the clock. It was my grandfather’s. Hence the name.', 'The fish are called Tax and Audit. They startle easily.'],
    surprise: 'vase', surpriseLine: 'One moment! The vase. It rides up front? No? …Very well.',
    route: [S(70, { potholes: 1 }), R(14), S(120, { cobble: true }), L(11), S(100, { bump: [30, 70] }), L(11),
      S(90, { cobble: true, cart: 52 }), R(12), S(120, { light: 52, potholes: 3 }), R(12), S(100, { plate: 30, rail: 70 }), L(13),
      S(110, { cobble: true }), L(12, 45), S(60), R(12, 45), S(70)],
  },
  {
    id: 'family', rough: 1.05, title: 'The Family Townhouse', client: 'The Okafors', theme: 'golden', fee: 2100, seed: 51,
    blurb: 'Two adults, three kids, one hill, and a freight line that runs on its own schedule.',
    quote: '“The kids labelled the boxes. We don’t know what the labels mean either.”',
    waves: [
      ['fridge', 'couch', 'mattressQueen', 'boxL', 'boxL'],
      ['tv', 'bike', 'boxM', 'boxM', 'boxFragile'],
      ['grill', 'microwave', 'boxS', 'plant'],
    ],
    lines: ['Big stuff first! Kids, stop helping. KIDS.', 'Laundry room and the garage. Almost there!', 'And the patio. That’s it. Probably.'],
    surprise: 'kayak', surpriseLine: 'DAD SAYS DON’T FORGET THE KAYAK!',
    route: [S(80, { potholes: 2 }), L(14), S(110, { rise: 12 }), R(12), S(90, { light: 52 }), R(12),
      S(130, { rise: -12, potholes: 2, light: 122 }), L(13), S(140, { train: 72, potholes: 2 }), L(13), S(100, { van: 52 }), R(11),
      S(120, { bump: [40, 80], cart: 106 }), R(14), S(90, { hump: 5, potholes: 2 }), L(14), S(80)],
  },
  {
    id: 'piano', rough: 1.15, title: 'Grandma Rose’s Piano', client: 'Grandma Rose', theme: 'dusk', fee: 3400, seed: 77,
    blurb: 'Across town at rush hour with 170 kilos of family history. This is the big one.',
    quote: '“Rosalind has been in this family since 1911. Rosalind is the piano. I’m Rose.”',
    waves: [
      ['piano', 'loveseat', 'mattressQueen', 'headboard', 'dresser'],
      ['clock', 'armchair', 'tv', 'mirror', 'boxFragile', 'boxFragile', 'boxL', 'boxBooks'],
      ['lamp', 'rug', 'boxM', 'boxM', 'boxS'],
    ],
    lines: ['Rosalind goes first. Mind her legs.', 'The clock runs eleven minutes slow. Keep it that way.', 'Just the odds and ends now, dear.'],
    surprise: 'gnome', surpriseLine: 'Stop! Gary guards the garden. Gary comes too.',
    route: [S(70), R(15), S(100, { potholes: 3 }), L(12), S(120, { cobble: true, bump: 62 }), L(12), S(110, { rise: 14, plate: 20 }), R(11),
      S(80, { light: 46 }), R(11), S(140, { rise: -14, cart: 116 }), L(12), S(130, { train: 62, potholes: 3 }), L(14, 60), S(80, { van: 42 }),
      R(14, 60), S(120, { cobble: true, light: 92 }), R(12), S(100, { bump: [30, 66], potholes: 2 }), L(12), S(110, { hump: 6, cart: 82 }),
      L(13, 45), S(60, { potholes: 2 }), R(13, 45), S(80)],
  },
];

export const UPGRADES = [
  { id: 'straps', name: 'Extra ratchet strap', desc: 'One more strap in the toolbox.', max: 5, price: (n) => 70 + n * 45 },
  { id: 'shocks', name: 'Shock absorbers', desc: 'Softer bumps, less bounce and body roll.', max: 2, price: (n) => (n ? 480 : 220) },
  { id: 'stakes', name: 'Stake sides', desc: 'Wooden rails that raise the bed walls by 40 cm.', max: 1, price: () => 320 },
  { id: 'liner', name: 'Rubber bed liner', desc: 'Much more grip on the bed floor.', max: 1, price: () => 160 },
  { id: 'blankets', name: 'Moving blankets', desc: 'Everything takes about a third less damage.', max: 1, price: () => 190 },
  { id: 'hd', name: 'Heavy-duty straps', desc: 'Straps hold twice the load before snapping.', max: 1, price: () => 260 },
];

export const SHOCKS = [
  { kick: 1.0, zeta: 0.2, roll: 1.0 },
  { kick: 0.74, zeta: 0.42, roll: 0.75 },
  { kick: 0.52, zeta: 0.62, roll: 0.55 },
];
