import { Button, Section, Text } from "@react-email/components";
import { EmailLayout, buttonStyle, paragraphStyle } from "../components/email-layout";

export type ReviewReminderEmailProps = {
  memberName: string;
  dueDate: string;
  daysRemaining: number;
  reviewsUrl: string;
};

export function ReviewReminderEmail({ memberName, dueDate, daysRemaining, reviewsUrl }: ReviewReminderEmailProps) {
  const overdue = daysRemaining < 0;

  return (
    <EmailLayout
      previewText={`${memberName}'s performance review is ${overdue ? "overdue" : "due soon"}`}
      heading={`Performance review ${overdue ? "overdue" : "due soon"} - ${memberName}`}
      supportEmail="johan@thewildernessproject.org"
    >
      <Text style={paragraphStyle}>
        {overdue ? (
          <>
            <strong>{memberName}</strong>&apos;s performance review was due on <strong>{dueDate}</strong> and hasn&apos;t
            been logged yet.
          </>
        ) : (
          <>
            <strong>{memberName}</strong>&apos;s performance review is due on <strong>{dueDate}</strong> ({daysRemaining} day
            {daysRemaining === 1 ? "" : "s"} from now).
          </>
        )}
      </Text>

      <Section style={{ marginTop: "24px" }}>
        <Button href={reviewsUrl} style={buttonStyle}>
          Log the review
        </Button>
      </Section>
    </EmailLayout>
  );
}

export default ReviewReminderEmail;
