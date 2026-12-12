export interface StrengthTrendDataPoint {
	date: string;
	squat?: number;
	bench?: number;
	deadlift?: number;
	ohp?: number;
	squatWeight?: number;
	benchWeight?: number;
	deadliftWeight?: number;
	ohpWeight?: number;
	squatReps?: number;
	benchReps?: number;
	deadliftReps?: number;
	ohpReps?: number;
	prs?: {
		squat?: boolean;
		bench?: boolean;
		deadlift?: boolean;
		ohp?: boolean;
	};
}

export interface KpiTrendShape {
	direction: "up" | "down" | "neutral";
	value?: string;
	rawDiffKg?: number;
}

export type ConsistencyStatus = "done" | "missed" | "rest" | "unplanned";

export interface ConsistencyDay {
	weekIndex: number; // 0 = this week, 1 = last week, …
	dayIndex: number; // plan day index
	weekday: string | null; // "Mon" | null for rotation plans
	label: string; // day label
	status: ConsistencyStatus;
}

export interface ConsistencyWeek {
	weekIndex: number;
	label: string; // "This", "W-1", …
	planned: number;
	completed: number;
	days: ConsistencyDay[];
}

export interface WeeklyConsistencyResult {
	mode: "weekday" | "rotation";
	weeks: ConsistencyWeek[]; // newest first
}

export interface WeeklyVolumePoint {
	weekLabel: string; // "Jan 6", "Jan 13", …
	weekStart: string; // ISO
	volumeKg: number;
	sessions: number;
}

export interface WeeklyVolumeResult {
	weeks: WeeklyVolumePoint[];
	plannedSessionsPerWeek: number;
}
