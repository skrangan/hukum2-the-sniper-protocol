export const assetUrl = (path: string): string => {
  const base = import.meta.env.BASE_URL || '/';
  const cleanBase = base.endsWith('/') ? base : `${base}/`;
  return `${cleanBase}${path.replace(/^\/+/, '')}`;
};

export const PORTRAIT_FILES: Record<string, string> = {
  tiger: 'assets/portraits/tiger.jpg',
  viji: 'assets/portraits/viji.jpg',
  vimal: 'assets/portraits/vimal.jpg',
  moorthy: 'assets/portraits/moorthy.jpg',
  mathew: 'assets/portraits/mathew.jpg',
  narasimha: 'assets/portraits/narasimha.jpg',
  poster: 'assets/portraits/poster.jpg',
  dileep: 'assets/portraits/dileep.jpg',
  bodhi: 'assets/portraits/bodhi.jpg',
  kantha: 'assets/portraits/kantha.jpg',
};
