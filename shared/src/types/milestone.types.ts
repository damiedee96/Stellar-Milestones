import { UUID, ISODateString } from './common.types';

export enum MilestoneStatus {
  PENDING = 'pending',
  IN_PROGRESS = 'in_progress',
  SUBMITTED = 'submitted',
  UNDER_REVIEW = 'under_review',
  APPROVED = 'approved',
  REJECTED = 'rejected',
  PAID = 'paid',
  DISPUTED = 'disputed',
}

export enum MilestoneVerificationType {
  CLIENT_APPROVAL = 'client_approval',
  DAO_VOTE = 'dao_vote',
  AUTOMATIC = 'automatic',
  MULTI_PARTY = 'multi_party',
}

export interface MilestoneDeliverable {
  id: UUID;
  milestoneId: UUID;
  title: string;
  description?: string;
  fileUrl?: string;
  ipfsHash?: string;
  submittedAt?: ISODateString;
}

export interface Milestone {
  id: UUID;
  projectId: UUID;
  title: string;
  description: string;
  amount: number;
  currency: string;
  status: MilestoneStatus;
  verificationType: MilestoneVerificationType;
  orderIndex: number;
  deadline?: ISODateString;
  deliverables: MilestoneDeliverable[];
  escrowTransactionHash?: string;
  paymentTransactionHash?: string;
  createdAt: ISODateString;
  updatedAt: ISODateString;
}

export interface CreateMilestoneDto {
  projectId: UUID;
  title: string;
  description: string;
  amount: number;
  currency?: string;
  verificationType?: MilestoneVerificationType;
  orderIndex?: number;
  deadline?: ISODateString;
}

export interface UpdateMilestoneDto {
  title?: string;
  description?: string;
  amount?: number;
  deadline?: ISODateString;
  status?: MilestoneStatus;
}

export interface SubmitMilestoneDto {
  milestoneId: UUID;
  deliverables: Array<{
    title: string;
    description?: string;
    fileUrl?: string;
    ipfsHash?: string;
  }>;
  notes?: string;
}
