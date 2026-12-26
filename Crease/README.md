# Crease · v0.3.0

**ODI chase** starts at 254/6. Score 27 from 18 balls to win.

**Test chase** starts on 186 with 1–4 wickets and 2–6 overs left. Reach the target to win, stay in until stumps to draw, or tie if you are all out with scores level. Restart for another challenge.

## Install on macOS

Use Git, Node.js 20 or newer with npm, and Python 3.10 or newer. With Homebrew, install any missing tools using `brew install git node python`. The repository is public, so you can clone it without signing in.

In Terminal, run these commands once. If you already have the source, open the Crease directory and run only the npm command.

```sh
git clone https://github.com/amogghrao/Game.git
cd Game/Crease
npm ci --ignore-scripts --no-audit --no-fund
```

The initial dependency download needs internet access. Three.js 0.180.0 is the only npm dependency. The game runs offline after setup.

## Play

From the Crease directory, start the local server.

```sh
python3 serve.py
```

Open [http://localhost:8007/](http://localhost:8007/) in a WebGL 2 browser. Keep Terminal open while playing. Press Ctrl+C there to stop. If the port is already in use, check for another running copy. Opening index.html directly skips the server's module routes.

## Controls

| Key | Action |
| --- | --- |
| Space | Face a delivery or start again after a result |
| Q / ← / ↑ / → / E | Aim from wide leg through straight to wide off |
| S / W | Drive or loft |
| D / L | Defend or leave. No input also leaves the ball |
| R | Call one run. Press again to queue the next |
| X | Hold or cancel a queued run. A run in progress is committed |
| C | Cycle Broadcast, High end and Close |

## Reading a delivery

Check the dashed line against the gold fielders before each ball. Watch the landing marker and ball trail. Aim for the bright middle of the green timing zone. On a worn pitch, watch for late turn or low bounce. Chasing a wide ball can bring the slips into play.

The bright band narrows against pace. A ring gap can still have a fielder on the boundary. If you see “Across line”, try aiming toward the side where the ball is heading. A very full ball is harder to lift than one pitching about four metres from the bat. Look under Next ball for timing and edge feedback.

After contact, watch the white ball on the map and the return countdown. Blue markers show the batters. The orange line tracks the throw. Leave enough time to cross before calling another run. Completed runs count even if the next attempt ends in a run-out.

## Prototype scope

Batting challenges with computer bowling and automatic fielding. Running animation and catch reach are approximate. Refreshing clears the match.

Run `node --test *.test.mjs` in this directory to check scoring, fielding, running and player movement.

Run `node contact-report.mjs` to compare the same deliveries across shots, or `node balance-report.mjs 1000 150` for simulated innings with 150 ms timing spread. These are model checks with ideal run decisions.
