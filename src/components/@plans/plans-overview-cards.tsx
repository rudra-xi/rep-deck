"use client";

import {
	CaretLeftIcon,
	CaretRightIcon,
	FolderStarIcon,
} from "@phosphor-icons/react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";
import { deletePlan } from "@/actions/plans";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Switch } from "@/components/ui/switch";
import type { PlanWithStructure } from "@/db/schema";
import { WEEKDAY_NAMES } from "@/lib/weekday-anchor";
import {
	CreatePlanDialog,
	DeletePlanDialog,
	DuplicatePlanDialog,
	EditPlanDialog,
} from "@/plan-dialogs";
import { PlansOverviewSkeleton } from "@/skeletons";

interface PlansOverviewCardsProps {
	plans: PlanWithStructure[];
	selectedPlanId: string;
	onSelectPlan: (id: string) => void;
	onSetActivePlan: (id: string) => Promise<void>;
	loading?: boolean;
}

interface PlanCardItemProps {
	plan: PlanWithStructure;
	isSelected: boolean;
	onSelectPlan: (id: string) => void;
	onSetActivePlan: (id: string) => Promise<void>;
}

function PlanCardItem({
	plan,
	isSelected,
	onSelectPlan,
	onSetActivePlan,
}: PlanCardItemProps) {
	const router = useRouter();
	const [isActivating, setIsActivating] = useState(false);

	const handleDelete = async () => {
		try {
			await deletePlan(plan.id);
			toast.success(`Plan "${plan.name}" deleted`, {
				description: "The plan has been removed successfully.",
				duration: 3000,
			});
			router.refresh();
		} catch (error) {
			toast.error("Failed to delete plan", {
				description:
					error instanceof Error
						? error.message
						: "An unexpected error occurred.",
				duration: 4000,
			});
		}
	};

	const handleSetActive = async () => {
		if (plan.active) {
			toast.info(`"${plan.name}" is already active`, {
				description:
					"This plan is currently your active training plan.",
				duration: 2500,
			});
			return;
		}

		setIsActivating(true);
		const loadingToast = toast.loading(`Activating "${plan.name}"...`, {
			description: "Please wait while we update your active plan.",
			duration: 2500,
		});

		try {
			await onSetActivePlan(plan.id);
			toast.dismiss(loadingToast);
			toast.success(`"${plan.name}" is now active!`, {
				description:
					"Your training plan has been updated successfully.",
				duration: 3000,
			});
			router.refresh();
		} catch (error) {
			toast.dismiss(loadingToast);
			toast.error("Failed to activate plan", {
				description:
					error instanceof Error
						? error.message
						: "An unexpected error occurred.",
				duration: 4000,
			});
		} finally {
			setIsActivating(false);
		}
	};

	const formattedStartDate = plan.startDate
		? new Date(plan.startDate).toLocaleDateString("en-US", {
				day: "numeric",
				month: "short",
				year: "numeric",
			})
		: "N/A";

	return (
		<Card
			size="sm"
			onClick={() => {
				onSelectPlan(plan.id);
				if (!isSelected) {
					toast.info(`Viewing "${plan.name}"`, {
						description: `Plan version ${plan.version} - ${plan.active ? "Active" : "Archived"}`,
						duration: 2000,
					});
				}
			}}
			className={`relative cursor-pointer border bg-card/50 base-ease ${
				isSelected
					? "border-primary ring-1 ring-primary/40"
					: "border-secondary/50 hover:border-primary/50"
			}`}
		>
			<CardHeader className="space-y-0 pb-2 flex fcb">
				<div className="fg1_5">
					<CardTitle className="text-xs font-bold fupper text-foreground">
						{plan.name}
					</CardTitle>
					<Badge variant="outline" className="text-xs font-bold">
						v{plan.version}
					</Badge>
				</div>

				<div className="fc border border-primary/30 bg-primary/10 p-1.5 text-primary rounded-md sh0">
					<FolderStarIcon className="size-3.5" weight="bold" />
				</div>
			</CardHeader>

			<CardContent className="space-y-3 pt-1">
				<div className="fcb text-[11px] text-muted-foreground">
					<span>Started:</span>
					<span className="font-semibold text-foreground">
						{formattedStartDate}
					</span>
				</div>
				{plan.anchorWeekday != null && (
					<div className="fcb text-[11px] text-muted-foreground">
						<span>Anchor:</span>
						<span className="font-semibold fmuted">
							{WEEKDAY_NAMES[plan.anchorWeekday]}
						</span>
					</div>
				)}

				<div className="fcb gap-2 border-t border-border/40 pt-2.5">
					<div className="fcol1">
						<span
							className={`${plan.active ? "text-primary" : "fmuted"} text-[10px] font-bold uppercase`}
						>
							{plan.active ? "Active" : "Archived"}
						</span>
						{plan.active && (
							<span className="ftext-2xs fmuted">
								Current training plan
							</span>
						)}
					</div>
					<Switch
						checked={plan.active}
						onCheckedChange={() => handleSetActive()}
						disabled={isActivating}
						onClick={(e) => e.stopPropagation()}
						className="shrink-0"
					/>
				</div>

				<div className="flex items-end justify-end gap-2">
					<EditPlanDialog plan={plan} />
					<DuplicatePlanDialog plan={plan} />
					<DeletePlanDialog
						planName={plan.name}
						onDelete={handleDelete}
					/>
				</div>
			</CardContent>
		</Card>
	);
}

