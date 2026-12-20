# tlog

Turn photos and short clips into an Instagram reel, carousel, story and a short blog. Make one about your trip, festival or event, or a birthday or anniversary wish for someone. Add up to 20 photos and clips.

On trips with photos from different places, tlog adds a route page: a soft map in the chosen look's style (real coastlines, rivers and borders from Natural Earth in `geo/`), with a small plane, train, bus or car moving between stops. In India, trains and buses follow the real railway and road lines. How you travelled is guessed from the distance and time between photos, and you can change each leg. Places you type are matched by name (India first).

When all the stops are within about 120 km of each other (say 7 places in Goa), the page becomes an around-town map: numbered stops, a scooter, car or walker moving between them, the photo from each stop popping out beside its pin, small drawings of palms, hills, waves and boats picked from your words, and the names of nearby places. The Indian coast comes from a more detailed file, `geo/coast-in.json`.

Open it: https://anuragraj12.github.io/kt/

- `index.html`: the app
- `wrapped.html`, `wrapped.js`: the 2026 wrap-up reel. Up to 50 photos and clips, cut to a real song arrangement in bars: a slow intro (the year made of your photos, then favourites), a build-up that speeds up from 2-beat to half-beat cuts into a held frame and a half-beat of silence, the drop (cuts on every beat with a punch, shake and light leak), a quiet break with the best pictures and clips, a second build-up, a bigger drop, and a finale wall. Short reels use a short part of the song, long ones use all of it. Every shot has a camera move (push in, pull out, pans, tilts, diagonal drifts) aimed at the sharpest part of the picture, with handheld drift on slow shots. Video clips play inside slow shots (WebCodecs first, the page's own video player as a fallback on phones that can not decode them) and are kept on the device with the photos. No words on the pictures unless you add an opening or closing line. Templates: Story (the default: a 2-second flicker, a title, one big picture per 2-second bar of a steady 120 bpm groove, a speed-up, a burst of quarter-beat cuts and a closing picture; optional title and ending words), Reel cuts, Framed, Polaroid pile, Film roll, Photo booth and Colour shapes. Every picture is auto-levelled; the reel gets a colour look (Cinematic, Warm, Clean or Moody), vignette and film grain. tlog picks the favourites (sharpest, brightest, most colourful, no lookalikes, clips first) or you tap ★. Year anthem, Cinema trap and Club house are full songs with sections (`music/anthem.mp3`, `cinema.mp3`, `club.mp3`, 36 bars each; `TlogMusic.SECTIONS` lists the bars) that `music.js` rearranges to fit the reel; other music or your own song is cut on its beat.
- `looks.js`: the looks and the reel maker
- `cut.html`, `mp/`: cuts people out of the cover photo, on the device
- `face/`: matches faces and reads photo details, on the device
- `keep.js`: saves photos, settings and the made video (tlog and wrap-up) on the device (IndexedDB), so a phone unloading the page does not lose your work
- `music.js`, `music/`: beats, and songs from the phone
- `lib/`: makes the MP4 (Mediabunny, MPL-2.0)
- `places.txt`: place names (GeoNames, CC BY 4.0)
- `blog.html`: sends the old address to the app

AI writing uses the visitor's own Gemini API key. There is no server.

## Looks
Filmi (default), Postcard, Boarding pass, Palette, Scrapbook, Jharokha, Gallery, Front page, Station, Stamps, Day to night, Route map, One line.
