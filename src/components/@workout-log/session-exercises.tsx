"use client";

import { PlusIcon, TrashIcon } from "@phosphor-icons/react";
import { useUnits } from "@/common";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import type { LoggedSet } from "@/types";

interface SessionExercisesProps {
	loggedSets: LoggedSet[];
	plannedExerciseNames: string[];
	onUpdateSet: (
		exerciseName: string,
		setNumber: number,
		patch: Partial<Pick<LoggedSet, "weight" | "reps" | "rpe" | "notes">>,
	) => void;
	onRemoveSet: (id: string) => void;
	onAddSet: (exerciseName: string) => void;
	onUpdateNotes: (exerciseName: string, notes: string) => void;
}

export function SessionExercises({
	loggedSets,
	plannedExerciseNames,
	onUpdateSet,
	onRemoveSet,
	onAddSet,
	onUpdateNotes,
}: SessionExercisesProps) {
	const { weightUnit } = useUnits();

	const plannedLower = new Set(
		plannedExerciseNames.map((n) => n.trim().toLowerCase()),
	);

	const grouped = loggedSets.reduce<Record<string, LoggedSet[]>>(
		(acc, set) => {
			const key = set.exerciseName.trim().toLowerCase();
			if (plannedLower.has(key)) return acc;
			acc[set.exerciseName] = acc[set.exerciseName] || [];
			acc[set.exerciseName].push(set);
			return acc;
		},
		{},
	);

	const entries = Object.entries(grouped);
	if (entries.length === 0) return null;

	return (
		<div className="space-y-6 w-full mt-4">
			<div className="fcy gap-1.5 px-0.5">
				<span className="ftext-2xs font-bold fupper text-primary">
					Extra Work
				</span>
				<span className="ftext-2xs fmuted italic">
					— not in this day's plan, session only
				</span>
			</div>

			<div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3 items-start">
				{entries.map(([exerciseName, sets]) => {
					// all sets in a group share one note; read from the first non-empty
					const exerciseNote =
						sets.find((s) => s.notes && s.notes.trim() !== "")
							?.notes ?? "";

					return (
						<Card
							key={exerciseName}
							size="sm"
							className="h-fit fcard-flat bg-primary/[0.03] border border-dashed border-primary/30"
						>
							<CardHeader className="p-3 pb-2">
								<CardTitle className="text-xs font-bold uppercase tracking-wider text-foreground">
									{exerciseName}
								</CardTitle>
								<span className="ftext-2xs fmuted">
									{sets.length} set
									{sets.length > 1 ? "s" : ""} · extra
								</span>
							</CardHeader>

							<CardContent className="p-2 pt-0 space-y-2">
								<div className="grid grid-cols-12 gap-1 text-[9px] font-semibold fmuted fupper px-1 text-center">
									<span className="col-span-2 text-left">
										Set
									</span>
									<span className="col-span-3">
										{weightUnit}
									</span>
									<span className="col-span-3">Reps</span>
									<span className="col-span-3">RPE</span>
									<span className="col-span-1" />
								</div>

								{sets.map((set, idx) => {
									const setNumber =
										Number(set.setNumber) || idx + 1;
									const isBodyweight =
										Number(set.weight) <= 0;

									return (
										<div
											key={set.id}
											className="grid grid-cols-12 gap-1 items-center p-1 border border-dashed border-border/40 bg-background/50"
										>
											<span className="col-span-2 text-[10px] font-bold fmuted text-left pl-0.5">
												#{setNumber}
											</span>
											<Input
												type="number"
												step="any"
												value={String(set.weight ?? "")}
												onChange={(e) =>
													onUpdateSet(
														exerciseName,
														setNumber,
														{
															weight: e.target
																.value,
														},
													)
												}
												className="col-span-3 rounded-none h-6 px-1 text-center text-xs border-border/50 bg-background/50 focus:border-primary/50"
											/>
											<Input
												type="number"
												value={String(set.reps ?? "")}
												onChange={(e) =>
													onUpdateSet(
														exerciseName,
														setNumber,
														{
															reps: e.target
																.value,
														},
													)
												}
												className="col-span-3 rounded-none h-6 px-1 text-center text-xs border-border/50 bg-background/50 focus:border-primary/50"
											/>
											<Input
												type="number"
												step="any"
												value={String(set.rpe ?? "")}
												onChange={(e) =>
													onUpdateSet(
														exerciseName,
														setNumber,
														{ rpe: e.target.value },
													)
												}
												className="col-span-3 rounded-none h-6 px-1 text-center text-xs border-border/50 bg-background/50 focus:border-primary/50"
											/>
											<Button
												type="button"
												variant="ghost"
												size="icon"
												onClick={() =>
													onRemoveSet(set.id)
												}
												className="col-span-1 size-6 rounded-none fmuted hover:text-destructive"
												title={
													isBodyweight
														? "Remove bodyweight set"
														: "Remove set"
												}
											>
												<TrashIcon
													className="size-3"
													weight="bold"
												/>
											</Button>
										</div>
									);
								})}

								<Button
									type="button"
									variant="ghost"
									size="sm"
									onClick={() => onAddSet(exerciseName)}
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
									className="rounded-none h-7 text-[11px] border-border/40 bg-background/40 focus:border-primary/50"
									value={exerciseNote}
									onChange={(e) =>
										onUpdateNotes(
											exerciseName,
											e.target.value,
										)
									}
								/>
							</CardContent>
						</Card>
					);
				})}
			</div>
		</div>
	);
}
