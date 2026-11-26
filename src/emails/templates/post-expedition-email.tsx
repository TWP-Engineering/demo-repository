import { Text } from "@react-email/components";
import { EmailLayout, paragraphStyle } from "../components/email-layout";

export type PostExpeditionEmailProps = {
  expeditionTitle: string;
  endDate: string;
};

export function PostExpeditionEmail({ expeditionTitle, endDate }: PostExpeditionEmailProps) {
  return (
    <EmailLayout
      previewText={`How did ${expeditionTitle} go?`}
      heading={`Expedition feedback - ${expeditionTitle}`}
      supportEmail="johan@thewildernessproject.org"
    >
      <Text style={paragraphStyle}>
        Thanks for being part of <strong>{expeditionTitle}</strong>, which wrapped up on <strong>{endDate}</strong>.
      </Text>
      <Text style={paragraphStyle}>
        We&apos;d like to hear how it went while it&apos;s still fresh. A member of the team will be in touch shortly with the
        Post-Expedition Review form - please take a few minutes to complete it. Your feedback directly shapes how future
        expeditions are planned and staffed.
      </Text>
    </EmailLayout>
  );
}

export default PostExpeditionEmail;
