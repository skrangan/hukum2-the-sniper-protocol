import type { PortraitKey } from '../data/campaignData';

export const assetUrl = (path: string): string => {
  const base = import.meta.env.BASE_URL || '/';
  const cleanBase = base.endsWith('/') ? base : `${base}/`;
  return `${cleanBase}${path.replace(/^\/+/, '')}`;
};

export const PORTRAIT_FILES: Record<PortraitKey, string> = {
  tiger: 'assets/portraits/tiger.jpg',
  viji: 'assets/portraits/viji.jpg',
  vimal: 'assets/portraits/vimal.jpg',
  moorthy: 'assets/portraits/moorthy.jpg',
  raju: 'assets/portraits/raju.jpg',
  dileep: 'assets/portraits/dileep.jpg',
  narasimha: 'assets/portraits/narasimha.jpg',
  kantha: 'assets/portraits/kantha.jpg',
  mathew: 'assets/portraits/mathew.jpg',
  bodhi: 'assets/portraits/bodhi.jpg',
  chakri: 'assets/portraits/chakri.jpg',
  poster: 'assets/portraits/poster.jpg'
};
