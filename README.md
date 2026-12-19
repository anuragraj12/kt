# tlog

Turn photos and short clips into an Instagram reel, carousel, story and a short blog. Make one about your trip, festival or event, or a birthday or anniversary wish for someone. Add up to 20 photos and clips.

On trips with photos from different places, tlog adds a route page: a soft map in the chosen look's style (real coastlines, rivers and borders from Natural Earth in `geo/`), with a small plane, train, bus or car moving between stops. In India, trains and buses follow the real railway and road lines. How you travelled is guessed from the distance and time between photos, and you can change each leg. Places you type are matched by name (India first).

When all the stops are within about 120 km of each other (say 7 places in Goa), the page becomes an around-town map: numbered stops, a scooter, car or walker moving between them, the photo from each stop popping out beside its pin, small drawings of palms, hills, waves and boats picked from your words, and the names of nearby places. The Indian coast comes from a more detailed file, `geo/coast-in.json`.

Open it: https://anuragraj12.github.io/kt/

- `index.html`: the app
- `wrapped.html`, `wrapped.js`: the 2026 wrap-up reel. Up to 40 photos and clips: a title, bursts of quick flashes (each a different transition, getting faster), a few slow favourites (tlog picks the sharpest, brightest and most colourful from each part of the year and skips lookalikes, or tap ★ to choose), a wall of every picture, and an outro. Cuts land on the beat of the chosen music.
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
