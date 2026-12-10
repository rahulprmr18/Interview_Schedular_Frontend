# Panelday · Interview scheduling

Schedule interviews around a whole hiring panel: a drag-and-drop timetable, double-booking protection, a slot finder, candidate booking links, scorecards and a live departures board for the office screen.

**Live app:** https://panelday.vercel.app
**API repo:** [Interview_Schedular_Backend](https://github.com/rahulprmr18/Interview_Schedular_Backend)

![Panelday landing page with a live split-flap departures board](docs/screenshots/landing.png)

## The design idea

A hiring loop works like a railway timetable: candidates move through set stops, panels have to be in the right room at the right time, and a delay knocks on to everything after it. Panelday is designed like a station:

- **Interview types are lines** with their own colour and code: `PH` phone screen, `TE` technical, `SD` system design, `CU` culture fit, `FN` final round. The code is always printed on the colour, so the colour is never the only cue.
- **The calendar is a timetable** and today's interviews are on a **split-flap departures board** with live remarks: _On time_, _Boarding_ (starts within 10 minutes), _In session_, _Departed_, _Cancelled_.
- **The hiring pipeline is drawn as a transit map**, a confirmed booking comes out as a **ticket**, and a scheduling clash is a yellow **service notice**.
- Condensed signage type (Archivo), black, white and one signal red. No gradients, no glass, no stock illustrations.

## Features

- **Timetable built from scratch:** week, Mon–Fri and day views; drag on the grid to create, drag a block to move it (across days too), drag its bottom edge to resize; 15-minute snapping, side-by-side layout for overlaps, closed hours hatched out and a live "now" line
- **Departures board:** today's and tomorrow's interviews on a split-flap board that refreshes every minute, with a full-screen mode for a lobby TV
- **Double-booking protection:** every interviewer and candidate is checked for overlaps, live in the form and again on the server, with a readable reason ("Arjun Mehta is already booked: Technical with Kunal Desai, Fri 15:00")
- **Find a time:** pick the panel and length, get free slots inside working hours with buffers respected
- **Booking links:** a public "ticket office" where candidates pick a time you're actually free, shown in their own timezone; the slot is re-checked on confirm so it can't be taken twice
- **Scorecards:** 1–5 rating, strong no → strong hire recommendation and notes; "feedback due" is flagged everywhere
- **Insights:** today and next-7-days load, panel hours per interviewer, show rate, average rating and the hiring signal across scorecards
- **Interviews list** with tabs (upcoming, feedback due, past, cancelled), search and filters
- **Team** management with per-person load, **settings** for working hours, buffers, timezone and the booking link
- **Add to calendar:** Google Calendar link, `.ics` download, copy invite text, email the candidate
- **Keyboard first:** `N` new, `T` today, `←/→` navigate, `W/D` views, `Ctrl/⌘ K` command palette, `?` shortcut help
- Light and dark mode, responsive down to phones, accessible dialogs and focus handling, reduced-motion support for the flip animation

## How it's built

| Area | Tools |
| --- | --- |
| UI | React 19, TypeScript, Tailwind CSS v4, Archivo (variable width) |
| Data | TanStack Query with optimistic drag-to-reschedule and rollback on conflict |
| Timetable | Custom pointer-event drag engine, overlap layout algorithm, date-fns |
| Board | Split-flap cells that cycle through characters before settling, staggered per row |
| Routing | React Router 7, every page lazy-loaded |
| Hosting | Vercel |

## Screenshots

| Timetable | Departures board |
| --- | --- |
| ![Week timetable](docs/screenshots/timetable.png) | ![Departures board](docs/screenshots/departures.png) |

| Interview details and scorecard | Insights |
| --- | --- |
| ![Interview side sheet](docs/screenshots/interview.png) | ![Insights](docs/screenshots/insights.png) |

| Candidate booking page | Log in |
| --- | --- |
| ![Booking page](docs/screenshots/booking.png) | ![Log in](docs/screenshots/login.png) |

![Timetable in dark mode](docs/screenshots/timetable-dark.png)

## Running locally

```bash
npm install
cp .env.example .env.local   # point VITE_API_URL at your API
npm run dev                  # http://localhost:5173
```

`npm run build` type-checks and builds; `npm run lint` runs ESLint.

```
src/
  components/board/     SplitFlap, DepartureBoard, Ticket
  components/calendar/  WeekCalendar: grid, drag engine, now line
  components/           InterviewSheet (view/edit/scorecard), CommandPalette, UI kit
  context/              auth, theme, app shell
  hooks/                TanStack Query data hooks, shortcuts, clock
  lib/                  API client, overlap layout, calendar links (.ics/Google), lines and service status
  pages/                landing, auth, timetable, departures, interviews, insights, team, settings, public booking
```

Built by Rahul Parmar.
