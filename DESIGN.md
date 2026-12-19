# Design system (2026 redesign)

The public site was rebuilt from scratch. The admin, API, data model and URLs are unchanged, so everything you edit in the admin still works.

## Look

| Token | Light | Dark | Used for |
| --- | --- | --- | --- |
| Paper | `#F1F1EF` | `#0C0C0C` | Page background |
| Surface | white mix of paper | lifted mix of night | Cards, inputs, header pills |
| Ink | `#000000` | `#F4F4F2` | Text, primary buttons |
| Muted | `#70706E` | `#969693` | Secondary text, the grey second half of headlines |
| Accent | primary green `#0F5B31` | lighter green | Status dots, progress bars, checks |

- **Type:** Funnel Display for headings (weight 560, tight tracking), Funnel Sans for body text, Geist Mono only for code and the footer clock.
- **Headlines** are written in two parts in the admin (*Title* + *Accent*): the second part renders grey.
- **Labels** are small pills in sentence case with a green dot. No all-caps labels.
- **Buttons** are black pills with a round arrow chip that turns on hover.
- **Radius** 22px on cards, softer layered shadows, no borders on cards.

All colours, fonts, weight and radius are still editable in Admin, Theme. A database that still holds the *old* default theme values is upgraded to the new defaults automatically (`upgradeLegacy` in `client/src/theme/ThemeContext.tsx`); anything you customised is kept.

## Signature pieces

- **Tunnel hero** (home): a 3D room whose walls are lined with your project covers and tech stickers. It follows the mouse, and scrolling flies the camera into the room.
- **Portrait hero**: the alternative hero style, your portrait with glass cards orbiting it. Switch with *Hero, Style* in the admin.
- **Showcase**: project panels that expand on hover (desktop) or swipe as cards (mobile).
- **Index list**: a project list where the cover follows the cursor.
- **Statement**: text reveals word by word as you scroll.
- **Tech sphere**: your stack as a 3D sphere you can drag to spin (*Tech stack, Show the 3D sphere*).
- **GitHub skyline**: your contribution year as an isometric 3D city you can drag to rotate.
- **World map** (new section): a tilted dotted map with pins and arcs. Add pins with latitude and longitude in the admin.
- **Case studies**: the project cover starts tilted back and lies flat as you scroll; a "Next project" card closes each page.
- **Posts**: reading-progress bar, sticky table of contents, share and copy-link buttons.
- **Search**: press Ctrl K / ⌘K or `/` anywhere to jump to any page, project, service or post, copy your email or switch theme.
- **Footer**: your name rises in large type as you reach the end, with your local time in Kano.

Every animation respects the visitor's *reduce motion* setting.

## New admin options

- Hero: `Style` (tunnel or portrait)
- Tech stack: `Show the 3D sphere`
- New section: **World map** (Social proof group): pins (label, detail, latitude, longitude, home base) and facts.
