import "dotenv/config";
import { eq } from "drizzle-orm";
import {
	bodyMeasurements,
	db,
	exerciseTemplates,
	programDayTemplates,
	programTemplates,
	userGoals,
	users,
	workoutSessions,
	workoutSets,
} from "./index";

const USER_ID = process.env.SEED_USER_ID;

if (!USER_ID) {
	console.error("❌ SEED_USER_ID is not set. Add it to .env");
	process.exit(1);
}

const SEED_USER_ID: string = USER_ID;

const daysAgo = (n: number, hour = 18, minute = 0) => {
	const d = new Date();
	d.setDate(d.getDate() - n);
	d.setHours(hour, minute, 0, 0);
	return d;
};

function rand(seed: number): number {
	const x = Math.sin(seed * 12.9898 + 78.233) * 43758.5453;
	return x - Math.floor(x);
}

async function seedUser() {
	await db.delete(users).where(eq(users.id, SEED_USER_ID));

	await db.insert(users).values({
		id: SEED_USER_ID,
		email: "seed@repdeck.local",
		name: "Dummy Data",
		avatarSeed: `thumb-${SEED_USER_ID.slice(0, 8)}`,
		weightUnit: "kg",
		measurementUnit: "in",
	});
	console.log("✓ User seeded");
}

