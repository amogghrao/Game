# Crease

**27 off 18 to win. Or one wicket left on a worn pitch, with a draw still in reach.**

Crease is a single-player cricket game that runs locally in your browser. Chase 281 in the ODI or take on a different Day 5 target each time you start a Test. Pitch wear changes how much the ball turns and bounces. A second slip can turn a risky single into a wicket.

## Play your first over

1. Pick **ODI chase** or **Test chase**. Read the field before pressing **Space**. Gold dots are fielders. The dashed line shows your aim.
2. Use **← ↑ →** to aim leg side, straight or off side. **Q** and **E** go wider. Watch the bounce and tap **S** for a drive near the bright center of the green band.
3. Follow the white ball. Press **R** to run, then decide whether to risk a second before the orange return reaches the keeper. **X** cancels a queued run. Boundaries score automatically.
4. Try **W** to loft, **D** to defend or **L** to leave. On Day 5, keeping the last pair together until stumps can save the match.

Press **C** for three camera angles. This prototype focuses on batting against computer-controlled bowlers.

## Run locally

With a WebGL 2 browser, Git, Node.js 20+, npm and Python 3.10+ installed, run these commands in a terminal.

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
| [v0.3.0](https://github.com/amogghrao/Game/tree/v0.3.0/Crease) | Bat contact, ball flight, fielding reach, edge feedback and pace-dependent timing |
| [v0.2.0](https://github.com/amogghrao/Game/tree/v0.2.0/Crease) | Random Test chases, spin and pitch wear, 3D players, field map, slip catches and manual running |
| [v0.1.1](https://github.com/amogghrao/Game/tree/v0.1.1/Crease) | Assisted batting, a wider timing window, improved footwork and bowling actions, and three cameras |
| [v0.1.0](https://github.com/amogghrao/Game/tree/v0.1.0/Crease) | First playable ODI chase and Test survival scenarios |

The default branch tracks the latest version. To try an older version, use the corresponding Git tag.
