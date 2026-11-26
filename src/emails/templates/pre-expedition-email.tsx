import { Text } from "@react-email/components";
import { EmailLayout, paragraphStyle } from "../components/email-layout";

export type PreExpeditionEmailProps = {
  expeditionTitle: string;
  startDate: string;
  river?: string | null;
  basin?: string | null;
  country?: string | null;
};

function locationClause(river?: string | null, basin?: string | null, country?: string | null): string {
  const riverPart = river && basin ? `the ${river} (${basin})` : river ? `the ${river}` : basin ? `the ${basin}` : null;
  if (riverPart && country) return ` on ${riverPart}, ${country}`;
  if (riverPart) return ` on ${riverPart}`;
  if (country) return ` in ${country}`;
  return "";
}

export function PreExpeditionEmail({ expeditionTitle, startDate, river, basin, country }: PreExpeditionEmailProps) {
  return (
    <EmailLayout
      previewText={`${expeditionTitle} departs ${startDate}`}
      heading={`Upcoming expedition - ${expeditionTitle}`}
      supportEmail="johan@thewildernessproject.org"
    >
      <Text style={paragraphStyle}>
        You&apos;re assigned to <strong>{expeditionTitle}</strong>
        {locationClause(river, basin, country)}, departing <strong>{startDate}</strong>.
      </Text>
      <Text style={paragraphStyle}>Before you head out:</Text>
      <ul style={listStyle}>
        <li>Confirm your paperwork, permits, and travel arrangements are in order.</li>
        <li>Check your personal kit and any team equipment you&apos;re responsible for.</li>
        <li>Reach out to your Expedition Lead if anything is unclear before departure.</li>
      </ul>
      <Text style={paragraphStyle}>Safe travels.</Text>
    </EmailLayout>
  );
}

const listStyle = {
  ...paragraphStyle,
  margin: "0 0 16px",
  paddingLeft: "20px",
} as const;

export default PreExpeditionEmail;
