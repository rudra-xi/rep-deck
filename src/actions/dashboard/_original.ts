"use server";

import { and, desc, eq, gte, sql } from "drizzle-orm";
import { getCurrentUser } from "@/actions/auth";
import { db } from "@/db";
import {
	bodyMeasurements,
	programDayTemplates,
	programTemplates,
	workoutSessions,
	workoutSets,
} from "@/db/schema";
import { type Big4Key, resolveBig4Key } from "@/lib/big4-mapping";
import { toCapitalized } from "@/lib/to-capitalized";
import { deriveWeekdayShort } from "@/lib/weekday-anchor";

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

export async function getDashboardData() {
	try {
		const { dbUser } = await getCurrentUser();
		if (!dbUser) return null;

		const userId = dbUser.id;

		const [activeProgram] = await db
			.select({
				id: programTemplates.id,
				name: programTemplates.name,
				active: programTemplates.active,
				anchorWeekday: programTemplates.anchorWeekday,
			})
			.from(programTemplates)
			.where(
				and(
					eq(programTemplates.userId, userId),
					eq(programTemplates.active, true),
				),
			)
			.limit(1);

		let sessionsPerWeek = 4;
		if (activeProgram) {
			const daysCount = await db
				.select({ count: sql<number>`count(*)` })
				.from(programDayTemplates)
				.where(
					and(
						eq(programDayTemplates.programId, activeProgram.id),
						eq(programDayTemplates.isRestDay, false),
					),
				);

			const counted = Number(daysCount[0]?.count ?? 0);
			if (counted > 0) sessionsPerWeek = counted;
		}

		const now = new Date();
		const dayOfWeek = now.getDay();
		const startOfWeek = new Date(now);
		startOfWeek.setDate(
			now.getDate() - (dayOfWeek === 0 ? 6 : dayOfWeek - 1),
		);
		startOfWeek.setHours(0, 0, 0, 0);

		const weeklySessions = await db
			.select({ count: sql<number>`count(*)` })
			.from(workoutSessions)
			.where(
				and(
					eq(workoutSessions.userId, userId),
					gte(workoutSessions.date, startOfWeek),
				),
			);

		const sessionsCount = Number(weeklySessions[0]?.count || 0);

		const recentWeights = await db
			.select()
			.from(bodyMeasurements)
			.where(eq(bodyMeasurements.userId, userId))
			.orderBy(desc(bodyMeasurements.date))
			.limit(2);

		const latestWeightRecord = recentWeights[0];
		const previousWeightRecord = recentWeights[1];

		let bodyWeightTrend: KpiTrendShape | undefined;

		if (latestWeightRecord && previousWeightRecord) {
			const currentKg = Number(latestWeightRecord.weightKg);
			const prevKg = Number(previousWeightRecord.weightKg);
			const diff = currentKg - prevKg;
			const absDiff = Math.abs(diff);

			if (currentKg > prevKg) {
				bodyWeightTrend = {
					direction: "up",
					value: `+${absDiff.toFixed(1)} kg`,
					rawDiffKg: absDiff,
				};
			} else if (currentKg < prevKg) {
				bodyWeightTrend = {
					direction: "down",
					value: `-${absDiff.toFixed(1)} kg`,
					rawDiffKg: absDiff,
				};
			} else {
				bodyWeightTrend = {
					direction: "neutral",
					value: "0 kg",
					rawDiffKg: 0,
				};
			}
		}

		const [lastSession] = await db
			.select({
				id: workoutSessions.id,
				date: workoutSessions.date,
				programId: workoutSessions.programId,
				dayIndex: workoutSessions.dayIndex,
			})
			.from(workoutSessions)
			.where(eq(workoutSessions.userId, userId))
			.orderBy(desc(workoutSessions.date))
			.limit(1);

		let lastWorkoutData = null;
		if (lastSession) {
			const topLifts = await db
				.select({
					id: workoutSets.id,
					exercise: workoutSets.exerciseName,
					weightKg: workoutSets.weight,
					reps: workoutSets.reps,
					isPR: workoutSets.isPR,
				})
				.from(workoutSets)
				.where(eq(workoutSets.sessionId, lastSession.id))
				.limit(5);

			const sessionDate = new Date(lastSession.date);
			const formattedDate = sessionDate.toLocaleDateString("en-US", {
				weekday: "long",
				day: "numeric",
				month: "short",
				year: "numeric",
			});

			let sessionProgramName = "Workout Session";
			if (lastSession.programId) {
				const [program] = await db
					.select({ name: programTemplates.name })
					.from(programTemplates)
					.where(eq(programTemplates.id, lastSession.programId))
					.limit(1);

				if (program) {
					sessionProgramName = toCapitalized(program.name);
				}
			}

			lastWorkoutData = {
				id: lastSession.id,
				date: formattedDate,
				programName: sessionProgramName,
				topLifts: topLifts.map((lift) => ({
					...lift,
					exercise: toCapitalized(lift.exercise),
					isPR: lift.isPR || false,
				})),
			};
		}

		const thirtyDaysAgo = new Date();
		thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

		const recentBig4Sets = await db
			.select({
				exercise: workoutSets.exerciseName,
				weight: workoutSets.weight,
				reps: workoutSets.reps,
				rpe: workoutSets.rpe,
				date: workoutSessions.date,
			})
			.from(workoutSets)
			.innerJoin(
				workoutSessions,
				eq(workoutSets.sessionId, workoutSessions.id),
			)
			.where(
				and(
					eq(workoutSessions.userId, userId),
					gte(workoutSessions.date, thirtyDaysAgo),
				),
			)
			.orderBy(desc(workoutSessions.date));

		const setsByKey: Record<Big4Key, typeof recentBig4Sets> = {
			squat: [],
			bench: [],
			deadlift: [],
			ohp: [],
		};

		for (const s of recentBig4Sets) {
			const key = resolveBig4Key(s.exercise);
			if (key) setsByKey[key].push(s);
		}

		for (const key of Object.keys(setsByKey) as Big4Key[]) {
			setsByKey[key].sort((a, b) => {
				const diff = Number(b.weight) - Number(a.weight);
				if (diff !== 0) return diff;
				return new Date(b.date).getTime() - new Date(a.date).getTime();
			});
		}

		const trackedLifts: Array<{
			label: string;
			value: string;
			key: Big4Key;
		}> = [
			{
				label: toCapitalized("Bench Press"),
				value: "Bench Press",
				key: "bench",
			},
			{
				label: toCapitalized("Barbell Squat"),
				value: "Barbell Squat",
				key: "squat",
			},
			{
				label: toCapitalized("Deadlift"),
				value: "Deadlift",
				key: "deadlift",
			},
			{
				label: toCapitalized("Overhead Press"),
				value: "Overhead Press",
				key: "ohp",
			},
		];

		const dropdownOptions = trackedLifts.map((lift) => {
			const sets = setsByKey[lift.key];

			if (sets.length === 0) {
				return {
					label: lift.label,
					value: lift.value,
					targetValue: "—",
					subtext: "No records",
					rawWeightKg: undefined,
					trend: undefined,
				};
			}

			const bestSet = sets[0];
			const previousSet = sets[1];

			const weightKg = Number(bestSet.weight);
			const reps = bestSet.reps;
			const rpe = bestSet.rpe ? Number(bestSet.rpe) : null;
			const isBodyweight = weightKg <= 0;

			const subtext = rpe
				? `${reps} ${reps === 1 ? "rep" : "reps"} @ RPE ${rpe}`
				: `${reps} ${reps === 1 ? "rep" : "reps"}`;

			let trend: KpiTrendShape | undefined;

			if (!isBodyweight && previousSet) {
				const prevWeight = Number(previousSet.weight);
				const diff = weightKg - prevWeight;
				const absDiff = Math.abs(diff);

				if (diff > 0) {
					trend = {
						direction: "up",
						value: `+${absDiff} kg`,
						rawDiffKg: absDiff,
					};
				} else if (diff < 0) {
					trend = {
						direction: "down",
						value: `-${absDiff} kg`,
						rawDiffKg: absDiff,
					};
				} else {
					trend = {
						direction: "neutral",
						value: "0 kg",
						rawDiffKg: 0,
					};
				}
			}

			return {
				label: lift.label,
				value: lift.value,
				targetValue: isBodyweight ? `BW × ${reps}` : `${weightKg} kg`,
				rawWeightKg: isBodyweight ? undefined : weightKg,
				subtext,
				trend,
			};
		});

		const sixtyDaysAgo = new Date();
		sixtyDaysAgo.setDate(sixtyDaysAgo.getDate() - 60);

		const liftKeys: Big4Key[] = ["squat", "bench", "deadlift", "ohp"];

		const strengthSets = await db
			.select({
				exercise: workoutSets.exerciseName,
				weight: workoutSets.weight,
				reps: workoutSets.reps,
				isPR: workoutSets.isPR,
				date: workoutSessions.date,
			})
			.from(workoutSets)
			.innerJoin(
				workoutSessions,
				eq(workoutSets.sessionId, workoutSessions.id),
			)
			.where(
				and(
					eq(workoutSessions.userId, userId),
					gte(workoutSessions.date, sixtyDaysAgo),
				),
			)
			.orderBy(desc(workoutSessions.date));

		const groupedByDate: Record<
			string,
			Partial<
				Record<
					Big4Key,
					{
						weight: number; // e1RM
						actual: number; // actual top-set weight
						reps: number;
						isPR: boolean;
					}
				>
			>
		> = {};

		strengthSets.forEach((set) => {
			const liftKey = resolveBig4Key(set.exercise);
			if (!liftKey) return;

			const dateKey = new Date(set.date).toLocaleDateString("en-US", {
				year: "numeric",
				month: "short",
				day: "numeric",
			});

			if (!groupedByDate[dateKey]) {
				groupedByDate[dateKey] = {};
			}

			const estimated1RM =
				Number(set.weight) * (1 + Number(set.reps) / 30);
			const existing = groupedByDate[dateKey][liftKey];

			if (!existing || estimated1RM > existing.weight) {
				groupedByDate[dateKey][liftKey] = {
					weight: estimated1RM,
					actual: Number(set.weight),
					reps: set.reps,
					isPR: set.isPR || false,
				};
			}
		});

		const strengthTrendData: StrengthTrendDataPoint[] = Object.entries(
			groupedByDate,
		)
			.map(([date, lifts]) => {
				const point: StrengthTrendDataPoint = {
					date,
					prs: {},
				};

				liftKeys.forEach((key) => {
					const liftData = lifts[key];
					if (liftData) {
						point[key] = Math.round(liftData.weight); // e1RM
						point[`${key}Weight`] = Math.round(liftData.actual); // actual top set
						point[`${key}Reps`] = liftData.reps;
						if (liftData.isPR && point.prs) {
							point.prs[key] = true;
						}
					}
				});

				return point;
			})
			.sort(
				(a, b) =>
					new Date(a.date).getTime() - new Date(b.date).getTime(),
			);

		const kpis = {
			program: {
				id: "program",
				label: "Program",
				value: activeProgram?.name
					? toCapitalized(activeProgram.name)
					: "None",
				subtext: activeProgram ? "Active" : "No active program",
				action: { href: "/plans", label: "View Plans" },
			},
			sessionsThisWeek: {
				id: "sessions",
				label: "Sessions this week",
				value: String(sessionsCount),
				subtext: `Target: ${sessionsPerWeek}`,
			},
			bestLift: {
				id: "best-lift",
				label: "Best Lift",
				value: dropdownOptions[0]?.targetValue ?? "—",
				rawWeightKg: dropdownOptions[0]?.rawWeightKg,
				subtext: dropdownOptions[0]?.subtext ?? "No data logged",
				trend: dropdownOptions[0]?.trend,
				dropdownOptions,
			},
			bodyWeight: {
				id: "body-weight",
				label: "Body weight",
				value: latestWeightRecord?.weightKg
					? `${latestWeightRecord.weightKg} kg`
					: "—",
				rawWeightKg: latestWeightRecord?.weightKg
					? Number(latestWeightRecord.weightKg)
					: undefined,
				subtext: latestWeightRecord
					? new Date(latestWeightRecord.date).toLocaleDateString(
							"en-US",
							{
								day: "numeric",
								month: "short",
								year: "numeric",
							},
						)
					: "No records",
				trend: bodyWeightTrend,
				action: { href: "/metrics", label: "View Metrics" },
			},
		};

		return {
			kpis,
			lastWorkout: lastWorkoutData,
			strengthTrend: strengthTrendData,
		};
	} catch (error) {
		console.error("Error fetching dashboard data:", error);
		return null;
	}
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

function startOfWeek(d: Date): Date {
	const out = new Date(d);
	const dow = out.getDay();
	out.setDate(out.getDate() - (dow === 0 ? 6 : dow - 1));
	out.setHours(0, 0, 0, 0);
	return out;
}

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
