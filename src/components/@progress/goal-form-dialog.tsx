"use client";

import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
	Dialog,
	DialogContent,
	DialogFooter,
	DialogHeader,
	DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import {
	Select,
	SelectContent,
	SelectItem,
	SelectTrigger,
	SelectValue,
} from "@/components/ui/select";
import { PRESET_EXERCISES } from "@/constants"; // not used — lift options below
import { useGoals } from "@/hooks";
import type { Big4Key } from "@/lib/big4-mapping";
import type {
	GoalDirection,
	GoalTargetType,
	GoalWithProgress,
} from "@/types/goals";

const LIFT_OPTIONS: { value: Big4Key; label: string }[] = [
	{ value: "bench", label: "Bench Press" },
	{ value: "squat", label: "Barbell Squat" },
	{ value: "deadlift", label: "Deadlift" },
	{ value: "ohp", label: "Overhead Press" },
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
	const [liftKey, setLiftKey] = useState<Big4Key>("bench");
	const [startingValue, setStartingValue] = useState("");
	const [targetValue, setTargetValue] = useState("");
	const [direction, setDirection] = useState<GoalDirection>("increase");
	const [targetDate, setTargetDate] = useState("");
	const [saving, setSaving] = useState(false);

	useEffect(() => {
		if (!open) return;
		if (goal) {
			setTitle(goal.title);
			setTargetType(goal.targetType);
			setLiftKey(goal.liftKey ?? "bench");
			setStartingValue(String(goal.startingValue));
			setTargetValue(String(goal.targetValue));
			setDirection(goal.direction);
			setTargetDate(goal.targetDate ? goal.targetDate.slice(0, 10) : "");
		} else {
			setTitle("");
			setTargetType("lift");
			setLiftKey("bench");
			setStartingValue("");
			setTargetValue("");
			setDirection("increase");
			setTargetDate("");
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

		setSaving(true);
		try {
			if (isEdit && goal) {
				await editGoal(goal.id, {
					title: title.trim(),
					targetValue: target,
					targetDate: targetDate || null,
				});
			} else {
				const ok = await addGoal({
					title: title.trim(),
					targetType,
					liftKey: targetType === "lift" ? liftKey : null,
					startingValue: start,
					targetValue: target,
					direction:
						direction ??
						(target >= start ? "increase" : "decrease"),
					targetDate: targetDate || null,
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
						<div className="space-y-1">
							<span className="ftext-xs2 font-medium fupper fmuted block">
								Title
							</span>
							<Input
								value={title}
								onChange={(e) => setTitle(e.target.value)}
								placeholder="e.g. Bench 100kg, Cut to 75kg"
								className="rounded-none h-8 text-xs border-border/50 bg-background/50"
								autoFocus
							/>
						</div>

						{!isEdit && (
							<>
								<div className="space-y-1">
									<span className="ftext-xs2 font-medium fupper fmuted block">
										Type
									</span>
									<Select
										value={targetType}
										onValueChange={(v) =>
											setTargetType(v as GoalTargetType)
										}
									>
										<SelectTrigger className="rounded-none h-8 text-xs">
											<SelectValue />
										</SelectTrigger>
										<SelectContent className="rounded-none">
											<SelectItem value="lift">
												Lift (e1RM)
											</SelectItem>
											<SelectItem value="bodyweight">
												Bodyweight
											</SelectItem>
										</SelectContent>
									</Select>
								</div>

								{targetType === "lift" && (
									<div className="space-y-1">
										<span className="ftext-xs2 font-medium fupper fmuted block">
											Lift
										</span>
										<Select
											value={liftKey}
											onValueChange={(v) =>
												setLiftKey(v as Big4Key)
											}
										>
											<SelectTrigger className="rounded-none h-8 text-xs">
												<SelectValue />
											</SelectTrigger>
											<SelectContent className="rounded-none">
												{LIFT_OPTIONS.map((o) => (
													<SelectItem
														key={o.value}
														value={o.value}
													>
														{o.label}
													</SelectItem>
												))}
											</SelectContent>
										</Select>
									</div>
								)}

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
												<SelectValue />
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
									className="rounded-none h-8 text-xs"
								/>
							</div>
						)}

						<div className="space-y-1">
							<span className="ftext-xs2 font-medium fupper fmuted block">
								Target date (optional)
							</span>
							<Input
								type="date"
								value={targetDate}
								onChange={(e) => setTargetDate(e.target.value)}
								className="rounded-none h-8 text-xs"
							/>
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
							disabled={saving}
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
