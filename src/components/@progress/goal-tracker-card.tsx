"use client";

import {
	DotsThreeVerticalIcon,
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
	DropdownMenu,
	DropdownMenuContent,
	DropdownMenuItem,
	DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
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
import { computePace, etaWeeks } from "@/lib/goal-pace";
import { cn } from "@/lib/utils";
import type { GoalWithProgress } from "@/types/goals";
import { GoalFormDialog } from "./goal-form-dialog";

interface GoalTrackerCardProps {
	initialData?: GoalWithProgress[];
	loading?: boolean;
	/** Historical points for pace/ETA — pass from the page's chart data. */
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
	const { fmtWeight, weightUnit } = useUnits();
	const { activeGoals, completedGoals, loading, editGoal, removeGoal } =
		useGoals(initialData);

	const [dialogOpen, setDialogOpen] = useState(false);
	const [editing, setEditing] = useState<GoalWithProgress | null>(null);

	const fmtValue = (v: number) => `${fmtWeight(v)} ${weightUnit}`;

	const openCreate = () => {
		setEditing(null);
		setDialogOpen(true);
	};
	const openEdit = (goal: GoalWithProgress) => {
		setEditing(goal);
		setDialogOpen(true);
	};

	const pointsFor = (goal: GoalWithProgress) =>
		goal.targetType === "lift" && goal.liftKey
			? (liftPointsByKey[goal.liftKey] ?? [])
			: bodyWeightPoints;

	if (propLoading || loading) {
		return (
			<Card size="sm" className="fcard-flat w-full card-ease">
				<CardContent className="p-4">
					<div className="h-32 animate-pulse bg-muted/30" />
				</CardContent>
			</Card>
		);
	}

	return (
		<Card size="sm" className="fcard-flat w-full card-ease">
			<CardsHeader
				icon={TargetIcon}
				title="Goals"
				trailing={
					<div className="fcy gap-1.5">
						<span className="ftext-2xs fmuted">
							{activeGoals.length} active
							{completedGoals.length > 0 &&
								` · ${completedGoals.length} done`}
						</span>
						<Button
							variant="ghost"
							size="sm"
							onClick={openCreate}
							className="h-6 px-1.5 text-[10px] rounded-none gap-1"
						>
							<PlusIcon className="size-3" weight="bold" />
							New
						</Button>
					</div>
				}
			/>

			<CardContent className="p-4 pt-1">
				{activeGoals.length === 0 && completedGoals.length === 0 ? (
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
								Set a target for a lift or your bodyweight and
								watch your progress fill in.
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
					<div className="fcol3">
						{activeGoals.map((goal) => {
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
									pace={pace}
									eta={eta}
									weightUnit={weightUnit}
									onEdit={() => openEdit(goal)}
									onComplete={() =>
										editGoal(goal.id, { completed: true })
									}
									onDelete={() => removeGoal(goal.id)}
								/>
							);
						})}

						{completedGoals.length > 0 && (
							<div className="pt-2 border-t border-border/40 fcol2">
								<span className="ftext-2xs fupper fmuted">
									Completed
								</span>
								{completedGoals.slice(0, 3).map((goal) => (
									<div
										key={goal.id}
										className="fcy gap-1.5 ftext-2xs fmuted line-through"
									>
										<TrophyIcon
											className="size-3 text-primary"
											weight="duotone"
										/>
										{goal.title}
									</div>
								))}
							</div>
						)}
					</div>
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
	pace,
	eta,
	weightUnit,
	onEdit,
	onComplete,
	onDelete,
}: {
	goal: GoalWithProgress;
	fmtValue: (v: number) => string;
	pace: number | null;
	eta: number | null;
	weightUnit: string;
	onEdit: () => void;
	onComplete: () => void;
	onDelete: () => void;
}) {
	const isDone = goal.isComplete;
	const hasCurrent = goal.currentValue != null;
	const paceSign = pace == null ? "" : pace > 0 ? "+" : "";

	return (
		<div className="border border-border/40 bg-background/50 p-3 fcol2">
			<div className="fcb gap-2">
				<div className="fcy gap-1.5 min-w-0">
					<span className="text-xs font-semibold text-foreground truncate">
						{goal.title}
					</span>
					<Badge
						variant="outline"
						className="ftext-3xs px-1 py-0 rounded-none capitalize"
					>
						{goal.targetType}
					</Badge>
					{isDone && (
						<Badge
							variant="default"
							className="ftext-3xs px-1 py-0 rounded-none"
						>
							Done
						</Badge>
					)}
				</div>

				<DropdownMenu>
					<DropdownMenuTrigger
						render={
							<Button
								variant="ghost"
								size="icon"
								className="size-6 rounded-none fmuted"
							>
								<DotsThreeVerticalIcon
									className="size-3.5"
									weight="bold"
								/>
							</Button>
						}
					/>
					<DropdownMenuContent align="end" className="rounded-none">
						<DropdownMenuItem
							onClick={onEdit}
							className="text-xs gap-1.5"
						>
							<PencilSimpleIcon className="size-3" />
							Edit target
						</DropdownMenuItem>
						{!isDone && (
							<DropdownMenuItem
								onClick={onComplete}
								className="text-xs gap-1.5"
							>
								<TrophyIcon className="size-3" />
								Mark complete
							</DropdownMenuItem>
						)}
						<DropdownMenuItem
							onClick={onDelete}
							className="text-xs gap-1.5 text-destructive"
						>
							<TrashIcon className="size-3" />
							Delete
						</DropdownMenuItem>
					</DropdownMenuContent>
				</DropdownMenu>
			</div>

			<div className="fcy gap-2 text-xs">
				<span className="fmuted">Current</span>
				<span className="font-semibold text-foreground tabular-nums">
					{hasCurrent ? fmtValue(goal.currentValue!) : "—"}
				</span>
				<span className="fmuted">→</span>
				<span className="font-semibold tabular-nums">
					{fmtValue(goal.targetValue)}
				</span>
			</div>

			<Progress
				value={goal.progressPercent}
				className={cn(
					"h-1.5 rounded-none",
					isDone && "[&>div]:bg-primary",
				)}
			/>

			<div className="fcb ftext-3xs fmuted">
				<span>{goal.progressPercent}%</span>
				<div className="fcy gap-2">
					{pace != null && (
						<span
							className={cn(
								pace > 0 ? "text-primary" : "text-destructive",
							)}
						>
							{paceSign}
							{fmtWeight(Math.abs(pace))} {weightUnit}/wk
						</span>
					)}
					{eta != null && <span>~{eta}w to go</span>}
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