async function seedPrograms() {
	await db
		.delete(programTemplates)
		.where(eq(programTemplates.userId, SEED_USER_ID));

	// ─── v1 — Base Builder (archived) ───────────────────────────────────
	const [v1] = await db
		.insert(programTemplates)
		.values({
			userId: SEED_USER_ID,
			name: "Base Builder",
			version: 1,
			startDate: daysAgo(330),
			endDate: daysAgo(210),
			anchorWeekday: 1, // Monday
			active: false,
		})
		.returning();

	const [v1d1] = await db
		.insert(programDayTemplates)
		.values({ programId: v1.id, dayIndex: 1, label: "Chest & Shoulders" })
		.returning();
	const [v1d2] = await db
		.insert(programDayTemplates)
		.values({ programId: v1.id, dayIndex: 2, label: "Back & Biceps" })
		.returning();
	const [v1d3] = await db
		.insert(programDayTemplates)
		.values({ programId: v1.id, dayIndex: 3, label: "Legs & Core" })
		.returning();

	await db.insert(exerciseTemplates).values([
		{
			programDayId: v1d1.id,
			name: "Bench Press",
			type: "Chest",
			order: 1,
			targetSets: 4,
			targetRepRange: "8-10",
		},
		{
			programDayId: v1d1.id,
			name: "Incline Dumbbell Press",
			type: "Chest",
			order: 2,
			targetSets: 3,
			targetRepRange: "10-12",
		},
		{
			programDayId: v1d1.id,
			name: "Cable Flyes",
			type: "Chest",
			order: 3,
			targetSets: 3,
			targetRepRange: "12-15",
		},
		{
			programDayId: v1d1.id,
			name: "Overhead Press",
			type: "Shoulders",
			order: 4,
			targetSets: 3,
			targetRepRange: "8-10",
		},
		{
			programDayId: v1d1.id,
			name: "Lateral Raise",
			type: "Shoulders",
			order: 5,
			targetSets: 4,
			targetRepRange: "12-15",
		},
		{
			programDayId: v1d2.id,
			name: "Barbell Row",
			type: "Back",
			order: 1,
			targetSets: 4,
			targetRepRange: "8-10",
		},
		{
			programDayId: v1d2.id,
			name: "Lat Pulldown",
			type: "Back",
			order: 2,
			targetSets: 3,
			targetRepRange: "10-12",
		},
		{
			programDayId: v1d2.id,
			name: "Dumbbell Row",
			type: "Back",
			order: 3,
			targetSets: 3,
			targetRepRange: "10-12",
		},
		{
			programDayId: v1d2.id,
			name: "Barbell Curl",
			type: "Biceps",
			order: 4,
			targetSets: 4,
			targetRepRange: "10-12",
		},
		{
			programDayId: v1d2.id,
			name: "Face Pull",
			type: "Shoulders",
			order: 5,
			targetSets: 3,
			targetRepRange: "15-20",
		},
		{
			programDayId: v1d3.id,
			name: "Barbell Squat",
			type: "Legs",
			order: 1,
			targetSets: 4,
			targetRepRange: "8-10",
		},
		{
			programDayId: v1d3.id,
			name: "Romanian Deadlift",
			type: "Legs",
			order: 2,
			targetSets: 3,
			targetRepRange: "10-12",
		},
		{
			programDayId: v1d3.id,
			name: "Leg Press",
			type: "Legs",
			order: 3,
			targetSets: 3,
			targetRepRange: "10-12",
		},
		{
			programDayId: v1d3.id,
			name: "Leg Curl",
			type: "Legs",
			order: 4,
			targetSets: 3,
			targetRepRange: "12-15",
		},
		{
			programDayId: v1d3.id,
			name: "Calf Raise",
			type: "Legs",
			order: 5,
			targetSets: 4,
			targetRepRange: "15-20",
		},
	]);

	// ─── v2 — Hypertrophy Focus (archived) ──────────────────────────────
	const [v2] = await db
		.insert(programTemplates)
		.values({
			userId: SEED_USER_ID,
			name: "Hypertrophy Focus",
			version: 2,
			startDate: daysAgo(210),
			endDate: daysAgo(90),
			anchorWeekday: 1,
			active: false,
		})
		.returning();

	const [v2d1] = await db
		.insert(programDayTemplates)
		.values({ programId: v2.id, dayIndex: 1, label: "Push A" })
		.returning();
	const [v2d2] = await db
		.insert(programDayTemplates)
		.values({ programId: v2.id, dayIndex: 2, label: "Pull A" })
		.returning();
	const [v2d3] = await db
		.insert(programDayTemplates)
		.values({ programId: v2.id, dayIndex: 3, label: "Legs A" })
		.returning();
	const [v2d4] = await db
		.insert(programDayTemplates)
		.values({ programId: v2.id, dayIndex: 4, label: "Push B" })
		.returning();
	const [v2d5] = await db
		.insert(programDayTemplates)
		.values({ programId: v2.id, dayIndex: 5, label: "Pull B" })
		.returning();

	await db.insert(exerciseTemplates).values([
		{
			programDayId: v2d1.id,
			name: "Incline Bench Press",
			type: "Chest",
			order: 1,
			targetSets: 4,
			targetRepRange: "8-10",
		},
		{
			programDayId: v2d1.id,
			name: "Dumbbell Flyes",
			type: "Chest",
			order: 2,
			targetSets: 3,
			targetRepRange: "12-15",
		},
		{
			programDayId: v2d1.id,
			name: "Seated Dumbbell Press",
			type: "Shoulders",
			order: 3,
			targetSets: 4,
			targetRepRange: "10-12",
		},
		{
			programDayId: v2d1.id,
			name: "Lateral Raise",
			type: "Shoulders",
			order: 4,
			targetSets: 4,
			targetRepRange: "15-20",
		},
		{
			programDayId: v2d1.id,
			name: "Tricep Pushdown",
			type: "Triceps",
			order: 5,
			targetSets: 3,
			targetRepRange: "12-15",
		},
		{
			programDayId: v2d2.id,
			name: "Weighted Pull-Up",
			type: "Back",
			order: 1,
			targetSets: 4,
			targetRepRange: "6-8",
		},
		{
			programDayId: v2d2.id,
			name: "Cable Row",
			type: "Back",
			order: 2,
			targetSets: 4,
			targetRepRange: "10-12",
		},
		{
			programDayId: v2d2.id,
			name: "Dumbbell Row",
			type: "Back",
			order: 3,
			targetSets: 3,
			targetRepRange: "10-12",
		},
		{
			programDayId: v2d2.id,
			name: "Hammer Curl",
			type: "Biceps",
			order: 4,
			targetSets: 3,
			targetRepRange: "10-12",
		},
		{
			programDayId: v2d2.id,
			name: "Face Pull",
			type: "Shoulders",
			order: 5,
			targetSets: 3,
			targetRepRange: "15-20",
		},
		{
			programDayId: v2d3.id,
			name: "Barbell Squat",
			type: "Legs",
			order: 1,
			targetSets: 4,
			targetRepRange: "8-10",
		},
		{
			programDayId: v2d3.id,
			name: "Romanian Deadlift",
			type: "Legs",
			order: 2,
			targetSets: 3,
			targetRepRange: "10-12",
		},
		{
			programDayId: v2d3.id,
			name: "Leg Press",
			type: "Legs",
			order: 3,
			targetSets: 4,
			targetRepRange: "12-15",
		},
		{
			programDayId: v2d3.id,
			name: "Leg Extension",
			type: "Legs",
			order: 4,
			targetSets: 3,
			targetRepRange: "15-20",
		},
		{
			programDayId: v2d3.id,
			name: "Calf Raise",
			type: "Legs",
			order: 5,
			targetSets: 4,
			targetRepRange: "15-20",
		},
		{
			programDayId: v2d4.id,
			name: "Flat Bench Press",
			type: "Chest",
			order: 1,
			targetSets: 4,
			targetRepRange: "8-10",
		},
		{
			programDayId: v2d4.id,
			name: "Cable Flyes",
			type: "Chest",
			order: 2,
			targetSets: 3,
			targetRepRange: "12-15",
		},
		{
			programDayId: v2d4.id,
			name: "Overhead Press",
			type: "Shoulders",
			order: 3,
			targetSets: 3,
			targetRepRange: "8-10",
		},
		{
			programDayId: v2d4.id,
			name: "Dumbbell Lateral Raise",
			type: "Shoulders",
			order: 4,
			targetSets: 4,
			targetRepRange: "15-20",
		},
		{
			programDayId: v2d4.id,
			name: "Skull Crushers",
			type: "Triceps",
			order: 5,
			targetSets: 3,
			targetRepRange: "10-12",
		},
		{
			programDayId: v2d5.id,
			name: "Lat Pulldown",
			type: "Back",
			order: 1,
			targetSets: 4,
			targetRepRange: "10-12",
		},
		{
			programDayId: v2d5.id,
			name: "Barbell Row",
			type: "Back",
			order: 2,
			targetSets: 4,
			targetRepRange: "8-10",
		},
		{
			programDayId: v2d5.id,
			name: "Reverse Flyes",
			type: "Shoulders",
			order: 3,
			targetSets: 3,
			targetRepRange: "15-20",
		},
		{
			programDayId: v2d5.id,
			name: "Barbell Curl",
			type: "Biceps",
			order: 4,
			targetSets: 4,
			targetRepRange: "10-12",
		},
		{
			programDayId: v2d5.id,
			name: "Hanging Leg Raises",
			type: "Core",
			order: 5,
			targetSets: 3,
			targetRepRange: "12-15",
		},
	]);

	// ─── v3 — Peak Performance (active) ─────────────────────────────────
	const [v3] = await db
		.insert(programTemplates)
		.values({
			userId: SEED_USER_ID,
			name: "Peak Performance",
			version: 3,
			startDate: daysAgo(90),
			anchorWeekday: 1,
			active: true,
		})
		.returning();

	const [v3d1] = await db
		.insert(programDayTemplates)
		.values({ programId: v3.id, dayIndex: 1, label: "Max Effort Push" })
		.returning();
	const [v3d2] = await db
		.insert(programDayTemplates)
		.values({ programId: v3.id, dayIndex: 2, label: "Max Effort Pull" })
		.returning();
	const [v3d3] = await db
		.insert(programDayTemplates)
		.values({ programId: v3.id, dayIndex: 3, label: "Squat Focus" })
		.returning();
	const [v3d4] = await db
		.insert(programDayTemplates)
		.values({
			programId: v3.id,
			dayIndex: 4,
			label: "Active Recovery",
			isRestDay: true,
		})
		.returning();
	const [v3d5] = await db
		.insert(programDayTemplates)
		.values({ programId: v3.id, dayIndex: 5, label: "Volume Push" })
		.returning();
	const [v3d6] = await db
		.insert(programDayTemplates)
		.values({ programId: v3.id, dayIndex: 6, label: "Deadlift Focus" })
		.returning();

	await db.insert(exerciseTemplates).values([
		{
			programDayId: v3d1.id,
			name: "Bench Press",
			type: "Chest",
			order: 1,
			targetSets: 5,
			targetRepRange: "3-5",
		},
		{
			programDayId: v3d1.id,
			name: "Overhead Press",
			type: "Shoulders",
			order: 2,
			targetSets: 4,
			targetRepRange: "4-6",
		},
		{
			programDayId: v3d1.id,
			name: "Incline Dumbbell Press",
			type: "Chest",
			order: 3,
			targetSets: 3,
			targetRepRange: "8-10",
		},
		{
			programDayId: v3d1.id,
			name: "Cable Flyes",
			type: "Chest",
			order: 4,
			targetSets: 3,
			targetRepRange: "12-15",
		},
		{
			programDayId: v3d1.id,
			name: "Tricep Pushdown",
			type: "Triceps",
			order: 5,
			targetSets: 3,
			targetRepRange: "10-12",
		},
		{
			programDayId: v3d2.id,
			name: "Deadlift",
			type: "Back",
			order: 1,
			targetSets: 5,
			targetRepRange: "3-5",
		},
		{
			programDayId: v3d2.id,
			name: "Barbell Row",
			type: "Back",
			order: 2,
			targetSets: 4,
			targetRepRange: "5-6",
		},
		{
			programDayId: v3d2.id,
			name: "Weighted Pull-Up",
			type: "Back",
			order: 3,
			targetSets: 3,
			targetRepRange: "6-8",
		},
		{
			programDayId: v3d2.id,
			name: "Barbell Curl",
			type: "Biceps",
			order: 4,
			targetSets: 3,
			targetRepRange: "8-10",
		},
		{
			programDayId: v3d2.id,
			name: "Hanging Leg Raises",
			type: "Core",
			order: 5,
			targetSets: 3,
			targetRepRange: "12-15",
		},
		{
			programDayId: v3d3.id,
			name: "Barbell Squat",
			type: "Legs",
			order: 1,
			targetSets: 5,
			targetRepRange: "3-5",
		},
		{
			programDayId: v3d3.id,
			name: "Romanian Deadlift",
			type: "Legs",
			order: 2,
			targetSets: 3,
			targetRepRange: "8-10",
		},
		{
			programDayId: v3d3.id,
			name: "Lateral Raise",
			type: "Shoulders",
			order: 3,
			targetSets: 4,
			targetRepRange: "12-15",
		},
		{
			programDayId: v3d3.id,
			name: "Leg Curl",
			type: "Legs",
			order: 4,
			targetSets: 3,
			targetRepRange: "10-12",
		},
		{
			programDayId: v3d5.id,
			name: "Incline Bench Press",
			type: "Chest",
			order: 1,
			targetSets: 4,
			targetRepRange: "8-10",
		},
		{
			programDayId: v3d5.id,
			name: "Dumbbell Row",
			type: "Back",
			order: 2,
			targetSets: 4,
			targetRepRange: "10-12",
		},
		{
			programDayId: v3d5.id,
			name: "Face Pull",
			type: "Shoulders",
			order: 3,
			targetSets: 4,
			targetRepRange: "15-20",
		},
		{
			programDayId: v3d5.id,
			name: "Hammer Curl",
			type: "Biceps",
			order: 4,
			targetSets: 3,
			targetRepRange: "10-12",
		},
		{
			programDayId: v3d5.id,
			name: "Cable Row",
			type: "Back",
			order: 5,
			targetSets: 3,
			targetRepRange: "12-15",
		},
		{
			programDayId: v3d6.id,
			name: "Front Squat",
			type: "Legs",
			order: 1,
			targetSets: 4,
			targetRepRange: "6-8",
		},
		{
			programDayId: v3d6.id,
			name: "Leg Press",
			type: "Legs",
			order: 2,
			targetSets: 3,
			targetRepRange: "10-12",
		},
		{
			programDayId: v3d6.id,
			name: "Calf Raise",
			type: "Legs",
			order: 3,
			targetSets: 4,
			targetRepRange: "12-15",
		},
		{
			programDayId: v3d6.id,
			name: "Leg Extension",
			type: "Legs",
			order: 4,
			targetSets: 3,
			targetRepRange: "12-15",
		},
	]);

	console.log("✓ Programs seeded:");
	console.log("  • v1 — Base Builder (archived, Mon-anchored)");
	console.log("  • v2 — Hypertrophy Focus (archived, Mon-anchored)");
	console.log("  • v3 — Peak Performance (active, Mon-anchored)");

	return {
		v3,
		v3Days: { d1: v3d1, d2: v3d2, d3: v3d3, d4: v3d4, d5: v3d5, d6: v3d6 },
	};
}

