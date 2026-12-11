import type { Big4Key } from "@/lib/big4-mapping";

export type GoalTargetType = "lift" | "bodyweight";
export type GoalDirection = "increase" | "decrease";

export interface Goal {
	id: string;
	title: string;
	targetType: GoalTargetType;
	liftKey: Big4Key | null;
	startingValue: number; // kg
	targetValue: number; // kg
	direction: GoalDirection;
	targetDate: string | null; // ISO
	completedAt: string | null; // ISO
	createdAt: string; // ISO
}

export interface GoalWithProgress extends Goal {
	currentValue: number | null; // kg
	progressPercent: number; // 0–100, clamped
	isComplete: boolean;
	pacePerWeek: number | null; // signed kg/week
	etaWeeks: number | null;
}
