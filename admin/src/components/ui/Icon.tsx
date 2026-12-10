import {
  Activity,
  ArrowRight,
  Ban,
  Bell,
  BellRing,
  Building2,
  ChartColumn,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  CircleAlert,
  CircleCheck,
  CircleHelp,
  CircleX,
  ClipboardCheck,
  Clock,
  Copy,
  Download,
  Eye,
  EyeOff,
  Flag,
  HardHat,
  Hexagon,
  Inbox,
  Info,
  KeyRound,
  LayoutDashboard,
  ListTodo,
  LogOut,
  Map as MapIcon,
  MapPin,
  MapPinned,
  Megaphone,
  Menu,
  MessageSquareWarning,
  MessagesSquare,
  Pencil,
  Phone,
  Plus,
  Scale,
  Search,
  Share2,
  ShieldCheck,
  Sparkles,
  Tags,
  Timer,
  Trash2,
  Trophy,
  Upload,
  Users,
  UsersRound,
  X,
  type LucideIcon,
} from 'lucide-react';

/**
 * Every icon the console names by a string, all from lucide-react.
 *
 * Names keep the vocabulary the old hand-drawn SvgIcon and NavIcon used, so `IconButton`,
 * `EmptyState` and the sidebar entries keep their props. A screen that needs an icon only once
 * can pass the lucide component itself through `icon` instead of adding a name here.
 */
export const ICONS = {
  // Controls and status
  chevronDown: ChevronDown,
  chevronUp: ChevronUp,
  chevronLeft: ChevronLeft,
  chevronRight: ChevronRight,
  close: X,
  menu: Menu,
  checkCircle: CircleCheck,
  alertCircle: CircleAlert,
  xCircle: CircleX,
  infoCircle: Info,
  eye: Eye,
  eyeOff: EyeOff,
  download: Download,
  upload: Upload,
  search: Search,
  trash: Trash2,
  edit: Pencil,
  copy: Copy,
  share: Share2,
  buildingFill: Building2,
  mapPin: MapPin,
  users: Users,
  bell: Bell,
  phone: Phone,
  plus: Plus,
  inbox: Inbox,
  arrowRight: ArrowRight,
  activity: Activity,
  logOut: LogOut,

  // Sidebar pages (src/components/layout/navigation.constants.ts)
  dashboard: LayoutDashboard,
  map: MapIcon,
  issues: ListTodo,
  sla: Timer,
  blocked: Ban,
  squads: UsersRound,
  flags: Flag,
  disputes: Scale,
  complaints: MessageSquareWarning,
  types: Tags,
  workers: HardHat,
  citizens: Users,
  admins: ShieldCheck,
  announcements: Megaphone,
  broadcast: BellRing,
  messages: MessagesSquare,
  analytics: ChartColumn,
  insights: Sparkles,
  surveys: ClipboardCheck,
  leaderboard: Trophy,
  locations: MapPinned,
  geofences: Hexagon,
  overrides: KeyRound,
  help: CircleHelp,
  clock: Clock,
} satisfies Record<string, LucideIcon>;

export type IconName = keyof typeof ICONS;

export interface IconProps {
  /** A name from ICONS. */
  name?: IconName;
  /** Or a lucide component, for an icon used in one place. */
  icon?: LucideIcon;
  size?: number;
  strokeWidth?: number;
  className?: string;
  /** Set only when the icon carries meaning on its own; otherwise it is hidden from screen readers. */
  label?: string;
}

/** A thin wrapper over lucide-react: one stroke weight and size scale across the console. */
export default function Icon({ name, icon, size = 18, strokeWidth = 1.75, className, label }: IconProps) {
  const Glyph = icon ?? (name ? ICONS[name] : undefined) ?? Info;
  return (
    <Glyph
      size={size}
      strokeWidth={strokeWidth}
      className={className}
      aria-hidden={label ? undefined : true}
      aria-label={label}
      role={label ? 'img' : undefined}
      focusable="false"
    />
  );
}