// `ProgramTemplate` is inferred from the schema; using the type keeps the
// `seedWorkouts` signature honest without `any`.
type ProgramRow = typeof programTemplates.$inferSelect;

const LIFT_TARGETS = {
	squat: { start: 95, end: 142.5, step: 2.5, jitter: 0.03, deloadEvery: 20 },
	bench: { start: 65, end: 92.5, step: 2.5, jitter: 0.035, deloadEvery: 22 },
	deadlift: { start: 125, end: 180, step: 5, jitter: 0.04, deloadEvery: 18 },
	ohp: { start: 45, end: 60, step: 1.25, jitter: 0.045, deloadEvery: 24 },
};

function targetWeight(
	lift: "squat" | "bench" | "deadlift" | "ohp",
	sessionIndex: number,
	totalSessions: number,
): { weight: number; isDeload: boolean } {
	const cfg = LIFT_TARGETS[lift];
	const progress = sessionIndex / totalSessions;

	const trend = cfg.start + (cfg.end - cfg.start) * progress;

	const isDeload =
		cfg.deloadEvery > 0 &&
		sessionIndex > 0 &&
		sessionIndex % cfg.deloadEvery === 0;

	const jitterRoll = (rand(sessionIndex * 3 + lift.length * 7) - 0.5) * 2;
	let w = trend * (1 + cfg.jitter * jitterRoll);

	if (!isDeload && rand(sessionIndex * 7 + 13) < 0.12) {
		w -= cfg.step;
	}

	if (rand(sessionIndex * 11 + 5) < 0.05) {
		w *= 0.95;
	}

	if (isDeload) {
		w *= 0.9;
	}

	w = Math.round(w / 2.5) * 2.5;

	return { weight: w, isDeload };
}

