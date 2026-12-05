export type NavCountTone = "urgent" | "wait" | "info" | "volume";

export type NavCount = {
  value: number;
  tone: NavCountTone;
  /** Libellé du contexte, ex. « à signer ». */
  context?: string;
};

export type NavCounts = Record<string, NavCount>;

export type NavItemConfig = {
  id: string;
  label: string;
  href: string;
  countKey?: string;
  icon?: string;
  /** Fond violet pointillé (Créer une formation). */
  accent?: "create";
  match?: "exact" | "prefix";
};

export type NavThemeConfig = {
  id: string;
  label: string;
  icon: string;
  items: NavItemConfig[];
};

export type NavEntryConfig =
  | { type: "link"; id: string; label: string; href: string; icon: string; match?: "exact" | "prefix" }
  | { type: "theme"; theme: NavThemeConfig };

export type NavProfileLink = {
  label: string;
  href: string;
};

export type CommandPaletteGroupId = "salaries" | "offres" | "formations" | "documents";

export type SidebarSpaceConfig = {
  space: string;
  searchPlaceholder: string;
  requestCta: { title: string; linkLabel: string; href: string };
  profileLinks: NavProfileLink[];
  entries: NavEntryConfig[];
};

export type CommandHit = {
  id: string;
  group: CommandPaletteGroupId;
  label: string;
  href: string;
  meta?: string;
};
