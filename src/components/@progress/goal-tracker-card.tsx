"use client";

import {
	CheckCircleIcon,
	ClockIcon,
	PencilSimpleIcon,
	PlusIcon,
	TargetIcon,
	TrashIcon,
	TrophyIcon,
} from "@phosphor-icons/react";
import { format } from "date-fns";
import { useState } from "react";
import { CardsHeader, useUnits } from "@/common";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import {
	Empty,
	EmptyContent,
	EmptyDescription,
	EmptyHeader,
	EmptyMedia,
	EmptyTitle,
} from "@/components/ui/empty";
import { Progress } from "@/components/ui/progress";
import { useGoals } from "@/hooks";
import type { Big4Key } from "@/lib/big4-mapping";
import { computePace, etaWeeks } from "@/lib/goal-pace";
import { cn } from "@/lib/utils";
import { GoalTrackerSkeleton } from "@/skeletons";
import type { GoalWithProgress, MeasurementKey } from "@/types/goals";
import { GoalFormDialog } from "./goal-form-dialog";

const MEASUREMENT_LABEL: Record<MeasurementKey, string> = {
	arms: "Biceps",
	forearms: "Forearms",
	thighs: "Quads",
	chest: "Chest",
	waist: "Waist",
	hips: "Hips",
};

const LIFT_LABEL: Record<Big4Key, string> = {
	bench: "Bench",
	squat: "Squat",
	deadlift: "Deadlift",
	ohp: "OHP",
};

type View = "active" | "completed";

interface GoalTrackerCardProps {
	initialData?: GoalWithProgress[];
	loading?: boolean;
	bodyWeightPoints?: Array<{ date: string; value: number }>;
	liftPointsByKey?: Partial<
		Record<string, Array<{ date: string; value: number }>>
	>;
}