// Epley formula — same one the app uses in checkIfPR.
function estimate1RM(weight: number, reps: number): number {
	if (reps <= 1) return weight;
	return weight * (1 + reps / 30);
}

async function seedWorkouts(programIds: { v3: ProgramRow }) {
	await db
		.delete(workoutSessions)
		.where(eq(workoutSessions.userId, SEED_USER_ID));

	const TOTAL_SESSIONS = 120;
	const START_DAYS_AGO = 168;

	const dayCycle = [
		{ dayIndex: 1, label: "Max Effort Push" },
		{ dayIndex: 2, label: "Max Effort Pull" },
		{ dayIndex: 3, label: "Squat Focus" },
		{ dayIndex: 5, label: "Volume Push" },
		{ dayIndex: 6, label: "Deadlift Focus" },
	];

	const setsToInsert: (typeof workoutSets.$inferInsert)[] = [];
	let actualSessions = 0;
	const liftCounters = { squat: 0, bench: 0, deadlift: 0, ohp: 0 };

	// Running max estimated 1RM per exercise name. This is what drives
	// real PR detection — the same semantic the app's checkIfPR *should*
	// run on save. (Note: `finishWorkoutSession` currently compares every
	// set in a session against the same pre-session baseline, so all sets
	// above the old max get flagged. This seed does the correct thing —
	// update the running max as sets are generated.)
	const maxE1RMByExercise: Record<string, number> = {};

	for (let i = 0; i < TOTAL_SESSIONS; i++) {
		const daysBack = Math.floor(START_DAYS_AGO - i * 1.4);
		if (daysBack < 0) break;

		const cycle = dayCycle[i % dayCycle.length];
		const sessionDate = daysAgo(daysBack, 17 + (i % 4), (i * 13) % 60);

		if (sessionDate > new Date()) continue;

		const [session] = await db
			.insert(workoutSessions)
			.values({
				userId: SEED_USER_ID,
				programId: programIds.v3.id,
				dayIndex: cycle.dayIndex,
				date: sessionDate,
				notes:
					i % 11 === 0
						? "Everything felt dialed in today. Bar speed was crisp."
						: i % 15 === 0
							? "Tight hips going into squats — spent extra time on warm-up."
							: i % 19 === 0
								? "New PR on the main lift! Felt like I had more in the tank."
								: i % 23 === 0
									? "Short on sleep. Kept volume moderate and called it early."
									: i % 27 === 0
										? "Gym was packed — had to adjust rest times. Still got the work in."
										: null,
			})
			.returning();

		const setsForDay = generateSetsForDay(
			cycle.dayIndex,
			i,
			TOTAL_SESSIONS,
			liftCounters,
			maxE1RMByExercise,
			session.id,
		);
		setsToInsert.push(...setsForDay);
		actualSessions++;
	}

	if (setsToInsert.length > 0) {
		const CHUNK = 200;
		for (let i = 0; i < setsToInsert.length; i += CHUNK) {
			await db
				.insert(workoutSets)
				.values(setsToInsert.slice(i, i + CHUNK));
		}
	}

	console.log(
		`✓ Workouts seeded (${actualSessions} sessions, ${setsToInsert.length} sets)`,
	);
}

