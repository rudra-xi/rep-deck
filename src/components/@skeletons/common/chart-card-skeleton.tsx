import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib";
import { CardsHeaderSkeleton } from "./cards-header-skeleton";

function KpiMiniBoxSkeleton({ lines = 2 }: { lines?: number }) {
	return (
		<div className="p-2 bg-background/50 border border-border/40 rounded-none space-y-1.5">
			{Array.from({ length: lines }).map((_, i) => (
				<Skeleton
					key={i}
					className={cn(
						"rounded-sm",
						i === 0 ? "h-2.5 w-16" : "h-3.5 w-24",
					)}
				/>
			))}
		</div>
	);
}

function StatStripSkeleton() {
	return (
		<div className="grid grid-cols-3 gap-2">
			{Array.from({ length: 3 }).map((_, i) => (
				<KpiMiniBoxSkeleton key={i} lines={2} />
			))}
		</div>
	);
}

export function ChartCardSkeleton({
	height = "h-[220px]",
	hasToggleRow = false,
	hasKpiRow = false,
	toggleCount = 4,
	titleWidth = "w-32",
	hasViewToggle = false,
}: {
	height?: string;
	hasToggleRow?: boolean;
	hasKpiRow?: boolean;
	toggleCount?: number;
	titleWidth?: string;
	hasViewToggle?: boolean;
}) {
	return (
		<Card size="sm" className="relative fcard-flat card-ease">
			<CardsHeaderSkeleton
				titleWidth={titleWidth}
				trailing={
					<div className="fcy gap-2">
						{hasToggleRow && (
							<div className="flex gap-1">
								{Array.from({ length: toggleCount }).map(
									(_, i) => (
										<Skeleton
											key={i}
											className="h-5 w-9 rounded-none"
										/>
									),
								)}
							</div>
						)}
						{hasViewToggle && (
							<div className="flex gap-1">
								<Skeleton className="h-5 w-6 rounded-none" />
								<Skeleton className="h-5 w-6 rounded-none" />
							</div>
						)}
					</div>
				}
			/>
			<CardContent className="p-4 pt-1 fcol3">
				{hasKpiRow && <StatStripSkeleton />}
				<Skeleton className={cn("w-full rounded-none", height)} />
			</CardContent>
		</Card>
	);
}
