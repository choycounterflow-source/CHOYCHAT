export type ColorThemeId = 'forest' | 'ocean' | 'sunset' | 'royal';

export interface ThemePreset {
  id: ColorThemeId;
  name: string;
  subtitle: string;
  metaLight: string;
  metaDark: string;
  swatchGradient: string;
  swatchAccentDot: string;
  previewHeaderBar: string;
  previewBubbleMe: string;
  previewBubbleOther: string;
  // Shell & Sidebar
  appShellBg: string;
  sidebarBg: string;
  sidebarBrandBorder: string;
  sidebarTitleText: string;
  sidebarSubText: string;
  navActive: string;
  navInactive: string;
  sidebarFooterBorder: string;
  sidebarCard: string;
  sidebarMutedText: string;
  // Top Header & Hero Banner
  topHeaderBg: string;
  heroCard: string;
  heroGlowA: string;
  heroGlowB: string;
  heroCorner: string;
  heroWingLeft: string;
  heroWingRight: string;
  heroGem: string;
  heroWordmark: string;
  heroSubtitleRow: string;
  heroSubtitleLineLeft: string;
  heroSubtitleLineRight: string;
  searchIcon: string;
  searchInput: string;
  searchButton: string;
  // Menu & Settings Drawer
  drawerAside: string;
  drawerHeader: string;
  drawerHeaderIcon: string;
  drawerHeaderTitle: string;
  drawerCloseBtn: string;
  drawerSectionCard: string;
  drawerSectionBorder: string;
  drawerPrimaryBtn: string;
  drawerSegmentedActive: string;
  drawerSegmentedInactive: string;
  drawerSwitchTrackOn: string;
  drawerSwitchTrackOff: string;
  // Messages Header, Room List & Chat Bubbles
  messagesPanelCard: string;
  chatHeaderDefault: string;
  chatHeaderSubtleHover: string;
  chatHeaderBackBtn: string;
  chatRoomActive: string;
  chatRoomInactive: string;
  chatAccentBtn: string;
  chatSecondaryBtn: string;
  chatActivePill: string;
  chatBodyDefaultBg: string;
  chatBubbleMeDefault: string;
  chatBubbleOtherDefault: string;
  chatBubbleMeMeta: string;
  chatBubbleOtherMeta: string;
  chatBubbleMeAudioBox: string;
  chatBubbleOtherAudioBox: string;
  chatBubbleMeAudioLabel: string;
  chatBubbleOtherAudioLabel: string;
  chatBubbleMeAudioText: string;
  chatBubbleOtherAudioText: string;
  chatBubbleMeFileText: string;
  chatBubbleOtherFileText: string;
  chatBubbleMeReactionChip: string;
  chatBubbleOtherReactionChip: string;
  chatComposerBarDefault: string;
  chatComposerBoxDefault: string;
  chatComposerDividerDefault: string;
  chatComposerIconDefault: string;
  chatSearchInputDefault: string;
  // Secondary Headers & Accents
  feedTabActive: string;
  liveBannerBorder: string;
  headBubbleBorder: string;
}

