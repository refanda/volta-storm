// VOLTA STORM data checks (Node stdlib only): clubs, rounds, goals,
// teams, scoreboard and clock — asserted from the game's own modules.
import { CLUBS, ROUNDS } from '../game/src/clubs.js';
import { createMatch, formatClock, scoreText } from '../game/src/state.js';
import { PITCH, TEAM_SIZE } from '../game/src/config.js';
import { readdirSync, statSync } from 'node:fs';

const check = (name, ok) => {
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}`);
  if (!ok) process.exitCode = 1;
};

check('five clubs named', CLUBS.length === 5 && CLUBS.every((c) => c.name && c.short));
check('three rounds in order', ROUNDS.length === 3
  && ROUNDS[0].name === 'Quarter-Final'
  && ROUNDS[1].name === 'Semi-Final'
  && ROUNDS[2].name === 'The Final');
check('rounds face Ember, Tidehollow, Storm Kings in order',
  ROUNDS[0].opponentId === 'ember' && ROUNDS[1].opponentId === 'tide' && ROUNDS[2].opponentId === 'storm');
check('two goals (goal depth on both ends)', PITCH.goalDepth > 0 && PITCH.goalHalf > 0);

const match = createMatch(0, 'volt-2-1-1');
check('two teams of five', match.home.players.length === TEAM_SIZE && match.away.players.length === TEAM_SIZE);
check('teams are Volta FC vs Ember Rovers',
  match.home.club.name === 'Volta FC' && match.away.club.name === 'Ember Rovers');
check('ball exists at centre', match.ball && match.ball.x === PITCH.x + PITCH.w / 2);
check('scoreboard reads 0 - 0 at kickoff', scoreText(match) === '0 - 0');
check('clock reads 00:00 at kickoff', formatClock(match) === '00:00');
match.clockMinutes = 78;
match.clockSeconds = 41;
check('clock formats 78:41', formatClock(match) === '78:41');

// Match ends: a 1-0 win at 90' is full time with a winner.
match.scoreHome = 1;
match.scoreAway = 0;
match.clockMinutes = 90;
match.clockSeconds = 0;
const { endMatch } = await import('../game/src/state.js');
endMatch(match);
check('match ends at full time with a winner', match.phase === 'fulltime' && match.winner === 'home');

// Game folder caps: under 48 MiB and under 993 entries.
let entries = 0;
let bytes = 0;
const walk = (dir) => {
  for (const e of readdirSync(dir, { withFileTypes: true })) {
    entries++;
    const p = `${dir}/${e.name}`;
    if (e.isDirectory()) walk(p);
    else bytes += statSync(p).size;
  }
};
walk(new URL('../game', import.meta.url).pathname);
check(`game/ fits caps (${entries} entries, ${bytes} bytes)`, entries < 993 && bytes < 48 * 1024 * 1024);

console.log(process.exitCode ? 'DATA CHECKS FAILED' : 'DATA CHECKS PASS');
