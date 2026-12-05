import { getTranslations } from "next-intl/server";
import { ServerLink as Link } from "@/i18n/server-link";
import { getSiteLegal } from "@/shared/legal/site-legal";
import {
  LegalSection,
  LegalShell,
  formatLegalDate,
} from "@/features/legal/ui/legal-shell";

const SECTION_IDS = [
  "controller",
  "scope",
  "data",
  "purposes",
  "legalBasis",
  "recipients",
  "retention",
  "rights",
  "cookies",
  "security",
  "transfers",
  "changes",
  "contact",
] as const;

type SectionId = (typeof SECTION_IDS)[number];

export async function PrivacyPolicyView({ locale }: { locale: string }) {
  const t = await getTranslations({ locale, namespace: "Privacy" });
  const legal = getSiteLegal();
  const effective = formatLegalDate(legal.effectiveDateIso, locale);

  const bullets = (key: `sections.${SectionId}.items`) => {
    const raw = t.raw(key);
    return Array.isArray(raw) ? (raw as string[]) : [];
  };

  return (
    <LegalShell
      brand={legal.productName}
      eyebrow={t("eyebrow")}
      title={t("title")}
      lead={t("lead")}
      effectiveLabel={t("effectiveLabel")}
      effectiveIso={legal.effectiveDateIso}
      effectiveFormatted={effective}
      version={t("version")}
      tocLabel={t("tocLabel")}
      toc={SECTION_IDS.map((id) => ({
        id,
        title: t(`sections.${id}.title`),
      }))}
      footnote={t("footnote")}
    >
      {(SECTION_IDS as readonly SectionId[]).map((id, index) => {
        const items = bullets(`sections.${id}.items`);
        const body = t(`sections.${id}.body`);
        const body2Key = `sections.${id}.body2` as const;
        const hasBody2 = t.has(body2Key);

        return (
          <LegalSection
            key={id}
            id={id}
            index={index}
            title={t(`sections.${id}.title`)}
          >
            {id === "controller" ? (
              <dl className="legal-doc__facts">
                <div>
                  <dt>{t("facts.controller")}</dt>
                  <dd>{legal.controllerName}</dd>
                </div>
                {legal.controllerIco ? (
                  <div>
                    <dt>{t("facts.ico")}</dt>
                    <dd className="data-num">{legal.controllerIco}</dd>
                  </div>
                ) : null}
                {legal.address ? (
                  <div>
                    <dt>{t("facts.address")}</dt>
                    <dd>{legal.address}</dd>
                  </div>
                ) : null}
                <div>
                  <dt>{t("facts.email")}</dt>
                  <dd>
                    <a href={`mailto:${legal.privacyEmail}`}>
                      {legal.privacyEmail}
                    </a>
                  </dd>
                </div>
                <div>
                  <dt>{t("facts.jurisdiction")}</dt>
                  <dd>{legal.jurisdiction}</dd>
                </div>
              </dl>
            ) : null}

            {body ? <p>{body}</p> : null}
            {hasBody2 ? <p>{t(body2Key)}</p> : null}

            {items.length > 0 ? (
              <ul>
                {items.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            ) : null}

            {id === "rights" && t.has("sections.rights.action") ? (
              <p className="legal-doc__action">
                {t("sections.rights.action")}{" "}
                <Link href="/profile#gdpr">
                  {t("sections.rights.actionHrefLabel")}
                </Link>
              </p>
            ) : null}
          </LegalSection>
        );
      })}
    </LegalShell>
  );
}
