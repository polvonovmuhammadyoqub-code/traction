import { Section } from "../records/Records";
export function StartupsPage() {
  return (
    <Section
      page="startups"
      kinds={["projects", "roadmaps", "milestones"]}
      hint="Loyihadan yo‘l xaritasi va aniq muddatli bosqichlargacha."
    />
  );
}
