"use client";

import { CalendarDotsIcon } from "@phosphor-icons/react";
import { format } from "date-fns";
import { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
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
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
	Popover,
	PopoverContent,
	PopoverTrigger,
} from "@/components/ui/popover";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import {
	Select,
	SelectContent,
	SelectItem,
	SelectTrigger,
	SelectValue,
} from "@/components/ui/select";
import { PRESET_EXERCISES } from "@/constants";
import { useGoals } from "@/hooks";
import { type Big4Key, resolveBig4Key } from "@/lib/big4-mapping";
import { cn } from "@/lib/utils";
import type {
	GoalDirection,
	GoalMetricKey,
	GoalTargetType,
	GoalWithProgress,
	MeasurementKey,
} from "@/types/goals";

const LIFT_CANONICAL_LABEL: Record<Big4Key, string> = {
	bench: "Flat Barbell Bench Press",
	squat: "Barbell Back Squat",
	deadlift: "Deadlift",
	ohp: "Overhead Barbell Press",
};

const LIFT_OPTIONS = PRESET_EXERCISES.filter((ex) => {
	const key = resolveBig4Key(ex.name);
	if (!key) return false;
	return ex.name === LIFT_CANONICAL_LABEL[key];
});

const MEASUREMENT_OPTIONS: { value: MeasurementKey; label: string }[] = [
	{ value: "arms", label: "Biceps (Arms)" },
	{ value: "forearms", label: "Forearms" },
	{ value: "thighs", label: "Quads (Thighs)" },
	{ value: "chest", label: "Chest" },
	{ value: "waist", label: "Waist" },
	{ value: "hips", label: "Hips" },
];

const TYPE_OPTIONS: { value: GoalTargetType; label: string }[] = [
	{ value: "lift", label: "Lift" },
	{ value: "bodyweight", label: "Bodyweight" },
	{ value: "measurement", label: "Measurement" },
];

interface GoalFormDialogProps {
	open: boolean;
	onOpenChange: (open: boolean) => void;
	goal?: GoalWithProgress | null;
}

