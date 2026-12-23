export type ExperienceEntry = {
  id: "bachelor" | "oparko" | "hmf" | "datamatiker";
  /** Under `/public`. Without one, the organisation name is shown instead. */
  logo?: { src: string; width: number; height: number };
};

const EAA_LOGO = { src: "/eaa-logo.avif", width: 929, height: 250 };

export const EXPERIENCE: readonly ExperienceEntry[] = [
  { id: "bachelor", logo: EAA_LOGO },
  { id: "oparko" },
  { id: "hmf", logo: { src: "/hmf-logo.avif", width: 1694, height: 1135 } },
  { id: "datamatiker", logo: EAA_LOGO },
] as const;
