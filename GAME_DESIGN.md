# Project Rush: Temple of the Last Dawn

## High concept

Project Rush is a brisk, third-person 3D endless runner for PC. You are a relic courier escaping a temple as its old mechanisms wake. Read the path, switch lanes, vault broken stone, duck beneath closing lintels, and carry as many sun relics as you can before the temple catches you.

## Design pillars

- **Readable at speed:** Three clear lanes and obstacle silhouettes communicate the correct response before impact.
- **One-more-run controls:** Left/right lane changes, jump, and slide are the complete keyboard vocabulary.
- **A place with a pulse:** Carved stone, oxidized jade, warm brass, dust, and repeating temple architecture make the route feel like one coherent ruin.
- **A fair chase:** The run accelerates gradually; failures teach a movement pattern rather than hiding a surprise rule.

## Target and session

- Platform: desktop PC; keyboard and mouse for menus, keyboard for the run.
- Camera: third-person chase camera, looking over the runner toward the track.
- Session: 1-4 minutes, endless until a collision; restart is immediate.
- Audience: players who enjoy approachable arcade runners and short score-chasing sessions.

## Core loop

1. Read the next obstacle and any sun relics on the track.
2. Move to one of three lanes, jump, or slide.
3. Collect relics and build distance as the temple speeds up.
4. On a hit, see the distance and score, then restart and try a cleaner route.

## Controls

| Action | Keys |
| --- | --- |
| Move one lane left/right | A/D or Left/Right |
| Jump | Space or Up |
| Slide | S or Down |
| Restart after a collision | R or Space |
| Quit | Esc |

## Runner rules

- The runner stays near the camera while the route advances toward them.
- Lane changes are discrete targets with a short, smooth lateral glide. Inputs at the outer lanes do not wrap around.
- Jump clears low rubble. Slide passes beneath a hanging lintel. A sealed stone gate must be avoided by changing lanes.
- Sun relics sit in lanes and add to the score when passed through.
- Distance increases continuously. Pace rises over time to keep the run demanding without changing the controls.
- A collision ends the run; there are no lives or hidden damage states in the first version.

## Prototype scope

The first playable build includes the runner, three-lane movement, jump and slide, three obstacle silhouettes, relic collection, a rising pace, distance/score/relic HUD, temple pillars, atmospheric lighting, collision, and instant restart. Geometry is generated from Godot primitives so the project opens without imported assets.

Not in this slice: online leaderboards, progression/meta upgrades, multiple temples, missions, controller remapping, audio, save data, and final character/temple art. Those should follow only after the movement and obstacle timing feel good.

## Visual and audio direction

- **Palette:** deep jade shadows, pale limestone, aged brass relics, and small terracotta accents.
- **Shape language:** broad, blocky architecture; thin gold inlays; round relic silhouettes that stand apart from hazards.
- **Lighting:** warm directional sunlight against cool green ambient fill, with restrained distance haze.
- **Motion:** steady approach speed, readable lane easing, a compact jump arc, and a low slide profile.
- **Audio (next pass):** dry footstep loop, short stone impacts, airy jump/slide cues, a bright relic chime, and a restrained percussive chase bed that gains layers with speed.

## First playtest questions

1. Can a new player identify jump, slide, and lane-blocking hazards at a glance?
2. Is there enough time to react to the next obstacle at the initial pace?
3. Does lane switching feel deliberate rather than sticky or instantaneous?
4. Are relics rewarding without pulling attention away from survival?
5. Does the pace curve create tension before it becomes unfair?

## Development milestones

1. **Playable loop:** movement, obstacles, relics, collision, score, restart.
2. **Feel pass:** tune lane glide, jump/slide windows, obstacle spacing, camera framing, and speed curve.
3. **Presentation pass:** replace primitive meshes with authored art, add animation, audio, dust, and impact feedback.
4. **PC release pass:** settings, controller support, persistent best score, accessibility options, and desktop exports.