function generateSetsForDay(
	dayIndex: number,
	sessionIndex: number,
	totalSessions: number,
	liftCounters: {
		squat: number;
		bench: number;
		deadlift: number;
		ohp: number;
	},
	maxE1RMByExercise: Record<string, number>,
	sessionId: string,
): (typeof workoutSets.$inferInsert)[] {
	const sets: (typeof workoutSets.$inferInsert)[] = [];

	const pushExercise = (
		exerciseName: string,
		setsCount: number,
		reps: number,
		opts: {
			lift?: "squat" | "bench" | "deadlift" | "ohp";
			baseWeight?: number;
		} = {},
	) => {
		for (let s = 1; s <= setsCount; s++) {
			let weight: number;

			if (opts.lift) {
				const liftIdx = liftCounters[opts.lift];
				const totalLiftSessions = Math.floor(totalSessions / 5);
				const result = targetWeight(
					opts.lift,
					liftIdx,
					totalLiftSessions,
				);
				weight = result.weight;
			} else {
				const base = opts.baseWeight ?? 20;
				const progressionStep = 1.5;
				const steps = Math.floor(sessionIndex / 5);
				weight = base + steps * progressionStep;
				const jit =
					(rand(sessionIndex * 5 + exerciseName.length) - 0.5) * 2;
				weight *= 1 + 0.035 * jit;
				weight = Math.round(weight / 1.25) * 1.25;
			}

			const currentE1RM = estimate1RM(weight, reps);
			const previousMax = maxE1RMByExercise[exerciseName] ?? 0;
			const isPR = currentE1RM > previousMax;

			if (isPR) {
				maxE1RMByExercise[exerciseName] = currentE1RM;
			}

			const rpe =
				s === setsCount ? 8.5 : s === setsCount - 1 ? 8 : 7 + s * 0.3;

			sets.push({
				sessionId,
				exerciseName,
				setNumber: s,
				weight,
				reps,
				rpe: Number(rpe.toFixed(1)),
				notes: null,
				isPR,
			});
		}

		if (opts.lift) {
			liftCounters[opts.lift]++;
		}
	};

	if (dayIndex === 1) {
		pushExercise("Bench Press", 5, 4, { lift: "bench" });
		pushExercise("Overhead Press", 4, 5, { lift: "ohp" });
		pushExercise("Incline Dumbbell Press", 3, 9, { baseWeight: 28 });
		pushExercise("Cable Flyes", 3, 13, { baseWeight: 14 });
		pushExercise("Tricep Pushdown", 3, 11, { baseWeight: 27 });
	} else if (dayIndex === 2) {
		pushExercise("Deadlift", 5, 4, { lift: "deadlift" });
		pushExercise("Barbell Row", 4, 6, { baseWeight: 72 });
		pushExercise("Weighted Pull-Up", 3, 7, { baseWeight: 8 });
		pushExercise("Barbell Curl", 3, 9, { baseWeight: 34 });
		pushExercise("Hanging Leg Raises", 3, 14, { baseWeight: 0 });
	} else if (dayIndex === 3) {
		pushExercise("Barbell Squat", 5, 4, { lift: "squat" });
		pushExercise("Romanian Deadlift", 3, 9, { baseWeight: 88 });
		pushExercise("Lateral Raise", 4, 13, { baseWeight: 11 });
		pushExercise("Leg Curl", 3, 11, { baseWeight: 42 });
	} else if (dayIndex === 5) {
		pushExercise("Incline Bench Press", 4, 9, { baseWeight: 60 });
		pushExercise("Dumbbell Row", 4, 11, { baseWeight: 36 });
		pushExercise("Face Pull", 4, 17, { baseWeight: 24 });
		pushExercise("Hammer Curl", 3, 11, { baseWeight: 16 });
		pushExercise("Cable Row", 3, 13, { baseWeight: 52 });
	} else if (dayIndex === 6) {
		pushExercise("Front Squat", 4, 7, { baseWeight: 76 });
		pushExercise("Leg Press", 3, 11, { baseWeight: 170 });
		pushExercise("Calf Raise", 4, 13, { baseWeight: 64 });
		pushExercise("Leg Extension", 3, 13, { baseWeight: 48 });
	}

	return sets;
}

