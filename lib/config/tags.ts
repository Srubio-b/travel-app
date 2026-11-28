export const PACKAGE_EXPERIENCE_TAGS = [
  "playa",
  "todo-incluido",
  "aventura",
  "familia",
  "parejas",
  "cultura",
  "naturaleza",
] as const;

export type PackageExperienceTag = (typeof PACKAGE_EXPERIENCE_TAGS)[number];
