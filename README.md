# Ice Breaker

Small mobile-friendly HTML5 game. Move the bumper at the bottom (slide) to bounce a spinning hammer and break all ice cubes attached to the inverted glacier at the top. Collect cubes into your freezer and exchange 10 cubes for an ice chunk that reveals a random sculpture and coins.

How to run
- Open `C:/Users/jwenk/Desktop/Js-practice/Ice-Breaker/index.html` in a mobile browser or desktop browser.
- For local testing with hot reload, run a simple server (Node.js) in the folder, e.g.:

```
npx http-server .
```

What I created
- `index.html` — main page and UI
- `style.css` — layout and mobile styles
- `game.js` — game logic (demo, levels, collisions, freezer)

Mobile / Native builds
---------------------------------
I added a basic PWA manifest (`manifest.json`) and included meta tags. You can run the game as a PWA on Android and wrap it as a native app via Capacitor or Cordova. I can't run Xcode or Android Studio here to produce native binaries, but I can produce the scaffolding and steps.

Capacitor quick steps (you'll run these locally):

```
npm init -y
npm install @capacitor/core @capacitor/cli --save-dev
npx cap init ice-breaker com.example.icebreaker
npx cap add android
npx cap add ios
# Copy web assets (the folder with index.html) to the native project when ready:
npx cap copy
# Open Android Studio or Xcode to build the native binaries
npx cap open android
npx cap open ios
```

PWA notes
- The app includes `manifest.json` for add-to-home support. Serving the folder via HTTPS or `http-server` will let you `Add to Home screen` on many devices.

What I cannot do from this environment
- Build and sign the iOS `.ipa` (requires Xcode and certificates) or the Android `.aab`/`.apk` (requires Android Studio / signing). I can provide the scaffolding and command list; you'll need to run the native build steps locally.

Next steps I can take if you want
- Generate higher-resolution PNG sprites and export pack (I can create better SVG art or attempt to generate PNGs, but for handcrafted art you may prefer to review them).
- Add hit/score UI, particle tuning, and additional sound effects.
- Create a Capacitor-ready `package.json` and `www/` packaging script so you can run `npx cap copy` easily.


What you may want me to add next
- Polished graphics and sprite art for hammer, glacier, sculptures
- Sound effects, particle effects when cubes break
- High-score persistence and level select
- Native touch feedback and improved physics

If you want, I can add exported PNG/SVG art and polish mechanics — tell me which art style you prefer.

Global highscores (Supabase)
---------------------------------
1) Create a table named `scores` in Supabase with the following SQL:

```
create table if not exists public.scores (
	id uuid primary key default gen_random_uuid(),
	initials text not null,
	levels int not null,
	coins int not null,
	created_at timestamp with time zone default now()
);

alter table public.scores enable row level security;

create policy "read scores" on public.scores
	for select using (true);

create policy "insert scores" on public.scores
	for insert with check (true);
```

2) The app is already wired to your Supabase URL + anon key in [Ice-Breaker/game.js](Ice-Breaker/game.js).
3) Scores are sorted by highest `levels` first, then `coins` as the tiebreaker.
