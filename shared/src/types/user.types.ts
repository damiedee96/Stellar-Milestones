import { UUID, ISODateString, StellarPublicKey } from './common.types';

export enum UserRole {
  FREELANCER = 'freelancer',
  CLIENT = 'client',
  DAO_MEMBER = 'dao_member',
  ADMIN = 'admin',
}

export enum UserStatus {
  ACTIVE = 'active',
  INACTIVE = 'inactive',
  SUSPENDED = 'suspended',
  PENDING_VERIFICATION = 'pending_verification',
}

export interface User {
  id: UUID;
  email: string;
  username: string;
  displayName: string;
  role: UserRole;
  status: UserStatus;
  stellarPublicKey?: StellarPublicKey;
  avatarUrl?: string;
  bio?: string;
  reputationScore: number;
  completedMilestones: number;
  createdAt: ISODateString;
  updatedAt: ISODateString;
}

export interface CreateUserDto {
  email: string;
  username: string;
  displayName: string;
  password: string;
  role: UserRole;
}

export interface UpdateUserDto {
  displayName?: string;
  bio?: string;
  stellarPublicKey?: StellarPublicKey;
  avatarUrl?: string;
}

export interface AuthTokens {
  accessToken: string;
  refreshToken: string;
  expiresIn: number;
}

export interface LoginDto {
  email: string;
  password: string;
}
