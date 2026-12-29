import { clsx } from "clsx";

interface HeaderWrapperProps {
	children: React.ReactNode;
}
/**
 * Fixed site header.
 *
 * It used to hide on scroll-down and slide back on scroll-up; the nav then
 * vanished while people were browsing the product grid. It now stays pinned at
 * every scroll position, offset below the TopBar (which sets --topbar-height).
 */
export function HeaderWrapper({ children }: HeaderWrapperProps) {
	return (
		<header
			className={clsx(
				"fixed inset-x-0 z-50 h-16",
				"bg-surface-base/80 backdrop-blur-md",
				"border-b border-line-subtle",
			)}
			style={{ top: "var(--topbar-height, 0px)" }}
		>
			{children}
		</header>
	);
}
