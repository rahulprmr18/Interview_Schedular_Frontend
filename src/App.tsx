import { lazy, Suspense } from "react";
import { Route, Routes } from "react-router-dom";
import { AppLayout } from "./layouts/AppLayout";
import { Spinner } from "./components/ui/bits";

const Landing = lazy(() => import("./pages/Landing"));
const AuthPage = lazy(() => import("./pages/AuthPage"));
const BookingPage = lazy(() => import("./pages/BookingPage"));
const CalendarPage = lazy(() => import("./pages/CalendarPage"));
const DeparturesPage = lazy(() => import("./pages/DeparturesPage"));
const InterviewsPage = lazy(() => import("./pages/InterviewsPage"));
const InsightsPage = lazy(() => import("./pages/InsightsPage"));
const TeamPage = lazy(() => import("./pages/TeamPage"));
const SettingsPage = lazy(() => import("./pages/SettingsPage"));
const NotFound = lazy(() => import("./pages/NotFound"));

const Loading = () => (
  <div className="flex min-h-dvh items-center justify-center">
    <Spinner />
  </div>
);

export default function App() {
  return (
    <Suspense fallback={<Loading />}>
      <Routes>
        <Route index element={<Landing />} />
        <Route path="login" element={<AuthPage mode="login" />} />
        <Route path="register" element={<AuthPage mode="register" />} />
        <Route path="book/:slug" element={<BookingPage />} />
        <Route path="app" element={<AppLayout />}>
          <Route index element={<CalendarPage />} />
          <Route path="departures" element={<DeparturesPage />} />
          <Route path="interviews" element={<InterviewsPage />} />
          <Route path="insights" element={<InsightsPage />} />
          <Route path="team" element={<TeamPage />} />
          <Route path="settings" element={<SettingsPage />} />
        </Route>
        <Route path="*" element={<NotFound />} />
      </Routes>
    </Suspense>
  );
}