export function PlansOverviewCards({
	plans,
	selectedPlanId,
	onSelectPlan,
	onSetActivePlan,
	loading = false,
}: PlansOverviewCardsProps) {
	const [mobileIndex, setMobileIndex] = useState<number>(() => {
		const activeIdx = plans.findIndex((p) => p.active);
		return activeIdx >= 0 ? activeIdx + 1 : 1;
	});

	const totalItems = plans.length + 1;
	const currentMobilePlan = mobileIndex > 0 ? plans[mobileIndex - 1] : null;

	const handleMobileNav = (direction: "prev" | "next") => {
		const newIndex =
			direction === "prev"
				? Math.max(0, mobileIndex - 1)
				: Math.min(totalItems - 1, mobileIndex + 1);

		setMobileIndex(newIndex);

		if (newIndex > 0) {
			const plan = plans[newIndex - 1];
			toast.info(`Viewing "${plan.name}"`, {
				description: `Plan ${newIndex} of ${totalItems - 1}`,
				duration: 1500,
			});
		} else {
			toast.info("Create a new plan", {
				description: "Ready to create a new training plan.",
				duration: 1500,
			});
		}
	};

	if (loading) return <PlansOverviewSkeleton count={plans.length || 3} />;

	return (
		<div className="space-y-3">
			<div className="block md:hidden space-y-2">
				<div className="fcb px-1">
					<span />
					<div className="fcx gap-1">
						<Button
							variant="ghost"
							size="icon"
							className="h-7 w-7"
							disabled={mobileIndex === 0}
							onClick={() => handleMobileNav("prev")}
						>
							<CaretLeftIcon size={14} />
						</Button>
						<span className="text-[11px] font-medium text-foreground min-w-16 text-center mt-1.5">
							{mobileIndex + 1} of {totalItems}
						</span>
						<Button
							variant="ghost"
							size="icon"
							className="h-7 w-7"
							disabled={mobileIndex === totalItems - 1}
							onClick={() => handleMobileNav("next")}
						>
							<CaretRightIcon size={14} />
						</Button>
					</div>
				</div>

				{mobileIndex === 0 ? (
					<CreatePlanDialog />
				) : (
					currentMobilePlan && (
						<PlanCardItem
							plan={currentMobilePlan}
							isSelected={currentMobilePlan.id === selectedPlanId}
							onSelectPlan={onSelectPlan}
							onSetActivePlan={onSetActivePlan}
						/>
					)
				)}
			</div>

			<div className="hidden md:grid md:grid-cols-2 lg:grid-cols-4 gap-4">
				<CreatePlanDialog />

				{plans.map((plan) => (
					<PlanCardItem
						key={plan.id}
						plan={plan}
						isSelected={plan.id === selectedPlanId}
						onSelectPlan={onSelectPlan}
						onSetActivePlan={onSetActivePlan}
					/>
				))}
			</div>
		</div>
	);
}
