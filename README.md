# NFL 32 Team Trivia

Control page + OBS overlay for the Jomboy Media Football "NFL 32 Team Trivia" video: one fanbase per NFL team, trivia rounds, eliminations. Every graphic sits in the bottom of a 1920x1080 frame.

- `index.html` - control (producer)
- `display.html?room=t32` - OBS Browser Source, 1920x1080, transparent. Add `&bg` to see it on a green test background.
- Transport: the Jomboy Cloudflare relay (same as the other tools) + BroadcastChannel. Use the same room on both.

## Rounds
Run of show: Round of 32 Pinpoint, Round of 16 Stat Draft, Round of 8 Family Feud, Round of 4 Roster Roulette, Finals Triple Threat.

**Answer keys are password-locked.** The questions and answers come from the producers' private All-32 Spreadsheet. They're encrypted in `keys.js` (AES-GCM, key from the show password via PBKDF2). The control page asks for the password once per browser; the OBS display never needs it. Running locally, a `showdata.js` file (not committed) loads them directly. To update after the sheet changes: rebuild `showdata.js`, then re-encrypt it into `keys.js`.

- **Pinpoint** - load the show list, or any jomboytrivia list. Higher rank without going over is safer; the top 16 move on. **Lock round** orders the lineup best to worst for the next round.
- **Stat Draft** - type the player and season; the number stays hidden until **Space**. The best 8 move on.
- **Family Feud** - two sides of 4 (split by lineup or alternate, then move teams across / reorder; top to bottom is answer order). The side in control answers down its line; 3 strikes hands the other side the steal; bank to the winner; **Left/Right side is out** eliminates all 4. Near-miss buttons strike and show the rank. ("Everyone taking turns" is still a mode.)
- **Roster Roulette** - spin a champion; teams name its Super Bowl starters in snake order. Can't name one = out; the last 2 move on.
- **Triple Threat finals** - season + rank wheels over three rounds; pick what it lands on and **Spin to this** (it still spins from random). The finalist closer to the rank wins the round; the scoreboard counts rounds won.
- **Football Recall** (extra) - AP MVP, Super Bowl champions, Super Bowl MVP or No. 1 picks, going backwards.

**RESULTS** (top bar) flashes who advanced and who's out for the current round on the right side of the screen; centered games slide left to make room. In Pinpoint it becomes a live pick board instead: SAFE on the left, ELIMINATED on the right, each row showing the team, the player they picked and his rank, filled in as each rank is revealed (green rank = locked in, white = in for now). It stays up until you press RESULTS again, so it can sit on screen all round. A pick outside the top 100 is eliminated on the spot. The results board has its own x / y / size under Position (or drag and scroll on it in the preview), separate from the lower third.

Keys: Space reveal (Pinpoint) - Esc clear lower third - X strike, 1-8 flip (Feud) - C / W (Recall) - Cmd/Ctrl+Z undo.
Pick the round in **Game** (top bar); only that game's controls show. Switching games clears everything (graphics, pop-ups, last lower third) until you press **SHOW**; Pinpoint and Stat Draft switch the standings ticker on, other games switch it off; after that everything you click goes on screen. Red **CLEAR ALL** (or F9) takes everything off, ticker included. Each game remembers its own spot: Pinpoint defaults to bottom left, every other game to the middle of the screen. Drag the preview to move it, scroll to resize, or type x / y / size %; **Reset spot** puts it back. **Title top-left** puts the game's name in the corner.

## Where the numbers come from
- **Player stats**: the jomboytrivia.com Football Pinpoint dataset (`fpdata.js`, as of 2026-11-17). Player ids are Pro Football Reference ids; every name in the control links to its PFR page.
- **Checked against ESPN** (`patches.js`): all 19,936 player-seasons that have an ESPN id (1983-2026) were compared with ESPN's official season lines on 2026-11-25. 2,369 seasons that differed use ESPN's numbers (e.g. Kurt Warner 1999 4,353 yds, Tony Gonzalez 2000 93 rec). Before ~1983, and for players with no ESPN id, it's the dataset alone; the control marks those "single source".
- **Targets**: not tracked before 1992; missing for 2003-2005 everywhere I could reach; 2006-2008 filled from ESPN. A season with missing targets still counts when the catches alone clear the bar; otherwise it's flagged to check on PFR.
- **Not in any feed here**: games started, Approximate Value, YAC. Type those counts from PFR. The Best Board values for those slots (Kelce 10, Witten 15, Rice 18) are from the show's own board.
- **Pinpoint ranks** stay exactly as jomboytrivia.com builds them; where ESPN's total differs, the corrected total is what shows on air.
- **Recall lists** (`recall.js`): Wikipedia tables pulled 2026-11-25 (each cites PFR / NFL Record & Fact Book), cross-checked SB champion vs. SB MVP team (all match except Super Bowl V, Chuck Howley on the losing Cowboys - correct).

Logos: `logos/<TEAM>.png` from the JMF TRIVIA ALL 32 TEAM folder; `logos/JMF.png` is the JMF badge.
