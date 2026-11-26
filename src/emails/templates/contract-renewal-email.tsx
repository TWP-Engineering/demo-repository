import { Button, Section, Text } from "@react-email/components";
import { EmailLayout, buttonStyle, paragraphStyle } from "../components/email-layout";

export type ContractRenewalEmailProps = {
  memberName: string;
  renewalDate: string;
  daysRemaining: number;
  reviewsUrl: string;
};

export function ContractRenewalEmail({ memberName, renewalDate, daysRemaining, reviewsUrl }: ContractRenewalEmailProps) {
  const overdue = daysRemaining < 0;

  return (
    <EmailLayout
      previewText={`${memberName}'s work contract is ${overdue ? "overdue for renewal" : "due for renewal soon"}`}
      heading={`Work contract ${overdue ? "overdue" : "due"} for renewal - ${memberName}`}
      supportEmail="johan@thewildernessproject.org"
    >
      <Text style={paragraphStyle}>
        {overdue ? (
          <>
            <strong>{memberName}</strong>&apos;s work contract was due for renewal on <strong>{renewalDate}</strong>.
          </>
        ) : (
          <>
            <strong>{memberName}</strong>&apos;s work contract is due for renewal on <strong>{renewalDate}</strong> ({daysRemaining}{" "}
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

export default ContractRenewalEmail;
