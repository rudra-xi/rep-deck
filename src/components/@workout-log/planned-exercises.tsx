"use client";

import {
	BarbellIcon,
	CaretDownIcon,
	CaretUpIcon,
	ChatTextIcon,
	CheckIcon,
	ChecksIcon,
	PlusIcon,
} from "@phosphor-icons/react";
import Link from "next/link";
import { useState } from "react";
import { toast } from "sonner";
import { useUnits } from "@/common";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardHeader, CardTitle } from "@/components/ui/card";
import {
	Collapsible,
	CollapsibleContent,
	CollapsibleTrigger,
} from "@/components/ui/collapsible";
import {
	Empty,
	EmptyContent,
	EmptyDescription,
	EmptyHeader,
	EmptyMedia,
	EmptyTitle,
} from "@/components/ui/empty";
import { Input } from "@/components/ui/input";
import {
	Popover,
	PopoverContent,
	PopoverTrigger,
} from "@/components/ui/popover";
import { useExerciseInputs } from "@/hooks";
import { InlineStatSkeleton } from "@/skeletons";
import type { LoggedSet } from "@/types";
import type { ExercisePerformanceWithPR } from "@/types/workout-log";

interface ExerciseTemplate {
	id: string;
	name: string;
	type: string;
	targetSets: number | null;
	targetRepRange: string | null;
}

interface PlannedExercisesProps {
	exercises: ExerciseTemplate[];
	performanceMap: Record<string, ExercisePerformanceWithPR | null>;
	isLoadingPerformance: boolean;
	loggedSets: LoggedSet[];
	onAddExerciseSets: (
		sets: Array<Omit<LoggedSet, "id"> & { templateId?: string }>,
	) => void;
	onRemoveExerciseSets?: (templateId: string) => void;
}

