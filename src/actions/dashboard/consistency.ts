"use server";

import { and, eq, gte } from "drizzle-orm";
import { getCurrentUser } from "@/actions/auth";
import { db } from "@/db";
import {
	programDayTemplates,
	programTemplates,
	workoutSessions,
} from "@/db/schema";
import { startOfWeek } from "@/lib/start-of-week";
import { deriveWeekdayShort } from "@/lib/weekday-anchor";
import type {
	ConsistencyDay,
	ConsistencyWeek,
	WeeklyConsistencyResult,
} from "@/types/dashboard";

export async function getWeeklyConsistency(
	weeksBack = 4,
): Promise<WeeklyConsistencyResult> {
	const { dbUser } = await getCurrentUser();
	if (!dbUser) return { mode: "weekday", weeks: [] };

	const [activeProgram] = await db
		.select()
		.from(programTemplates)
		.where(
			and(
				eq(programTemplates.userId, dbUser.id),
				eq(programTemplates.active, true),
			),
		)
		.limit(1);

	if (!activeProgram) return { mode: "weekday", weeks: [] };

	const days = await db
		.select()
		.from(programDayTemplates)
		.where(eq(programDayTemplates.programId, activeProgram.id));

	const windowStart = startOfWeek(new Date());
	windowStart.setDate(windowStart.getDate() - 7 * (weeksBack - 1));

	const sessions = await db
		.select({
			id: workoutSessions.id,
			date: workoutSessions.date,
			dayIndex: workoutSessions.dayIndex,
		})
		.from(workoutSessions)
		.where(
			and(
				eq(workoutSessions.userId, dbUser.id),
				gte(workoutSessions.date, windowStart),
			),
		);

	const mode: "weekday" | "rotation" =
		activeProgram.anchorWeekday != null ? "weekday" : "rotation";

	const weeks: ConsistencyWeek[] = [];

	for (let w = 0; w < weeksBack; w++) {
		// w=0 is the most recent week
		const weekStart = new Date(windowStart);
		weekStart.setDate(weekStart.getDate() + 7 * w);
		const weekEnd = new Date(weekStart);
		weekEnd.setDate(weekEnd.getDate() + 7);

		const weekSessions = sessions.filter((s) => {
			const d = new Date(s.date);
			return d >= weekStart && d < weekEnd;
		});

		const plannedDays = days.filter((d) => !d.isRestDay);

		const dayStatuses: ConsistencyDay[] = plannedDays.map((day) => {
			const weekday =
				mode === "weekday"
					? deriveWeekdayShort(
							activeProgram.anchorWeekday,
							day.dayIndex,
						)
					: null;

			const matched = weekSessions.find(
				(s) => s.dayIndex === day.dayIndex,
			);

			return {
				weekIndex: weeksBack - 1 - w,
				dayIndex: day.dayIndex,
				weekday,
				label: day.label,
				status: matched ? "done" : "missed",
			};
		});

		const restDays: ConsistencyDay[] = days
			.filter((d) => d.isRestDay)
			.map((day) => ({
				weekIndex: weeksBack - 1 - w,
				dayIndex: day.dayIndex,
				weekday:
					mode === "weekday"
						? deriveWeekdayShort(
								activeProgram.anchorWeekday,
								day.dayIndex,
							)
						: null,
				label: day.label,
				status: "rest" as const,
			}));

		const allDays = [...dayStatuses, ...restDays].sort(
			(a, b) => a.dayIndex - b.dayIndex,
		);

		weeks.push({
			weekIndex: weeksBack - 1 - w,
			label: w === 0 ? "This" : w === weeksBack - 1 ? `W-${w}` : `W-${w}`,
			planned: plannedDays.length,
			completed: dayStatuses.filter((d) => d.status === "done").length,
			days: allDays,
		});
	}

	// newest first
	weeks.reverse();

	return { mode, weeks };
}
