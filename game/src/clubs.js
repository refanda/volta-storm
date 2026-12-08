// VOLTA STORM — clubs and teams: the five clubs, the three cup rounds,
// the formations and the named players. One job: data only.

export const CLUBS = [
  {
    id: 'volta',
    name: 'Volta FC',
    short: 'VOL',
    color: '#14b8a6',
    dark: '#0f766e',
    motto: 'Ride the lightning',
  },
  {
    id: 'ember',
    name: 'Ember Rovers',
    short: 'EMB',
    color: '#dc2626',
    dark: '#991b1b',
    motto: 'Burn bright',
  },
  {
    id: 'tide',
    name: 'Tidehollow United',
    short: 'TID',
    color: '#f59e0b',
    dark: '#92400e',
    motto: 'Rise with the tide',
  },
  {
    id: 'storm',
    name: 'Storm Kings',
    short: 'STK',
    color: '#7c3aed',
    dark: '#4c1d95',
    motto: 'Rule the storm',
  },
  {
    id: 'navy',
    name: 'Harbour Lights',
    short: 'HAR',
    color: '#1e3a8a',
    dark: '#172554',
    motto: 'Steady as she goes',
  },
];

// The Storm Cup: three rounds, in order. The player always plays as Volta FC.
export const ROUNDS = [
  {
    name: 'Quarter-Final',
    opponentId: 'ember',
    difficulty: 1,
    blurb: 'Ember Rovers press hard and shoot early.',
  },
  {
    name: 'Semi-Final',
    opponentId: 'tide',
    difficulty: 2,
    blurb: 'Tidehollow United pass in triangles and wait for gaps.',
  },
  {
    name: 'The Final',
    opponentId: 'storm',
    difficulty: 3,
    blurb: 'The Storm Kings, captained by Captain Gale. Win this and lift the cup.',
  },
];

export const FORMATIONS = [
  { id: 'volt-2-1-1', name: 'Volt 2-1-1', blurb: 'Balanced: two at the back, one midfield, one up top.' },
  { id: 'storm-1-2-1', name: 'Storm 1-2-1', blurb: 'Attacking: two in midfield, constant pressure.' },
  { id: 'wall-3-1-0', name: 'Wall 3-1-0', blurb: 'Defensive: three at the back, hit on the break.' },
];

const VOLTA_SQUAD = [
  { name: 'Rai Volt', number: 1, role: 'GK' },
  { name: 'Mira Storm', number: 4, role: 'DF' },
  { name: 'Kito Flash', number: 7, role: 'DF' },
  { name: 'Lena Bolt', number: 10, role: 'MF' },
  { name: 'Dara Spark', number: 9, role: 'FW' },
];

const OPPONENT_SQUADS = {
  ember: [
    { name: 'Ash Cinder', number: 1, role: 'GK' },
    { name: 'Cole Blaze', number: 3, role: 'DF' },
    { name: 'Finn Ember', number: 5, role: 'DF' },
    { name: 'Ruby Flare', number: 8, role: 'MF' },
    { name: 'Hugo Pyre', number: 11, role: 'FW' },
  ],
  tide: [
    { name: 'Marina Deep', number: 1, role: 'GK' },
    { name: 'Coral Reef', number: 2, role: 'DF' },
    { name: 'Sandy Shore', number: 6, role: 'DF' },
    { name: 'Wade Current', number: 8, role: 'MF' },
    { name: 'Pearl Foam', number: 10, role: 'FW' },
  ],
  storm: [
    { name: 'Gale Tempest', number: 1, role: 'GK' },
    { name: 'Captain Gale', number: 5, role: 'DF' },
    { name: 'Thunder Roll', number: 4, role: 'DF' },
    { name: 'Rain Squall', number: 8, role: 'MF' },
    { name: 'Bolt Striker', number: 9, role: 'FW' },
  ],
  navy: [
    { name: 'Beacon Hart', number: 1, role: 'GK' },
    { name: 'Dock Miller', number: 2, role: 'DF' },
    { name: 'Anchor Poe', number: 3, role: 'DF' },
    { name: 'Sail Quinn', number: 7, role: 'MF' },
    { name: 'Harbour Finn', number: 9, role: 'FW' },
  ],
};

export function clubById(id) {
  return CLUBS.find((c) => c.id === id);
}

export function squadFor(clubId) {
  if (clubId === 'volta') return VOLTA_SQUAD.map((p) => ({ ...p }));
  return (OPPONENT_SQUADS[clubId] || OPPONENT_SQUADS.navy).map((p) => ({ ...p }));
}

/** Base spots for a five-a-side team on the pitch (fractions of pitch w/h).
 *  Attacking direction is +x for the home side; the away side is mirrored. */
export function baseSpots(formationId) {
  if (formationId === 'storm-1-2-1') {
    return [
      { x: 0.06, y: 0.5 },
      { x: 0.3, y: 0.5 },
      { x: 0.48, y: 0.28 },
      { x: 0.48, y: 0.72 },
      { x: 0.78, y: 0.5 },
    ];
  }
  if (formationId === 'wall-3-1-0') {
    return [
      { x: 0.06, y: 0.5 },
      { x: 0.24, y: 0.22 },
      { x: 0.24, y: 0.78 },
      { x: 0.24, y: 0.5 },
      { x: 0.55, y: 0.5 },
    ];
  }
  return [
    { x: 0.06, y: 0.5 },
    { x: 0.26, y: 0.25 },
    { x: 0.26, y: 0.75 },
    { x: 0.5, y: 0.5 },
    { x: 0.78, y: 0.5 },
  ];
}
