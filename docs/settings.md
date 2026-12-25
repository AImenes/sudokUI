# Settings

Settings has seven sections. The language menu is in the header. Above
730 CSS pixels the index sits beside the current section, starting with
Appearance. On narrower screens the index opens first. Opening a section
focuses it, and Back returns focus to the section's name in the index.
Done closes Settings from either place. Each choice takes effect immediately.

| Section | What it controls |
| --- | --- |
| Appearance | Presets, theme, button style, board and app typefaces, logo, seasonal door theme, Nutella, celebrations |
| Playing | Timer, whose puzzle rating is shown, the personal rating, rating gauge, hidden difficulty, scrolling over the board, tracking two sets of cells and their colours |
| Highlights | Row, column and box, matching digits, pencil mark frames, cells with two candidates, digit tints and conflicts |
| Pencil marks | Corner mark layout, where candidates go, whether to keep them when Auto is turned off |
| Engine and Hints | Technique order, uniqueness and confirmation before a first assist |
| Practice | Whether to jump to the target technique |
| Data and Privacy | Daily time submission, anonymous play counts, excluding a device, erasing local history, advanced developer tools |

## Erase play history

**Data and Privacy → Erase play history** asks for confirmation and focuses
Cancel. Its question mark explains the scope. Confirming clears this
browser’s current and saved games, technique and level records, streaks,
S puzzle draws and personal bests, the player's own rating, Daily and
Advent history and unsent results, including queued play counts. Settings, privacy choices and
offline files remain. Clearing history does not retract requests already
sent, remove server counts or change another browser’s data.

Only the tab holding the play can erase. It signals other open tabs using
a temporary storage key, stops writes and reloads at the language home
page. A direct puzzle link in the address bar would otherwise open that
same board again. See `src/state/eraseHistory.ts` and
`tests/e2e/eraseHistory.spec.ts`.

## Presets

Each preset sets the same five fields the player can change separately.
The current label is calculated from those fields. Changing one gives
**Custom** unless all five match a different preset. Restoring the
combination restores its name. The palette button on larger screens cycles
through the same choices in the same order. Its tooltip names the next
preset. The individual theme picker still changes colours alone.

Custom is saved on this device when the player makes a combination
that differs from the built-ins. Choosing a preset leaves the saved mix
available in Settings and at the end of the cycle. An earlier player's
existing mix is picked up on upgrade. Match device remembers the choice
to follow the device even when its current colours change. A custom
Christmas look is kept separately so seasonal choices cannot carry into
January or displace the player's year-round settings.

| Preset | Theme | Buttons | Board | App | Logo |
| --- | --- | --- | --- | --- | --- |
| Charcoal | Charcoal | Smoothened | DM Sans | DM Sans | Match theme |
| Original | Dark | Regular | Classic | Classic | Match theme |
| Paper | Daylight | Smoothened | Bitter | DM Sans | Match theme |
| Petal | Rosé | Smoothened | Rounded | DM Sans | Match theme |
| Terminal | Forest | Smoothened | Mono | Classic | Terminal |
| Christmas Eve | Christmas | Smoothened | Hand | DM Sans | Winter |
| Winter Night | Winter night | Smoothened | DM Sans | DM Sans | Match theme |

Fresh installations start with Charcoal. An older save keeps its
preferences and gets the 1.x defaults for missing appearance fields.
Christmas Eve and Winter Night are offered from 1 November through
31 December each year. Switching between them preserves the same return
point. January restores the earlier look, keeping individual changes made
in the meantime. Both themes are also available separately. With Match
theme, Christmas uses a green star icon. Explicit logo choices take priority.
A player without a theme preference still gets Christmas in December.
Advent doors respect either winter theme. The door switch lets players
use any other theme too. These changes leave play preferences, personal
touches and saved games alone. The optional rating gauge follows the score where there
is space and disappears along with a hidden rating.

**Playing → Puzzle rating** picks whose number is shown: HoDoKu’s, the default, or
the sudokUI rating, a preview (`ratingShown`). The two marks are the choice,
sudokUI’s to the left, and the question mark beside the name says what the
choice changes and what stays (`RatingChoice.tsx`). It changes the number in the
header, the tab’s title, the win screen and Import. Levels, records, links,
pictures, the S puzzles and dailies stay HoDoKu’s. With HoDoKu
chosen, nothing of ours is shown or worked out. With sudokUI chosen, a tap on the
number shows the SE rating and HoDoKu’s too, small under ours. The gauge belongs to
HoDoKu’s score, so its switch rests meanwhile. The
whole design is in [sudokui-rating-app.md](sudokui-rating-app.md).

