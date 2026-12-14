import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";

function PlanCardItemSkeleton() {
	return (
		<Card
			size="sm"
			className="relative border border-secondary/50 bg-card/50 base-ease rounded-none shadow-none"
		>
			<CardHeader className="space-y-0 pb-2 flex fcb">
				<div className="fcy gap-1.5 min-w-0">
					<Skeleton className="h-3 w-24 rounded-sm" />
					<Skeleton className="h-5 w-8 rounded-none" />
				</div>
				<Skeleton className="size-7 rounded-md sh0" />
			</CardHeader>
			<CardContent className="space-y-3 pt-1">
				<div className="fcb">
					<Skeleton className="h-3 w-14 rounded-sm" />
					<Skeleton className="h-3 w-24 rounded-sm" />
				</div>
				<div className="fcb gap-2 border-t border-border/40 pt-2.5">
					<Skeleton className="h-5 w-16 rounded-none" />
					<Skeleton className="h-6 w-16 rounded-none" />
				</div>
				<div className="flex items-end justify-end gap-2">
					<Skeleton className="size-7 rounded-none" />
					<Skeleton className="size-7 rounded-none" />
				</div>
			</CardContent>
		</Card>
	);
}

export function PlansOverviewSkeleton({ count = 4 }: { count?: number }) {
	return (
		<div className="space-y-3">
			<div className="block md:hidden space-y-2">
				<div className="fcb px-1">
					<span />
					<div className="fcx gap-1">
						<Skeleton className="size-7 rounded-md" />
						<Skeleton className="h-3 w-16 rounded-sm mt-1.5" />
						<Skeleton className="size-7 rounded-md" />
					</div>
				</div>
				<PlanCardItemSkeleton />
			</div>

			<div className="hidden md:grid md:grid-cols-2 lg:grid-cols-4 gap-4">
				<Card
					size="sm"
					className="relative cursor-pointer border border-dashed border-primary/40 bg-card/30 rounded-none shadow-none base-ease h-full fcol justify-between"
				>
					<CardHeader className="space-y-0 pb-2 flex fcb">
						<div className="fcy gap-1.5">
							<Skeleton className="h-3 w-16 rounded-sm" />
							<Skeleton className="h-4 w-14 rounded-none" />
						</div>
						<Skeleton className="size-7 rounded-md sh0" />
					</CardHeader>
					<CardContent className="space-y-3 pt-1 fgrow fcol justify-between">
						<div className="fcol items-center justify-center py-4 text-center border-t border-border/40 gap-2">
							<Skeleton className="size-8 rounded-full" />
							<Skeleton className="h-3 w-28 rounded-sm" />
							<Skeleton className="h-3 w-32 rounded-sm" />
						</div>
					</CardContent>
				</Card>

				{Array.from({ length: count }).map((_, i) => (
					<PlanCardItemSkeleton key={i} />
				))}
			</div>
		</div>
	);
}