async function seedMeasurements() {
	await db
		.delete(bodyMeasurements)
		.where(eq(bodyMeasurements.userId, SEED_USER_ID));

	const entries: (typeof bodyMeasurements.$inferInsert)[] = [];
	const WEEKS = 24;
	const START_DAYS_AGO = 168;

	for (let w = 0; w <= WEEKS; w++) {
		const daysBack = START_DAYS_AGO - w * 7;
		if (daysBack < 0) break;

		const progress = w / WEEKS;

		const weightNoise = (rand(w * 3 + 1) - 0.5) * 0.5;
		const weightKg = 82 - progress * 6 + weightNoise;

		const bfNoise = (rand(w * 5 + 3) - 0.5) * 0.35;
		const bodyFatPercent = 20 - progress * 6.5 + bfNoise;

		const noise = () => (rand(w * 7 + 11) - 0.5) * 0.18;

		entries.push({
			userId: SEED_USER_ID,
			date: daysAgo(daysBack, 7 + (w % 2), (w * 17) % 40),
			weightKg: Number(weightKg.toFixed(1)),
			bodyFatPercent: Number(bodyFatPercent.toFixed(1)),
			armsIn: Number((15.2 + progress * 1.4 + noise() * 0.3).toFixed(2)),
			forearmsIn: Number(
				(12.5 + progress * 0.7 + noise() * 0.2).toFixed(2),
			),
			thighsIn: Number(
				(23.0 + progress * 1.8 + noise() * 0.4).toFixed(2),
			),
			chestIn: Number((40.2 + progress * 1.3 + noise() * 0.3).toFixed(2)),
			waistIn: Number(
				(34.5 - progress * 1.8 + noise() * 0.25).toFixed(2),
			),
			hipsIn: Number((38.2 - progress * 0.7 + noise() * 0.2).toFixed(2)),
			notes:
				w === 0
					? "Baseline measurements. Time to get after it."
					: w % 8 === 0
						? "Morning check-in, fasted. Feeling leaner."
						: w % 12 === 0
							? "Waist is tightening up — abs starting to peek through."
							: w % 18 === 0
								? "Clothes fitting differently. Good progress this block."
								: null,
		});
	}

	await db.insert(bodyMeasurements).values(entries);
	console.log(`✓ Measurements seeded (${entries.length} entries)`);
}

