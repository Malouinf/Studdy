import type { State, Subject } from "./domain/types";
export const SUBJECTS: Subject[] = [
  "Mathématiques",
  "Physique-chimie",
  "Français",
  "Histoire-géo",
  "SVT",
  "Philosophie",
];
export const SUBJECT_STYLE: Record<
  Subject,
  { color: string; ink: string; short: string; mark: string }
> = {
  Mathématiques: {
    color: "#EDE8F9",
    ink: "#69559A",
    short: "MATHS",
    mark: "ƒ(x)",
  },
  "Physique-chimie": {
    color: "#E1EBEF",
    ink: "#476D7A",
    short: "PHYSIQUE",
    mark: "E = mc²",
  },
  Français: { color: "#F9E7D6", ink: "#A16B3D", short: "FRANÇAIS", mark: "Aa" },
  "Histoire-géo": {
    color: "#E8EDD9",
    ink: "#697D3F",
    short: "HISTOIRE",
    mark: "1789",
  },
  SVT: { color: "#DFEEE5", ink: "#47755A", short: "SVT", mark: "ADN" },
  Philosophie: {
    color: "#F2E3E8",
    ink: "#9B6177",
    short: "PHILO",
    mark: "Pourquoi ?",
  },
};
export const initialState: State = {
  version: 1,
  name: "Mon compte",
  level: "Première",
  blocked: [],
  reports: [],
  visibility: "private",
  ghost: false,
  revealAfter: null,
  people: [],
  sheets: [],
  conversations: [],
};
