<p align="center">
  <a href="https://recap.moraleja.co"><img src="docs/banner.jpg" alt="posted2026: your year on LinkedIn, made into a video. Six scenes from the film: records, impressions per day, 2026, cities, people reached and most seen posts." width="100%"></a>
</p>

<p align="center">
  <strong>Your year on LinkedIn or X: 30 seconds with your numbers, your face and music.</strong><br>
  Free, no account. In English, Spanish and Portuguese.
</p>

<p align="center">
  <a href="https://github.com/moralejadesign/posted2026/stargazers"><img alt="GitHub stars" src="https://img.shields.io/github/stars/moralejadesign/posted2026?style=for-the-badge&logo=github&logoColor=ECE9E1&label=stars&labelColor=0A0A0B&color=3454FF"></a>
  <a href="LICENSE"><img alt="MIT license" src="https://img.shields.io/badge/license-MIT-3454FF?style=for-the-badge&labelColor=0A0A0B"></a>
  <a href="https://www.linkedin.com/in/alejamorales/"><img alt="Created by Moraleja" src="https://img.shields.io/badge/created_by-Moraleja-3454FF?style=for-the-badge&labelColor=0A0A0B"></a>
</p>

<h3 align="center">
  <a href="https://recap.moraleja.co">Make yours</a>
  &nbsp;·&nbsp;
  <a href="#how-it-works">How it works</a>
  &nbsp;·&nbsp;
  <a href="#run-it">Run it</a>
  &nbsp;·&nbsp;
  <a href="video">The original film</a>
</h3>

<p align="center">
  <img src="docs/film.webp" alt="The whole film, playing without sound" width="480"><br>
  <sub>The whole LinkedIn film, without the music. The posts and numbers are made up.</sub>
</p>

## Three steps

Pick LinkedIn or X on the first screen. Each network has its own film and its own song.

### LinkedIn

| 1. Pick 365 days | 2. Press Export | 3. Bring the file |
| :-- | :-- | :-- |
| Open your LinkedIn analytics on a computer. | Top right. LinkedIn gives you an `.xlsx`. | Drop it on the site. Your film starts playing. |

A short tutorial video floats over LinkedIn while you do it. Then download the MP4, save your year as one vertical image, or share a link with its own preview card. On an iPhone, both go to Photos.

### X

| 1. Pick 1 year | 2. Download two files | 3. Bring both |
| :-- | :-- | :-- |
| Open your [X analytics](https://x.com/i/account_analytics) on a computer. | One `.csv` from Overview and one from Content. | Drop them on the site, together or one at a time. |

X only gives these numbers to accounts with a paid plan. A free account can't download them, so it can't make this video.

## Why it is nice

- **Your files stay with you.** They are read in the browser and never uploaded.
- **The video is made on your device.** 1080 × 1080 at 60 fps with motion blur, encoded with WebCodecs. No render server, no queue.
- **Everything lands on the beat.** Every cut follows its song: 117.75 BPM for LinkedIn, 117.54 BPM for X.
- **It copes with real years.** A quiet year, a week of data, huge numbers, long names or missing sections all get a film that fits.

## How it works

There is no free, open API for a person's own numbers, so the film starts from the files that LinkedIn and X export.

```mermaid
flowchart LR
  file([LinkedIn .xlsx]) --> read[Read the numbers]
  files([X .csv × 2]) --> read
  read --> story[Find the story]
  story --> paint[Paint the film]
  paint --> preview([Live preview])
  paint --> mp4([MP4])
  paint --> still([Image])
  story -. only if you create a link .-> link([Share page])
  classDef ink fill:#0A0A0B,stroke:#ECE9E1,color:#ECE9E1
  classDef blue fill:#3454FF,stroke:#3454FF,color:#ECE9E1
  class file,files,read,story,link ink
  class paint,preview,mp4,still blue
```

For X, every number is made of dots: the days, the followers, the hours and the portrait are the same few thousand points changing places.

One function, `paintFilm`, draws every frame of the preview, the MP4 and the image, so what you see is what you download.

The MP4 adds one thing: its very first frame is a cover with your face, your year and your impressions, so it looks good as a thumbnail before anyone presses play.

The address of the site stays in the top corner of every scene and closes the film, so whoever sees it can make theirs.

<img src="docs/cover.jpg" alt="The cover: a portrait inside a sun of 365 rays, one per day, over the number of impressions" width="320">

| Folder | What it does |
| :-- | :-- |
| `src/export` | Opens the `.xlsx`. Sheets are recognised by their content, and the date order is worked out from the daily rows. |
| `src/x` | Opens the two `.csv` files from X, recognises each one by its columns and computes the year. The time of a post comes from its id. |
| `src/wrapped` | Keeps the calendar year with the most days and computes every number. |
| `src/film` | Draws the LinkedIn film on a canvas, scene by scene. |
| `src/film/dots` | Draws the X film. `score.ts` holds the hits of the song that move it. |
| `src/make` | Encodes the MP4 in a worker. |
| `src/guide` | Draws the tutorial. |
| `src/copy` | Every word, in three languages. |
| `src/keep` | Photo, links and what the browser remembers. |
| `src/ui` | The site, in React. |
| `api`, `server` | Share links, preview cards, statistics and the star count. |
| `video` | The original LinkedIn film, designed in Remotion. The site's film is a port of it. |
| `scripts` | Rebuilds the example, the tutorial videos, the share card and the banner. |

## Run it

```sh
git clone https://github.com/moralejadesign/posted2026.git
cd posted2026
npm install
npm run dev
```

Open http://localhost:5231. Everything except share links works without a database.

For share links, create a Postgres database on PlanetScale, apply `db/schema.sql`, copy `.env.example` to `.env.local` and fill it in.

```sh
npm test
npm run build
```

## Your data

- A story is stored only when you create a link: your name, photo and the numbers in the video. You can delete it from the same browser. For X, the link also shows the text of your most seen posts.
- When you download the LinkedIn video, a few numbers are saved for general statistics: impressions, followers, best day of the week, and the cities and job titles of your audience. They never include your name, photo or posts. Untick the box under the button and nothing is saved. Nothing is saved for X.
- To find your photo, your browser sends the username in your file to [unavatar.io](https://unavatar.io). You can change the photo any time.
- If you contribute, never commit an export from LinkedIn or X: it holds your posts and your numbers. `.gitignore` leaves out every `.xlsx` and the `.csv` files from X.

## Contributing

Ideas, fixes and new languages are welcome. Open an issue first for anything big, and run `npm test` and `npm run build` before a pull request. A new language starts with one file in `src/copy`.

## Credits

Created by **Moraleja**, the studio of Alejandra Morales: [LinkedIn](https://www.linkedin.com/in/alejamorales/) · [X](https://x.com/moraleja_design)<br>
With [Cristian Correa](https://github.com/camilocbarrera)

## License

The code is [MIT](LICENSE). These are not covered by it:

- The Moraleja name and logo, and the photo of Alejandra Morales.
- The songs, "Digital Motions" and "Cyclic Warmth", which are here to go with these films. For your own project, bring your own.
- Geist, which is under the [SIL Open Font License](public/fonts/LICENSE.txt).

An independent project, not affiliated with LinkedIn or X.
