# LinkedIn Wrap-Up 2026, the video

A 30 second square video (1080 × 1080, 60 fps) that tells a year on LinkedIn, built with Remotion. The profile photo stays in the center and everything moves around it.

Designed by [Moraleja](https://www.linkedin.com/in/alejamorales/). The numbers here belong to Jane Doe, who is fictional; `portrait.svg` is the drawing.

## Run

```sh
npm install
npm run dev
```

## Make yours

1. Export your year from LinkedIn: Analytics, Post impressions, 365 days, Export.
2. Run `python3 scripts/metrics.py your-export.xlsx src/data.json`. It writes the daily numbers and prints the values for `src/person.ts`.
3. Paste those values into `src/person.ts`, then write your name, headline and the titles of your five most viewed posts. LinkedIn does not export the titles. Shorten the city names too ("Bogotá D.C. Metropolitan Area" is "Bogotá").
4. Replace `public/portrait.jpg` with your photo and adjust `focus` in `src/person.ts` until your face is centered.
5. Run `npm run dev` to check it, then `npm run render`.

The layout was designed around one person's numbers, so check these by eye:

- The November 26 scene says "Tres récords en un día". The metrics script warns you when that is not true for your best day.
- The label of the best day sits where late November falls on the ring. Move it in `Ring` (`src/scenes/data.tsx`) if your day is elsewhere.
- Each dot in the reach scene is 100 people and the grid holds 2,838 dots. Change the scale if you reached more than 283,800 people or very few.
- Long names, headlines and numbers with more digits may need a smaller size.

The text in the video is in Spanish.

## Soundtrack

The official soundtrack is `public/soundtrack-linkedin-wrapup.mp3`: 30 seconds of "Digital Motions", from 0:34.7, at 117.75 BPM. The edit is timed to it, and both the preview and the render use it. The song stops on the last hit (beat 56) and rings out.

To rebuild it from a full song, run `./scripts/audio/soundtrack.sh path/to/song.wav` (needs `uv` and `ffmpeg`). The full song is not in the repository. For a different song, `scripts/audio/analyze.py` and `sections.py` measure its tempo and sections; then change `BEAT` and `CUT` in `src/time.tsx` and the start in `cut.py`.

## Render

```sh
npm run render
```

Needs `ffmpeg`. Each frame is rendered six times and averaged, which gives the motion blur.

## Where things are

- `src/time.tsx` holds the tempo and the beat where each scene starts.
- `src/person.ts` and `src/data.json` hold the numbers, name, headline and photo. They are filled in by hand from the LinkedIn export; `scripts/metrics.py` prints most of them.
- `src/scenes` holds the scenes, and `src/Film.tsx` puts them together.

## Motion references

- https://x.com/hajtrade/status/2135068501685702833
- https://x.com/hajtrade/status/2135565861222244448
- https://x.com/relate_studio/status/2136904987687137372
