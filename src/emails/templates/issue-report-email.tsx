import { Button, Section, Text } from "@react-email/components";
import { EmailLayout, buttonStyle, paragraphStyle } from "../components/email-layout";

export type IssueReportEmailProps = {
  registrationNumber: string;
  driverName: string;
  mileage: number | null;
  description: string;
  reportedAt: string;
  severity: "Minor" | "Major";
  location: string | null;
  incidentAt: string | null;
  isMotorVehicleAccident: boolean;
  dashboardUrl: string;
};

export function IssueReportEmail({
  registrationNumber,
  driverName,
  mileage,
  description,
  reportedAt,
  severity,
  location,
  incidentAt,
  isMotorVehicleAccident,
  dashboardUrl,
}: IssueReportEmailProps) {
  const isMajor = severity === "Major";

  return (
    <EmailLayout
      previewText={`${isMajor ? "MAJOR ISSUE" : "Issue"} reported for ${registrationNumber}`}
      heading={`${isMajor ? "MAJOR ISSUE" : "Issue"} reported - ${registrationNumber}`}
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

      {isMajor && (
        <Text style={paragraphStyle}>
          <strong>Location:</strong> {location}
          <br />
          <strong>Date and Time:</strong> {incidentAt}
          <br />
          <strong>Motor Vehicle Accident:</strong> {isMotorVehicleAccident ? "Yes" : "No"}
        </Text>
      )}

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
