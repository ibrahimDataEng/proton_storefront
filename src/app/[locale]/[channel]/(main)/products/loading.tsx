import { getTranslations } from "next-intl/server";
import { Loader } from "@/ui/atoms/Loader";

export default async function Loading() {
	const t = await getTranslations("common");

	return (
		<div className="flex min-h-screen flex-col items-center justify-center">
			<Loader label={t("loading")} />
		</div>
	);
}
