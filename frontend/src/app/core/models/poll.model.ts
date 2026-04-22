export interface Poll {
  id: number;
  question: string;
  choices: Choice[];
  createdBy: number;
  creationDateTime: string;
  expirationDateTime: string;
  isExpired: boolean;
  selectedChoice?: number;
  totalVotes: number;
}

export interface Choice {
  id: number;
  text: string;
  voteCount: number;
}

export interface PollRequest {
  question: string;
  choices: { text: string }[];
  pollLength: { days: number; hours: number };
}

export interface PagedResponse<T> {
  content: T[];
  page: number;
  size: number;
  totalElements: number;
  totalPages: number;
  last: boolean;
}
