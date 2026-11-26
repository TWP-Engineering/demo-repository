import { Button, Section, Text } from "@react-email/components";
import { EmailLayout, buttonStyle, paragraphStyle } from "../components/email-layout";

export type RescueInsuranceEmailProps = {
  memberName: string;
  expiryDate: string;
  daysRemaining: number;
  reviewsUrl: string;
};

export function RescueInsuranceEmail({ memberName, expiryDate, daysRemaining, reviewsUrl }: RescueInsuranceEmailProps) {
  const overdue = daysRemaining < 0;

  return (
    <EmailLayout
      previewText={`${memberName}'s rescue insurance is ${overdue ? "overdue for renewal" : "due for renewal soon"}`}
      heading={`Rescue insurance ${overdue ? "overdue" : "due"} for renewal - ${memberName}`}
      supportEmail="johan@thewildernessproject.org"
    >
      <Text style={paragraphStyle}>
        {overdue ? (
          <>
            <strong>{memberName}</strong>&apos;s Rescue.co insurance expired on <strong>{expiryDate}</strong>.
          </>
        ) : (
          <>
            <strong>{memberName}</strong>&apos;s Rescue.co insurance expires on <strong>{expiryDate}</strong> ({daysRemaining}{" "}
            day{daysRemaining === 1 ? "" : "s"} from now).
          </>
        )}
      </Text>

      <Section style={{ marginTop: "24px" }}>
        <Button href={reviewsUrl} style={buttonStyle}>
          View in Dashboard
        </Button>
      </Section>
    </EmailLayout>
  );
}

export default RescueInsuranceEmail;