// ─── Goals ─────────────────────────────────────────────────────────────
//
// Sample goals matching the seeded data:
//   - Bench e1RM started around 65 kg, peaked near 92.5 kg. A target of
//     100 kg is ambitious but realistic.
//   - Deadlift e1RM went 125 → 180 kg. A 185 kg target is close.
//   - Bodyweight went 82 → 76 kg over 24 weeks. A "cut to 74 kg" goal
//     is a continuation of the same trend.
//
// We intentionally *don't* set `completedAt` — the goal tracker should
// show these as active so the Progress page has something to render.
// The bench goal will look "on track" (progress ~70%), the deadlift goal
// will be ~90% done, and the bodyweight goal will be ~66% of the way to
// its 6 kg drop target.
async function seedGoals() {
	await db.delete(userGoals).where(eq(userGoals.userId, SEED_USER_ID));

	const entries: (typeof userGoals.$inferInsert)[] = [
		{
			userId: SEED_USER_ID,
			title: "Bench 100 kg",
			targetType: "lift",
			metricKey: "bench",
			startingValue: 65,
			targetValue: 100,
			direction: "increase",
			targetDate: daysAgo(-30), // 30 days from now
		},
		{
			userId: SEED_USER_ID,
			title: "Deadlift 185 kg",
			targetType: "lift",
			metricKey: "deadlift",
			startingValue: 125,
			targetValue: 185,
			direction: "increase",
			targetDate: daysAgo(-60),
		},
		{
			userId: SEED_USER_ID,
			title: "Cut to 74 kg",
			targetType: "bodyweight",
			metricKey: null,
			startingValue: 82,
			targetValue: 74,
			direction: "decrease",
			targetDate: daysAgo(-90),
		},
	];

	await db.insert(userGoals).values(entries);
	console.log(`✓ Goals seeded (${entries.length} entries)`);
}

