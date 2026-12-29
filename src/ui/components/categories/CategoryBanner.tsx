// Optional photo banner at the top of a category page.
// Only the categories listed below have a cover; every other category renders
// nothing, so adding or removing a cover never changes the layout elsewhere.
import Image from "next/image";

const CATEGORY_COVERS: Record<string, { src: string }> = {
	nuts: { src: "/category-covers/nuts.jpg" },
	"dried-fruits": { src: "/category-covers/dried-fruits.jpg" },
	spices: { src: "/category-covers/spices.jpg" },
};

export function CategoryBanner({ slug }: { slug: string }) {
	const cover = CATEGORY_COVERS[slug];

	if (!cover) {
		return null;
	}

	return (
		<div className="mb-6 overflow-hidden rounded-lg">
			{/* Decorative: the category name is the h1 right below it */}
			<Image
				src={cover.src}
				alt=""
				width={1600}
				height={900}
				sizes="(min-width: 1024px) 900px, 100vw"
				className="h-40 w-full object-cover object-center md:h-56"
			/>
		</div>
	);
}
