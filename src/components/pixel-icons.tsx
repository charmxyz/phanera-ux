import type { ComponentType, SVGProps } from "react";
import {
  AiScan, AlarmClock, ArrowRight, ArrowUp, Bug, Bulletlist, Camera, Check, Checkbox, CheckboxOn, ChevronDown, ClipboardNote, Clock, Close, Code,
  Compass, Download, ExternalLink, Eye, FileText, Files, GitBranch, Globe, Layout, Lightbulb, ListBox, Loader, Lock, Map, Menu, Minus,
  Monitor, Pause, Pencil, Play, Plus, Pound, Reload, Robot, Search, Server, SettingsCog, Share, Shield, ShoppingBag, ShoppingCart,
  Smartphone, Target, TestTube, TextColums, Tools, Tournament, Trash, Users, WarningDiamond, Zap,
} from "pixelarticons/react";

/**
 * The site's icons, drawn on a 12-cell grid to match the pixel art. Named after the lucide icons they replace.
 * Sizes that are multiples of 12px (or 6px on high-density screens) keep every cell the same width.
 */
export type PixelIcon = ComponentType<SVGProps<SVGSVGElement>>;
const icon = (Icon: PixelIcon): PixelIcon => function PixelIcon(props) { return <Icon aria-hidden shapeRendering="crispEdges" {...props} />; };

export const AlertTriangleIcon = icon(WarningDiamond);
export const ArrowRightIcon = icon(ArrowRight);
export const ArrowUpIcon = icon(ArrowUp);
export const ArrowUpRightIcon = icon(ExternalLink);
export const BadgePoundSterlingIcon = icon(Pound);
export const BotIcon = icon(Robot);
export const BrainIcon = icon(Lightbulb);
export const BugIcon = icon(Bug);
export const CameraIcon = icon(Camera);
export const CheckIcon = icon(Check);
export const ChevronDownIcon = icon(ChevronDown);
export const ClipboardCheckIcon = icon(ClipboardNote);
export const CodeXmlIcon = icon(Code);
export const ColumnsIcon = icon(TextColums);
export const CompassIcon = icon(Compass);
export const DownloadIcon = icon(Download);
export const EyeIcon = icon(Eye);
export const FileSearchIcon = icon(Files);
export const FileTextIcon = icon(FileText);
export const FlaskConicalIcon = icon(TestTube);
export const GitForkIcon = icon(GitBranch);
export const GlobeIcon = icon(Globe);
export const HistoryIcon = icon(Clock);
export const LayoutDashboardIcon = icon(Layout);
export const LayoutListIcon = icon(ListBox);
export const ListChecksIcon = icon(CheckboxOn);
export const Loader2Icon = icon(Loader);
export const LockIcon = icon(Lock);
export const MapIcon = icon(Map);
export const MenuIcon = icon(Menu);
export const MinusIcon = icon(Minus);
export const MonitorIcon = icon(Monitor);
export const MonitorPlayIcon = icon(Monitor);
export const MonitorSmartphoneIcon = icon(Smartphone);
export const NetworkIcon = icon(Tournament);
export const PauseIcon = icon(Pause);
export const PencilIcon = icon(Pencil);
export const PlayIcon = icon(Play);
export const PlusIcon = icon(Plus);
export const RefreshCwIcon = icon(Reload);
/** A balance. The set only has a resize icon under this name. */
export const ScaleIcon = icon((props) => <svg viewBox="0 0 24 24" width="24" height="24" fill="currentColor" {...props}><path d="M11 2h2v18h-2zM4 4h16v2H4zM6 20h12v2H6zM4 6h2v4H4zM2 10h2v4H2zM6 10h2v4H6zM2 14h6v2H2zM18 6h2v4h-2zM16 10h2v4h-2zM20 10h2v4h-2zM16 14h6v2h-6z" /></svg>);
export const ScanEyeIcon = icon(AiScan);
export const ScanTextIcon = icon(AiScan);
export const SearchIcon = icon(Search);
export const ServerIcon = icon(Server);
export const SettingsIcon = icon(SettingsCog);
export const Share2Icon = icon(Share);
export const ShieldCheckIcon = icon(Shield);
export const ShoppingBagIcon = icon(ShoppingBag);
export const ShoppingCartIcon = icon(ShoppingCart);
export const SmartphoneIcon = icon(Smartphone);
export const SquareIcon = icon(Checkbox);
export const SquareKanbanIcon = icon(Bulletlist);
export const TargetIcon = icon(Target);
export const TimerIcon = icon(AlarmClock);
export const Trash2Icon = icon(Trash);
export const UsersIcon = icon(Users);
export const WrenchIcon = icon(Tools);
export const XIcon = icon(Close);
export const ZapIcon = icon(Zap);
