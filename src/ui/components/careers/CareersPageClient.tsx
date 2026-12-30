import { getTranslations, getLocale } from "next-intl/server";
import { Briefcase, CheckCircle2, Mail, MapPin } from "lucide-react";
import { Container } from "@/ui/components/Container";

const WHATSAPP_NUMBER = "971558711442";
const CONTACT_EMAIL = "info@tawasiplus.com";

/** Same glyph as SupplierCtaSection / CheckoutWhatsApp — lucide has no WhatsApp icon. */
function WhatsAppIcon({ className }: { className?: string }) {
	return (
		<svg
			xmlns="http://www.w3.org/2000/svg"
			viewBox="0 0 24 24"
			fill="currentColor"
			className={className}
			aria-hidden="true"
		>
			<path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z" />
		</svg>
	);
}

async function CareersHero() {
	const t = await getTranslations("careers.hero");
	const waUrl = `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(t("waMessage"))}`;

	return (
		<section className="relative overflow-hidden bg-brand-primary py-16 md:py-24">
			<div
				className="pointer-events-none absolute inset-0"
				style={{
					background: "radial-gradient(ellipse at 50% -5%, rgba(255,255,255,0.09) 0%, transparent 62%)",
				}}
				aria-hidden="true"
			/>

			<Container className="relative z-10">
				<div className="mx-auto max-w-3xl text-center">
					<span className="inline-flex items-center rounded-full bg-white/10 px-4 py-1.5 text-xs font-semibold uppercase tracking-wider text-white ring-1 ring-white/15">
						{t("eyebrow")}
					</span>

					<h1 className="mt-5 text-4xl font-extrabold leading-tight tracking-tight text-white sm:text-5xl md:text-6xl">
						{t("headline")}
					</h1>

					<p className="mx-auto mt-5 text-base leading-relaxed text-white/80 md:mt-6 md:text-lg">
						{t("intro")}
					</p>

					<div className="mt-9 flex flex-col items-center justify-center gap-3 sm:flex-row sm:gap-4">
						<a
							href="#jobs"
							className="inline-flex w-full items-center justify-center rounded-xl bg-white px-7 py-3.5 text-base font-semibold text-brand-primary shadow-lg transition-all duration-200 hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/60 sm:w-auto"
						>
							{t("ctaJobs")}
						</a>

						<a
							href={waUrl}
							target="_blank"
							rel="noopener noreferrer"
							className="inline-flex w-full items-center justify-center gap-2 rounded-xl border-2 border-white/40 px-7 py-3.5 text-base font-semibold text-white transition-all duration-200 hover:border-white/70 hover:bg-white/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/60 sm:w-auto"
						>
							<WhatsAppIcon className="h-5 w-5 shrink-0" />
							{t("ctaApply")}
						</a>
					</div>
				</div>
			</Container>
		</section>
	);
}

