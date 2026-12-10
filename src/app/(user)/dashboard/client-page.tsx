"use client";

import type {
	WeeklyConsistencyResult,
	WeeklyVolumeResult,
} from "@/actions/dashboard";
import type { PlanDayBreakdown } from "@/actions/progress";
import { PageTitleCard, PlanDayBreakdownCard } from "@/common";

import {
	KpiCards,
	LastWorkoutCard,
	StrengthChart,
	TrainingVolumeTrend,
	WeeklyConsistencyStrip,
} from "@/dashboard";
import { useDashboardData } from "@/hooks";

interface DashboardClientPageProps {
	initialData?: Awaited<
		ReturnType<typeof import("@/actions/dashboard").getDashboardData>
	>;
	// scheduleData removed
	consistencyData?: WeeklyConsistencyResult;
	volumeData?: WeeklyVolumeResult;
	breakdownData?: PlanDayBreakdown[];
	anchorWeekday?: number | null;
	programName?: string;
}

export function DashboardClientPage({
	initialData,
	breakdownData = [],
	anchorWeekday,
	programName,
	consistencyData,
	volumeData,
}: DashboardClientPageProps) {
	const { data, loading } = useDashboardData();

	return (
		<section className="lg:space-y-6 space-y-8">
			<PageTitleCard
				title="Dashboard"
				subTitle="Your training at a glance — program, progress, and recent activity"
			/>

			{/* Quick Stats */}
			<div className="space-y-3 w-full">
				<KpiCards data={data?.kpis} loading={loading} />
			</div>

			<div className="grid grid-cols-1 lg:grid-cols-2 gap-3 w-full">
				<WeeklyConsistencyStrip
					data={consistencyData}
					loading={loading}
				/>
				<TrainingVolumeTrend data={volumeData} loading={loading} />
			</div>
			{/* Strength trend + Last workout */}
			<div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start w-full">
				<div className="lg:col-span-2 space-y-3 w-full">
					<StrengthChart
						data={data?.strengthTrend || []}
						loading={loading}
					/>
				</div>

				<div className="lg:col-span-1 space-y-3 w-full">
					<LastWorkoutCard
						data={data?.lastWorkout}
						loading={loading}
					/>
				</div>
			</div>
			{/* Per-day breakdown */}
			<div className="space-y-3 w-full">
				<PlanDayBreakdownCard
					data={breakdownData}
					anchorWeekday={anchorWeekday}
					programName={programName}
				/>
			</div>
		</section>
	);
}
