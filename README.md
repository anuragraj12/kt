# tlog

Turn photos and short clips into an Instagram reel, carousel, story and a short blog. Make one about your trip, festival or event, or a birthday or anniversary wish for someone. Add up to 20 photos and clips.

On trips with photos from different places, tlog adds a route page: a soft map in the chosen look's style (real coastlines, rivers and borders from Natural Earth in `geo/`), with a small plane, train, bus or car moving between stops. In India, trains and buses follow the real railway and road lines. How you travelled is guessed from the distance and time between photos, and you can change each leg. Places you type are matched by name (India first).

When all the stops are within about 120 km of each other (say 7 places in Goa), the page becomes an around-town map: numbered stops, a scooter, car or walker moving between them, the photo from each stop popping out beside its pin, small drawings of palms, hills, waves and boats picked from your words, and the names of nearby places. The Indian coast comes from a more detailed file, `geo/coast-in.json`.

Open it: https://anuragraj12.github.io/kt/

- `index.html`: the app
- `wrapped.html`, `wrapped.js`: the 2026 wrap-up reel. Up to 40 photos and clips, built in 16-beat phrases like a song: a build-up (the year made of your photos, or a run of speeding-up flashes), then a drop where pictures cut in on the beat, then a favourite that holds for 4 beats while the music breaks, then the next drop, ending with a wall of every picture. No words on the pictures unless you add an opening or closing line. Templates: Reel cuts (full-screen cuts, collages, side strips, framed shots), Framed, Polaroid pile, Film roll, Photo booth and Colour shapes. Every picture gets auto-levelled, and the whole reel gets a colour look (Cinematic, Warm, Clean or Moody), vignette and film grain; cuts have motion blur; video clips play inside the reel. tlog picks the favourites (sharpest, brightest, most colourful, no lookalikes, clips first) or you tap ★. Phonk, Festival, Pop and Amapiano loops have a matching build-up, drops and breaks; other music or your own song is cut on its beat.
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
