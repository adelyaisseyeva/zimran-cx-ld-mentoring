export type Property = { id: number; name: string; is_active: boolean };

export type Mentee = {
  id: number;
  full_name: string;
  email: string | null;
  avatar_url: string | null;
  mentoring_start_date: string;
  wave: number | null;
  property: Property;
  archived_at: string | null;
};

export type ShiftStatus = "none" | "draft" | "submitted" | "locked";

export type Shift = {
  id: number;
  mentee_id: number;
  day_number: number;
  shift_date: string;
  mentor_id: number;
};

export type Scorecard = {
  id: number;
  shift_id: number;
  status: "draft" | "submitted" | "locked";
  submitted_at: string | null;
  locked_at: string | null;
  strengths: string | null;
  areas_for_improvement: string | null;
  criteria: { criterion_key: string; score: number | null; comment: string | null }[];
  updated_at: string;
};
