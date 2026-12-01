/**
 * The shape of one dashboard shortcut.
 *
 * In its own file rather than beside the route that produces it: Next refuses
 * a route module that exports anything but a handler, and this project has
 * already paid for that lesson once.
 */
export interface DashboardTile {
  key: string;
  id: string;
  name: string;
  oneLiner?: string;
  logo?: string;
  /// Where the tile goes when clicked. Absent for a project with nothing
  /// deployed — the tile then leads to its knowledge-base page instead.
  url?: string;
  components: { kind: string; name: string }[];
  access?: {
    account?: string;
    methods?: string[];
    vault?: string;
    notes?: string;
  };
  /// Sampled from the logo, used as the tile's ground. Absent for a project
  /// whose mark has no colour worth naming — the tile stays neutral then.
  brandColor?: string;
  published: boolean;
}
