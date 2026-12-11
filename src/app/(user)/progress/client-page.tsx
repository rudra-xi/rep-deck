"use client";

import { useState } from "react";
import type { PlanDayBreakdown } from "@/actions/progress";
import { PageTitleCard, WeightBodyFatTrend } from "@/common";
import {
	GoalTrackerCard,
	IndividualLiftDetailsCard,
	LowerBodyTrend,
	SessionHistoryList,
	StrengthOverviewCard,
	TrainingFrequencyCard,
	UpperBodyTrend,
} from "@/progress";

interface ProgressClientPageProps {
	initialBreakdown?: PlanDayBreakdown[];
	anchorWeekday?: number | null;
	programName?: string;
}

export default function ProgressClientPage({
	initialBreakdown = [],
	anchorWeekday = null,
	programName,
}: ProgressClientPageProps) {
	const [timeRange, setTimeRange] = useState<"2M" | "3M" | "6M" | "1Y">("3M");

	return (
		<section className="lg:space-y-6 space-y-8">
			<PageTitleCard
				title="Progress"
				subTitle="Track strength, size, and body composition over time"
			/>

			{/* ── Activity & Consistency ─────────────────────────── */}
			<div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start w-full">
				<SessionHistoryList />
				<GoalTrackerCard
					initialData={[]}
					bodyWeightPoints={[]}
					liftPointsByKey={{}}
				/>
				<TrainingFrequencyCard />
			</div>

			{/* ── Body Composition ───────────────────────────────── */}
			<div className="space-y-3 w-full">
				<WeightBodyFatTrend />
			</div>

			{/* ── Strength Performance ───────────────────────────── */}
			<div className="space-y-3 w-full">
				<div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start w-full">
					<StrengthOverviewCard
						timeRange={timeRange}
						onTimeRangeChange={setTimeRange}
					/>
					<IndividualLiftDetailsCard />
				</div>
			</div>

			{/* ── Measurements Progress ──────────────────────────── */}
			<div className="space-y-3 w-full">
				<div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start w-full">
					<UpperBodyTrend />
					<LowerBodyTrend />
				</div>
			</div>
		</section>
	);
}
