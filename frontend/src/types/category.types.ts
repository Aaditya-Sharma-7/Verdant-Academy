export interface Category {
  id: string;
  slug: string;
  name: string;
  description: string;
  longDescription: string;
  iconName:
    | "Code2"
    | "Terminal"
    | "Palette"
    | "BarChart3"
    | "Megaphone"
    | "Briefcase"
    | "Camera"
    | "Sparkles"
    | "Cpu"
    | "ShieldCheck";
  image: string;
  courseCountDisplay: number;
  featuredTopics: string[];
}

