"use server";

import { and, eq, gte, sql } from "drizzle-orm";
import { getCurrentUser } from "@/actions/auth";
import { db } from "@/db";
import {
	programDayTemplates,
	programTemplates,
	workoutSessions,
	workoutSets,
} from "@/db/schema";
import type { WeeklyVolumePoint, WeeklyVolumeResult } from "@/types/dashboard";
import { startOfWeek } from "@/lib/start-of-week";

export async function getWeeklyVolume(
	weeksBack = 8,
): Promise<WeeklyVolumeResult> {
	const { dbUser } = await getCurrentUser();
	if (!dbUser) return { weeks: [], plannedSessionsPerWeek: 0 };

	const [activeProgram] = await db
		.select({ id: programTemplates.id })
		.from(programTemplates)
		.where(
			and(
				eq(programTemplates.userId, dbUser.id),
				eq(programTemplates.active, true),
			),
		)
		.limit(1);

	let plannedSessionsPerWeek = 0;
	if (activeProgram) {
		const [{ count }] = await db
			.select({ count: sql<number>`count(*)` })
			.from(programDayTemplates)
			.where(
				and(
					eq(programDayTemplates.programId, activeProgram.id),
					eq(programDayTemplates.isRestDay, false),
				),
			);
		plannedSessionsPerWeek = Number(count ?? 0);
	}

	const windowStart = startOfWeek(new Date());
	windowStart.setDate(windowStart.getDate() - 7 * (weeksBack - 1));

	const rows = await db
		.select({
			sessionId: workoutSessions.id,
			date: workoutSessions.date,
			volume: sql<number>`sum(${workoutSets.weight} * ${workoutSets.reps})`,
		})
		.from(workoutSessions)
		.innerJoin(workoutSets, eq(workoutSets.sessionId, workoutSessions.id))
		.where(
			and(
				eq(workoutSessions.userId, dbUser.id),
				gte(workoutSessions.date, windowStart),
			),
		)
		.groupBy(workoutSessions.id, workoutSessions.date);

	const buckets = new Map<
		string,
		{ volumeKg: number; sessions: number; weekStart: Date }
	>();

	for (const row of rows) {
		const ws = startOfWeek(new Date(row.date));
		const key = ws.toISOString();
		const bucket = buckets.get(key) ?? {
			volumeKg: 0,
			sessions: 0,
			weekStart: ws,
		};
		bucket.volumeKg += Number(row.volume ?? 0);
		bucket.sessions += 1;
		buckets.set(key, bucket);
	}

	const weeks: WeeklyVolumePoint[] = [];
	for (let w = 0; w < weeksBack; w++) {
		const ws = new Date(windowStart);
		ws.setDate(ws.getDate() + 7 * w);
		const key = ws.toISOString();
		const bucket = buckets.get(key);
		weeks.push({
			weekStart: ws.toISOString(),
			weekLabel: ws.toLocaleDateString("en-US", {
				month: "short",
				day: "numeric",
			}),
			volumeKg: Math.round(bucket?.volumeKg ?? 0),
			sessions: bucket?.sessions ?? 0,
		});
	}

	return { weeks, plannedSessionsPerWeek };
}
