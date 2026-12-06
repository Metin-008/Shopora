import { DeviceEventEmitter } from 'react-native';

const EVENT = 'shopora:navigation-scroll';
const SCROLL_TOP_EVENT = 'shopora:navigation-scroll-top';
let lastY = 0;
let compact = false;
let direction: 1 | -1 | 0 = 0;
let distance = 0;
let lastToggle = 0;

export function reportNavigationScroll(y: number) {
  const next = Math.max(0, y);
  const delta = next - lastY;
  lastY = next;
  if (Math.abs(delta) < 1) return;
  const nextDirection: 1 | -1 = delta > 0 ? 1 : -1;
  if (direction !== nextDirection) { direction = nextDirection; distance = 0; }
  distance += Math.min(Math.abs(delta), 18);
  let desired = compact;
  const now = Date.now();
  if (next < 10) desired = false;
  else if (!compact && direction === 1 && next > 34 && distance > 26) desired = true;
  else if (compact && direction === -1 && distance > 22) desired = false;
  if (desired !== compact && (next < 10 || now - lastToggle > 260)) {
    compact = desired; distance = 0; lastToggle = now;
    DeviceEventEmitter.emit(EVENT, compact);
  }
}

export function subscribeNavigationMotion(listener: (isCompact: boolean) => void) {
  listener(compact);
  return DeviceEventEmitter.addListener(EVENT, listener);
}

export function resetNavigationMotion() {
  lastY = 0; compact = false; direction = 0; distance = 0; lastToggle = 0;
  DeviceEventEmitter.emit(EVENT, false);
}

export function requestNavigationScrollTop(path: string) {
  DeviceEventEmitter.emit(SCROLL_TOP_EVENT, path);
}

export function subscribeNavigationScrollTop(path: string, listener: () => void) {
  return DeviceEventEmitter.addListener(SCROLL_TOP_EVENT, (target: string) => {
    if (target === path) listener();
  });
}
