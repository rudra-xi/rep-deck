import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib";

export function AvatarSkeleton({
	size = "default",
	className,
}: {
	size?: "sm" | "default" | "lg";
	className?: string;
}) {
	const sizeClass =
		size === "sm" ? "size-6" : size === "lg" ? "size-10" : "size-8";
	return <Skeleton className={cn("rounded-none", sizeClass, className)} />;
}
