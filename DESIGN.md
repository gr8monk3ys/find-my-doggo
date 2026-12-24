# Design

Neon posters stapled to a painted plywood hoarding. A lost-dog poster on a
pole is the oldest version of this product, so the site is made of the same
things: fluorescent board, black marker, staples, tear-off tabs.

## The one idea

The wall changes when a dog gets home. Its poster comes down, once, in front of
the person who pressed the button. What stays is bare paint, scraps under the
staples, and "Waffle is home" lettered where the poster hung.

Everything else is quiet so that this lands.

## Colour

Tokens are in `website/src/app/globals.css`. Colour says what a thing is.

| Token | Value | Means |
| --- | --- | --- |
| `lost` | `#fff01f` | Someone is looking for this dog |
| `found` | `#ff8acb` | Someone has this dog |
| `wall` | `#1f3f86` | The wall. Behind everything, never on a poster |
| `stencil` | `#9db4ea` | Paint on the wall. Decoration only, never information |
| `ink` / `paper` | black / white | Marker on board, white marker on the wall, plain sheets |

Lost and found also differ in words on every poster, so colour is never the only sign.

## Type

- **Anybody**, black weight, for poster lettering. Its width axis stretches or
  squeezes each line until it fills the board, the way a person letters a poster.
  `src/lib/lettering.ts` works out size and width from measured letters.
- **Atkinson Hyperlegible Next** for everything you read. It was drawn for low vision.

## Pieces

- `Pinned` + `.board`: a sheet on the wall. Tilted by its id, so it hangs the same way every time.
  One corner is turned down. That dog-ear is also the logo.
- `.page`: a plain white sheet. Forms and long reading go here, straight and still.
- `.no-photo`: a dog with no photo gets its description lettered in a black square, so no poster is ever blank.
- `PosterGrid` with `lead`: the nearest or newest dog hangs twice the size of the rest.
- `.actions`: on a phone, "I saw this dog" and "I have this dog" stay under the thumb.
- `HomeWall`: the bare patch where a poster was.
- `TearOffTabs`: shares the dog. There is a plain Share button too.

## Rules

- The person using this may be panicking on a phone in the street. Posting and
  searching are plain, instant, and first. No effect sits in their way or makes them wait.
- Motion answers something the person did, or happens once. With reduced motion on, it does not happen.
- Controls are at least 44px tall. Text meets 4.5:1. `tests/unit/look.test.ts` and the browser tests hold both.
- One thing per screen is loud: the poster.

## Not this

- Cards with rounded corners and soft grey shadows, gradients, icons in circles.
- Small labels over headings, counters of dogs reunited, testimonials.
- Paw prints, bones, cartoon dogs.
- Cream paper with serif headings. That is another site.