async function CareersJobsSection() {
	const t = await getTranslations("careers.jobs");
	const tHero = await getTranslations("careers.hero");
	const tApply = await getTranslations("careers.apply");

	const requirements = [t("req1"), t("req2"), t("req3"), t("req4")];
	const waUrl = `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(tHero("waMessage"))}`;
	const mailtoUrl = `mailto:${CONTACT_EMAIL}?subject=${encodeURIComponent(tApply("emailSubject"))}`;

	return (
		<section id="jobs" className="scroll-mt-20 bg-surface-raised py-14 md:py-24">
			<Container>
				<div className="mb-10 text-center md:mb-12">
					<h2 className="text-3xl font-bold text-content-primary md:text-4xl">{t("sectionTitle")}</h2>
				</div>

				<article className="group relative mx-auto max-w-4xl overflow-hidden rounded-2xl border border-line-subtle bg-surface-base shadow-soft transition-shadow hover:border-brand-primary/40 hover:shadow-raised">
					<div className="absolute inset-y-0 start-0 w-1 origin-center scale-y-0 rounded-s-2xl bg-brand-primary transition-transform duration-200 group-hover:scale-y-100" />

					<div className="p-6 md:p-8">
						<div className="flex flex-wrap items-center gap-2.5">
							<span className="inline-flex items-center gap-2 rounded-full bg-brand-primary/10 px-3 py-1 text-xs font-semibold text-brand-primary">
								<span className="h-1.5 w-1.5 rounded-full bg-brand-primary" aria-hidden="true" />
								{t("openBadge")}
							</span>
							<span className="inline-flex items-center gap-1.5 rounded-full border border-line-subtle px-3 py-1 text-xs font-medium text-content-secondary">
								<MapPin className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
								{t("jobLocation")}
							</span>
						</div>

						<h3 className="mt-4 text-2xl font-bold text-content-primary md:text-3xl">{t("jobTitle")}</h3>

						<p className="mt-3 max-w-3xl text-sm leading-relaxed text-content-secondary md:text-base">
							{t("jobSummary")}
						</p>

						<div className="mt-6 h-px bg-line-subtle" />

						<ul className="mt-6 grid gap-3 sm:grid-cols-2 sm:gap-x-8">
							{requirements.map((requirement) => (
								<li key={requirement} className="flex items-start gap-3">
									<CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-brand-primary" aria-hidden="true" />
									<span className="text-sm leading-relaxed text-content-secondary">{requirement}</span>
								</li>
							))}
						</ul>

						<div className="mt-8 flex flex-col gap-3 sm:flex-row">
							<a
								href={waUrl}
								target="_blank"
								rel="noopener noreferrer"
								className="inline-flex items-center justify-center gap-2 rounded-xl bg-brand-primary px-6 py-3 text-sm font-semibold text-white transition-opacity duration-200 hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-primary/40"
							>
								<WhatsAppIcon className="h-5 w-5 shrink-0" />
								{t("applyNow")}
							</a>

							<a
								href={mailtoUrl}
								className="inline-flex items-center justify-center gap-2 rounded-xl border border-line-default px-6 py-3 text-sm font-semibold text-content-primary transition-colors duration-200 hover:border-brand-primary hover:text-brand-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-primary/40"
							>
								<Mail className="h-4 w-4 shrink-0" aria-hidden="true" />
								{t("applyEmail")}
							</a>
						</div>
					</div>
				</article>
			</Container>
		</section>
	);
}

async function CareersApplySection() {
	const t = await getTranslations("careers");
	const waUrl = `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(t("hero.waMessage"))}`;
	const mailtoUrl = `mailto:${CONTACT_EMAIL}?subject=${encodeURIComponent(t("apply.emailSubject"))}`;

	return (
		<section className="bg-surface-base py-14 md:py-24">
			<Container>
				<div className="mx-auto max-w-4xl rounded-2xl border border-line-subtle bg-surface-raised p-6 md:p-8">
					<div className="flex items-start gap-4">
						<span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-brand-primary/10 text-brand-primary">
							<Briefcase className="h-5 w-5" aria-hidden="true" />
						</span>
						<div>
							<h2 className="text-xl font-semibold text-content-primary md:text-2xl">{t("other.title")}</h2>
							<p className="mt-2 text-sm leading-relaxed text-content-secondary md:text-base">
								{t("other.body")}
							</p>
						</div>
					</div>
				</div>

				<div className="mx-auto mt-8 max-w-4xl rounded-2xl border border-brand-primary/20 bg-brand-primary/5 p-6 md:p-10">
					<h2 className="text-2xl font-bold text-content-primary md:text-3xl">{t("apply.title")}</h2>
					<p className="mt-3 max-w-2xl text-sm leading-relaxed text-content-secondary md:text-base">
						{t("apply.body")}
					</p>

					<div className="mt-7 flex flex-col gap-3 sm:flex-row">
						<a
							href={waUrl}
							target="_blank"
							rel="noopener noreferrer"
							className="inline-flex items-center justify-center gap-2 rounded-xl px-6 py-3 text-sm font-semibold text-white shadow-sm transition-opacity duration-200 hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-primary/40"
							style={{ backgroundColor: "#25D366" }}
						>
							<WhatsAppIcon className="h-5 w-5 shrink-0" />
							{t("apply.whatsapp")}
						</a>

						<a
							href={mailtoUrl}
							className="inline-flex items-center justify-center gap-2 rounded-xl border border-line-default bg-surface-base px-6 py-3 text-sm font-semibold text-content-primary transition-colors duration-200 hover:border-brand-primary hover:text-brand-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-primary/40"
						>
							<Mail className="h-4 w-4 shrink-0" aria-hidden="true" />
							{t("apply.email")}
						</a>
					</div>
				</div>
			</Container>
		</section>
	);
}

export async function CareersPageClient() {
	const locale = await getLocale();

	return (
		<main lang={locale}>
			<CareersHero />
			<CareersJobsSection />
			<CareersApplySection />
		</main>
	);
}
