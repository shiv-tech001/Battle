let blurTimeout  = null;
const GRACE_MS   = 2000;

export function initAntiCheat(onWarning, isMatchActive) {
  const handleVisibilityChange = () => {
    if (!isMatchActive()) return;
    if (document.hidden) {
      blurTimeout = setTimeout(() => onWarning('tab_switch'), GRACE_MS);
    } else {
      clearTimeout(blurTimeout);
    }
  };

  const handleBlur = () => {
    if (!isMatchActive()) return;
    blurTimeout = setTimeout(() => onWarning('window_blur'), GRACE_MS);
  };

  const handleFocus = () => clearTimeout(blurTimeout);

  const handleKeyDown = (e) => {
    if (!isMatchActive()) return;
    if (e.key === 'F12') { e.preventDefault(); onWarning('devtools_attempt'); }
    if (e.ctrlKey && e.shiftKey && e.key === 'I') e.preventDefault();
    if (e.ctrlKey && e.key === 'u') e.preventDefault();
    if ((e.ctrlKey || e.metaKey) && e.key === 'v') e.preventDefault();
  };

  const handleContextMenu = (e) => e.preventDefault();

  document.addEventListener('visibilitychange', handleVisibilityChange);
  window.addEventListener('blur', handleBlur);
  window.addEventListener('focus', handleFocus);
  document.addEventListener('keydown', handleKeyDown);
  document.addEventListener('contextmenu', handleContextMenu);

  return () => {
    document.removeEventListener('visibilitychange', handleVisibilityChange);
    window.removeEventListener('blur', handleBlur);
    window.removeEventListener('focus', handleFocus);
    document.removeEventListener('keydown', handleKeyDown);
    document.removeEventListener('contextmenu', handleContextMenu);
    clearTimeout(blurTimeout);
  };
}
