"use client";

import { FilePlusIcon, MoonIcon } from "@phosphor-icons/react";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { PageTitleCard } from "@/common";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import {
	Empty,
	EmptyContent,
	EmptyDescription,
	EmptyHeader,
	EmptyMedia,
	EmptyTitle,
} from "@/components/ui/empty";

import type { PlanWithStructure } from "@/db/schema";
import {
	useExerciseInputs,
	useExercisePerformance,
	useWorkoutDraft,
} from "@/hooks";
import { dayIndexForDate } from "@/lib/weekday-anchor";
import type { LoggedSet } from "@/types";
import {
	ActiveSessionSummary,
	AddExerciseDialog,
	DaySelector,
	PlannedExercises,
	SessionExercises,
} from "@/workout-log";

interface WorkoutLogClientViewProps {
	initialPlan: PlanWithStructure | null;
}

export default function WorkoutLogClientView({
	initialPlan,
}: WorkoutLogClientViewProps) {
	const {
		loggedSets,
		setLoggedSets,
		notes,
		setNotes,
		selectedDayIndex,
		setSelectedDayIndex,
		sessionDate,
		setSessionDate,
		clearDraft,
	} = useWorkoutDraft(initialPlan?.days?.[0]?.dayIndex || 1);

	const { clearInputs } = useExerciseInputs();

	const [overrodeRestDay, setOverrodeRestDay] = useState(false);
	const lastDateRef = useRef<Date>(sessionDate);

	const scheduledDayIndex = initialPlan
		? dayIndexForDate(
				initialPlan.anchorWeekday,
				sessionDate,
				initialPlan.days.length,
			)
		: null;

	const scheduledDay =
		scheduledDayIndex != null
			? initialPlan?.days.find((d) => d.dayIndex === scheduledDayIndex)
			: null;

	const selectedDay = initialPlan?.days?.find(
		(d) => d.dayIndex === selectedDayIndex,
	);
	const isRestDay = selectedDay?.isRestDay === true;

	useEffect(() => {
		const changed =
			lastDateRef.current.toDateString() !== sessionDate.toDateString();
		if (changed) {
			lastDateRef.current = sessionDate;
			setOverrodeRestDay(false);
		}
	}, [sessionDate]);

	const currentDay = initialPlan?.days?.find(
		(d) => d.dayIndex === selectedDayIndex,
	);

	const shouldLoadExercises = !isRestDay || overrodeRestDay;

	const { performanceMap, isLoading: isLoadingPerformance } =
		useExercisePerformance(
			shouldLoadExercises ? (currentDay?.exercises ?? []) : [],
		);

	useEffect(() => {
		if (!initialPlan) return;

		if (initialPlan.anchorWeekday != null && scheduledDayIndex != null) {
			if (scheduledDay?.isRestDay) {
				setSelectedDayIndex(scheduledDayIndex);
				return;
			}
			setSelectedDayIndex(scheduledDayIndex);
			return;
		}

		const dayExists = initialPlan.days.some(
			(d) => d.dayIndex === selectedDayIndex,
		);
		if (!dayExists && initialPlan.days.length) {
			const firstTraining = initialPlan.days.find((d) => !d.isRestDay);
			setSelectedDayIndex(
				firstTraining?.dayIndex ?? initialPlan.days[0].dayIndex,
			);
		}
	}, [
		sessionDate,
		initialPlan?.id,
		initialPlan?.anchorWeekday,
		scheduledDayIndex,
	]);

	const handleUpdateExerciseNotes = (exerciseName: string, notes: string) => {
		const targetName = exerciseName.trim().toLowerCase();
		setLoggedSets((prev) =>
			prev.map((s) =>
				s.exerciseName.trim().toLowerCase() === targetName
					? { ...s, notes }
					: s,
			),
		);
	};

	const handleAddExerciseSets = (
		newSets: Array<Omit<LoggedSet, "id"> & { templateId?: string }>,
	) => {
		if (!newSets.length) return;

		const targetTemplateId = newSets[0].templateId;
		const exerciseName = newSets[0].exerciseName;

		setLoggedSets((prevSets) => {
			const filtered = prevSets.filter((s) => {
				if (targetTemplateId && s.templateId) {
					return s.templateId !== targetTemplateId;
				}
				return (
					s.exerciseName.trim().toLowerCase() !==
					exerciseName.trim().toLowerCase()
				);
			});

			const formattedSets: LoggedSet[] = newSets.map((s, index) => ({
				...s,
				id: `${s.templateId || s.exerciseName}-${s.setNumber || index + 1}-${Date.now()}`,
			}));

			return [...filtered, ...formattedSets];
		});
	};

	const handleRemoveExerciseSets = (templateId: string) => {
		setLoggedSets((prevSets) =>
			prevSets.filter((s) => s.templateId !== templateId),
		);
	};

	const handleAddLoggedSet = (exerciseName: string) => {
		const targetName = exerciseName.trim().toLowerCase();
		setLoggedSets((prev) => {
			const existing = prev.filter(
				(s) => s.exerciseName.trim().toLowerCase() === targetName,
			);
			const nextNumber =
				existing.reduce(
					(max, s) => Math.max(max, Number(s.setNumber) || 0),
					0,
				) + 1;
			const newSet: LoggedSet = {
				id: crypto.randomUUID(),
				exerciseName,
				setNumber: nextNumber,
				weight: "",
				reps: "",
				rpe: "",
				notes: "",
			};
			return [...prev, newSet];
		});
	};

	const handleUpdateLoggedSet = (
		exerciseName: string,
		setNumber: number,
		patch: Partial<Pick<LoggedSet, "weight" | "reps" | "rpe" | "notes">>,
	) => {
		const targetName = exerciseName.trim().toLowerCase();
		setLoggedSets((prev) =>
			prev.map((s) => {
				if (s.exerciseName.trim().toLowerCase() !== targetName)
					return s;
				const sNum = Number(s.setNumber) || 0;
				if (sNum !== setNumber) return s;
				return { ...s, ...patch };
			}),
		);
	};

	const handleRemoveLoggedSet = (id: string) => {
		setLoggedSets((prev) => prev.filter((s) => s.id !== id));
	};

	const handleClearDraft = () => {
		clearDraft();
		clearInputs();
	};

	if (!initialPlan) {
		return (
			<section className="space-y-6 py-12 text-center max-w-md mx-auto">
				<PageTitleCard
					title="Workout"
					subTitle="Log today's session with your current plan and last lifts"
				/>
				<Empty className="border border-dashed border-border/80 bg-card/30 p-8">
					<EmptyHeader>
						<EmptyMedia className="fc border border-primary/30 bg-primary/10 p-2 text-primary sh0">
							<FilePlusIcon
								className="size-6 text-primary"
								weight="light"
							/>
						</EmptyMedia>
						<EmptyTitle>No Active Plan</EmptyTitle>
						<EmptyDescription>
							No active workout plan found. Please activate a
							training plan from your Plans tab to start logging!
						</EmptyDescription>
					</EmptyHeader>
					<EmptyContent>
						<Button
							nativeButton={false}
							variant="link"
							size="sm"
							className="rounded-none cursor-pointer"
							render={<Link href="/plans">Activate a Plan</Link>}
						/>
					</EmptyContent>
				</Empty>
			</section>
		);
	}

	const datePickerSection = (
		<div className="space-y-3 w-full">
			<DaySelector
				programName={initialPlan.name}
				days={initialPlan.days || []}
				selectedDayIndex={selectedDayIndex}
				anchorWeekday={initialPlan.anchorWeekday}
				date={sessionDate}
				onDateChange={setSessionDate}
				onSelectDay={setSelectedDayIndex}
				scheduledDayIndex={scheduledDayIndex}
				scheduledDayLabel={
					scheduledDay
						? `Day ${scheduledDay.dayIndex} — ${scheduledDay.label}`
						: null
				}
			/>
		</div>
	);

	if (isRestDay && !overrodeRestDay) {
		return (
			<section className="lg:space-y-6 space-y-8">
				<PageTitleCard
					title="Workout Log"
					subTitle="Recovery is part of the program"
				/>

				{datePickerSection}

				<Card size="sm" className="fcard-flat card-ease">
					<Empty className="p-10 sm:p-14 text-center w-full">
						<EmptyHeader>
							<EmptyMedia className="ficon-box-lg">
								<MoonIcon
									className="size-6 text-primary"
									weight="duotone"
								/>
							</EmptyMedia>
							<EmptyTitle className="text-base font-bold fupper text-foreground">
								Rest Day
							</EmptyTitle>
							<EmptyDescription className="text-xs fmuted max-w-sm mx-auto leading-relaxed">
								{selectedDay?.label
									? `${selectedDay.label} is a rest day on this plan.`
									: "Today is a rest day on this plan."}{" "}
								Recover, eat well, sleep. Growth happens between
								sessions.
							</EmptyDescription>
						</EmptyHeader>
						<EmptyContent>
							<Button
								variant="outline"
								size="sm"
								onClick={() => {
									setOverrodeRestDay(true);
									const firstTraining = initialPlan.days.find(
										(d) => !d.isRestDay,
									);
									if (firstTraining) {
										setSelectedDayIndex(
											firstTraining.dayIndex,
										);
									}
								}}
								className="text-xs mt-2"
							>
								Train anyway
							</Button>
						</EmptyContent>
					</Empty>
				</Card>
			</section>
		);
	}

	// Training day view: unchanged from before.
	return (
		<section className="lg:space-y-6 space-y-8">
			<PageTitleCard
				title="Workout Log"
				subTitle="Log today's session — sets, reps, and notes as you train"
			/>

			{datePickerSection}

			<div className="space-y-3 w-full">
				<div className="flex justify-end">
					<AddExerciseDialog
						plannedExercises={currentDay?.exercises || []}
						onAddExercise={handleAddExerciseSets}
					/>
				</div>
				<PlannedExercises
					exercises={currentDay?.exercises || []}
					performanceMap={performanceMap}
					isLoadingPerformance={isLoadingPerformance}
					loggedSets={loggedSets}
					onAddExerciseSets={handleAddExerciseSets}
					onRemoveExerciseSets={handleRemoveExerciseSets}
				/>
				<SessionExercises
					loggedSets={loggedSets}
					plannedExerciseNames={(currentDay?.exercises || []).map(
						(e) => e.name,
					)}
					onUpdateSet={handleUpdateLoggedSet}
					onRemoveSet={handleRemoveLoggedSet}
					onAddSet={handleAddLoggedSet}
					onUpdateNotes={handleUpdateExerciseNotes}
				/>
			</div>

			<div className="space-y-3 w-full">
				<ActiveSessionSummary
					loggedSets={loggedSets}
					notes={notes}
					setNotes={setNotes}
					performanceMap={performanceMap}
					programId={initialPlan.id}
					dayIndex={selectedDayIndex}
					sessionDate={sessionDate}
					onSuccess={handleClearDraft}
				/>
			</div>
		</section>
	);
}
