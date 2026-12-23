export interface WebGLSupportResult {
  supported: boolean;
  version: 'webgl2' | 'webgl' | null;
  reason?: string;
}

export function detectWebGLSupport(): WebGLSupportResult {
  if (typeof window === 'undefined' || typeof document === 'undefined') {
    return {
      supported: false,
      version: null,
      reason: 'Browser DOM is unavailable in this environment.'
    };
  }

  const hasWebGLAPI = Boolean(
    typeof window.WebGL2RenderingContext !== 'undefined' ||
      typeof window.WebGLRenderingContext !== 'undefined'
  );

  if (!hasWebGLAPI) {
    return {
      supported: false,
      version: null,
      reason: 'This browser does not expose WebGLRenderingContext or WebGL2RenderingContext.'
    };
  }

  let canvas: HTMLCanvasElement;
  try {
    canvas = document.createElement('canvas');
  } catch (err) {
    return {
      supported: false,
      version: null,
      reason: err instanceof Error ? err.message : 'Unable to create an HTML canvas element.'
    };
  }

  const candidates: Array<{ id: string; version: 'webgl2' | 'webgl' }> = [
    { id: 'webgl2', version: 'webgl2' },
    { id: 'webgl', version: 'webgl' },
    { id: 'experimental-webgl', version: 'webgl' }
  ];

  let lastError: string | null = null;

  for (const candidate of candidates) {
    try {
      const ctx = canvas.getContext(candidate.id, {
        failIfMajorPerformanceCaveat: false
      }) as WebGLRenderingContext | WebGL2RenderingContext | null;

      if (ctx) {
        if (typeof ctx.isContextLost === 'function' && ctx.isContextLost()) {
          lastError = `${candidate.id} context was immediately lost.`;
          continue;
        }
        return {
          supported: true,
          version: candidate.version
        };
      }
    } catch (err) {
      lastError = err instanceof Error ? err.message : String(err);
    }
  }

  return {
    supported: false,
    version: null,
    reason:
      lastError ||
      'WebGL context creation returned null. WebGL may be disabled, blocked by browser settings, or unsupported by your GPU driver.'
  };
}

export function isWebGLError(error: unknown): boolean {
  const msg = error instanceof Error ? `${error.name}: ${error.message}` : String(error ?? '');
  return /webgl|graphics context|opengl|shader|gpu|context lost/i.test(msg);
}
