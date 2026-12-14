import type { Big4Key } from "@/lib/big4-mapping";

export type GoalTargetType = "lift" | "bodyweight" | "measurement";
export type GoalDirection = "increase" | "decrease";

export type MeasurementKey =
	| "arms"
	| "forearms"
	| "thighs"
	| "chest"
	| "waist"
	| "hips";

export type GoalMetricKey = Big4Key | MeasurementKey;

export interface Goal {
	id: string;
	title: string;
	targetType: GoalTargetType;
	metricKey: GoalMetricKey | null;
	startingValue: number;
	targetValue: number;
	direction: GoalDirection;
	targetDate: string | null;
	completedAt: string | null;
	createdAt: string;
}

export interface GoalWithProgress extends Goal {
	currentValue: number | null;
	progressPercent: number;
	isComplete: boolean;
	pacePerWeek: number | null;
	etaWeeks: number | null;
}
