import { UUID, ISODateString } from './common.types';

export enum ProjectStatus {
  DRAFT = 'draft',
  OPEN = 'open',
  IN_PROGRESS = 'in_progress',
  COMPLETED = 'completed',
  CANCELLED = 'cancelled',
  DISPUTED = 'disputed',
}

export enum ProjectVisibility {
  PUBLIC = 'public',
  PRIVATE = 'private',
  INVITE_ONLY = 'invite_only',
}

export interface Project {
  id: UUID;
  title: string;
  description: string;
  clientId: UUID;
  freelancerId?: UUID;
  status: ProjectStatus;
  visibility: ProjectVisibility;
  totalBudget: number;
  currency: string;
  tags: string[];
  deadline?: ISODateString;
  createdAt: ISODateString;
  updatedAt: ISODateString;
}

export interface CreateProjectDto {
  title: string;
  description: string;
  totalBudget: number;
  currency?: string;
  visibility?: ProjectVisibility;
  tags?: string[];
  deadline?: ISODateString;
}

export interface UpdateProjectDto {
  title?: string;
  description?: string;
  totalBudget?: number;
  visibility?: ProjectVisibility;
  tags?: string[];
  deadline?: ISODateString;
  status?: ProjectStatus;
}
