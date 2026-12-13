# Project Rush

A small, playable 3D endless-runner prototype made with Godot 4.8. It uses generated meshes and materials, so there are no asset downloads or third-party plugins to configure.

Read [GAME_DESIGN.md](GAME_DESIGN.md) for the full concept, rules, visual direction, scope, and playtest questions.

## 1. Install and open Godot

Godot 4.8 is installed on this Mac with Homebrew. To repeat the installation on another Mac with Homebrew, open Terminal and run:

```sh
brew install --cask godot
```

Homebrew places the editor in `/Applications/Godot.app` and links its command-line launcher as `godot`. You can verify it with `godot --version`. Alternatively, download the standard Godot 4.x editor from [godotengine.org/download](https://godotengine.org/download/) and move the app into Applications.

Open the editor, choose **Import**, select this folder's `project.godot`, and import it. The project is configured for Godot 4.8; no separate SDK or package manager is required. In VS Code, keep the Godot editor open alongside this folder and edit the `.gd` scripts as text.

## 2. Run the game

Press **F6** to run the current scene or **F5** to run the project. The main scene creates the temple, runner, obstacles, relics, camera, lighting, and HUD at runtime.

| Action | Keys |
| --- | --- |
| Change lane | A/D or Left/Right |
| Jump | Space or Up |
| Slide | S or Down |
| Restart after a hit | R or Space |
| Quit | Esc |

## 3. Understand the project

- `project.godot` sets the project name, startup scene, and desktop viewport.
- `scenes/main.tscn` is the small entry scene; it attaches the main gameplay script.
- `scripts/main.gd` builds the prototype and owns its movement, spawning, collisions, score, and HUD.
- `GAME_DESIGN.md` is the design brief and the boundary of this first playable slice.

The prototype deliberately builds its meshes in code. For example, the floor is a `BoxMesh`, the runner is assembled from capsule/sphere meshes, and obstacle functions create their own box meshes. That keeps the initial setup reproducible and makes each shape easy to replace later with imported art.

## 4. Make a first change

1. Open `scripts/main.gd` in VS Code.
2. Find `LANE_WIDTH` near the top. It controls the horizontal spacing between the three lane centers.
3. Change `2.8` slightly, save, then switch to Godot and run with F6. Smaller values bring lanes closer; larger values spread them apart.
4. Find `_spawn_obstacle()` to inspect the three hazard types. `_build_player()` assembles the runner; `_build_hud()` creates the on-screen readout.
5. Change one value at a time and replay. This keeps cause and effect clear while tuning the feel.

## 5. Validate from Terminal

From this folder, run the editor's headless project scan:

```sh
godot --headless --editor --path . --quit
```

Then launch the game normally with `godot --path .` or use F5 in the editor. Headless mode checks project and script loading; use the graphical editor to judge camera framing, timing, and visuals.

## 6. Next development steps

Tune obstacle spacing and movement windows using the questions in the design brief. Then add sounds and runner animation, replace the primitive meshes with authored models, and add saved best scores/settings before preparing a desktop export preset.