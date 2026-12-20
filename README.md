# st. Go Together — Student Tribe Product Hackathon 2026 (Challenge 03 · st. Events)

**Nobody should miss the concert because they had no one to go with.**

Go Together is a feature for Student Tribe's st. Events. It turns a solo booking into a small group that meets at the same metro or college gate, travels together, checks in together, gets home together, and then becomes a Crew and a Tribe.

Built solo by **Anoop Reddy**, CMR College of Engineering and Technology.

## The journey
1. **Discover**: a swipeable "For you" feed that re-ranks live from your taps, with the reason shown
2. **Book**: going solo or with friends, QR ticket, add to calendar, reminder
3. **Pick a group**: by meeting point and time; filters for place, college and vibe; girls-only groups hidden from men
4. **Plan**: live group chat with typing indicators
5. **Get there**: "I'm on my way", countdown, QR check-in with crew status
6. **Home safe**: share the trip with a parent on WhatsApp, then "Reached home" earns st. coins
7. **Stay**: "You went with 3 new people", mutual connect unlocks photos and socials (LinkedIn, Instagram, GitHub), a crew album from the gallery, crew becomes a Tribe, next event suggested

## Tech stack
- **App:** React Native 0.88 + Expo SDK 58, TypeScript, Expo Router, Context + AsyncStorage
- **Native:** expo-notifications, expo-calendar, expo-image-picker, expo-document-picker, react-native-qrcode-svg, react-native-view-shot, expo-haptics
- **Backend:** Node.js (`http`, no framework), WebSocket implemented by hand (RFC 6455), SQLite via `node:sqlite` (9 tables)
- **Analytics:** Microsoft Clarity SDK (APK), plus our own pipeline: tap heatmap, funnel, live session replay, personalised ranking
- **Organiser console:** `server/dashboard.html` (KPIs, live replay, heatmap, funnel, demo controls)
- **Offline-first:** the app keeps working if the server is unreachable

## Run it
```bash
npm install
node server/index.js        # backend + dashboard on http://localhost:4000
npx expo start              # scan with Expo Go
```
Windows: double-click `START-APP.bat`.

## Note
Other students in the demo are seeded and simulated by the server so that multi-user, real-time features can be shown on one device. Chat, requests, bookings and analytics are real API and WebSocket traffic stored in SQLite.
