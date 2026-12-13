export interface CreateObservationInput {
  authorId: number;
  piscineUserId: number;
  content: string;
}

export interface ObservationAuthorDTO {
  id: number;
  login: string;
  avatarUrl: string | null;
  staff: boolean;
}

export interface ObservationDTO {
  id: number;
  content: string;
  createdAt: Date;
  authorId: number;
  piscineUserId: number;
  author: ObservationAuthorDTO;
}