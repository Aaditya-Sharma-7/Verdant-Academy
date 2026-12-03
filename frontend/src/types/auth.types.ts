export type UserRole = "student" | "instructor" | "admin";
export type DemoRole = UserRole;

export interface DemoUser {
  id: string;
  _id?: string;
  name: string;
  email: string;
  role: UserRole;
  avatar: string;
  emailVerified: boolean;
  status?: string;
  mustChangePassword?: boolean;
  headline?: string;
  bio?: string;
  phone?: string;
  location?: string;
  country?: string;
  targetPreparation?: string;
  website?: string;
  rememberMe?: boolean;
  createdAt?: string;
  updatedAt?: string;
}

export type AuthUser = DemoUser;

export interface StoredAccount {
  id: string;
  name: string;
  email: string;
  password: string;
  role: UserRole;
  avatar: string;
  emailVerified: boolean;
  mustChangePassword?: boolean;
  createdAt: string;
}

export interface DemoAccountPreset {
  role: DemoRole;
  label: string;
  name: string;
  email: string;
  demoPasswordHint: string;
  description: string;
  dashboardTarget: string;
  avatar: string;
}

export interface InstructorApplicationRecord {
  id: string;
  fullName: string;
  email: string;
  phone: string;
  professionalTitle: string;
  experience: string;
  skills: string[];
  shortBio: string;
  whyTeach: string;
  profileImageName?: string;
  status: "Pending Review" | "Approved" | "Rejected";
  submittedAt: string;
  reviewNote?: string;
}
