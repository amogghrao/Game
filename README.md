# Crease

**27 runs from 18 balls. Or two wickets left and 24 balls to survive.**

Crease is a short, single-player cricket game you can play offline in your browser. In the ODI chase, every dot ball pushes the required rate higher. On day five of the Test, that same dot ball gets you closer to a draw.

## Play your first over

1. Pick **ODI chase** or **Test survival** and press **Space** to face the bowler.
2. Press **S** during the run-up for a guided single. For a boundary, tap **S** as the marker crosses the bright center of the green band.
3. Use **←** for leg side, **↑** for straight, or **→** for off side. Try **W** to loft a shot over the field. Mistime it and you could be caught.
4. In the Test, **D** defends your stumps and **L** lets the ball go. Leave one outside off and watch the countdown fall.

Press **C** to switch between three camera angles. You can also play with the on-screen controls.

## Run locally

With Git, Node.js 20+, npm and Python 3.10+ installed, run these commands in a terminal.

```sh
git clone https://github.com/amogghrao/Game.git
cd Game/Crease
npm ci --ignore-scripts --no-audit --no-fund
python3 serve.py
```

Open **[localhost:8007](http://localhost:8007/)**. Keep the terminal open while playing and press **Ctrl+C** to stop. After the first setup, just run `python3 serve.py` from the Crease folder. Refreshing the page starts a fresh innings.

[Full setup and controls](Crease/README.md) · [Game source](Crease) · [Scoring tests](Crease/match.test.mjs)

## Versions

| Version | What's included |
| --- | --- |
| [v0.1.1](https://github.com/amogghrao/Game/tree/v0.1.1/Crease) | Assisted batting, a wider timing window, improved footwork and bowling actions, and three cameras |
| [v0.1.0](https://github.com/amogghrao/Game/tree/v0.1.0/Crease) | First playable ODI chase and Test survival scenarios |

The default branch tracks the latest version. To try an older version, use the corresponding Git tag.
