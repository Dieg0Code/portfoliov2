# The Archive Aesthetic

How this portfolio looks and why. When the page and this file disagree, one of
them is wrong: fix it, do not add a third way.

## 1. The idea

A technical archive that works. The page reads like a drawer of printed plates:
bone paper, black ink, registration marks, monospaced labels. What sets it apart
from a poster is that the plates do something. A drawer slides, a card turns, a
game answers, a phone becomes a microphone.

- **Sober, not empty.** Complexity is welcome when it is real: a diagram of the
  actual system, a real photo, a live connection. Never decoration that imitates it.
- **Personal, not generic.** Each project shows something only it could show.
- **Plain words.** No slogans. Say what the thing is.

## 2. Colour

Two materials and two inks. Tokens live in `src/app/mechanical-drawer.css`;
never write a hex value in a rule.

| Token | Value | Job |
|---|---|---|
| `--plate-paper` | `#fcf9f1` | Main surface, cards |
| `--plate-paper-deep` | `#eee8db` | Second sheet, hover of a paper card |
| `--plate-ink` | `#0f0f10` | Text, frames, dark surfaces |
| `--plate-oxide` | `#b8471e` | **What you can press**, and where you are |
| `--plate-machine` | `#7862d8` | **The machine**: offsets, progress, system marks |
| `--plate-grey` | `#8a8273` | Lines and inactive marks |

**Oxide means action.** Every main button is oxide, along with the drawer handle,
the active section and numbering. It is never a page background and never fills a
block that does nothing.

**Violet never asks for a click.** It accompanies: the hard offset under a button,
the category line, progress, the rival's pieces.

**Small text** uses the `-text` variants (`--plate-oxide-text`,
`--plate-machine-text`, `--plate-grey-text`), which reach 4.5:1 on paper. On ink
they are remapped to the `-bright` variants. The bright pair can also be a
coloured ground, always with ink on top.

**One exception:** the `--plate-signal-*` greens, ambers and reds belong to
GeoGreen, because its hardware has a real traffic light.

Pages outside the home (`/library`, `/blog`) use the tokens in `globals.css`.
`--accent` there is the same oxide.

## 3. Type

- **Inter**, very heavy and tight, for titles. Regular for paragraphs.
- **Space Mono**, capitals, for labels, buttons, data and navigation.
- **Condensed** for section titles.
- Nothing the visitor needs to read goes below 10px. Text inside a diagram may.
- Form inputs are at least 16px on phones, or iOS zooms in.

## 4. Shape and depth

- **Square corners** on every surface, button and field. Circles only when the
  thing is round: pieces, nodes, registration marks, status lights.
- **No blurred shadows** on panels or buttons. Depth is a hard offset: violet
  under something you can press, translucent ink under a panel.
- **1px ink lines** frame plates and divide the drawer. Inside a plate, prefer
  space or a change of paper over another line.
- The home **never scrolls**. Everything fits at 1366×641 and on a 360×640 phone.

## 5. Components

### Button

Oxide label in mono capitals, 1px ink edge, hard violet offset. Hover lifts it
1px and grows the offset; pressing sinks it. A project button adds a paper cell
on the right, and only that cell is personal:

| Project | Button | Cell |
|---|---|---|
| Ataxx Zero | JUGAR | Entry icon |
| Aula Subtitulada | SUBTITÚLAME | A voice |
| GeoGreen | VER FOTOS | The traffic light, filling up |
| nem | RECUÉRDAME | A waiting prompt |

Secondary actions are paper with an ink edge, or underlined text.

### Flip card

The front is the same for all: paper, status, stack, button. The back belongs to
the project and must do something real.

- Escape and a visible × turn it back; focus travels with the turn.
- The hidden side is `inert`.
- Nothing loads or connects until the card is turned.
- Say where data goes when there is any ("only in your browser").

### Fields

Transparent, ink line at the bottom only. On focus the line turns oxide and
doubles. The label sits above, in mono.

### The header: Salto de Riñinahue

Diego comes from Riñinahue, so the page opens on its waterfall: one scene, one
light, from the forest on the left to the river leaving on the right.

- `scripts/horizon/falls.py` draws it after Diego's own footage and photos taken
  from the water. Change the script, never the SVG.
- The geography is real: the river's low, wide fall on the left, the mossy
  buttress, the free fall in front of the cave, the basalt wall, the stone beach.
- Ridges catch the light, the feet of the slopes are dark.
- Depth comes from line weight: heavy boulders in front, hairline mountains at the
  back. They stay below the name.
- Shade is made of strokes, never greys. Leaves have no closed outline.
- The name is the title. It stands in the open sky and nothing crosses it.
- Ink and paper, and violet as the only colour: the far cordillera, its
  reflection and the light on the water. No oxide here: it belongs to buttons.
- Only the water moves, and it moves as strokes: nothing in it is a perfect curve.

### Codes to scan

Always dark modules on a lighter ground, never inverted: some phone cameras
cannot read those. Test by decoding a screenshot, not by eye.

### Photos

Real ones, cropped to the subject. Keep the audience and students out of frame
unless they agreed to appear.

### The arena

Bare paper, no boxes. The board is the project card's, larger. Oxide is the player,
violet the machine. The turn is one signal: a piece and a word beside whoever has it.
Each rival has its own figure, drawn from its story: squares for the hand-written
rules, curves for what was learned. It moves in its own way while it thinks. If something needs a sentence, draw it instead.

## 6. Motion

Motion explains a change: a drawer opens, a card turns, a voice arrives. Loops
are small and stay inside a mark. Everything respects `prefers-reduced-motion`.

## 7. Before calling it done

- Seen at 1366×641, 1440×900, 390×844 and 360×640, in Spanish and English.
- No scroll on the home, no text covered by a button.
- Usable with the keyboard, with visible focus.
- No new colour, corner or shadow outside this file.