export function GoalTrackerCard({
	initialData = [],
	loading: propLoading = false,
	bodyWeightPoints = [],
	liftPointsByKey = {},
}: GoalTrackerCardProps) {
	const { fmtWeight, fmtMeasurement, weightUnit, measurementUnit } =
		useUnits();
	const { activeGoals, completedGoals, loading, editGoal, removeGoal } =
		useGoals(initialData);

	const [view, setView] = useState<View>("active");
	const [dialogOpen, setDialogOpen] = useState(false);
	const [editing, setEditing] = useState<GoalWithProgress | null>(null);

	const visibleGoals = view === "active" ? activeGoals : completedGoals;

	const fmtValue = (goal: GoalWithProgress, v: number) =>
		goal.targetType === "measurement"
			? `${fmtMeasurement(v)} ${measurementUnit}`
			: `${fmtWeight(v)} ${weightUnit}`;

	const fmtPace = (goal: GoalWithProgress, v: number) =>
		goal.targetType === "measurement"
			? `${fmtMeasurement(Math.abs(v))} ${measurementUnit}`
			: `${fmtWeight(Math.abs(v))} ${weightUnit}`;

	const openCreate = () => {
		setEditing(null);
		setDialogOpen(true);
	};
	const openEdit = (goal: GoalWithProgress) => {
		setEditing(goal);
		setDialogOpen(true);
	};

	const pointsFor = (goal: GoalWithProgress) => {
		if (goal.targetType === "lift" && goal.metricKey) {
			return liftPointsByKey[goal.metricKey] ?? [];
		}
		if (goal.targetType === "bodyweight") return bodyWeightPoints;
		return [];
	};

	if (propLoading || loading) return <GoalTrackerSkeleton />;

	const totalCount = activeGoals.length + completedGoals.length;

	return (
		<Card size="sm" className="fcard-flat w-full card-ease">
			<CardsHeader
				icon={TargetIcon}
				title="Goals"
				trailing={
					<Button
						variant="outline"
						size="sm"
						onClick={openCreate}
						className="h-6 px-2.5 text-[10px] rounded-none gap-1"
					>
						<PlusIcon className="size-3" weight="bold" />
						New
					</Button>
				}
			/>

			<CardContent className="p-4 pt-1 fcol3">
				{totalCount === 0 ? (
					<Empty className="p-6 text-center w-full">
						<EmptyHeader>
							<EmptyMedia className="ficon-box-lg">
								<TargetIcon
									className="size-6 text-primary"
									weight="bold"
								/>
							</EmptyMedia>
							<EmptyTitle className="text-sm font-medium text-foreground">
								No goals yet
							</EmptyTitle>
							<EmptyDescription className="text-xs fmuted max-w-sm mx-auto">
								Set a target for a lift, your bodyweight, or a
								body measurement and watch progress fill in.
							</EmptyDescription>
						</EmptyHeader>
						<EmptyContent>
							<Button
								variant="outline"
								size="sm"
								onClick={openCreate}
								className="text-xs mt-1 gap-1"
							>
								<PlusIcon className="size-3" weight="bold" />
								Set a goal
							</Button>
						</EmptyContent>
					</Empty>
				) : (
					<>
						{/* Active / Completed toggle */}
						<div className="grid grid-cols-2 gap-1 p-0.5 border border-border/50 bg-background/50 rounded-none">
							<Button
								type="button"
								variant={
									view === "active" ? "default" : "ghost"
								}
								size="sm"
								onClick={() => setView("active")}
								className={cn(
									"h-7 text-[10px] font-semibold uppercase tracking-wider rounded-none gap-1.5 cursor-pointer",
									view === "active" &&
										"bg-primary/15 text-primary hover:bg-primary/20",
								)}
							>
								<ClockIcon className="size-3.5" weight="bold" />
								Active
								<span
									className={cn(
										"ftext-3xs tabular-nums",
										view === "active"
											? "text-primary"
											: "fmuted",
									)}
								>
									{activeGoals.length}
								</span>
							</Button>
							<Button
								type="button"
								variant={
									view === "completed" ? "default" : "ghost"
								}
								size="sm"
								onClick={() => setView("completed")}
								className={cn(
									"h-7 text-[10px] font-semibold uppercase tracking-wider rounded-none gap-1.5 cursor-pointer",
									view === "completed" &&
										"bg-primary/15 text-primary hover:bg-primary/20",
								)}
							>
								<CheckCircleIcon
									className="size-3.5"
									weight="bold"
								/>
								Completed
								<span
									className={cn(
										"ftext-3xs tabular-nums",
										view === "completed"
											? "text-primary"
											: "fmuted",
									)}
								>
									{completedGoals.length}
								</span>
							</Button>
						</div>

						{visibleGoals.length === 0 ? (
							<p className="text-xs fmuted italic text-center py-4">
								{view === "active"
									? "No active goals — create one to get started."
									: "Nothing completed yet. Keep training."}
							</p>
						) : (
							<div className="fcol3">
								{visibleGoals.map((goal) => {
									const points = pointsFor(goal);
									const pace = computePace(points, 4);
									const eta =
										goal.currentValue != null
											? etaWeeks(
													goal.currentValue,
													goal.targetValue,
													pace,
												)
											: null;

									return (
										<GoalRow
											key={goal.id}
											goal={goal}
											fmtValue={fmtValue}
											fmtPace={fmtPace}
											pace={pace}
											eta={eta}
											onEdit={() => openEdit(goal)}
											onComplete={() =>
												editGoal(goal.id, {
													completed: true,
												})
											}
											onReopen={() =>
												editGoal(goal.id, {
													completed: false,
												})
											}
											onDelete={() => removeGoal(goal.id)}
										/>
									);
								})}
							</div>
						)}
					</>
				)}
			</CardContent>

			<GoalFormDialog
				open={dialogOpen}
				onOpenChange={setDialogOpen}
				goal={editing}
			/>
		</Card>
	);
}

