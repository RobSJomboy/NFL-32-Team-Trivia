# NFL 32 Team Trivia

Control page + OBS overlay for the Jomboy Media Football "NFL 32 Team Trivia" video: one fanbase per NFL team, trivia rounds, eliminations. Every graphic sits in the bottom of a 1920x1080 frame.

- `index.html` - control (producer)
- `display.html?room=t32` - OBS Browser Source, 1920x1080, transparent. Add `&bg` to see it on a green test background.
- Transport: the Jomboy Cloudflare relay (same as the other tools) + BroadcastChannel. Use the same room on both.

## Rounds
1. **Pinpoint** - load the day's list from jomboytrivia.com, or build one with the same options the site has (stat, date-range presets or one season, All NFL / AFC / NFC / one team, position, top 10/25/50/100). Click a team, type the name they say. Rank is hidden until **Space**. Higher rank on the list is safer; past the list = over. Top 16 (editable) stay. Teams that can't be caught show SAFE, teams 16+ places down are ELIMINATED and pop automatically. Ticker: Safe / Eliminated / Everyone, each showing the team, who they picked and the rank; new picks fade in. "Lock round" marks the eliminated teams out for the rest of the show.
2. **Stat Draft** - one question: most passing TDs in a single season. Type the QB (add the year if they say it, e.g. `Manning 2013`) or pick the year from his seasons; the TD total stays hidden until **Space**. The lowest 8 are eliminated (editable); ties at the cut both stay. Locking Pinpoint orders the lineup best answer to worst, so the best Pinpoint team goes first here. A player-season can only be taken once.
3. **Triple Threat** - three wheels (stat / season / rank). Name a player; score = spots away from the target rank; not on the list = penalty (default 30). Lowest wins.
4. **Family Feud** (round of 8) - **Load: 8 defensive players...** sets up this year's board: ranks from NFL.com's Top 100 of 2026 (Garrett 1, Parsons 8, Surtain 10, Anderson 12, Burns 14, Hunter 23, Crosby 24, Stingley 25; no other defender is in the top 25). The 8 teams left take turns in lineup order: click the answer they give (credited to them) or Wrong for a strike; optional out-after-N-strikes. Otherwise: questions come from the team's Google Sheet (live, with a saved copy if it can't be reached); pick one and Load. Game-style board: two columns (1-4 left, 5-8 right), bank in the middle, a team score on each side. Type the survey (`answer | points`), click answers (or 1-8) to flip, X for strikes, then **Bank to left / right**.
5. **Roster Roulette** - wheels land on a team + season; the roster on file (QB/RB/WR/TE) checks the answer. Mark correct/wrong by hand for anyone else.
6. **Football Recall** - AP MVP, Super Bowl champions, Super Bowl MVP or No. 1 picks, going backwards. **C** = correct, **W** = wrong (wrong = out).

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
