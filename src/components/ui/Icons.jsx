/* Line icons (stroke = currentColor) so they follow the theme and accent. */
const S = ({ children, ...p }) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" {...p}>
    {children}
  </svg>
);

export const IconStrength = (p) => (
  <S {...p}><path d="M6.5 6.5v11M17.5 6.5v11M3.5 9v6M20.5 9v6M6.5 12h11" /></S>
);
export const IconCardio = (p) => (
  <S {...p}><path d="M3 12h4l2-5 4 10 2-5h6" /></S>
);
export const IconCore = (p) => (
  <S {...p}><circle cx="12" cy="12" r="8" /><circle cx="12" cy="12" r="3.5" /></S>
);
export const IconMobility = (p) => (
  <S {...p}><circle cx="12" cy="4.5" r="1.8" /><path d="M5 9c3 1 11 1 14 0M12 9.5v5l-4 6M12 14.5l4 6" /></S>
);
export const IconTimer = (p) => (
  <S {...p}><circle cx="12" cy="13" r="8" /><path d="M12 9v4l2.5 2.5M9 2h6" /></S>
);
export const IconChart = (p) => (
  <S {...p}><path d="M4 20V10M10 20V4M16 20v-7M22 20H2" /></S>
);
export const IconFlame = (p) => (
  <S {...p}><path d="M12 22c4 0 7-2.8 7-7 0-4-3-6.5-4-10-2 2-3 4-3 6-1-1-2-2-2.5-3.5C7 9.5 5 12 5 15c0 4.2 3 7 7 7z" /></S>
);
export const IconPhone = (p) => (
  <S {...p}><rect x="6" y="2" width="12" height="20" rx="3" /><path d="M11 18h2" /></S>
);
export const IconLock = (p) => (
  <S {...p}><rect x="4" y="10" width="16" height="11" rx="2.5" /><path d="M8 10V7a4 4 0 0 1 8 0v3" /></S>
);
export const IconSound = (p) => (
  <S {...p}><path d="M4 9v6h4l5 4V5L8 9H4zM17 8.5a5 5 0 0 1 0 7" /></S>
);
export const IconHome = (p) => (
  <S {...p}><path d="M3 11l9-7 9 7v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z" /></S>
);
export const IconList = (p) => (
  <S {...p}><path d="M8 6h13M8 12h13M8 18h13M3.5 6h.01M3.5 12h.01M3.5 18h.01" /></S>
);
export const IconUser = (p) => (
  <S {...p}><circle cx="12" cy="8" r="4" /><path d="M4 21c1.5-4 4.5-6 8-6s6.5 2 8 6" /></S>
);
export const IconPlay = (p) => (
  <S {...p}><path d="M7 4.5v15l12-7.5z" fill="currentColor" /></S>
);
export const IconPause = (p) => (
  <S {...p}><path d="M8 5v14M16 5v14" strokeWidth="3" /></S>
);
export const IconSkip = (p) => (
  <S {...p}><path d="M5 5l10 7-10 7zM19 5v14" /></S>
);
export const IconBack = (p) => (
  <S {...p}><path d="M19 5L9 12l10 7zM5 5v14" /></S>
);
export const IconClose = (p) => (
  <S {...p}><path d="M6 6l12 12M18 6L6 18" /></S>
);
export const IconCheck = (p) => (
  <S {...p}><path d="M4 12.5l5 5L20 6.5" /></S>
);
export const IconTrash = (p) => (
  <S {...p}><path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13" /></S>
);

export const IconStar = ({ filled, ...p }) => (
  <S {...p}><path d="M12 3.5l2.6 5.3 5.9.9-4.25 4.1 1 5.85L12 16.9l-5.25 2.75 1-5.85L3.5 9.7l5.9-.9z" fill={filled ? 'currentColor' : 'none'} /></S>
);
export const IconPlus = (p) => (<S {...p}><path d="M12 5v14M5 12h14" /></S>);
export const IconEdit = (p) => (<S {...p}><path d="M4 20h4L19 9l-4-4L4 16zM13.5 6.5l4 4" /></S>);
export const IconUp = (p) => (<S {...p}><path d="M6 15l6-6 6 6" /></S>);
export const IconDown = (p) => (<S {...p}><path d="M6 9l6 6 6-6" /></S>);
export const IconBody = (p) => (<S {...p}><circle cx="12" cy="4.5" r="2" /><path d="M12 7.5v7M12 14.5l-3 6.5M12 14.5l3 6.5M6 10l6-1.5 6 1.5" /></S>);
export const IconCustom = (p) => (<S {...p}><path d="M4 6h10M4 12h7M4 18h10M18 9v6M15 12h6" /></S>);

export const IconGem = (p) => (<S {...p}><path d="M6 3h12l4 6-10 12L2 9zM2 9h20M9 3l3 6 3-6" /></S>);

export const categoryIcon = { Strength: IconStrength, Cardio: IconCardio, Core: IconCore, Mobility: IconMobility, Custom: IconCustom };
