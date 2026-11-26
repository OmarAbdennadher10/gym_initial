export type UserRole = 'member' | 'staff' | 'admin';
export type FitnessGoal = 'lose_fat' | 'build_muscle' | 'maintain';
export type MembershipStatus = 'active' | 'expired' | 'frozen';
export type PaymentMethod = 'cash' | 'card' | 'd17' | 'flouci' | 'other';
export type PaymentStatus = 'paid' | 'pending' | 'refunded';
export type MachineStatus = 'available' | 'out_of_order';
export type BookingStatus = 'booked' | 'waitlisted' | 'cancelled';
export type SongStatus = 'pending' | 'queued' | 'playing' | 'played' | 'rejected';
export type ReportStatus = 'pending' | 'in_progress' | 'resolved';

export interface UserProfile {
  id: string;
  full_name: string;
  phone?: string | null;
  birth_date?: string | null;
  avatar_url?: string | null;
  height_cm?: number | null;
  weight_kg?: number | null;
  target_weight_kg?: number | null;
  goal?: FitnessGoal;
  role: UserRole;
  created_at: string;
  updated_at: string;
}

export interface Machine {
  id: string;
  name: string;
  category: string;
  muscle_groups: string[];
  description?: string | null;
  how_to_use?: string | null;
  image_url?: string | null;
  status: MachineStatus;
  created_at?: string;
}

export interface MachineReport {
  id: string;
  machine_id: string;
  user_id: string;
  note: string;
  photo_url?: string | null;
  status: ReportStatus;
  created_at: string;
}

export interface Exercise {
  id: string;
  machine_id?: string | null;
  name: string;
  muscle_group: string;
  instructions?: string | null;
  video_url?: string | null;
  created_at?: string;
  machine?: Machine | null;
}

export interface PlanExercise {
  id: string;
  plan_day_id: string;
  exercise_id: string;
  target_sets: number;
  target_reps: number;
  rest_seconds: number;
  position: number;
  exercise?: Exercise | null;
}

export interface PlanDay {
  id: string;
  plan_id: string;
  label: string;
  position: number;
  exercises: PlanExercise[];
}

export interface WorkoutPlan {
  id: string;
  user_id: string;
  name: string;
  goal?: string | null;
  is_active: boolean;
  created_at?: string;
  days: PlanDay[];
}

export interface WorkoutSet {
  id: string;
  session_id: string;
  exercise_id: string;
  exercise_name?: string;
  set_number: number;
  weight_kg: number;
  reps: number;
  rpe?: number | null;
  is_completed: boolean;
  created_at?: string;
}

export interface WorkoutSession {
  id: string;
  user_id: string;
  plan_day_id?: string | null;
  started_at: string;
  ended_at?: string | null;
  notes?: string | null;
  sets: WorkoutSet[];
}

export interface PersonalRecord {
  exerciseId: string;
  exerciseName: string;
  muscleGroup?: string;
  maxWeightKg: number;
  repsAtMaxWeight: number;
  maxEstimated1Rm: number;
  dateAchieved: string;
}

export interface GymClass {
  id: string;
  title: string;
  description?: string | null;
  trainer_name: string;
  category: string;
  room?: string | null;
  starts_at: string;
  duration_minutes: number;
  capacity: number;
  is_cancelled: boolean;
  user_status?: 'booked' | 'waitlisted' | 'none';
  booked_count?: number;
}

export interface ClassBooking {
  id: string;
  class_id: string;
  user_id: string;
  status: BookingStatus;
  created_at: string;
  classes?: GymClass;
}

export interface GymOccupancy {
  current_count: number;
  max_capacity: number;
  updated_at: string;
}

export interface HourlyOccupancy {
  weekday: number;
  hour: number;
  average_count: number;
  max_capacity: number;
}

export interface SongRequest {
  id: string;
  title: string;
  artist: string;
  requested_by: string;
  requester_name?: string;
  request_date: string;
  status: SongStatus;
  votes_count: number;
  has_voted: boolean;
  created_at: string;
}

export interface MemberStreak {
  current_streak_days: number;
  longest_streak_days: number;
  grace_days_remaining: number;
}

export interface GymBadge {
  id: string;
  title: string;
  description: string;
  icon_name: string;
  is_unlocked: boolean;
  unlocked_at?: string | null;
}

export type MeasurementMetricKey = 'weight' | 'body_fat' | 'chest' | 'waist' | 'arm';

export interface BodyMeasurement {
  id: string;
  user_id: string;
  measured_on: string;
  weight_kg?: number | null;
  body_fat_pct?: number | null;
  chest_cm?: number | null;
  waist_cm?: number | null;
  arm_cm?: number | null;
  created_at?: string;
}

export interface MembershipPlan {
  id: string;
  name: string;
  price: number;
  duration_days: number;
  description?: string | null;
  is_active: boolean;
}

export interface Membership {
  id: string;
  user_id: string;
  plan_id: string;
  start_date: string;
  end_date: string;
  status: MembershipStatus;
  created_at: string;
  membership_plans?: MembershipPlan;
}

export interface Payment {
  id: string;
  user_id: string;
  membership_id?: string | null;
  amount: number;
  currency: string;
  method: PaymentMethod;
  status: PaymentStatus;
  reference?: string | null;
  paid_at: string;
}

export interface GymAnnouncement {
  id: string;
  title: string;
  body: string;
  published_at: string;
  created_by?: string | null;
  is_read?: boolean;
}
