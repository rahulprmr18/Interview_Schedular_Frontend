# Panelday · Interview scheduling

Schedule interviews around a whole hiring panel: a drag-and-drop calendar, double-booking protection, a slot finder, candidate booking links and scorecards.

**Live app:** https://panelday.vercel.app
**API repo:** [Interview_Schedular_Backend](https://github.com/rahulprmr18/Interview_Schedular_Backend)

> **Try it in one click.** Press **Open the live demo** on the home page. You get a private workspace pre-filled with a realistic week of interviews. It's yours alone and deletes itself after 24 hours.

![Panelday landing page](docs/screenshots/landing.png)

## Features

- **Calendar built from scratch:** week, Mon–Fri and day views; drag on the grid to create, drag a block to move it (across days too), drag its bottom edge to resize; 15-minute snapping, side-by-side layout for overlaps, shaded off-hours and a live "now" line
- **Double-booking protection:** every interviewer and candidate is checked for overlaps, live in the form and again on the server, with a readable reason ("Arjun Mehta is already booked: Technical with Kunal Desai, Fri 15:00")
- **Find a time:** pick the panel and length, get free slots inside working hours with buffers respected
- **Booking links:** a public page where candidates pick a time you're actually free, shown in their own timezone; the slot is re-checked on confirm so it can't be taken twice
- **Scorecards:** 1–5 rating, strong no → strong hire recommendation and notes; "feedback due" is flagged everywhere
- **Insights:** today and next-7-days load, panel hours per interviewer, show rate, average rating and the hiring signal across scorecards
- **Interviews list** with tabs (upcoming, feedback due, past, cancelled), search and filters
- **Team** management with per-person load, **settings** for working hours, buffers, timezone and the booking link
- **Add to calendar:** Google Calendar link, `.ics` download, copy invite text, email the candidate
- **Keyboard first:** `N` new, `T` today, `←/→` navigate, `W/D` views, `Ctrl/⌘ K` command palette, `?` shortcut help
- Light and dark mode, responsive down to phones, accessible dialogs and focus handling

## How it's built

| Area | Tools |
| --- | --- |
| UI | React 19, TypeScript, Tailwind CSS v4, Bricolage Grotesque + IBM Plex |
| Data | TanStack Query with optimistic drag-to-reschedule and rollback on conflict |
| Calendar | Custom pointer-event drag engine, overlap layout algorithm, date-fns |
| Routing | React Router 7, every page lazy-loaded |
| Hosting | Vercel |

Design rules followed: one loud colour (lime) for the main action, flat colours to tell interview types apart (always paired with a text label), and chart colours checked for colour-blind separation.

## Screenshots

| Drag to reschedule | Interview details and scorecard |
| --- | --- |
| ![Dragging an interview](docs/screenshots/drag.png) | ![Interview side sheet](docs/screenshots/interview.png) |

| Insights | Candidate booking page |
| --- | --- |
| ![Insights](docs/screenshots/insights.png) | ![Booking page](docs/screenshots/booking.png) |

![Calendar in dark mode](docs/screenshots/calendar-dark.png)

## Running locally

```bash
npm install
cp .env.example .env.local   # point VITE_API_URL at your API
npm run dev                  # http://localhost:5173
```

`npm run build` type-checks and builds; `npm run lint` runs ESLint.

```
src/
  components/calendar/  WeekCalendar: grid, drag engine, now line
  components/           InterviewSheet (view/edit/scorecard), CommandPalette, UI kit
  context/              auth, theme, app shell
  hooks/                TanStack Query data hooks, shortcuts, clock
  lib/                  API client, overlap layout, calendar links (.ics/Google), metadata
  pages/                landing, auth, calendar, interviews, insights, team, settings, public booking
```

Built by Rahul Parmar.
