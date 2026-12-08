"use client";

import { PlusIcon, TrashIcon } from "@phosphor-icons/react";
import { useState } from "react";
import { toast } from "sonner";
import { useUnits } from "@/common";
import { Button } from "@/components/ui/button";
import {
	Combobox,
	ComboboxContent,
	ComboboxEmpty,
	ComboboxInput,
	ComboboxItem,
	ComboboxList,
} from "@/components/ui/combobox";
import {
	Dialog,
	DialogContent,
	DialogFooter,
	DialogHeader,
	DialogTitle,
	DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { PRESET_EXERCISES, type PresetExercise } from "@/constants";
import { useDialog } from "@/hooks";
import type { LoggedSet } from "@/types";

interface PlannedExerciseItem {
	id: string;
	name: string;
}

interface SetRow {
	weight: string;
	reps: string;
	rpe: string;
}

interface AddExerciseDialogProps {
	plannedExercises?: PlannedExerciseItem[];
	onAddExercise: (
		sets: Array<Omit<LoggedSet, "id"> & { templateId?: string }>,
	) => void;
}

const EMPTY_SET: SetRow = { weight: "", reps: "", rpe: "" };

const VALIDATION = {
	weight: { min: 0, max: 1000 },
	reps: { min: 1, max: 1000 },
	rpe: { min: 0, max: 10 },
} as const;

function clamp(field: keyof typeof VALIDATION, raw: string): string {
	if (raw === "") return raw;
	const n = parseFloat(raw);
	if (Number.isNaN(n)) return raw;
	const { min, max } = VALIDATION[field];
	if (n > max) return String(max);
	if (n < min) return String(min);
	return raw;
}

export function AddExerciseDialog({
	plannedExercises = [],
	onAddExercise,
}: AddExerciseDialogProps) {
	const { open, setOpen, loading, setLoading } = useDialog();

	const [exerciseName, setExerciseName] = useState("");
	const [rows, setRows] = useState<SetRow[]>([{ ...EMPTY_SET }]);

	const { weightUnit } = useUnits();

	const reset = () => {
		setExerciseName("");
		setRows([{ ...EMPTY_SET }]);
	};

	const updateRow = (idx: number, field: keyof SetRow, value: string) => {
		setRows((prev) =>
			prev.map((r, i) =>
				i === idx ? { ...r, [field]: clamp(field, value) } : r,
			),
		);
	};

	const addRow = () => setRows((prev) => [...prev, { ...EMPTY_SET }]);

	const removeRow = (idx: number) =>
		setRows((prev) =>
			prev.length > 1 ? prev.filter((_, i) => i !== idx) : prev,
		);

	const handleSubmit = async (e: React.FormEvent) => {
		e.preventDefault();

		const finalName = exerciseName.trim();
		if (!finalName) {
			toast.error("Exercise name is required.");
			return;
		}

		// keep only rows that have both weight and reps
		const filled = rows
			.map((r, i) => ({ ...r, setNumber: i + 1 }))
			.filter((r) => r.weight !== "" && r.reps !== "");

		if (filled.length === 0) {
			toast.error("Add at least one set with weight and reps.");
			return;
		}

		const matched = plannedExercises.find(
			(ex) => ex.name.toLowerCase() === finalName.toLowerCase(),
		);

		const sets = filled.map((r, i) => ({
			exerciseName: finalName,
			templateId: matched?.id,
			setNumber: i + 1, // renumber sequentially, skipping blanks
			weight: Number(r.weight),
			reps: Number(r.reps),
			rpe: r.rpe || "",
			notes: "",
		}));

		setLoading(true);
		try {
			onAddExercise(sets);
			toast.success("Exercise added", {
				description: `${finalName} — ${sets.length} set${sets.length > 1 ? "s" : ""}.`,
			});
			reset();
			setOpen(false);
		} catch (err) {
			console.error("Add exercise failed:", err);
			toast.error("Failed to add exercise", {
				description: err instanceof Error ? err.message : String(err),
			});
		} finally {
			setLoading(false);
		}
	};

	const isPreset = PRESET_EXERCISES.some(
		(e) => e.name.toLowerCase() === exerciseName.trim().toLowerCase(),
	);

	const canSubmit =
		exerciseName.trim().length > 0 &&
		rows.some((r) => r.weight !== "" && r.reps !== "");

	return (
		<Dialog
			open={open}
			onOpenChange={(next) => {
				setOpen(next);
				if (!next) reset();
			}}
		>
			<DialogTrigger
				render={
					<Button
						variant="secondary"
						size="sm"
						className="h-8 w-full lg:w-36 text-xs rounded-none gap-1.5 cursor-pointer"
					>
						<PlusIcon className="size-3.5" weight="bold" />
						Add Exercise
					</Button>
				}
			/>

			<DialogContent className="rounded-none border-secondary/50 bg-card max-w-lg">
				<DialogHeader>
					<DialogTitle className="text-sm font-bold fupper">
						Add Exercise
					</DialogTitle>
				</DialogHeader>

				<form onSubmit={handleSubmit} className="fcol3">
					{/* Exercise name */}
					<div className="fcol1">
						<Combobox
							items={PRESET_EXERCISES}
							itemToStringValue={(
								item: PresetExercise | string | null,
							) =>
								item == null
									? ""
									: typeof item === "string"
										? item
										: item.name
							}
							onValueChange={(item) => {
								if (!item) return;
								setExerciseName(
									typeof item === "object" ? item.name : item,
								);
							}}
						>
							<ComboboxInput
								placeholder="Search or type exercise name..."
								value={exerciseName}
								onChange={(e) =>
									setExerciseName(e.target.value)
								}
								className="rounded-none h-8 text-xs border-border/50 bg-background/50 focus:border-primary/50 w-full"
							/>
							<ComboboxContent className="rounded-none border-secondary/50 bg-card overflow-y-auto">
								<ComboboxEmpty className="text-xs fmuted p-2">
									No matching exercise found.
								</ComboboxEmpty>
								<ComboboxList>
									{(item: PresetExercise) => (
										<ComboboxItem
											key={item.name}
											value={item}
											className="text-xs rounded-none py-1.5 px-2 hover:bg-muted cursor-pointer fcb"
										>
											<span>{item.name}</span>
											<span className="ftext-2xs fmuted fupper">
												{item.type}
											</span>
										</ComboboxItem>
									)}
								</ComboboxList>
							</ComboboxContent>
						</Combobox>

						{exerciseName.trim() && !isPreset && (
							<p className="ftext-2xs fmuted mt-0.5">
								Custom exercise: "{exerciseName.trim()}"
							</p>
						)}
						{matchedPlannedHint(exerciseName, plannedExercises) && (
							<p className="ftext-2xs text-primary mt-0.5">
								Matches a planned exercise — Mark state will
								sync.
							</p>
						)}
					</div>

					{/* Set rows */}
					<div className="fcol2">
						<div className="grid grid-cols-12 gap-1 text-[9px] font-semibold fmuted fupper px-1 text-center">
							<span className="col-span-2 text-left">Set</span>
							<span className="col-span-3">{weightUnit}</span>
							<span className="col-span-3">Targets</span>
							<span className="col-span-3">RPE</span>
							<span className="col-span-1" />
						</div>

						{rows.map((row, idx) => (
							<div
								key={idx}
								className="grid grid-cols-12 gap-1 items-center"
							>
								<span className="col-span-2 text-[10px] font-bold text-foreground text-left pl-0.5">
									#{idx + 1}
								</span>
								<Input
									placeholder={weightUnit}
									type="number"
									step="any"
									value={row.weight}
									onChange={(e) =>
										updateRow(idx, "weight", e.target.value)
									}
									className="col-span-3 rounded-none h-7 px-1 text-center text-xs border-border/50 bg-background/50 focus:border-primary/50"
								/>
								<Input
									placeholder="reps/sec"
									type="number"
									value={row.reps}
									onChange={(e) =>
										updateRow(idx, "reps", e.target.value)
									}
									className="col-span-3 rounded-none h-7 px-1 text-center text-xs border-border/50 bg-background/50 focus:border-primary/50"
								/>
								<Input
									placeholder="rpe"
									type="number"
									step="any"
									value={row.rpe}
									onChange={(e) =>
										updateRow(idx, "rpe", e.target.value)
									}
									className="col-span-3 rounded-none h-7 px-1 text-center text-xs border-border/50 bg-background/50 focus:border-primary/50"
								/>
								<Button
									type="button"
									variant="ghost"
									size="icon"
									onClick={() => removeRow(idx)}
									disabled={rows.length === 1}
									className="col-span-1 size-7 rounded-none fmuted hover:text-destructive"
									title="Remove set"
								>
									<TrashIcon
										className="size-3.5"
										weight="bold"
									/>
								</Button>
							</div>
						))}

						<Button
							type="button"
							variant="ghost"
							size="sm"
							onClick={addRow}
							className="w-full h-7 text-[10px] rounded-none border border-dashed border-primary/40 fmuted hover:text-foreground hover:border-primary/40 gap-1"
						>
							<PlusIcon className="size-3" weight="bold" />
							Add set
						</Button>
					</div>

					<DialogFooter className="mt-2 gap-2">
						<Button
							type="button"
							variant="ghost"
							size="sm"
							onClick={() => setOpen(false)}
							disabled={loading}
							className="h-8 text-xs rounded-none"
						>
							Cancel
						</Button>
						<Button
							type="submit"
							size="sm"
							disabled={loading || !canSubmit}
							className="h-8 text-xs rounded-none gap-1.5 font-semibold mr-2 cursor-pointer"
						>
							<PlusIcon className="size-3.5" weight="bold" />
							{loading ? "Adding..." : "Add Exercise"}
						</Button>
					</DialogFooter>
				</form>
			</DialogContent>
		</Dialog>
	);
}

function matchedPlannedHint(
	name: string,
	planned: PlannedExerciseItem[],
): boolean {
	const t = name.trim().toLowerCase();
	return t.length > 0 && planned.some((p) => p.name.toLowerCase() === t);
}
