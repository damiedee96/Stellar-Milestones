import { UUID, ISODateString, StellarPublicKey, StellarTransactionHash } from './common.types';

export enum PaymentStatus {
  PENDING = 'pending',
  ESCROWED = 'escrowed',
  RELEASED = 'released',
  REFUNDED = 'refunded',
  FAILED = 'failed',
}

export enum PaymentType {
  ESCROW_LOCK = 'escrow_lock',
  MILESTONE_RELEASE = 'milestone_release',
  REFUND = 'refund',
  PARTIAL_PAYMENT = 'partial_payment',
}

export interface Payment {
  id: UUID;
  projectId: UUID;
  milestoneId: UUID;
  payerId: UUID;
  payeeId: UUID;
  amount: number;
  currency: string;
  status: PaymentStatus;
  type: PaymentType;
  stellarTransactionHash?: StellarTransactionHash;
  stellarEscrowAccount?: StellarPublicKey;
  metadata?: Record<string, unknown>;
  createdAt: ISODateString;
  updatedAt: ISODateString;
}

export interface EscrowFundsDto {
  milestoneId: UUID;
  amount: number;
  currency: string;
  payerStellarKey: StellarPublicKey;
}

export interface ReleaseFundsDto {
  milestoneId: UUID;
  payeeStellarKey: StellarPublicKey;
}

export interface PaymentSplit {
  recipientStellarKey: StellarPublicKey;
  percentage: number;
  label?: string;
}