**Playing → Personal rating** keeps a rating of the player's own
(`personalRating`). It is on by default, and it needs the sudokUI rating:
with HoDoKu's chosen it is greyed out and nothing is kept (`keepsRating`).
Turning it off hides the rating and adds nothing more to it. *Start over*
under the rating deletes it, and so does Erase play history.

The board and interface use separate `font` and `appFont` preferences.
[Local fonts](../src/ui/fonts/) work offline. Hand uses the device’s original
cursive fonts for both digits and pencil marks. Kalam is a second,
independent handwriting choice, with DM Sans for small marks. Thin uses
DM Sans at 280 for clues and 220 for entries. Its pencil marks keep their
normal weight. Rounded includes Nunito as a fallback.
The wordmark keeps its own lettering. Logo changes affect the page and
the tab. The installed launcher keeps its Charcoal artwork.

## Celebrations

In Appearance, **Celebrate a solved puzzle** switches fireworks, confetti,
motion, vibration and replay on or off together. The device’s reduced motion
preference also switches them off. When enabled, the level on the result
determines the pattern, including for hidden difficulties once revealed.

| Level | Fireworks |
| --- | --- |
| Easy | A single gold burst |
| Medium | A pair in succession |
| Hard | A fan of three |
| Unfair | Two waves of trailing sparks |
| Extreme | Seven bursts with a three-part finale |

Smoothened uses smaller sparks and a quieter palette. The finish card and
all its controls work throughout the animation.

## Developer tools

At the bottom of **Data and Privacy**, open **Advanced** and turn on
**Developer mode**. A code button in the game header shows the original
given count and any local timing for this puzzle. **Show path cost**
is a separate switch inside Developer mode. Both switches start off.
Turning off Developer mode hides the tools and stops the calculation.
Hidden difficulty, Surprise games and manual entry also hide the button.

Path cost adds up sudokUI's own points for each step of the full sudokUI
solve of the original givens, independent of pencil marks, player entries
and hint preferences. It is not sudokUI's rating, which is another number
with its own scale, so the two never share a name. The puzzle details show
it beside HoDoKu's rating and do not subtract one from the other. A dash
means the worker could not return a complete logical solve. HoDoKu's rating
is the app's default, and records, shares and exports use it. No diagnostic
data is sent.

Generation time covers the worker making and rating this one candidate.
It excludes rejected attempts, waiting in the pool and drawing the board.
A transformed seed has its own label. The local pool and saved game retain
this timing when available. An import, a published puzzle or an older
entry without a measurement shows **Not measured**. **Path cost time**
measures the full solve on its own, in its own worker.

## Project links

**Install app** is the first item in Settings and also appears in
**Help → Offline and install**.
It starts closed. Open it for both the iPhone and iPad instructions in Safari
and the Android instructions in Chrome. Android devices see Chrome first.
On a computer it also explains installation from Chrome or Edge.
Installed apps hide this guide.

**Guides and tools** opens the public technique index in the current
language. The sun or moon in the page header changes the reading theme.
Choosing Match device removes the saved preference. Other links include
Why sudokUI, Send feedback, Privacy, GitHub Issues and Star on GitHub.
The star opens the repository. The Android tester invitation follows its existing
eligibility and expiry rules. Find it near the end of Settings.

The version and short commit hash appear together in Settings and at the
left below the playing controls. The version opens the list of GitHub tags,
which works even before a tag is published. The hash opens the exact commit.
An offline install keeps the revision it was built from. A build without
Git or CI metadata shows only the version. The dedication stays at the
right. The Learn button and its keyboard shortcut still open the guides.

## Implementation and tests

- [SettingsFrame](../src/ui/SettingsFrame.tsx) handles section navigation.
  [SettingsInfo](../src/ui/SettingsInfo.tsx) owns the actual controls.
- [Appearance](../src/ui/Appearance.tsx) defines the combinations.
  [The settings store](../src/state/settings.ts) supplies the defaults,
  migration and seasonal restoration.
- [Group tests](../tests/settingsGroups.test.ts) cover the controls and
  their accessible names. [Layout checks](../tests/e2e/settingsGroups.spec.ts)
  exercise all five languages at different sizes. [Appearance tests](../tests/e2e/appearance.spec.ts)
  cover the header drawings, fonts, presets and controls.
- [Season tests](../tests/e2e/season.spec.ts) exercise the calendar
  boundaries, readability and decoration clearances. [Board contrast tests](../tests/boardContrast.test.ts)
  measure the board colours directly from CSS.