async function seed() {
	console.log("\n🌱 Seeding fresh photoshoot data...\n");

	// `seedUser` cascades — deleting the user row wipes goals, sessions,
	// sets, programs, and measurements via ON DELETE CASCADE. The explicit
	// deletes in each seeder are belt-and-braces so a partial re-run
	// doesn't leave orphaned rows.
	await seedUser();
	const programIds = await seedPrograms();
	await seedWorkouts(programIds);
	await seedMeasurements();
	await seedGoals();

	console.log("\n✅ Done!\n");
	console.log("Programs:");
	console.log("  v1 — Base Builder          (archived, Mon-anchored)");
	console.log("  v2 — Hypertrophy Focus     (archived, Mon-anchored)");
	console.log("  v3 — Peak Performance      (active, Mon-anchored)\n");
	console.log("Lift anchors (with deloads + jitter):");
	console.log("  • Squat:     95 kg → 142.5 kg");
	console.log("  • Bench:     65 kg →  92.5 kg");
	console.log("  • Deadlift: 125 kg → 180 kg");
	console.log("  • OHP:       45 kg →  60 kg");
	console.log("  • Weight:    82 kg →  76 kg (±0.25 noise)");
	console.log("  • Body fat:  20% →  13.5%\n");
	console.log("Goals:");
	console.log("  • Bench 100 kg       (active, ~70% complete)");
	console.log("  • Deadlift 185 kg    (active, ~90% complete)");
	console.log("  • Cut to 74 kg       (active, ~66% complete)\n");
	console.log("PR detection:");
	console.log("  • Computed from running-max e1RM (Epley) per exercise");
	console.log("  • Note: the seed does this correctly; `checkIfPR` in");
	console.log("    actions/workout.ts still flags all sets above the");
	console.log("    pre-session max, which is a separate bug to fix.\n");

	process.exit(0);
}

seed().catch((e) => {
	console.error("❌ Seed failed:", e);
	process.exit(1);
});
