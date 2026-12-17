import { Section } from "../records/Records";
export function CrmPage() {
  return (
    <Section
      page="crm"
      kinds={["customers", "meetings"]}
      hint="Mijozni startapga bog‘lang. Uchrashuvlar taqvimda ham ko‘rinadi."
    />
  );
}
