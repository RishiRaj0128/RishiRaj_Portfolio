import { useEffect, useState } from 'react';

export function useWebGLSupport(): { supported: boolean; contextLost: boolean; markContextLost: () => void } {
  const [supported] = useState<boolean>(() => {
    if (typeof document === 'undefined') return true;
    try {
      const canvas = document.createElement('canvas');
      const gl = (canvas.getContext('webgl2', { failIfMajorPerformanceCaveat: false }) ||
        canvas.getContext('webgl', { failIfMajorPerformanceCaveat: false }) ||
        canvas.getContext('experimental-webgl')) as
        | WebGLRenderingContext
        | WebGL2RenderingContext
        | null;
      if (!gl) return false;
      const loseExt = gl.getExtension('WEBGL_lose_context');
      if (loseExt) {
        // Release probe context cleanly without keeping GPU resources allocated
        loseExt.loseContext();
      }
      return true;
    } catch {
      return false;
    }
  });

  const [contextLost, setContextLost] = useState(false);

  useEffect(() => {
    if (!supported) return;
    const handleLost = () => setContextLost(true);
    window.addEventListener('rack:webgl-lost', handleLost);
    return () => window.removeEventListener('rack:webgl-lost', handleLost);
  }, [supported]);

  return {
    supported,
    contextLost,
    markContextLost: () => setContextLost(true),
  };
}
