# Opening windows

The model has seven independent lowering panes. Input is a finite fraction from 0 (closed) to 1 (fully lowered). Read `windows.panes` from `model-contract.json`, or the GLB's `asset.extras.digitalTwin.windows` when loading a standalone GLB. Fields are additive to runtime contract 2.0.

| Key | Slider node | Required parent |
| --- | --- | --- |
| FL | Slide_Window_FL | Hinge_Door_FL |
| FR | Slide_Window_FR | Hinge_Door_FR |
| RL | Slide_Window_RL | Hinge_Door_RL |
| RR | Slide_Window_RR | Hinge_Door_RR |
| Quarter_L | Slide_Window_Quarter_L | VehicleYaw |
| Quarter_R | Slide_Window_Quarter_R | VehicleYaw |
| Tailgate | Slide_Window_Tailgate | Hinge_Tailgate |

Cache each slider's imported local translation. Every update sets `position = rest + translation_open * fraction` **and sets the pane’s `Window_Stow` morph target weight to the same fraction**. The standard glTF morph retracts the exposed pane to its lower seal. Only visible glazing is represented; the concealed portion has no rendered area. This avoids intersections with the body and cabin lining at intermediate positions. Translation alone leaves glass visible in the cabin. Both controls are mandatory. The displacement vector is already in glTF metres and the slider parent's local axes (+Y up, -Z forward before articulation). Never apply it in world space or add it to last frame's position. Clamp invalid input, optionally smooth it over about 0.18 seconds, and keep independent targets for all seven panes. Do not scale the pane, remove the frame, reparent it to the camera or change its material to simulate opening.

The four `Glass_Window_*` panes follow their doors. `Frame_Door_*` stays with the matching hinge and does not lower. `Glass_Quarter_L/R` is under its own slider on the body, independent of rear-door motion. `Glass_Tailgate` is under the hatch slider, so it lowers along the hatch's local guide when the hatch opens. `Glass_Windscreen` is fixed. A single glass surface is used per pane: inner door and hatch linings do not contain a second copy. The structured pane surface reaches zero area when fully retracted; no extra hidden glass is left inside the cabin. Retain these morph targets and double-sided glass settings.

The model uses KHR_materials_unlit for an even, reflection-free opaque blue-grey glass finish for a readable low-glare dashboard view. Preserve this standard glTF extension; re-lighting the panes can reintroduce dark normal-shading streaks near their edges. Travel and framing are visual approximations, not engineering CAD or OEM actuator calibration. The cabin is simplified.

## California Mode

For the preview shortcut, set all seven window targets and the sunroof target to 1; leave the doors and hatch closed. Closing the windows only does not close the roof; reset or Close all in the doors/roof section closes it. In an application, show actual reported window and roof positions independently. A requested California Mode state does not prove every pane has reached its target. This project only visualises state and issues no actuator commands.

Fisker's [official product guide](https://assets.ctfassets.net/cghen8gr8e1n/4wHL3jEwTEKAeEK4UVT0DH/a999d772e9a8843728be16512b192cbe/Fisker_Ocean_Product_Guide_Feb_2024_V11.1_en-UK.pdf) describes California Mode opening the four door windows, two Doggie Windows, liftgate window and sliding roof. Independent preview controls are for inspecting each model component, not a claim about the production switch layout.

## Renderer integration

- **Android/Filament:** cache slider entities and rest transforms, use TransformManager to apply local rest-relative translations on the renderer thread, and use VehicleWindowController with a WindowSceneSink adapter. Preserve the parent hierarchy.
- **Web/Three.js/Babylon:** resolve nodes by name, cache local positions, apply the vectors and matching morph weights from the contract; the supplied viewer is a working reference. Dispose replaced models and keep metadata when supporting a local file picker.
- **Unity/Unreal:** preserve articulated nodes on import and convert axes/units once. Apply the converted local displacement to each original rest position; do not bake the seven sliders into static body meshes.
- **Apple/RealityKit/SceneKit, Flutter/React Native, Qt:** map the same seven normalised fractions through the renderer's local transform API. Use the existing platform guide for asset loading and lifecycle. The geometry uses ordinary glTF morph targets; enable their import and retain `Window_Stow`. It requires no browser or proprietary shader.

Exercise closed, half and fully lowered states, independent left/right panes, doors opened with windows lowered, hatch opened with its pane lowered, California Mode and reset. Check full and lightweight assets. No target-board benchmark is claimed.
