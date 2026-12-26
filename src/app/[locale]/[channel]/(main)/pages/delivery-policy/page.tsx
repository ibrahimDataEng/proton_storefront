import { type Metadata } from "next";
import { notFound } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { UAE_SHIPPING } from "@/lib/uae-shipping";
import { Container } from "@/ui/components/Container";

type PageProps = { params: Promise<{ channel: string; locale: string }> };

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
	const { locale, channel } = await params;
	if (channel !== UAE_SHIPPING.channel) notFound();
	const t = await getTranslations({ locale, namespace: "deliveryPolicy" });
	return { title: `${t("title")} · Tawasi Plus` };
}

export default async function DeliveryPolicyPage({ params }: PageProps) {
	const { locale, channel } = await params;
	if (channel !== UAE_SHIPPING.channel) notFound();
	const t = await getTranslations({ locale, namespace: "deliveryPolicy" });
	const { freeFrom, standardFee, minBusinessDays, maxBusinessDays } = UAE_SHIPPING;

	return (
		<Container className="pb-16 pt-8">
			<article className="max-w-2xl space-y-6">
				<h1 className="text-3xl font-semibold text-content-primary">{t("title")}</h1>
				<section className="space-y-2">
					<h2 className="text-xl font-semibold text-content-primary">{t("area")}</h2>
					<p className="text-content-secondary">
						{t("timing", { min: minBusinessDays, max: maxBusinessDays })}
					</p>
				</section>
				<section className="space-y-2">
					<h2 className="text-xl font-semibold text-content-primary">{t("ratesTitle")}</h2>
					<ul className="list-disc space-y-1 ps-5 text-content-secondary">
						<li>{t("free", { threshold: freeFrom })}</li>
						<li>{t("standard", { fee: standardFee, threshold: freeFrom })}</li>
					</ul>
					<p className="text-content-secondary">{t("address")}</p>
				</section>
			</article>
		</Container>
	);
}