export const THEME_PRESETS: Record<ColorThemeId, ThemePreset> = {
  forest: {
    id: 'forest',
    name: 'Choy Midnight Blue',
    subtitle: 'Dashboard Navy & Electric Blue',
    metaLight: '#F8FAFC',
    metaDark: '#0A1124',
    swatchGradient: 'from-[#0A1124] to-[#2563EB]',
    swatchAccentDot: 'bg-[#38BDF8]',
    previewHeaderBar: 'from-[#0A1124] via-[#1D4ED8] to-[#38BDF8]',
    previewBubbleMe: 'bg-gradient-to-r from-[#0F2454] to-[#2563EB]',
    previewBubbleOther: 'bg-slate-200 dark:bg-[#101C36]',
    appShellBg: 'bg-[#F8FAFC] dark:bg-[#040717] text-slate-950 dark:text-slate-100',
    sidebarBg: 'bg-white/95 dark:bg-[#060C1F] border-slate-200 dark:border-[#1A294B]',
    sidebarBrandBorder: 'border-blue-500/70 bg-[#0A1124]',
    sidebarTitleText: 'text-slate-950 dark:text-white',
    sidebarSubText: 'text-[#1D4ED8] dark:text-sky-400',
    navActive: 'bg-[#2563EB] text-white font-bold shadow-xs',
    navInactive: 'text-slate-700 hover:bg-blue-50/80 dark:text-slate-200 dark:hover:bg-[#0F1B3A]',
    sidebarFooterBorder: 'border-slate-200 dark:border-[#1A294B]',
    sidebarCard: 'bg-slate-50 dark:bg-[#0C1631] border-slate-200 dark:border-[#1A294B] hover:bg-blue-50/60 dark:hover:bg-[#122146]',
    sidebarMutedText: 'text-slate-600 dark:text-sky-400',
    topHeaderBg: 'border-slate-200 dark:border-[#1A294B] bg-white/95 dark:bg-[#060C1F]/95 backdrop-blur-md',
    heroCard: 'border-blue-200/80 dark:border-[#1E3563] bg-gradient-to-r from-white via-blue-50/65 to-sky-50/55 dark:from-[#040717] dark:via-[#0A1124] dark:to-[#112247] shadow-[0_4px_20px_rgba(4,7,23,0.08)] dark:shadow-[0_0_28px_rgba(37,99,235,0.22)]',
    heroGlowA: 'bg-[#2563EB]/15 dark:bg-[#2563EB]/18',
    heroGlowB: 'bg-sky-400/15',
    heroCorner: 'border-blue-600/70 dark:border-sky-400/75',
    heroWingLeft: 'from-transparent via-blue-500/75 to-[#0A1124] dark:to-sky-400',
    heroWingRight: 'from-transparent via-blue-500/75 to-[#0A1124] dark:to-sky-400',
    heroGem: 'bg-[#2563EB] dark:bg-[#38BDF8] shadow-[0_0_8px_rgba(56,189,248,0.65)]',
    heroWordmark: 'from-[#0A1124] via-[#1D4ED8] via-55% to-[#EA580C] dark:from-sky-300 dark:via-white dark:via-55% dark:to-blue-400 drop-shadow-[0_2px_10px_rgba(29,78,216,0.2)] dark:drop-shadow-[0_3px_14px_rgba(56,189,248,0.3)]',
    heroSubtitleRow: 'text-[#1D4ED8] dark:text-sky-400',
    heroSubtitleLineLeft: 'to-blue-500/60 dark:to-sky-400/60',
    heroSubtitleLineRight: 'to-blue-500/60 dark:to-sky-400/60',
    searchIcon: 'text-[#1D4ED8] dark:text-sky-400',
    searchInput: 'bg-white dark:bg-[#0A1124] border-slate-300 dark:border-[#1E325C] text-slate-950 dark:text-white placeholder-slate-400 dark:placeholder-slate-400 focus:border-[#2563EB] dark:focus:border-sky-400',
    searchButton: 'bg-white dark:bg-[#0C1631] border-slate-300 dark:border-[#1E325C] text-slate-800 dark:text-slate-100 hover:bg-blue-50 dark:hover:bg-[#132349] hover:border-blue-500/70',
    drawerAside: 'bg-[#F8FAFC] dark:bg-[#060C1F] border-slate-200 dark:border-[#1A294B]',
    drawerHeader: 'border-slate-200 dark:border-[#1A294B] bg-white dark:bg-[#0A1124]/95',
    drawerHeaderIcon: 'text-[#1D4ED8] dark:text-sky-400',
    drawerHeaderTitle: 'text-slate-950 dark:text-white',
    drawerCloseBtn: 'bg-white dark:bg-[#0C1631] border-slate-200 dark:border-[#1E325C] text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-[#132349]',
    drawerSectionCard: 'bg-white dark:bg-[#0C1631]/95 border-slate-200 dark:border-[#1A294B]',
    drawerSectionBorder: 'border-slate-200 dark:border-[#1A294B]',
    drawerPrimaryBtn: 'bg-[#2563EB] hover:bg-[#1D4ED8] text-white',
    drawerSegmentedActive: 'bg-[#0A1124] text-white dark:bg-[#2563EB] dark:text-white shadow-xs',
    drawerSegmentedInactive: 'text-slate-700 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-[#132349]',
    drawerSwitchTrackOn: 'bg-[#2563EB] border-blue-400',
    drawerSwitchTrackOff: 'bg-slate-300 dark:bg-[#1A294B] border-slate-400 dark:border-[#283E6E]',
    messagesPanelCard: 'bg-white dark:bg-[#0A1124]/95 border-slate-200 dark:border-[#1A294B]',
    chatHeaderDefault: 'border-slate-200 dark:border-[#1A294B] bg-white dark:bg-[#0A1124]/95 text-slate-950 dark:text-white',
    chatHeaderSubtleHover: 'hover:bg-blue-50/70 dark:hover:bg-[#122146]',
    chatHeaderBackBtn: 'bg-white dark:bg-[#0C1631] border-slate-300 dark:border-[#1E325C] text-slate-800 dark:text-slate-100 hover:bg-slate-100 dark:hover:bg-[#132349]',
    chatRoomActive: 'bg-blue-50 dark:bg-[#112145] text-slate-950 dark:text-white border-2 border-[#2563EB] dark:border-sky-400 font-bold shadow-md',
    chatRoomInactive: 'bg-white dark:bg-[#0A1124]/80 text-slate-800 dark:text-slate-200 border border-slate-200 dark:border-[#1A294B] hover:bg-blue-50/60 dark:hover:bg-[#101D3B]',
    chatAccentBtn: 'bg-[#2563EB] hover:bg-[#1D4ED8] text-white font-bold',
    chatSecondaryBtn: 'bg-slate-100 dark:bg-[#0F1B3A] border-slate-300 dark:border-[#1E325C] text-slate-700 dark:text-slate-200 hover:text-slate-950 dark:hover:text-white',
    chatActivePill: 'bg-[#1D4ED8] dark:bg-[#2563EB] text-white shadow-2xs',
    chatBodyDefaultBg: 'bg-gradient-to-b from-[#F8FAFC] via-white to-blue-50/40 dark:from-[#040717] dark:via-[#060C1F] dark:to-[#0A1124]',
    chatBubbleMeDefault: 'bg-gradient-to-br from-[#0F2454] to-[#2563EB] text-white border border-blue-400/40 shadow-sm',
    chatBubbleOtherDefault: 'bg-white dark:bg-[#0E1935] text-slate-900 dark:text-slate-100 border border-slate-200 dark:border-[#1E325C] shadow-2xs',
    chatBubbleMeMeta: 'text-blue-700 dark:text-sky-400',
    chatBubbleOtherMeta: 'text-slate-500 dark:text-slate-400',
    chatBubbleMeAudioBox: 'bg-black/20 border-white/25 text-white',
    chatBubbleOtherAudioBox: 'bg-slate-50 dark:bg-[#060C1F] border-slate-200 dark:border-[#1E325C] text-slate-900 dark:text-slate-100',
    chatBubbleMeAudioLabel: 'text-sky-100',
    chatBubbleOtherAudioLabel: 'text-[#1D4ED8] dark:text-sky-400',
    chatBubbleMeAudioText: 'text-white',
    chatBubbleOtherAudioText: 'text-slate-900 dark:text-slate-100',
    chatBubbleMeFileText: 'text-sky-100',
    chatBubbleOtherFileText: 'text-[#2563EB] dark:text-sky-400',
    chatBubbleMeReactionChip: 'bg-white/20 text-white border-white/30',
    chatBubbleOtherReactionChip: 'bg-slate-50 dark:bg-[#060C1F] text-slate-900 dark:text-white border-slate-200 dark:border-[#1E325C]',
    chatComposerBarDefault: 'border-slate-200 dark:border-[#1A294B] bg-[#F8FAFC] dark:bg-[#060C1F]',
    chatComposerBoxDefault: 'bg-white dark:bg-[#0A1124] border-slate-300 dark:border-[#1E325C] focus-within:border-[#2563EB] dark:focus-within:border-sky-400',
    chatComposerDividerDefault: 'border-slate-200 dark:border-[#1A294B] bg-slate-50/70 dark:bg-[#060C1F]/60',
    chatComposerIconDefault: 'text-[#1D4ED8] dark:text-sky-400 hover:bg-blue-100/70 dark:hover:bg-[#132349]',
    chatSearchInputDefault: 'bg-white dark:bg-[#0A1124] border-slate-300 dark:border-[#1E325C] text-slate-950 dark:text-white placeholder-slate-400 dark:placeholder-slate-400 focus:border-[#2563EB] dark:focus:border-sky-400',
    feedTabActive: 'bg-[#2563EB] text-white font-extrabold shadow-md',
    liveBannerBorder: 'border-blue-500',
    headBubbleBorder: 'border-blue-500',
  },

  ocean: {
    id: 'ocean',
    name: 'Ocean',
    subtitle: 'Sky & Deep Blue',
    metaLight: '#f0f9ff',
    metaDark: '#082f49',
    swatchGradient: 'from-sky-400 to-blue-600',
    swatchAccentDot: 'bg-cyan-300',
    previewHeaderBar: 'from-sky-500 via-cyan-500 to-blue-600',
    previewBubbleMe: 'bg-gradient-to-r from-sky-500 to-blue-600',
    previewBubbleOther: 'bg-sky-200 dark:bg-sky-800',
    appShellBg: 'bg-sky-50 dark:bg-slate-950 text-slate-900 dark:text-sky-50',
    sidebarBg: 'bg-white/95 dark:bg-sky-950/95 border-sky-200 dark:border-sky-800/80',
    sidebarBrandBorder: 'border-sky-400 bg-sky-50 dark:bg-sky-950',
    sidebarTitleText: 'text-sky-950 dark:text-white',
    sidebarSubText: 'text-sky-700 dark:text-sky-300',
    navActive: 'bg-gradient-to-r from-sky-400 to-cyan-400 text-slate-950 font-bold shadow-xs',
    navInactive: 'text-sky-900 hover:bg-sky-100 dark:text-sky-100 dark:hover:bg-sky-900/80',
    sidebarFooterBorder: 'border-sky-200 dark:border-sky-800',
    sidebarCard: 'bg-sky-50 dark:bg-sky-900/50 border-sky-200 dark:border-sky-800 hover:bg-sky-100 dark:hover:bg-sky-800/70',
    sidebarMutedText: 'text-sky-700 dark:text-sky-300',
    topHeaderBg: 'border-sky-200 dark:border-sky-800/80 bg-gradient-to-b from-white via-sky-50/80 to-cyan-50/70 dark:from-slate-950 dark:via-sky-950/90 dark:to-slate-950',
    heroCard: 'border-sky-400/60 dark:border-cyan-400/45 bg-gradient-to-r from-sky-100 via-white to-cyan-100 dark:from-slate-950 dark:via-sky-900/90 dark:to-blue-950 shadow-[0_4px_20px_rgba(2,132,199,0.14)] dark:shadow-[0_0_25px_rgba(56,189,248,0.22)]',
    heroGlowA: 'bg-cyan-400/25 dark:bg-cyan-400/15',
    heroGlowB: 'bg-blue-400/20',
    heroCorner: 'border-sky-600/75 dark:border-cyan-300/80',
    heroWingLeft: 'from-transparent via-cyan-500/80 dark:via-cyan-400/80 to-blue-600 dark:to-sky-300',
    heroWingRight: 'from-transparent via-cyan-500/80 dark:via-cyan-400/80 to-blue-600 dark:to-sky-300',
    heroGem: 'bg-cyan-500 dark:bg-cyan-300 shadow-[0_0_8px_rgba(34,211,238,0.75)]',
    heroWordmark: 'from-sky-950 via-blue-700 via-50% to-cyan-600 dark:from-cyan-200 dark:via-white dark:via-50% dark:to-sky-300 drop-shadow-[0_2px_10px_rgba(14,165,233,0.22)] dark:drop-shadow-[0_3px_14px_rgba(56,189,248,0.4)]',
    heroSubtitleRow: 'text-sky-800/90 dark:text-cyan-200/85',
    heroSubtitleLineLeft: 'to-sky-500/60 dark:to-cyan-300/70',
    heroSubtitleLineRight: 'to-sky-500/60 dark:to-cyan-300/70',
    searchIcon: 'text-sky-700 dark:text-sky-300',
    searchInput: 'bg-white dark:bg-sky-950 border-sky-300 dark:border-sky-700/80 text-sky-950 dark:text-white placeholder-sky-600/60 dark:placeholder-sky-400 focus:border-cyan-500 dark:focus:border-cyan-300/80',
    searchButton: 'bg-white dark:bg-sky-900 border-sky-300 dark:border-sky-700 text-sky-900 dark:text-sky-100 hover:bg-sky-100 dark:hover:bg-sky-800 hover:border-cyan-400/70',
    drawerAside: 'bg-white dark:bg-slate-950 border-sky-200 dark:border-sky-800',
    drawerHeader: 'border-sky-200 dark:border-sky-800 bg-gradient-to-r from-sky-100/90 to-cyan-50/90 dark:from-sky-950 dark:to-blue-950',
    drawerHeaderIcon: 'text-sky-700 dark:text-cyan-300',
    drawerHeaderTitle: 'text-sky-950 dark:text-white',
    drawerCloseBtn: 'bg-white dark:bg-sky-950 border-sky-200 dark:border-sky-700 text-sky-800 dark:text-sky-200 hover:bg-sky-100 dark:hover:bg-sky-800',
    drawerSectionCard: 'bg-sky-50/75 dark:bg-sky-950/60 border-sky-200 dark:border-sky-800',
    drawerSectionBorder: 'border-sky-200 dark:border-sky-800',
    drawerPrimaryBtn: 'bg-sky-500 hover:bg-sky-400 text-white dark:text-slate-950',
    drawerSegmentedActive: 'bg-sky-600 text-white dark:bg-sky-400 dark:text-slate-950 shadow-xs',
    drawerSegmentedInactive: 'text-sky-800 hover:bg-sky-100 dark:text-sky-200 dark:hover:bg-sky-900',
    drawerSwitchTrackOn: 'bg-sky-400 border-sky-300',
    drawerSwitchTrackOff: 'bg-sky-200 border-sky-300',
    messagesPanelCard: 'bg-white dark:bg-sky-950/65 border-sky-200 dark:border-sky-800/70',
    chatHeaderDefault: 'border-sky-200 dark:border-sky-800 bg-gradient-to-r from-sky-100/90 via-white to-cyan-100/80 dark:from-slate-950 dark:via-sky-900/90 dark:to-blue-950/90 text-sky-950 dark:text-white',
    chatHeaderSubtleHover: 'hover:bg-sky-100/80 dark:hover:bg-sky-800/60',
    chatHeaderBackBtn: 'bg-sky-100 dark:bg-sky-900 border-sky-300 dark:border-sky-700 text-sky-900 dark:text-sky-100 hover:bg-sky-200 dark:hover:bg-sky-800',
    chatRoomActive: 'bg-sky-200/90 dark:bg-sky-800 text-sky-950 dark:text-white border-2 border-sky-500 dark:border-cyan-400 font-bold shadow-md',
    chatRoomInactive: 'bg-sky-50/80 dark:bg-sky-950 text-sky-900 dark:text-sky-200 border border-sky-200 dark:border-sky-800 hover:bg-sky-100 dark:hover:bg-sky-800',
    chatAccentBtn: 'bg-sky-500 hover:bg-sky-400 dark:bg-sky-400 dark:hover:bg-cyan-300 text-white dark:text-slate-950 font-bold',
    chatSecondaryBtn: 'bg-sky-100/85 dark:bg-sky-900 border-sky-300 dark:border-sky-700 text-sky-800 dark:text-sky-200 hover:text-sky-950 dark:hover:text-white',
    chatActivePill: 'bg-sky-400 text-slate-950 shadow-2xs',
    chatBodyDefaultBg: 'bg-gradient-to-b from-sky-50/65 via-white to-cyan-50/55 dark:from-slate-950/80 dark:via-sky-950/75 dark:to-blue-950/60',
    chatBubbleMeDefault: 'bg-gradient-to-br from-sky-500 to-blue-600 dark:from-sky-500 dark:to-blue-700 text-white border border-sky-400/70 dark:border-cyan-400/40 shadow-sm',
    chatBubbleOtherDefault: 'bg-sky-50 dark:bg-sky-900/85 text-sky-950 dark:text-sky-50 border border-sky-200 dark:border-sky-700/75 shadow-2xs',
    chatBubbleMeMeta: 'text-sky-700 dark:text-sky-300',
    chatBubbleOtherMeta: 'text-sky-700 dark:text-sky-300',
    chatBubbleMeAudioBox: 'bg-black/15 border-white/25 text-white',
    chatBubbleOtherAudioBox: 'bg-white/90 dark:bg-sky-950/80 border-sky-300/70 dark:border-sky-700/70 text-sky-950 dark:text-sky-100',
    chatBubbleMeAudioLabel: 'text-cyan-100',
    chatBubbleOtherAudioLabel: 'text-sky-700 dark:text-sky-300',
    chatBubbleMeAudioText: 'text-white',
    chatBubbleOtherAudioText: 'text-sky-950 dark:text-sky-100',
    chatBubbleMeFileText: 'text-cyan-100',
    chatBubbleOtherFileText: 'text-sky-700 dark:text-cyan-300',
    chatBubbleMeReactionChip: 'bg-white/20 text-white border-white/30',
    chatBubbleOtherReactionChip: 'bg-white dark:bg-sky-950 text-sky-950 dark:text-white border-sky-300 dark:border-sky-700',
    chatComposerBarDefault: 'border-sky-200 dark:border-sky-800 bg-sky-50 dark:bg-slate-950',
    chatComposerBoxDefault: 'bg-white dark:bg-sky-950 border-sky-300 dark:border-sky-700 focus-within:border-sky-500 dark:focus-within:border-cyan-300/80',
    chatComposerDividerDefault: 'border-sky-200/80 dark:border-sky-800/80 bg-sky-50/70 dark:bg-sky-950/50',
    chatComposerIconDefault: 'text-sky-700 dark:text-sky-300 hover:bg-sky-200/70 dark:hover:bg-sky-800',
    chatSearchInputDefault: 'bg-sky-50 dark:bg-sky-950 border-sky-300 dark:border-sky-700 text-sky-950 dark:text-white placeholder-sky-600/60 dark:placeholder-sky-400 focus:border-sky-500',
    feedTabActive: 'bg-gradient-to-r from-sky-400 to-cyan-400 text-slate-950 font-extrabold shadow-md',
    liveBannerBorder: 'border-sky-400',
    headBubbleBorder: 'border-sky-400',
  },

  sunset: {
    id: 'sunset',
    name: 'Sunset',
    subtitle: 'Orange & Rose',
    metaLight: '#fff7ed',
    metaDark: '#2a1215',
    swatchGradient: 'from-orange-500 to-rose-600',
    swatchAccentDot: 'bg-amber-300',
    previewHeaderBar: 'from-amber-500 via-orange-500 to-rose-600',
    previewBubbleMe: 'bg-gradient-to-r from-orange-500 to-rose-600',
    previewBubbleOther: 'bg-orange-200 dark:bg-rose-800',
    appShellBg: 'bg-orange-50 dark:bg-stone-950 text-stone-900 dark:text-orange-50',
    sidebarBg: 'bg-white/95 dark:bg-stone-900/95 border-orange-200 dark:border-rose-900/70',
    sidebarBrandBorder: 'border-orange-400 bg-orange-50 dark:bg-rose-950',
    sidebarTitleText: 'text-stone-950 dark:text-white',
    sidebarSubText: 'text-orange-700 dark:text-amber-300',
    navActive: 'bg-gradient-to-r from-amber-400 to-orange-400 text-slate-950 font-bold shadow-xs',
    navInactive: 'text-stone-800 hover:bg-orange-100 dark:text-orange-100 dark:hover:bg-rose-950/80',
    sidebarFooterBorder: 'border-orange-200 dark:border-rose-900/70',
    sidebarCard: 'bg-orange-50 dark:bg-stone-950/70 border-orange-200 dark:border-rose-900/70 hover:bg-orange-100 dark:hover:bg-rose-950/70',
    sidebarMutedText: 'text-orange-700 dark:text-orange-300',
    topHeaderBg: 'border-orange-200 dark:border-rose-900/70 bg-gradient-to-b from-white via-orange-50/80 to-rose-50/70 dark:from-stone-950 dark:via-rose-950/70 dark:to-stone-950',
    heroCard: 'border-orange-400/60 dark:border-rose-400/45 bg-gradient-to-r from-orange-100 via-amber-50 to-rose-100 dark:from-stone-950 dark:via-rose-950/90 dark:to-orange-950/90 shadow-[0_4px_20px_rgba(234,88,12,0.14)] dark:shadow-[0_0_25px_rgba(251,146,60,0.22)]',
    heroGlowA: 'bg-amber-400/25 dark:bg-amber-400/15',
    heroGlowB: 'bg-rose-400/20',
    heroCorner: 'border-orange-600/75 dark:border-amber-300/80',
    heroWingLeft: 'from-transparent via-amber-500/80 dark:via-amber-400/80 to-rose-600 dark:to-rose-300',
    heroWingRight: 'from-transparent via-amber-500/80 dark:via-amber-400/80 to-rose-600 dark:to-rose-300',
    heroGem: 'bg-orange-500 dark:bg-amber-300 shadow-[0_0_8px_rgba(251,146,60,0.75)]',
    heroWordmark: 'from-rose-950 via-orange-600 via-50% to-amber-600 dark:from-amber-200 dark:via-white dark:via-50% dark:to-rose-300 drop-shadow-[0_2px_10px_rgba(249,115,22,0.22)] dark:drop-shadow-[0_3px_14px_rgba(251,146,60,0.4)]',
    heroSubtitleRow: 'text-rose-800/90 dark:text-amber-200/85',
    heroSubtitleLineLeft: 'to-orange-500/60 dark:to-amber-300/70',
    heroSubtitleLineRight: 'to-orange-500/60 dark:to-amber-300/70',
    searchIcon: 'text-orange-700 dark:text-orange-300',
    searchInput: 'bg-white dark:bg-stone-950 border-orange-300 dark:border-rose-800/80 text-stone-950 dark:text-white placeholder-orange-700/55 dark:placeholder-orange-300/60 focus:border-rose-500 dark:focus:border-amber-300/80',
    searchButton: 'bg-white dark:bg-stone-900 border-orange-300 dark:border-rose-800 text-stone-900 dark:text-orange-100 hover:bg-orange-100 dark:hover:bg-rose-950 hover:border-amber-400/70',
    drawerAside: 'bg-white dark:bg-stone-950 border-orange-200 dark:border-rose-900',
    drawerHeader: 'border-orange-200 dark:border-rose-900 bg-gradient-to-r from-orange-100/90 to-rose-50/90 dark:from-stone-900 dark:to-rose-950',
    drawerHeaderIcon: 'text-orange-700 dark:text-amber-300',
    drawerHeaderTitle: 'text-stone-950 dark:text-white',
    drawerCloseBtn: 'bg-white dark:bg-stone-950 border-orange-200 dark:border-rose-800 text-orange-800 dark:text-orange-200 hover:bg-orange-100 dark:hover:bg-rose-900',
    drawerSectionCard: 'bg-orange-50/75 dark:bg-rose-950/35 border-orange-200 dark:border-rose-900',
    drawerSectionBorder: 'border-orange-200 dark:border-rose-900',
    drawerPrimaryBtn: 'bg-orange-500 hover:bg-orange-400 text-white dark:text-slate-950',
    drawerSegmentedActive: 'bg-orange-600 text-white dark:bg-amber-400 dark:text-slate-950 shadow-xs',
    drawerSegmentedInactive: 'text-stone-800 hover:bg-orange-100 dark:text-orange-200 dark:hover:bg-rose-950',
    drawerSwitchTrackOn: 'bg-orange-400 border-orange-300',
    drawerSwitchTrackOff: 'bg-orange-200 border-orange-300',
    messagesPanelCard: 'bg-white dark:bg-stone-900/75 border-orange-200 dark:border-rose-900/70',
    chatHeaderDefault: 'border-orange-200 dark:border-rose-900/80 bg-gradient-to-r from-orange-100/90 via-white to-rose-100/85 dark:from-stone-950 dark:via-rose-950/85 dark:to-orange-950/80 text-stone-950 dark:text-white',
    chatHeaderSubtleHover: 'hover:bg-orange-100/80 dark:hover:bg-rose-900/60',
    chatHeaderBackBtn: 'bg-orange-100 dark:bg-rose-950 border-orange-300 dark:border-rose-800 text-stone-900 dark:text-orange-100 hover:bg-orange-200 dark:hover:bg-rose-900',
    chatRoomActive: 'bg-orange-200/90 dark:bg-rose-900/90 text-stone-950 dark:text-white border-2 border-orange-500 dark:border-amber-400 font-bold shadow-md',
    chatRoomInactive: 'bg-orange-50/80 dark:bg-stone-950 text-stone-900 dark:text-orange-200 border border-orange-200 dark:border-rose-900/70 hover:bg-orange-100 dark:hover:bg-rose-950',
    chatAccentBtn: 'bg-orange-500 hover:bg-orange-400 dark:bg-amber-400 dark:hover:bg-amber-300 text-white dark:text-slate-950 font-bold',
    chatSecondaryBtn: 'bg-orange-100/85 dark:bg-rose-950 border-orange-300 dark:border-rose-800 text-orange-800 dark:text-orange-200 hover:text-stone-950 dark:hover:text-white',
    chatActivePill: 'bg-amber-400 text-slate-950 shadow-2xs',
    chatBodyDefaultBg: 'bg-gradient-to-b from-orange-50/65 via-white to-rose-50/55 dark:from-stone-950/85 dark:via-rose-950/45 dark:to-stone-950/85',
    chatBubbleMeDefault: 'bg-gradient-to-br from-orange-500 to-rose-600 dark:from-orange-500 dark:to-rose-700 text-white border border-orange-400/70 dark:border-rose-400/40 shadow-sm',
    chatBubbleOtherDefault: 'bg-orange-50 dark:bg-stone-900/95 text-stone-950 dark:text-orange-50 border border-orange-200 dark:border-rose-800/75 shadow-2xs',
    chatBubbleMeMeta: 'text-orange-700 dark:text-amber-300',
    chatBubbleOtherMeta: 'text-orange-700 dark:text-amber-300',
    chatBubbleMeAudioBox: 'bg-black/15 border-white/25 text-white',
    chatBubbleOtherAudioBox: 'bg-white/90 dark:bg-stone-950/85 border-orange-300/70 dark:border-rose-800/70 text-stone-950 dark:text-orange-100',
    chatBubbleMeAudioLabel: 'text-amber-100',
    chatBubbleOtherAudioLabel: 'text-orange-700 dark:text-amber-300',
    chatBubbleMeAudioText: 'text-white',
    chatBubbleOtherAudioText: 'text-stone-950 dark:text-orange-50',
    chatBubbleMeFileText: 'text-amber-100',
    chatBubbleOtherFileText: 'text-orange-700 dark:text-amber-300',
    chatBubbleMeReactionChip: 'bg-white/20 text-white border-white/30',
    chatBubbleOtherReactionChip: 'bg-white dark:bg-stone-950 text-stone-950 dark:text-white border-orange-300 dark:border-rose-800',
    chatComposerBarDefault: 'border-orange-200 dark:border-rose-900/80 bg-orange-50 dark:bg-stone-950',
    chatComposerBoxDefault: 'bg-white dark:bg-stone-900 border-orange-300 dark:border-rose-800 focus-within:border-orange-500 dark:focus-within:border-amber-300/80',
    chatComposerDividerDefault: 'border-orange-200/80 dark:border-rose-900/80 bg-orange-50/70 dark:bg-stone-950/45',
    chatComposerIconDefault: 'text-orange-700 dark:text-orange-300 hover:bg-orange-200/70 dark:hover:bg-rose-900',
    chatSearchInputDefault: 'bg-orange-50 dark:bg-stone-950 border-orange-300 dark:border-rose-800 text-stone-950 dark:text-white placeholder-orange-700/55 dark:placeholder-orange-300/60 focus:border-orange-500',
    feedTabActive: 'bg-gradient-to-r from-amber-400 to-orange-400 text-slate-950 font-extrabold shadow-md',
    liveBannerBorder: 'border-orange-400',
    headBubbleBorder: 'border-orange-400',
  },

  royal: {
    id: 'royal',
    name: 'Royal',
    subtitle: 'Violet & Indigo',
    metaLight: '#f5f3ff',
    metaDark: '#1e1b4b',
    swatchGradient: 'from-violet-500 to-indigo-600',
    swatchAccentDot: 'bg-fuchsia-400',
    previewHeaderBar: 'from-violet-500 via-purple-500 to-indigo-600',
    previewBubbleMe: 'bg-gradient-to-r from-violet-500 to-indigo-600',
    previewBubbleOther: 'bg-violet-200 dark:bg-indigo-800',
    appShellBg: 'bg-violet-50 dark:bg-indigo-950 text-indigo-950 dark:text-violet-50',
    sidebarBg: 'bg-white/95 dark:bg-indigo-950/95 border-violet-200 dark:border-violet-800/80',
    sidebarBrandBorder: 'border-violet-400 bg-violet-50 dark:bg-indigo-950',
    sidebarTitleText: 'text-indigo-950 dark:text-white',
    sidebarSubText: 'text-violet-700 dark:text-violet-300',
    navActive: 'bg-gradient-to-r from-violet-500 to-fuchsia-500 text-white font-bold shadow-xs',
    navInactive: 'text-indigo-900 hover:bg-violet-100 dark:text-violet-100 dark:hover:bg-indigo-900/80',
    sidebarFooterBorder: 'border-violet-200 dark:border-violet-800',
    sidebarCard: 'bg-violet-50 dark:bg-indigo-900/50 border-violet-200 dark:border-violet-800 hover:bg-violet-100 dark:hover:bg-indigo-900/80',
    sidebarMutedText: 'text-violet-700 dark:text-violet-300',
    topHeaderBg: 'border-violet-200 dark:border-violet-800/80 bg-gradient-to-b from-white via-violet-50/80 to-indigo-50/70 dark:from-indigo-950 dark:via-violet-950/85 dark:to-indigo-950',
    heroCard: 'border-violet-400/60 dark:border-fuchsia-400/45 bg-gradient-to-r from-violet-100 via-white to-indigo-100 dark:from-indigo-950 dark:via-violet-900/90 dark:to-indigo-950 shadow-[0_4px_20px_rgba(124,58,237,0.14)] dark:shadow-[0_0_25px_rgba(167,139,250,0.24)]',
    heroGlowA: 'bg-fuchsia-400/20 dark:bg-fuchsia-400/15',
    heroGlowB: 'bg-indigo-400/20',
    heroCorner: 'border-violet-600/75 dark:border-fuchsia-300/80',
    heroWingLeft: 'from-transparent via-fuchsia-500/80 dark:via-fuchsia-400/80 to-indigo-600 dark:to-violet-300',
    heroWingRight: 'from-transparent via-fuchsia-500/80 dark:via-fuchsia-400/80 to-indigo-600 dark:to-violet-300',
    heroGem: 'bg-fuchsia-500 dark:bg-fuchsia-300 shadow-[0_0_8px_rgba(232,121,249,0.75)]',
    heroWordmark: 'from-indigo-950 via-violet-700 via-50% to-fuchsia-600 dark:from-fuchsia-200 dark:via-white dark:via-50% dark:to-violet-300 drop-shadow-[0_2px_10px_rgba(139,92,246,0.22)] dark:drop-shadow-[0_3px_14px_rgba(192,132,252,0.4)]',
    heroSubtitleRow: 'text-violet-800/90 dark:text-fuchsia-200/85',
    heroSubtitleLineLeft: 'to-violet-500/60 dark:to-fuchsia-300/70',
    heroSubtitleLineRight: 'to-violet-500/60 dark:to-fuchsia-300/70',
    searchIcon: 'text-violet-700 dark:text-violet-300',
    searchInput: 'bg-white dark:bg-indigo-950 border-violet-300 dark:border-violet-700/80 text-indigo-950 dark:text-white placeholder-violet-600/60 dark:placeholder-violet-400 focus:border-fuchsia-500 dark:focus:border-fuchsia-300/80',
    searchButton: 'bg-white dark:bg-indigo-900 border-violet-300 dark:border-violet-700 text-indigo-900 dark:text-violet-100 hover:bg-violet-100 dark:hover:bg-indigo-800 hover:border-fuchsia-400/70',
    drawerAside: 'bg-white dark:bg-indigo-950 border-violet-200 dark:border-violet-800',
    drawerHeader: 'border-violet-200 dark:border-violet-800 bg-gradient-to-r from-violet-100/90 to-indigo-50/90 dark:from-indigo-950 dark:to-violet-950',
    drawerHeaderIcon: 'text-violet-700 dark:text-fuchsia-300',
    drawerHeaderTitle: 'text-indigo-950 dark:text-white',
    drawerCloseBtn: 'bg-white dark:bg-indigo-950 border-violet-200 dark:border-violet-700 text-violet-800 dark:text-violet-200 hover:bg-violet-100 dark:hover:bg-indigo-800',
    drawerSectionCard: 'bg-violet-50/75 dark:bg-indigo-900/45 border-violet-200 dark:border-violet-800',
    drawerSectionBorder: 'border-violet-200 dark:border-violet-800',
    drawerPrimaryBtn: 'bg-violet-600 hover:bg-violet-500 text-white',
    drawerSegmentedActive: 'bg-violet-600 text-white dark:bg-violet-400 dark:text-slate-950 shadow-xs',
    drawerSegmentedInactive: 'text-indigo-900 hover:bg-violet-100 dark:text-violet-200 dark:hover:bg-indigo-900',
    drawerSwitchTrackOn: 'bg-violet-500 border-violet-400',
    drawerSwitchTrackOff: 'bg-violet-200 border-violet-300',
    messagesPanelCard: 'bg-white dark:bg-indigo-950/70 border-violet-200 dark:border-violet-800/70',
    chatHeaderDefault: 'border-violet-200 dark:border-violet-800 bg-gradient-to-r from-violet-100/90 via-white to-indigo-100/85 dark:from-indigo-950 dark:via-violet-950/90 dark:to-indigo-900/85 text-indigo-950 dark:text-white',
    chatHeaderSubtleHover: 'hover:bg-violet-100/80 dark:hover:bg-indigo-900/70',
    chatHeaderBackBtn: 'bg-violet-100 dark:bg-indigo-900 border-violet-300 dark:border-violet-700 text-indigo-900 dark:text-violet-100 hover:bg-violet-200 dark:hover:bg-indigo-800',
    chatRoomActive: 'bg-violet-200/90 dark:bg-violet-900/90 text-indigo-950 dark:text-white border-2 border-violet-500 dark:border-fuchsia-400 font-bold shadow-md',
    chatRoomInactive: 'bg-violet-50/80 dark:bg-indigo-950 text-indigo-900 dark:text-violet-200 border border-violet-200 dark:border-violet-800 hover:bg-violet-100 dark:hover:bg-indigo-900',
    chatAccentBtn: 'bg-violet-600 hover:bg-violet-500 dark:bg-violet-400 dark:hover:bg-fuchsia-300 text-white dark:text-slate-950 font-bold',
    chatSecondaryBtn: 'bg-violet-100/85 dark:bg-indigo-900 border-violet-300 dark:border-violet-700 text-violet-800 dark:text-violet-200 hover:text-indigo-950 dark:hover:text-white',
    chatActivePill: 'bg-violet-500 text-white dark:bg-violet-400 dark:text-slate-950 shadow-2xs',
    chatBodyDefaultBg: 'bg-gradient-to-b from-violet-50/65 via-white to-indigo-50/55 dark:from-indigo-950/85 dark:via-violet-950/50 dark:to-indigo-950/80',
    chatBubbleMeDefault: 'bg-gradient-to-br from-violet-500 to-indigo-600 dark:from-violet-600 dark:to-indigo-700 text-white border border-violet-400/70 dark:border-fuchsia-400/40 shadow-sm',
    chatBubbleOtherDefault: 'bg-violet-50 dark:bg-indigo-900/85 text-indigo-950 dark:text-violet-50 border border-violet-200 dark:border-violet-700/75 shadow-2xs',
    chatBubbleMeMeta: 'text-violet-700 dark:text-violet-300',
    chatBubbleOtherMeta: 'text-violet-700 dark:text-violet-300',
    chatBubbleMeAudioBox: 'bg-black/15 border-white/25 text-white',
    chatBubbleOtherAudioBox: 'bg-white/90 dark:bg-indigo-950/80 border-violet-300/70 dark:border-violet-700/70 text-indigo-950 dark:text-violet-100',
    chatBubbleMeAudioLabel: 'text-fuchsia-100',
    chatBubbleOtherAudioLabel: 'text-violet-700 dark:text-violet-300',
    chatBubbleMeAudioText: 'text-white',
    chatBubbleOtherAudioText: 'text-indigo-950 dark:text-violet-100',
    chatBubbleMeFileText: 'text-fuchsia-100',
    chatBubbleOtherFileText: 'text-violet-700 dark:text-fuchsia-300',
    chatBubbleMeReactionChip: 'bg-white/20 text-white border-white/30',
    chatBubbleOtherReactionChip: 'bg-white dark:bg-indigo-950 text-indigo-950 dark:text-white border-violet-300 dark:border-violet-700',
    chatComposerBarDefault: 'border-violet-200 dark:border-violet-800 bg-violet-50 dark:bg-indigo-950',
    chatComposerBoxDefault: 'bg-white dark:bg-indigo-900 border-violet-300 dark:border-violet-700 focus-within:border-violet-500 dark:focus-within:border-fuchsia-300/80',
    chatComposerDividerDefault: 'border-violet-200/80 dark:border-violet-800/80 bg-violet-50/70 dark:bg-indigo-950/45',
    chatComposerIconDefault: 'text-violet-700 dark:text-violet-300 hover:bg-violet-200/70 dark:hover:bg-indigo-800',
    chatSearchInputDefault: 'bg-violet-50 dark:bg-indigo-950 border-violet-300 dark:border-violet-700 text-indigo-950 dark:text-white placeholder-violet-600/60 dark:placeholder-violet-400 focus:border-violet-500',
    feedTabActive: 'bg-gradient-to-r from-violet-500 to-fuchsia-500 text-white font-extrabold shadow-md',
    liveBannerBorder: 'border-violet-400',
    headBubbleBorder: 'border-violet-400',
  },
};

export const COLOR_THEME_LIST: ThemePreset[] = [
  THEME_PRESETS.forest,
  THEME_PRESETS.ocean,
  THEME_PRESETS.sunset,
  THEME_PRESETS.royal,
];
