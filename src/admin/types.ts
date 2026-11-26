// Admin type definitions
import { UserProfile, Machine, GymClass, SongRequest, GymAnnouncement, MembershipPlan, MachineReport } from '../types';

export interface AdminGymStats {
  totalMembers: number;
  activeMembers: number;
  currentOccupancy: number;
  maxCapacity: number;
  operationalMachines: number;
  outOfOrderMachines: number;
  todaysClasses: number;
  pendingSongRequests: number;
  pendingReports: number;
}

export interface CheckinRecord {
  id: string;
  user_id: string;
  user_name: string;
  avatar_url?: string | null;
  checked_in_at: string;
  checked_out_at?: string | null;
}

export type AdminTab = 
  | 'overview'
  | 'members'
  | 'machines'
  | 'classes'
  | 'occupancy'
  | 'playlist'
  | 'announcements'
  | 'memberships'
  | 'settings';
