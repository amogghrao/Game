# Crease · v0.1.1

**ODI chase** starts at 254/6. Score 27 from 18 balls to beat Australia. Singles rotate the strike. Dot balls push up the required rate.

**Test survival** starts at 186/8 on day five. Last 24 balls with at least one wicket standing to draw. Leave deliveries outside off and protect the stumps.

## Install on macOS

Use Git, Node.js 20 or newer with npm, and Python 3.10 or newer. With Homebrew, install any missing tools using `brew install git node python`. You need access to this private repository and an authenticated GitHub account for cloning.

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

Open [http://localhost:8007/](http://localhost:8007/) in a modern browser. Keep Terminal open while playing. Press Ctrl+C there to stop. If the port is already in use, check for another running copy. Opening index.html directly skips the server's module routes.

## Controls

| Key | Action |
| --- | --- |
| Space | Start the next delivery or replay a finished scenario |
| Left / Up / Right | Aim leg side / straight / off side |
| S | Drive |
| W | Loft for six, with a higher risk of being caught |
| D | Defend |
| L | Leave the ball |
| C | Cycle Broadcast, High end and Close views |

For your first ball, press Space and tap S during the run-up with straight aim for a guided single. For a boundary, press S as the marker crosses the bright center of the green band. You can tap again to replace an early selection. Without a shot the batter leaves the ball.

Use the speaker button to mute and the circular arrow to restart. Changing scenarios, restarting or refreshing clears the current innings. Progress lives in the tab.

## Test or switch versions

Run `node --test match.test.mjs` from this directory. To try the original controls, stop the server and run `git switch --detach v0.1.0`. Return with `git switch main`. After switching, run the npm command above and restart the server. Follow the instructions for the selected version.
