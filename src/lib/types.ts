export type InterviewType = "screen" | "technical" | "system" | "culture" | "final";
export type Mode = "video" | "phone" | "onsite";
export type Status = "scheduled" | "completed" | "cancelled" | "no_show";
export type Decision = "strong_hire" | "hire" | "no_hire" | "strong_no_hire";
export type PersonColor = "ink" | "lime" | "sky" | "coral" | "teal" | "rose";

export interface Availability {
  days: number[];
  start: string;
  end: string;
  buffer: number;
  durations: number[];
}

export interface User {
  _id: string;
  name: string;
  email: string;
  timezone: string;
  bookingSlug: string;
  bookingIntro: string;
  availability: Availability;
  isDemo?: boolean;
  expiresAt?: string;
}

export interface Interviewer {
  _id: string;
  name: string;
  email: string;
  title: string;
  color: PersonColor;
  upcoming?: number;
  minutes?: number;
}

export interface Feedback {
  rating: number;
  decision: Decision;
  notes: string;
  submittedAt: string;
}

export interface Interview {
  _id: string;
  candidate: { name: string; email: string };
  role: string;
  type: InterviewType;
  mode: Mode;
  location: string;
  interviewers: Interviewer[];
  start: string;
  end: string;
  status: Status;
  notes: string;
  feedback?: Feedback;
  source: "manual" | "booking";
  createdAt: string;
}

export interface InterviewInput {
  candidate: { name: string; email: string };
  role: string;
  type: InterviewType;
  mode: Mode;
  location: string;
  interviewers: string[];
  start: string;
  end: string;
  notes: string;
  status?: Status;
}

export interface Insights {
  timezone: string;
  today: number;
  week: { count: number; hours: number };
  awaitingFeedback: number;
  last30: { completed: number; noShows: number; cancelled: number; showRate: number | null };
  perDay: { date: string; count: number; minutes: number }[];
  byType: Partial<Record<InterviewType, number>>;
  load: { id: string; name: string; color: PersonColor; count: number; minutes: number }[];
  decisions: Record<Decision, number>;
  averageRating: number | null;
  next: Interview[];
}

export interface PublicHost {
  name: string;
  intro: string;
  timezone: string;
  durations: number[];
  days: number[];
  hours: { start: string; end: string };
}
