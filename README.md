# Whispering Meadows — Cozy Grove Edition (v2.0.0)

**Created & Directed by:** Asif  
**Version:** `2.0.0`  
**Platforms:** 100% Offline PC Desktop (Electron Windows / Linux) · 100% Offline Android APK (Capacitor 7) · Local Browser

Whispering Meadows v2.0.0 is a ground-up **Cozy Grove-inspired** hand-inked watercolor cozy life & farming simulation. Stroll across golden-ochre Summer pastures and crisp Snowy Winter hills, fish beneath pink lotus blossoms, chop woodland trees with perched songbirds, mine mountain quarry veins & crush ores in the Suncrest Stone Grinder Mill, step inside your walkable cottage interior to arrange furniture or change dresses, wave at friends, elders, roaming kids, and 1950s–1980s vintage vehicles along the country lane, and gather under colorful paper lanterns & fire braziers at night — **100% offline**.

---

## What Was Rebuilt in v2.0.0

- **Authentic Cozy Grove Art Direction & True Y-Sorting**:
  - Multi-layer watercolor terrain washes, pen cross-hatching shadows, cotton paper grain, thin animated drifting clouds & ground cloud shadows.
  - **Fixed "Running Under Homes, Barn & Trees"**: Removed container depth blocking; all buildings, 7 tree species, rocks, bushes, torches, NPCs, kids, pets, farm animals, wildlife, and vintage vehicles depth-sort per frame by exact ground foot anchor (`depth = footY`), backed by solid lower-wall footprint colliders and automatic roof/canopy transparency fade when walking behind tall structures.
- **2 Rich Seasons (Summer Sun & Snowy Winter Story Mode)**:
  - Start directly in **Summer Sun** or **Snowy Winter** from Character Creator, plus 10-day seasonal cycles with Sunny, Cloudy, Windy, Rain, Storm (lightning), Snowy, and Blizzard weather.
- **Walkable Enterable Farmhouse Interior & Furniture Designer**:
  - Step straight through your Farmhouse front door to walk around your cottage hearth, sleep in your **Bed**, change outfits/dresses/hats anytime at the **Carved Wardrobe**, play the **1965 Vintage Radio**, and freely place, move, rotate, store, Wallpaper, and Floor your furniture (**Bed, Oak Table, Chairs, Wardrobe, Bookshelf, Sofa, Braided Rug, Lamp, 1965 Radio, Potted Plant**).
- **Rich Nature, Quarry Mining & Stone Grinder Mill**:
  - Berry/flower/hedge bushes, 3 sizes of swaying cuttable grass, small stones/big stones/boulders/Iron & Echo Quartz ore veins, Lotus Blossom Pond with swimming fish & hopping frogs, 3 river bridges over Willowbend River, 7 choppable tree species with flushing birds, plus the **Suncrest Stone Grinder Mill** (`Polished Mortar`, `Refined Iron Bar`, `Cut Lotus Gem`, `Watercolor Pigment`).
- **Night Lantern Event & Fire Torch Tool (Slot 8)**:
  - Watch Sunset turn to Night as colorful festival lanterns ignite automatically and friends, family elders (`Grandpa Arthur`, `Aunt Mae`), and roaming kids (`Leo`, `Maya`, `Sam`, `Lily`) gather at Meadowbrook Square; ignite stone braziers and campfires with your **Fire Torch**.
- **1950s–1980s Retro Vehicles & Wildlife**:
  - 1957 Meadowbrook Coupe, 1968 Harvest Pickup, 1974 Countryside Motorcycle, and 1960s Bicycles cruise the country road with evening headlights, alongside pond frogs, swimming ducks, rabbits, squirrels, foxes, and robins.
- **Stardew-Style Valley Map & Live Mini-Map HUD**:
  - Always-visible Mini-Map widget (`M` or tap) tracking live NPCs, kids, lit lanterns, and moving vintage cars across all 7 landmarks.
- **Customizable PC Key Controls & Touch Layout Controls**:
  - Remappable keyboard bindings (`Settings → PC Key Controls`) and full Android touch customization (`Joystick` vs `4-Way D-Pad`, `Left/Right Handedness`, `Size`, `Opacity`, `Sprint`, `Mini-Map toggle`).

---

## Default Controls

### PC / Desktop (`Settings → PC Key Controls`)
| Key | Action |
|---|---|
| `W A S D` / Arrow Keys | Move (Hold `Shift` to run) |
| `Space` | Use equipped tool / Fire Torch / Cast fishing line |
| `E` | Interact / Enter or Exit Farmhouse / Grind / Talk |
| `F` | Pet & care for Dog/Cat companion |
| `Q` / `R` | Previous / Next tool |
| `1–9` | Select tool directly (`8` = Fire Torch) |
| `Tab` | Backpack & Produce |
| `M` | Stardew-Style Valley Map |
| `J` | Quest Journal |
| `F11` | Toggle Fullscreen |
| `Esc` / `P` | Pause / Back |

### Building Locally
```bash
npm install
npm test
npm run lint
npm run cap:sync
npm run pc:build
```

Outputs in `dist-pc/`:
- `Whispering-Meadows-v2.0.0-PC-Portable.exe`
- `Whispering-Meadows-v2.0.0-PC-x64.zip`

## Credits & Licensing
- **Created & Directed by:** **Asif** — Creative Direction, Art Vision, Game Design & Production
- No blanket open-source `LICENSE` file is included so the creator (**Asif**) retains full choice over distribution.
