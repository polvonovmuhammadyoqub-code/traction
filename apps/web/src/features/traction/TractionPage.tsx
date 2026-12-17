import { Section } from "../records/Records";
export function TractionPage() {
  return (
    <Section
      page="traction"
      kinds={["goals", "milestones", "reviews"]}
      hint="Maqsadingizga bosqich qo‘shing va erishilgan natijani foizda belgilang."
    />
  );
}