export function PlannedExercises({
	exercises,
	performanceMap,
	isLoadingPerformance,
	loggedSets,
	onAddExerciseSets,
	onRemoveExerciseSets,
}: PlannedExercisesProps) {
	const [openStates, setOpenStates] = useState<Record<string, boolean>>({});

	const {
		handleInputChange,
		getSetInput,
		getExerciseNote,
		setExerciseNote,
		getExtraSets,
		addExtraSet,
	} = useExerciseInputs();

	const { weightUnit, fmtWeightStr } = useUnits();

	const isTemplateLogged = (templateId: string) =>
		loggedSets.some((s) => s.templateId === templateId);

	const handleToggleDone = (ex: ExerciseTemplate) => {
		if (isTemplateLogged(ex.id)) {
			onRemoveExerciseSets?.(ex.id);
			return;
		}

		const targetSetsCount = (ex.targetSets || 1) + getExtraSets(ex.id);
		const currentNote = getExerciseNote(ex.id).trim();
		const validSets: Array<
			Omit<LoggedSet, "id"> & { templateId?: string }
		> = [];

		for (let setNum = 1; setNum <= targetSetsCount; setNum++) {
			const setData = getSetInput(ex.id, setNum);

			if (setData?.weight && setData?.reps) {
				validSets.push({
					exerciseName: ex.name,
					templateId: ex.id,
					setNumber: setNum,
					weight: Number(setData.weight),
					reps: Number(setData.reps),
					rpe: setData.rpe ? String(setData.rpe) : "",
					notes: currentNote,
				});
			}
		}

		if (validSets.length > 0) {
			onAddExerciseSets(validSets);
		} else {
			toast.error("No sets to log", {
				description: "Fill in at least one set's weight and reps.",
			});
		}
	};

	if (!exercises || exercises.length === 0) {
		return (
			<Card size="sm" className="fcard-flat min-h-50 w-full card-ease">
				<Empty className="p-6 sm:p-8 text-center w-full">
					<EmptyHeader>
						<EmptyMedia className="ficon-box-lg">
							<BarbellIcon
								className="size-6 text-primary"
								weight="bold"
							/>
						</EmptyMedia>
						<EmptyTitle className="text-sm font-medium text-foreground">
							No Exercises Found
						</EmptyTitle>
						<EmptyDescription className="text-xs text-muted-foreground max-w-sm mx-auto">
							This day doesn't have any exercises configured yet.
							Add exercises to start logging your workout.
						</EmptyDescription>
					</EmptyHeader>
					<EmptyContent>
						<Button
							nativeButton={false}
							variant="outline"
							size="sm"
							className="text-xs mt-1"
							render={<Link href="/plans">Manage Exercises</Link>}
						/>
					</EmptyContent>
				</Empty>
			</Card>
		);
	}

	return (
		<div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3 items-start">
			{exercises.map((ex) => {
				const baseSets = ex.targetSets || 1;
				const extra = getExtraSets(ex.id);
				const setArray = Array.from(
					{ length: baseSets + extra },
					(_, i) => i + 1,
				);

				const isOpen = openStates[ex.id] ?? true;
				const isCompleted = isTemplateLogged(ex.id);

				const perfData = performanceMap[ex.name];

				const lastBest = perfData?.lastBest
					? `${fmtWeightStr(perfData.lastBest.weight)} × ${perfData.lastBest.reps}${
							perfData.lastBest.rpe
								? ` @ rpe ${perfData.lastBest.rpe}`
								: ""
						}`
					: null;

				const overallBest = perfData?.overallBest
					? `${fmtWeightStr(perfData.overallBest.weight)} × ${perfData.overallBest.reps}${
							perfData.overallBest.rpe
								? ` @ rpe ${perfData.overallBest.rpe}`
								: ""
						}`
					: null;

				const lastNote = perfData?.lastNote ?? null;

				return (
					<Card
						key={ex.id}
						size="sm"
						className={`h-fit fcard-flat bg-card/40 backdrop-blur-sm transition-all ${
							isCompleted
								? "border-primary/50 bg-primary/5 opacity-80"
								: "border-border/60 hover:border-primary/40"
						}`}
					>
						<CardHeader className="p-3 pb-2 space-y-2">
							<div className="fcb gap-2">
								<CardTitle className="text-xs font-bold uppercase tracking-wider text-foreground ">
									{ex.name}
								</CardTitle>
								<div className="fcy gap-1.5 sh0">
									<Badge
										variant="outline"
										className="text-[9px] px-1.5 py-0 h-4 font-semibold uppercase rounded-none border-border/60"
									>
										{ex.type}
									</Badge>
									<Button
										size="sm"
										variant={
											isCompleted ? "default" : "ghost"
										}
										onClick={() => handleToggleDone(ex)}
										className="h-5 px-1.5 text-[10px] rounded-none gap-1 cursor-pointer"
									>
										{isCompleted ? (
											<ChecksIcon
												className="size-3"
												weight="bold"
											/>
										) : (
											<CheckIcon
												className="size-3"
												weight="bold"
											/>
										)}
										{isCompleted ? "Done" : "Mark"}
									</Button>
								</div>
							</div>

							<div className="fbe">
								<div className="fcol text-[10px] text-muted-foreground pt-1.5 min-h-8">
									<span>
										PR:{" "}
										<span className="text-foreground font-semibold tracking-wider">
											{isLoadingPerformance ? (
												<InlineStatSkeleton />
											) : (
												overallBest || "—"
											)}
										</span>
									</span>

									<span className="gap-1">
										Last:{" "}
										<span className="text-foreground font-semibold tracking-wider">
											{isLoadingPerformance ? (
												<InlineStatSkeleton />
											) : (
												lastBest || "—"
											)}
										</span>
									</span>
								</div>

								{lastNote && (
									<Popover>
										<PopoverTrigger
											nativeButton={false}
											render={
												<Badge
													variant="outline"
													className="fcy gap-1.5 text-xs hover:bg-accent/50 cursor-help"
												>
													<ChatTextIcon
														className="size-3.5 text-primary sh0"
														weight="bold"
													/>
													<span className="italic max-w-46">
														~{" "}
														{lastNote.length > 40
															? `${lastNote.slice(0, 40)}...`
															: lastNote}{" "}
														~
													</span>
												</Badge>
											}
										/>
										<PopoverContent className="max-w-xs text-xs p-3">
											<span className="italic">
												{lastNote}
											</span>
										</PopoverContent>
									</Popover>
								)}
							</div>
						</CardHeader>

						<Collapsible
							open={isOpen}
							onOpenChange={(open) =>
								setOpenStates((prev) => ({
									...prev,
									[ex.id]: open,
								}))
							}
							className="border-t border-border/30 bg-background/20"
						>
							<div className="fcb px-3 py-1.5 bg-accent/15">
								<span className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
									Target:{" "}
									{ex.targetSets ? `${ex.targetSets} × ` : ""}
									{ex.targetRepRange || "N/A"}
								</span>
								<CollapsibleTrigger
									render={
										<Button
											variant="ghost"
											size="icon"
											className="h-5 w-5 rounded-none hover:bg-transparent cursor-pointer"
										>
											{isOpen ? (
												<CaretUpIcon
													className="size-3 text-muted-foreground"
													weight="bold"
												/>
											) : (
												<CaretDownIcon
													className="size-3 text-muted-foreground"
													weight="bold"
												/>
											)}
										</Button>
									}
								/>
							</div>

							<CollapsibleContent className="p-2 space-y-2">
								<div className="grid grid-cols-12 gap-1 text-[9px] font-semibold text-muted-foreground uppercase px-1 text-center">
									<span className="col-span-3 text-left">
										Set
									</span>
									<span className="col-span-3">
										{weightUnit}
									</span>
									<span className="col-span-3">Targets</span>
									<span className="col-span-3">RPE</span>
								</div>

								{setArray.map((setNum) => {
									const setData = getSetInput(ex.id, setNum);

									return (
										<div
											key={setNum}
											className={`grid grid-cols-12 gap-1 items-center p-1 border transition-colors ${
												isCompleted
													? "bg-primary/10 border-primary/30"
													: "bg-background/50 border-border/40"
											}`}
										>
											<span className="col-span-3 text-[10px] font-bold text-foreground text-left pl-0.5">
												#{setNum}
											</span>

											<Input
												placeholder={weightUnit}
												type="number"
												step="any"
												disabled={isCompleted}
												className="col-span-3 rounded-none h-6 px-1 text-center text-xs border-border/50 bg-background/50 focus:border-primary/50 disabled:opacity-50"
												value={setData?.weight || ""}
												onChange={(e) =>
													handleInputChange(
														ex.id,
														setNum,
														"weight",
														e.target.value,
													)
												}
											/>
											<Input
												placeholder="reps/sec"
												type="number"
												disabled={isCompleted}
												className="col-span-3 rounded-none h-6 px-1 text-center text-xs border-border/50 bg-background/50 focus:border-primary/50 disabled:opacity-50"
												value={setData?.reps || ""}
												onChange={(e) =>
													handleInputChange(
														ex.id,
														setNum,
														"reps",
														e.target.value,
													)
												}
											/>
											<Input
												placeholder="rpe"
												max={10}
												min={0}
												type="number"
												step="any"
												disabled={isCompleted}
												className="col-span-3 rounded-none h-6 px-1 text-center text-xs border-border/50 bg-background/50 focus:border-primary/50 disabled:opacity-50"
												value={setData?.rpe || ""}
												onChange={(e) =>
													handleInputChange(
														ex.id,
														setNum,
														"rpe",
														e.target.value,
													)
												}
											/>
										</div>
									);
								})}
								<Button
									type="button"
									variant="ghost"
									size="sm"
									disabled={isCompleted}
									onClick={() => addExtraSet(ex.id)}
									className="w-full h-7 text-[10px] rounded-none border border-dashed border-primary/40 fmuted hover:text-foreground hover:border-primary/40 gap-1"
								>
									<PlusIcon
										className="size-3"
										weight="bold"
									/>
									Add set
								</Button>
								<Input
									placeholder="Exercise note (e.g. seat height 4, felt easy)..."
									disabled={isCompleted}
									className="rounded-none h-7 text-[11px] border-border/40 bg-background/40 focus:border-primary/50 disabled:opacity-50"
									value={getExerciseNote(ex.id)}
									onChange={(e) =>
										setExerciseNote(ex.id, e.target.value)
									}
								/>
							</CollapsibleContent>
						</Collapsible>
					</Card>
				);
			})}
		</div>
	);
}