export function GoalFormDialog({
	open,
	onOpenChange,
	goal,
}: GoalFormDialogProps) {
	const { addGoal, editGoal } = useGoals();
	const isEdit = Boolean(goal);

	const [title, setTitle] = useState("");
	const [targetType, setTargetType] = useState<GoalTargetType>("lift");
	const [liftName, setLiftName] = useState<string>(LIFT_OPTIONS[0].name);
	const [measurementKey, setMeasurementKey] =
		useState<MeasurementKey>("arms");
	const [startingValue, setStartingValue] = useState("");
	const [targetValue, setTargetValue] = useState("");
	const [direction, setDirection] = useState<GoalDirection>("increase");
	const [targetDate, setTargetDate] = useState<Date | undefined>(undefined);
	const [saving, setSaving] = useState(false);

	const liftKey = useMemo(
		() => resolveBig4Key(liftName) as Big4Key | null,
		[liftName],
	);

	// The metric key depends on the target type:
	//   lift       → Big4Key derived from liftName
	//   measurement → MeasurementKey from the second dropdown
	//   bodyweight → null
	const metricKey: GoalMetricKey | null =
		targetType === "lift"
			? liftKey
			: targetType === "measurement"
				? measurementKey
				: null;

	const isMetricValid = targetType === "bodyweight" || metricKey != null;

	// Realistic placeholders per type.
	const placeholders =
		targetType === "lift"
			? { start: "e.g. 65", target: "e.g. 100" }
			: targetType === "bodyweight"
				? { start: "e.g. 82", target: "e.g. 76" }
				: { start: "e.g. 15.0", target: "e.g. 16.5" };

	useEffect(() => {
		if (!open) return;
		if (goal) {
			setTitle(goal.title);
			setTargetType(goal.targetType);
			if (goal.targetType === "lift" && goal.metricKey) {
				setLiftName(LIFT_CANONICAL_LABEL[goal.metricKey as Big4Key]);
			} else {
				setLiftName(LIFT_OPTIONS[0].name);
			}
			if (goal.targetType === "measurement" && goal.metricKey) {
				setMeasurementKey(goal.metricKey as MeasurementKey);
			}
			setStartingValue(String(goal.startingValue));
			setTargetValue(String(goal.targetValue));
			setDirection(goal.direction);
			setTargetDate(
				goal.targetDate ? new Date(goal.targetDate) : undefined,
			);
		} else {
			setTitle("");
			setTargetType("lift");
			setLiftName(LIFT_OPTIONS[0].name);
			setMeasurementKey("arms");
			setStartingValue("");
			setTargetValue("");
			setDirection("increase");
			setTargetDate(undefined);
		}
	}, [open, goal]);

	const handleSubmit = async (e: React.FormEvent) => {
		e.preventDefault();
		const start = Number(startingValue);
		const target = Number(targetValue);
		if (
			!title.trim() ||
			!Number.isFinite(start) ||
			!Number.isFinite(target)
		) {
			toast.error("Title, starting value, and target are required.");
			return;
		}
		if (targetType !== "bodyweight" && !metricKey) {
			toast.error(
				targetType === "lift"
					? "Pick a lift from the list."
					: "Pick a measurement from the list.",
			);
			return;
		}

		setSaving(true);
		try {
			if (isEdit && goal) {
				await editGoal(goal.id, {
					title: title.trim(),
					targetValue: target,
					targetDate: targetDate ? targetDate.toISOString() : null,
				});
			} else {
				const ok = await addGoal({
					title: title.trim(),
					targetType,
					metricKey,
					startingValue: start,
					targetValue: target,
					direction:
						direction ??
						(target >= start ? "increase" : "decrease"),
					targetDate: targetDate ? targetDate.toISOString() : null,
				});
				if (!ok) return;
			}
			onOpenChange(false);
		} finally {
			setSaving(false);
		}
	};

	return (
		<Dialog open={open} onOpenChange={onOpenChange}>
			<DialogContent className="sm:max-w-md rounded-none border-secondary/50 bg-card">
				<form onSubmit={handleSubmit}>
					<DialogHeader>
						<DialogTitle className="text-sm font-bold fupper">
							{isEdit ? "Edit Goal" : "New Goal"}
						</DialogTitle>
					</DialogHeader>

					<div className="py-4 space-y-3">
						{/* Title */}
						<div className="space-y-1">
							<span className="ftext-xs2 font-medium fupper fmuted block">
								Title
							</span>
							<Input
								value={title}
								onChange={(e) => setTitle(e.target.value)}
								placeholder="e.g. Bench 100kg, Cut to 75kg, Biceps 16cm"
								className="rounded-none h-8 text-xs border-border/50 bg-background/50"
								autoFocus
							/>
						</div>

						{!isEdit && (
							<>
								{/* Type — radio group */}
								<div className="space-y-1.5">
									<span className="ftext-xs2 font-medium fupper fmuted block">
										Type
									</span>
									<RadioGroup
										value={targetType}
										onValueChange={(v) =>
											setTargetType(v as GoalTargetType)
										}
										className="grid grid-cols-3 gap-1.5"
									>
										{TYPE_OPTIONS.map(
											({ value, label }) => (
												<div key={value}>
													<RadioGroupItem
														value={value}
														id={`goal-type-${value}`}
														className="sr-only peer"
													/>
													<Label
														htmlFor={`goal-type-${value}`}
														className={cn(
															"fc border border-border/50 bg-background/50 px-2 py-1.5 cursor-pointer rounded-none text-[10px] font-bold uppercase tracking-wider text-center text-muted-foreground base-ease",
															// Base UI sets `data-checked` (boolean attr), not `data-state="checked"`.
															"peer-data-[checked]:border-primary peer-data-[checked]:bg-primary/10 peer-data-[checked]:text-primary",
														)}
													>
														{label}
													</Label>
												</div>
											),
										)}
									</RadioGroup>
								</div>

								{/* Metric picker — depends on target type */}
								{targetType === "lift" && (
									<div className="space-y-1">
										<span className="ftext-xs2 font-medium fupper fmuted block">
											Lift
										</span>
										<Combobox
											items={LIFT_OPTIONS}
											itemToStringValue={(
												item:
													| (typeof LIFT_OPTIONS)[number]
													| string
													| null,
											) =>
												item == null
													? ""
													: typeof item === "string"
														? item
														: item.name
											}
											onValueChange={(item) => {
												if (!item) return;
												setLiftName(
													typeof item === "object"
														? item.name
														: item,
												);
											}}
										>
											<ComboboxInput
												placeholder="Search or type lift name…"
												value={liftName}
												onChange={(e) =>
													setLiftName(e.target.value)
												}
												className="rounded-none h-8 text-xs border-border/50 bg-background/50 focus:border-primary/50 w-full"
											/>
											<ComboboxContent className="rounded-none border-secondary/50 bg-card overflow-y-auto">
												<ComboboxEmpty className="text-xs fmuted p-2">
													Only Bench, Squat, Deadlift,
													and OHP can be tracked as
													goals.
												</ComboboxEmpty>
												<ComboboxList>
													{(
														item: (typeof LIFT_OPTIONS)[number],
													) => (
														<ComboboxItem
															key={item.name}
															value={item}
															className="text-xs rounded-none py-1.5 px-2 hover:bg-muted cursor-pointer fcb"
														>
															<span>
																{item.name}
															</span>
															<span className="ftext-2xs fmuted fupper">
																{item.type}
															</span>
														</ComboboxItem>
													)}
												</ComboboxList>
											</ComboboxContent>
										</Combobox>
										{liftName.trim() && !liftKey && (
											<p className="ftext-2xs text-destructive mt-0.5">
												Not a tracked lift. Pick Bench,
												Squat, Deadlift, or OHP.
											</p>
										)}
									</div>
								)}

								{targetType === "measurement" && (
									<div className="space-y-1">
										<span className="ftext-xs2 font-medium fupper fmuted block">
											Measurement
										</span>
										<Select
											value={measurementKey}
											onValueChange={(v) =>
												setMeasurementKey(
													v as MeasurementKey,
												)
											}
										>
											<SelectTrigger className="rounded-none h-8 text-xs">
												<SelectValue>
													{MEASUREMENT_OPTIONS.find(
														(o) =>
															o.value ===
															measurementKey,
													)?.label ??
														"Select measurement"}
												</SelectValue>
											</SelectTrigger>
											<SelectContent className="rounded-none">
												{MEASUREMENT_OPTIONS.map(
													(o) => (
														<SelectItem
															key={o.value}
															value={o.value}
														>
															{o.label}
														</SelectItem>
													),
												)}
											</SelectContent>
										</Select>
										<p className="ftext-2xs fmuted mt-0.5">
											Compare against the latest logged
											value.
										</p>
									</div>
								)}

								{/* Starting + Target with realistic placeholders */}
								<div className="grid grid-cols-2 gap-2">
									<div className="space-y-1">
										<span className="ftext-xs2 font-medium fupper fmuted block">
											Starting
										</span>
										<Input
											type="number"
											step="any"
											value={startingValue}
											onChange={(e) =>
												setStartingValue(e.target.value)
											}
											placeholder={placeholders.start}
											className="rounded-none h-8 text-xs"
										/>
									</div>
									<div className="space-y-1">
										<span className="ftext-xs2 font-medium fupper fmuted block">
											Target
										</span>
										<Input
											type="number"
											step="any"
											value={targetValue}
											onChange={(e) =>
												setTargetValue(e.target.value)
											}
											placeholder={placeholders.target}
											className="rounded-none h-8 text-xs"
										/>
									</div>
								</div>

								{targetType === "bodyweight" && (
									<div className="space-y-1">
										<span className="ftext-xs2 font-medium fupper fmuted block">
											Direction
										</span>
										<Select
											value={direction}
											onValueChange={(v) =>
												setDirection(v as GoalDirection)
											}
										>
											<SelectTrigger className="rounded-none h-8 text-xs">
												<SelectValue>
													{direction === "increase"
														? "Increase"
														: "Decrease"}
												</SelectValue>
											</SelectTrigger>
											<SelectContent className="rounded-none">
												<SelectItem value="increase">
													Increase
												</SelectItem>
												<SelectItem value="decrease">
													Decrease
												</SelectItem>
											</SelectContent>
										</Select>
									</div>
								)}
							</>
						)}

						{isEdit && (
							<div className="space-y-1">
								<span className="ftext-xs2 font-medium fupper fmuted block">
									New target
								</span>
								<Input
									type="number"
									step="any"
									value={targetValue}
									onChange={(e) =>
										setTargetValue(e.target.value)
									}
									placeholder={placeholders.target}
									className="rounded-none h-8 text-xs"
								/>
							</div>
						)}

						{/* Target date with shadcn calendar */}
						<div className="space-y-1">
							<span className="ftext-xs2 font-medium fupper fmuted block">
								Target date (optional)
							</span>
							<Popover>
								<PopoverTrigger
									render={
										<Button
											type="button"
											variant="outline"
											className={cn(
												"w-full h-8 justify-start text-left text-xs font-normal rounded-none border-border/50 bg-background/50 cursor-help",
												!targetDate && "fmuted",
											)}
										>
											<CalendarDotsIcon className="mr-2 size-3.5 text-muted-foreground" />
											{targetDate ? (
												format(targetDate, "PPP")
											) : (
												<span>No target date</span>
											)}
										</Button>
									}
								/>
								<PopoverContent
									className="w-auto p-0 rounded-none border-secondary/50 bg-card"
									align="start"
								>
									<Calendar
										mode="single"
										selected={targetDate}
										onSelect={setTargetDate}
									/>
									{targetDate && (
										<div className="border-t border-border/40 p-2">
											<Button
												type="button"
												variant="ghost"
												size="sm"
												onClick={() =>
													setTargetDate(undefined)
												}
												className="w-full h-7 text-[10px] rounded-none fmuted hover:text-foreground"
											>
												Clear date
											</Button>
										</div>
									)}
								</PopoverContent>
							</Popover>
						</div>
					</div>

					<DialogFooter>
						<Button
							type="button"
							variant="outline"
							onClick={() => onOpenChange(false)}
							className="rounded-none h-8 text-xs border-border/50 mr-2"
						>
							Cancel
						</Button>
						<Button
							type="submit"
							disabled={saving || !isMetricValid}
							className="rounded-none h-8 text-xs"
						>
							{saving
								? "Saving..."
								: isEdit
									? "Save Changes"
									: "Create Goal"}
						</Button>
					</DialogFooter>
				</form>
			</DialogContent>
		</Dialog>
	);
}
