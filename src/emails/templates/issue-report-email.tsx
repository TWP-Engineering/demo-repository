import { Button, Section, Text } from "@react-email/components";
import { EmailLayout, buttonStyle, paragraphStyle } from "../components/email-layout";

export type IssueReportEmailProps = {
  registrationNumber: string;
  driverName: string;
  mileage: number | null;
  description: string;
  reportedAt: string;
  dashboardUrl: string;
};

export function IssueReportEmail({
  registrationNumber,
  driverName,
  mileage,
  description,
  reportedAt,
  dashboardUrl,
}: IssueReportEmailProps) {
  return (
    <EmailLayout
      previewText={`Issue reported for ${registrationNumber}`}
      heading={`Issue reported - ${registrationNumber}`}
      supportEmail="johan@thewildernessproject.org"
    >
      <Text style={paragraphStyle}>
        <strong>Driver:</strong> {driverName}
        <br />
        <strong>Reported:</strong> {reportedAt}
        {mileage != null ? (
          <>
            <br />
            <strong>Mileage:</strong> {mileage.toLocaleString()} km
          </>
        ) : null}
      </Text>

      <Section>
        <Text style={{ ...paragraphStyle, fontWeight: 600, marginBottom: "4px" }}>
          Description:
        </Text>
        <Text style={paragraphStyle}>{description}</Text>
      </Section>

      <Section style={{ marginTop: "24px" }}>
        <Button href={dashboardUrl} style={buttonStyle}>
          View in Dashboard
        </Button>
      </Section>
    </EmailLayout>
  );
}

export default IssueReportEmail;
