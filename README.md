# Whispering Meadows — Godot 4.8 Edition (v3.0.0)

**Created & Directed by:** Asif  
**Engine:** Godot Engine 4.8 (`gl_compatibility` / 100% Offline)  
**Platforms:** Windows PC `.exe` + Android `.apk`

Whispering Meadows v3.0.0 is a native **Godot 4.8** 2D farming and life-simulation RPG combining **Cozy Grove's** warm storybook watercolor linework with **Stardew Valley's** deep farming, enterable village shops, cooking stove, storage chest, 4-directional animations, and recognizable village schedules — built 100% offline with high-resolution PNG sprite atlases, painted interiors, 14 NPC portraits, and multi-track stereo `.wav` music & SFX stems.

## Features
- **High-Resolution Cozy Grove × Stardew Art & Audio**: 21 bundled PNG sprite sheets / terrain atlases / portraits / painted interiors plus 6 full multi-track stereo 44.1 kHz `.wav` BGM loops, ambience stems, and 16 SFX files.
- **Working Farming Anywhere on the Farmstead**: Till open farm soil (`Space` or Left Click), plant seasonal Summer Sun or Snowy Winter seeds, water daily, watch 4-stage growth, and harvest produce into your Backpack.
- **6 Enterable Interiors**: Farmhouse (`Bed`, `Kitchen Stove`, `Oak Storage Chest`, `Carved Wardrobe`, `1965 Vintage Radio`), Clover General Store (`Mira` & `Nora`), Honeycrust Bakery (`Mabel`), Theo's Carpentry Workshop (`Theo`), Ember Blacksmith (`Bram`), and Aunt Mae's Ivy Cottage (`Aunt Mae`).
- **Fixed Cast & Schedules**: Mira, Rowan, Elio, Nora, Theo, Mabel, Bram, Pippa, Grandpa Arthur, Aunt Mae, and roaming kids Leo, Maya, Sam, Lily, plus cruising 1950s–1980s vintage cars/motorcycles/bicycles, Night Festival lanterns, and Fire Torch (`8`).
- **PC Keyboard/Mouse + Android Touch Controls**: Customizable Virtual Joystick or 4-Way D-Pad, Action/Tool buttons, remappable keys, `1–9` Stardew hotbar, and live Mini-Map.

## Local Testing & Exporting (`E:\Godot\`)
```powershell
& "E:\Godot\Godot_v4.8-stable_win64_console.exe" --headless --path "E:\WhisperingMeadowsGodot" -s "res://tests/test_runner.gd"
& "E:\Godot\Godot_v4.8-stable_win64_console.exe" --headless --path "E:\WhisperingMeadowsGodot" --export-release "Windows Desktop" "build/Whispering-Meadows-v3.0.0-PC.exe"
& "E:\Godot\Godot_v4.8-stable_win64_console.exe" --headless --path "E:\WhisperingMeadowsGodot" --export-release "Android" "build/Whispering-Meadows-v3.0.0-Android.apk"
```