function GoalRow({
	goal,
	fmtValue,
	fmtPace,
	pace,
	eta,
	onEdit,
	onComplete,
	onReopen,
	onDelete,
}: {
	goal: GoalWithProgress;
	fmtValue: (goal: GoalWithProgress, v: number) => string;
	fmtPace: (goal: GoalWithProgress, v: number) => string;
	pace: number | null;
	eta: number | null;
	onEdit: () => void;
	onComplete: () => void;
	onReopen: () => void;
	onDelete: () => void;
}) {
	const isDone = goal.isComplete;
	const hasCurrent = goal.currentValue != null;
	const paceSign = pace == null ? "" : pace > 0 ? "+" : "−";

	const metricLabel =
		goal.targetType === "lift" && goal.metricKey
			? LIFT_LABEL[goal.metricKey as Big4Key]
			: goal.targetType === "measurement" && goal.metricKey
				? MEASUREMENT_LABEL[goal.metricKey as MeasurementKey]
				: null;

	return (
		<div
			className={cn(
				"border border-border/40 bg-background/50 p-3 fcol2",
				isDone && "opacity-90",
			)}
		>
			{/* Header row: title + badges + inline action buttons */}
			<div className="fcb gap-2">
				<div className="fcy gap-1.5 min-w-0 flex-wrap">
					<span className="text-xs font-semibold text-foreground truncate">
						{goal.title}
					</span>
					<Badge
						variant="outline"
						className="ftext-3xs px-1 py-0 rounded-none capitalize"
					>
						{goal.targetType}
					</Badge>
					{metricLabel && (
						<span className="ftext-3xs fmuted fupper">
							· {metricLabel}
						</span>
					)}
					{isDone && (
						<Badge
							variant="default"
							className="ftext-3xs px-1 py-0 rounded-none"
						>
							Done
						</Badge>
					)}
				</div>

				<div className="fcy gap-0.5 shrink-0">
					<Button
						type="button"
						variant="ghost"
						size="icon"
						onClick={onEdit}
						className="size-7 rounded-none fmuted hover:text-primary hover:bg-primary/10"
						title="Edit target"
					>
						<PencilSimpleIcon className="size-3.5" weight="bold" />
					</Button>
					{isDone ? (
						<Button
							type="button"
							variant="ghost"
							size="icon"
							onClick={onReopen}
							className="size-7 rounded-none fmuted hover:text-primary hover:bg-primary/10"
							title="Reopen goal"
						>
							<ClockIcon className="size-3.5" weight="bold" />
						</Button>
					) : (
						<Button
							type="button"
							variant="ghost"
							size="icon"
							onClick={onComplete}
							className="size-7 rounded-none fmuted hover:text-primary hover:bg-primary/10"
							title="Mark complete"
						>
							<TrophyIcon className="size-3.5" weight="duotone" />
						</Button>
					)}
					<Button
						type="button"
						variant="ghost"
						size="icon"
						onClick={onDelete}
						className="size-7 rounded-none fmuted hover:text-destructive hover:bg-destructive/10"
						title="Delete goal"
					>
						<TrashIcon className="size-3.5" weight="bold" />
					</Button>
				</div>
			</div>

			{/* Current → Target */}
			<div className="fcy gap-2 text-xs">
				<span className="fmuted">Current</span>
				<span className="font-semibold text-foreground tabular-nums">
					{hasCurrent ? fmtValue(goal, goal.currentValue!) : "—"}
				</span>
				<span className="fmuted">→</span>
				<span className="font-semibold tabular-nums">
					{fmtValue(goal, goal.targetValue)}
				</span>
			</div>

			<Progress
				value={goal.progressPercent}
				className={cn(
					"h-1.5 rounded-none",
					isDone && "[&>div]:bg-primary",
				)}
			/>

			<div className="fcb ftext-3xs fmuted gap-2">
				<span className="tabular-nums">{goal.progressPercent}%</span>
				<div className="fcy gap-2 flex-wrap justify-end">
					{pace != null && pace !== 0 && (
						<span
							className={cn(
								"tabular-nums",
								pace > 0 ? "text-primary" : "text-destructive",
							)}
						>
							{paceSign}
							{fmtPace(goal, pace)}/wk
						</span>
					)}
					{eta != null && (
						<span className="tabular-nums">~{eta}w to go</span>
					)}
					{goal.targetDate && (
						<span>
							Target:{" "}
							{format(new Date(goal.targetDate), "MMM d, yyyy")}
						</span>
					)}
				</div>
			</div>
		</div>
	);
}
