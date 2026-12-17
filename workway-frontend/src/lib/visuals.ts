// Icons and colours that the Figma design assigns to careers and resource types.
import { LuBriefcase, LuChartBar, LuCode, LuMonitor, LuPenTool, LuServer } from "react-icons/lu";
import type { IconType } from "react-icons";
import type { Tone } from "../components/ui";

const CAREER_ICONS: Record<string, IconType> = {
  "software-developer": LuCode,
  "frontend-developer": LuMonitor,
  "backend-developer": LuServer,
  "data-analyst": LuChartBar,
  "ui-ux-designer": LuPenTool
};

const TONES: Tone[] = ["blue", "teal", "purple", "amber", "rose", "green", "slate"];

export const careerIcon = (slug: string): IconType => CAREER_ICONS[slug] || LuBriefcase;
export const careerTone = (index: number): Tone => TONES[index % TONES.length];

export const RESOURCE_TONE: Record<string, Tone> = {
  ARTICLE: "blue",
  VIDEO: "rose",
  DOCUMENTATION: "purple",
  COURSE: "teal",
  BOOK: "amber",
  OTHER: "slate"
};

export const RESOURCE_TYPES = [
  ["ARTICLE", "Article"],
  ["VIDEO", "Video"],
  ["DOCUMENTATION", "Docs"],
  ["COURSE", "Course"],
  ["BOOK", "Book"],
  ["OTHER", "Link"]
] as const;

export const resourceLabel = (type: string) => RESOURCE_TYPES.find(([t]) => t === type)?.[1] || "Link";
