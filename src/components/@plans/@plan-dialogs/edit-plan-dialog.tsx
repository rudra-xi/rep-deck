"use client";

import {
	CalendarDotsIcon,
	PencilSimpleIcon,
	RepeatIcon,
} from "@phosphor-icons/react";
import { format } from "date-fns";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { updatePlan } from "@/actions/plans";
import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import {
	Dialog,
	DialogContent,
	DialogFooter,
	DialogHeader,
	DialogTitle,
	DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import {
	Popover,
	PopoverContent,
	PopoverTrigger,
} from "@/components/ui/popover";
import {
	Select,
	SelectContent,
	SelectItem,
	SelectTrigger,
	SelectValue,
} from "@/components/ui/select";
import type { PlanWithStructure } from "@/db/schema";
import { useDialog } from "@/hooks";
import { cn } from "@/lib/utils";
import { WEEKDAY_NAMES } from "@/lib/weekday-anchor";

const NO_ANCHOR = "none";

interface EditPlanDialogProps {
	plan: PlanWithStructure;
}

export function EditPlanDialog({ plan }: EditPlanDialogProps) {
	const router = useRouter();
	const { open, setOpen, loading, setLoading } = useDialog();

	const [name, setName] = useState(plan.name);
	const [version, setVersion] = useState<number | string>(plan.version);
	const [startDate, setStartDate] = useState<Date | undefined>(
		plan.startDate ? new Date(plan.startDate) : undefined,
	);
	const [anchor, setAnchor] = useState<string>(
		plan.anchorWeekday != null ? String(plan.anchorWeekday) : NO_ANCHOR,
	);

	useEffect(() => {
		if (!open) return;
		setName(plan.name);
		setVersion(plan.version);
		setStartDate(plan.startDate ? new Date(plan.startDate) : undefined);
		setAnchor(
			plan.anchorWeekday != null ? String(plan.anchorWeekday) : NO_ANCHOR,
		);
	}, [open, plan]);

	const handleSubmit = async (e: React.FormEvent) => {
		e.preventDefault();
		if (!name.trim()) return;

		setLoading(true);
		try {
			await updatePlan(plan.id, {
				name: name.trim(),
				version: Number(version) || 1,
				startDate: startDate ? startDate.toISOString() : null,
				anchorWeekday: anchor === NO_ANCHOR ? null : Number(anchor),
			});
			toast.success("Plan updated", {
				description: `"${name.trim()}" (v${Number(version) || 1}) has been updated successfully.`,
			});
			setOpen(false);
			router.refresh();
		} catch {
			toast.error("Update failed", {
				description: "There was an error updating the plan.",
			});
		} finally {
			setLoading(false);
		}
	};

	return (
		<Dialog open={open} onOpenChange={setOpen}>
			<DialogTrigger
				render={
					<Button
						size="icon"
						variant="ghost"
						onClick={(e) => {
							e.stopPropagation();
							setOpen(true);
						}}
						className="rounded-none h-7 border-border/80 text-primary bg-muted/40"
					>
						<PencilSimpleIcon className="size-3" weight="bold" />
					</Button>
				}
			/>

			<DialogContent className="sm:max-w-md rounded-none border-secondary/50 bg-card">
				<form onSubmit={handleSubmit}>
					<DialogHeader>
						<DialogTitle className="text-sm font-bold fupper text-foreground">
							Edit Plan
						</DialogTitle>
					</DialogHeader>

					<div className="py-4 space-y-3">
						<div className="grid grid-cols-2 gap-2">
							<div className="space-y-1">
								<span className="ftext-xs2 font-medium fupper fmuted block">
									Plan Name
								</span>
								<Input
									value={name}
									onChange={(e) => setName(e.target.value)}
									className="rounded-none h-8 text-xs border-border/50 bg-background/50 focus:border-primary/50"
									autoFocus
								/>
							</div>

							<div className="space-y-1">
								<span className="ftext-xs2 font-medium fupper fmuted block">
									Version
								</span>
								<Input
									type="number"
									min={1}
									value={version}
									onChange={(e) => {
										const v = e.target.value;
										setVersion(v === "" ? "" : Number(v));
									}}
									className="rounded-none h-8 text-xs border-border/50 bg-background/50 focus:border-primary/50"
								/>
							</div>
						</div>

						<div className="space-y-1">
							<span className="ftext-xs2 font-medium fupper fmuted block">
								Start Date
							</span>
							<Popover>
								<PopoverTrigger
									render={
										<Button
											variant="outline"
											className={cn(
												"w-full h-8 justify-start text-left text-xs font-normal rounded-none border-border/50 bg-background/50 cursor-help",
												!startDate &&
													"text-muted-foreground",
											)}
										>
											<CalendarDotsIcon className="mr-2 size-3.5 text-muted-foreground" />
											{startDate ? (
												format(startDate, "PPP")
											) : (
												<span>Pick a date</span>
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
										selected={startDate}
										onSelect={setStartDate}
									/>
								</PopoverContent>
							</Popover>
						</div>

						<div className="space-y-1">
							<span className="ftext-xs2 font-medium fupper fmuted block">
								Weekday Anchor
							</span>
							<Select
								value={anchor}
								onValueChange={(value) =>
									setAnchor(value ?? NO_ANCHOR)
								}
							>
								<SelectTrigger className="rounded-none h-8 text-xs border-border/50 bg-background/50">
									<SelectValue>
										{anchor === NO_ANCHOR
											? "Rotation"
											: `Starts on ${WEEKDAY_NAMES[Number(anchor)]}`}
									</SelectValue>
								</SelectTrigger>
								<SelectContent className="rounded-none">
									<SelectItem
										value={NO_ANCHOR}
										label="Rotation"
										className="text-xs rounded-none"
									>
										<span className="fcy gap-1.5">
											<RepeatIcon
												className="size-3"
												weight="bold"
											/>
											Rotation
										</span>
									</SelectItem>
									{WEEKDAY_NAMES.map((day, i) => (
										<SelectItem
											key={day}
											value={i.toString()}
											label={`Starts on ${day}`}
											className="text-xs rounded-none"
										>
											Starts on {day}
										</SelectItem>
									))}
								</SelectContent>
							</Select>
						</div>
					</div>

					<DialogFooter>
						<Button
							type="button"
							variant="outline"
							onClick={() => setOpen(false)}
							className="rounded-none h-8 text-xs border-border/50 mr-2"
						>
							Cancel
						</Button>
						<Button
							type="submit"
							disabled={loading || !name.trim()}
							className="rounded-none h-8 text-xs"
						>
							{loading ? "Saving..." : "Save Changes"}
						</Button>
					</DialogFooter>
				</form>
			</DialogContent>
		</Dialog>
	);
}
