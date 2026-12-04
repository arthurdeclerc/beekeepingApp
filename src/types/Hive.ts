export type HiveType = 'dadant' | 'langstroth' | 'simplex' | 'warre' | 'top_bar' | 'other';

export interface Queen {
  // undefined when the birth year is unknown.
  birthYear: number | undefined;
  breed: string;
  isMarked: boolean;
  isClipped: boolean;
  isMated: boolean;
}

export interface Hive {
  id: string;
  apiaryId: string;
  name: string;
  type: HiveType;
  notes: string;
  queen: Queen;
  createdAt: string;
}

/** One move of a hive between apiaries (Story_016); names are a snapshot taken at the move. */
export interface HiveMove {
  id: string;
  fromApiaryName: string;
  toApiaryName: string;
  // Display name, or email (DEC-005); "Former member" after the account was deleted.
  movedByName: string;
  movedAt: string;
}

export interface HiveInput {
  name: string;
  type: HiveType;
  notes: string;
  queen: Queen;
}
