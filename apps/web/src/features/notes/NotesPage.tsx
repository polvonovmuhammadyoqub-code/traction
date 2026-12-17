import { Section } from "../records/Records";
export function NotesPage() {
  return (
    <Section
      page="notes"
      kinds={["notes", "ideas", "journal"]}
      hint="Qaydni tahrirlang yoki undan yangi vazifa yarating."
    />
  );
}
