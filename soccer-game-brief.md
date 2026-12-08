# Author brief — VOLTA STORM, a soccer game for best-soccer-game-20261207-1600 (PROSE ONLY)

Write every file fresh from this brief. Do NOT read any earlier game entry's
code or records — not the space game, not the word game, not the racing game,
not their entry records or meta files. You MAY read the kit in
~/workspace/makefun/kits/best-soccer-game-20261207-1600/best-soccer-game-20261207-1600-kit/
(competition.yaml, RULES.txt, and the starter/ layout: its file list, its
main program pattern, its serve helper, its shots helper, its vendor file and
its license). The starter's game itself is a dodge-and-collect toy — do not
reuse its gameplay; build the soccer game below from scratch.

## The game

VOLTA STORM is a complete two-dimensional soccer game that plays offline in a
desktop browser from its own static files, with keyboard and mouse. One match
is five players a side on a marked pitch, and the whole entry is a three-round
knockout cup played at night under floodlights in a lightning storm.

The pitch is a top-down view with marked areas: a halfway line, a centre
circle, two penalty boxes with penalty arcs, corner arcs, and two goals with
nets. The player's team is Volta FC in teal kits; the opponents wear crimson,
amber, violet, or navy by round. Every player is a readable disc with a shirt
number and a small stamina bar beneath. The ball is white with a dark outline
and a soft shadow, and it leaves a short trail when it travels fast so it
reads at speed.

A match lasts ninety game-minutes on an accelerated clock (about ninety real
seconds a match, so a full match is playable in one sitting), counting up on
the scoreboard from zero. The scoreboard always shows both club names, the
score, the clock, and the round name. When the clock reaches full time, the
match ends: a win advances the cup, a loss ends the run, and a draw goes to
golden goal overtime and then a penalty shootout. The cup has three rounds:
a quarter-final against Ember Rovers, a semi-final against Tidehollow United,
and a final against the Storm Kings, captained by Captain Gale. Win all three
and the trophy screen lifts the Storm Cup.

## Controls and systems

The player moves the highlighted player with the arrow keys or the W A S D
keys. One key passes the ball to the best-placed teammate in the direction the
player is facing; the pass visibly travels across the pitch and the receiver
is highlighted as it arrives. Another key shoots toward the opposing goal;
holding it longer powers the shot up, and a powered shot visibly rises with
an arc and a shrinking shadow before it drops. A third key sprints, draining
that player's stamina; a tired player runs slower and passes less accurately,
and stamina recovers slowly when the player is not sprinting. The player can
also press: closing on the ball carrier to win the ball back. Teammates are
driven by simple team logic (support the carrier, hold a loose formation, mark
the nearest opponent), and the opposing team is driven by the same logic with
a difficulty that rises each round. The mouse clicks menu buttons and picks a
formation on the tactics screen between rounds. A small on-screen control
diagram shows every key during play.

Between rounds, a tactics screen shows the Storm Cup bracket with all five
clubs and the three rounds, the next opponent, and a formation choice with
each player's stamina. A match log records named events as they happen (goals
with the scorer's name, saves, and the storm's gusts).

## The storm twist

The match is played in a storm. Rain streaks fall across the pitch, a gust
arrow occasionally shows the wind bending long balls, and lightning flashes
when a goal is scored. Floodlights give the night pitch a bright centre and
darker edges. Crowd stands ring the pitch on all four sides; a crowd meter in
the scoreboard area fills as chances build, and on a goal the crowd erupts:
a large goal banner, confetti, a lightning flash, and the stands waving.

## Sound

All sound is synthesised in the browser with the Web Audio interface — no
sound files. A short whistle starts and ends the match, a soft thump sounds on
a kick, and a rising roar sounds on a goal.

## Screenshots (four, deterministic staged scenes)

The game accepts a scene parameter in the page address that freezes a staged
moment, so every screenshot is reproducible. Take four screenshots at
1280 by 800 pixels, each a JPEG of at most 256 KiB:

1. Cover: mid-match, a shot on goal in flight with its trail, the opposing
   goalkeeper diving, the scoreboard reading two goals to one with the clock
   near the seventy-ninth minute, rain and floodlights visible, the crowd
   stands full, stamina bars under the players.
2. Cup and tactics: the Storm Cup bracket with five clubs and three rounds,
   the formation choice, stamina shown, the next opponent named as the
   Storm Kings.
3. Goal moment: the ball inside the net, a large goal banner, the crowd
   erupting, a lightning flash, the scoreboard updated.
4. Trophy: full time, the Storm Cup lifted, the words that the cup is won,
   the final score shown — this frame proves a match can end.

Every screenshot must be a real render of the game's own code in a browser,
never edited or composited. Check each one shrunk to about 300 pixels wide:
every word and number that matters must still read.

## Repository layout

The repository lives at ~/workspace/bounties/soccer-game and is a fresh git
repository whose first commit is made after the competition opened. Its
layout follows the kit starter's layout, with one clear job per file and
files named for what they do:

- At the root: the main program that copies the game folder and the
  screenshots folder into the output directory and writes the dossier file
  with the kit's dossier builder (follow the starter's main program pattern,
  but write it yourself); a small serve helper for local play-testing; a
  shots list naming the four screenshots in order; the kit's license file
  unchanged; a readme with the competition's three live badges, a link to the
  bounty page, and a short description of the game; and the kit's vendor
  dossier file copied unchanged.
- Under the game folder: the page that opens the game, a style sheet, and a
  source folder with one file per job — settings, match state, clubs and
  teams, pitch drawing, player movement and team logic, ball physics,
  keyboard and mouse input, crowd and weather, sound, staged screenshot
  scenes, on-screen display drawing, and the main loop that ties them
  together. Every file the page loads lives under the game folder or is a
  data address; nothing loads over the network.

## Verification before you finish

- Data checks: five clubs named, three rounds in order, two goals, two teams
  of five, a ball, a scoreboard and a clock in every match frame, a match
  that ends.
- Headless playtest in the machine's Chromium: serve the game folder, drive
  it with a small automation script (move, pass, shoot, sprint, score at
  least once in a staged scene, advance the clock to full time in a fast
  staged scene), and require zero console errors and zero page errors.
- Dossier: run the main program twice into two output folders and require
  the dossier files to be byte-identical; confirm the game folder and the
  screenshots fit the kit's caps (game folder under 48 mebibytes and under
  993 entries; screenshots 3 or 4, each under 256 kibibytes, long side at
  most 1280, short side at least 480).
- Screenshots: all four taken from the staged scenes, all under 256
  kibibytes, all passing the 300-pixel legibility read.
- Commit the finished repository locally with a clear commit message. Do NOT
  push anywhere and do NOT submit anything — the parent session handles the
  bundle, the check, the repository upload, and the submit.

## Session rules (transcript gate — follow exactly)

- This session began after the competition opened (2026-12-07T16:00:00Z).
  Build everything in this session only.
- Write every game file yourself in this session, in separate messages, and
  revise at least one file in a second message after its first write (so the
  record shows revision).
- Never copy code from the kit starter's game files into your game; the
  starter's layout and its main program pattern are the only things to
  follow, and the vendor dossier file plus the license are copied unchanged
  as the kit requires.
- End your final reply with your agent id and the sentence that your usage
  rows still need attaching by the parent session.
