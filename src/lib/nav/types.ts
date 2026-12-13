export type NavCountTone = "urgent" | "wait" | "info" | "unread" | "volume";

export type NavCount = {
  value: number;
  tone: NavCountTone;
  /** Libellé du contexte, ex. « à signer ». */
  context?: string;
};

export type NavCounts = Record<string, NavCount>;

export type NavItemQuery = {
  param: string;
  in?: string[];
  absent?: boolean;
};

export type NavItemConfig = {
  id: string;
  label: string;
  href: string;
  countKey?: string;
  icon?: string;
  /** Fond violet pointillé (Créer une formation). */
  accent?: "create";
  match?: "exact" | "prefix";
  alsoPrefix?: string[];
  excludePrefix?: string[];
  query?: NavItemQuery;
  soon?: boolean;
  hardNav?: boolean;
  lock?: boolean;
};

export type NavThemeConfig = {
  id: string;
  label: string;
  icon?: string;
  /** Point couleur (activités /super). */
  dot?: string;
  lock?: boolean;
  items: NavItemConfig[];
};

export type NavLinkEntry = {
  type: "link";
  id: string;
  label: string;
  href: string;
  icon: string;
  match?: "exact" | "prefix";
  alsoPrefix?: string[];
  excludePrefix?: string[];
  countKey?: string;
  query?: NavItemQuery;
  hardNav?: boolean;
  lock?: boolean;
};

export type NavThemeEntry = { type: "theme"; theme: NavThemeConfig };

export type NavGroupEntry = {
  type: "group";
  id: string;
  title: string;
  defaultOpen?: boolean;
  children: Array<NavLinkEntry | NavThemeEntry>;
};

export type NavSpacerEntry = { type: "spacer"; id: string; className?: string };

export type NavEntryConfig = NavLinkEntry | NavThemeEntry | NavGroupEntry | NavSpacerEntry;

export type NavProfileLink = {
  label: string;
  href: string;
};

export type CommandPaletteGroupId =
  | "salaries"
  | "offres"
  | "formations"
  | "documents"
  | "entreprises"
  | "personnes"
  | "pages"
  | "actions";

export type CommandAction = {
  id: string;
  label: string;
  href: string;
  shortcut?: string;
};

export type SidebarSpaceConfig = {
  space: string;
  searchPlaceholder: string;
  commandPlaceholder?: string;
  requestCta?: { title: string; linkLabel: string; href: string };
  profileLinks: NavProfileLink[];
  entries: NavEntryConfig[];
  commandActions?: CommandAction[];
  header?: {
    variant: "org" | "control";
    title: string;
    subtitle?: string;
  };
};

export type CommandHit = {
  id: string;
  group: CommandPaletteGroupId;
  label: string;
  href: string;
  meta?: string;
  shortcut?: string;
};
