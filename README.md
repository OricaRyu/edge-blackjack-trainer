# Edge: blackjack strategy and card counting trainer

A Duolingo-style web app for learning blackjack basic strategy and Hi-Lo card counting. It is built with React, TypeScript, Vite and Framer Motion.

## Run it

```bash
npm install
npm run dev        # http://localhost:5173 (also on your LAN, so you can open it on your phone)
npm run build      # static site in dist/, which you can host on Netlify, Vercel or GitHub Pages
```

## What's inside

**Basic Strategy**
- Five units on a path: Stiff Hands → Doubling Down → Soft Hands → Pairs → Full Shoe. That covers 330 hand situations.
- Spaced repetition (`src/lib/srs.ts`). A hand you miss goes back to box 0 and comes up often. Hands you get right come up less and less. Mistakes also come back later in the same lesson, and the lesson grows to fit them.
- Explanations for wrong answers. Each one gives the reason in plain English, the dealer's bust chance, your bust chance, win/push/lose bars for every action, the EV of each choice, and roughly how much the mistake costs per 100 hands at $10.
- A strategy chart you can tap for the math behind any cell, plus a "My mastery" heatmap.
- A Review Mistakes lesson built from your weak spots.

**Card Counting (Hi-Lo)**
- Card Values: tag cards +1 / 0 / −1 against the clock.
- Card Clusters: give the net count of 2–5 cards shown at once.
- Running Count: cards flash past at a speed you set, with 1 or 2 cards per flash. Afterwards you see the count after every card.
- True Count: convert running count to true count, and estimate decks remaining from a picture of the discard tray.
- Deck Countdown: count a full deck against the clock. In "hidden card" mode your final count tells you which card is missing.

**Gamification:** XP, levels, a daily goal ring, day streaks, a weekly XP chart, combos, confetti, and summary screens.

**Settings:** theme (System / Dark / Light), lesson length, daily goal, show hand totals, show the math, counting hints, sound, haptics, reduce motion, and reset progress.

## How the math works

`src/lib/ev.ts` computes exact expected values using an infinite-deck model. The rules are: dealer stands on soft 17, dealer peeks for blackjack, double on any two cards, double after split, no resplits. It agrees with the published 6-deck chart (`src/lib/strategy.ts`) on 328 of 330 hands. The two exceptions (A,2 vs 5 and A,4 vs 4) differ by less than 1% because of deck composition, and the app labels them as razor-thin calls.

Progress is saved in `localStorage` and stays on each device.

## Ideas for later

- Friends leaderboard and shared streaks. Needs a small backend, e.g. Supabase.
- A Play mode: full hands with chips, where you get a flag only when you deviate from the chart.
- Illustrious 18 index plays: deviations based on the true count, such as standing on 16 vs 10 at TC ≥ 0.
- Bet-spread trainer: size your bet from the true count, with bankroll and risk-of-ruin stats.
- Rule variations: H17, surrender, single and double deck. The EV engine already makes this straightforward.
- Distraction mode: count while answering strategy questions, as you would at a real table.
- Achievements and badges, such as "100 hands without a mistake" or "sub-30s deck".
- PWA, so you can install it on your phone and use it offline.
