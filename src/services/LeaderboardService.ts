import type { Move } from "../game/types";

/**
 * Seam for online features. The MVP ships with zero backend, so the app uses
 * OfflineLeaderboardService. A SupabaseLeaderboardService can implement this
 * same interface later; the puzzle engine never imports it.
 */
export interface DailyScoreSubmission {
  /** UTC date, YYYY-MM-DD. */
  readonly challengeDate: string;
  readonly seed: string;
  /** The full move list, so the server can replay and verify the solve. */
  readonly moves: readonly Move[];
  readonly completionTimeMs: number;
}

export interface LeaderboardEntry {
  readonly rank: number;
  readonly username: string;
  readonly moves: number;
  readonly completionTimeMs: number;
}

export type SubmitResult =
  | { readonly status: "accepted"; readonly rank: number }
  | { readonly status: "rejected"; readonly reason: string }
  | { readonly status: "unavailable" };

export interface LeaderboardService {
  /** False when there is no backend configured or the device is offline. */
  isAvailable(): boolean;
  submitDailyScore(score: DailyScoreSubmission): Promise<SubmitResult>;
  getDailyLeaderboard(challengeDate: string): Promise<LeaderboardEntry[]>;
}

export class OfflineLeaderboardService implements LeaderboardService {
  isAvailable(): boolean {
    return false;
  }

  async submitDailyScore(): Promise<SubmitResult> {
    return { status: "unavailable" };
  }

  async getDailyLeaderboard(): Promise<LeaderboardEntry[]> {
    return [];
  }
}
