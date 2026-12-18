import { useEffect, useState } from 'react';

export interface DeviceSystemInfo {
  osName: string;
  formFactor: 'Phone' | 'Tablet' | 'Desktop';
  isMobile: boolean;
  isTouch: boolean;
  supportsNativeShare: boolean;
  supportsFileShare: boolean;
  viewportWidth: number;
}

interface NavigatorWithUAData extends Navigator {
  userAgentData?: {
    platform?: string;
    mobile?: boolean;
  };
}

export function detectDeviceSystem(): DeviceSystemInfo {
  if (typeof window === 'undefined' || typeof navigator === 'undefined') {
    return {
      osName: 'Web Browser',
      formFactor: 'Desktop',
      isMobile: false,
      isTouch: false,
      supportsNativeShare: false,
      supportsFileShare: false,
      viewportWidth: 1280,
    };
  }

  const nav = navigator as NavigatorWithUAData;
  const ua = nav.userAgent || '';
  const platformHint = nav.userAgentData?.platform || nav.platform || '';
  const viewportWidth = window.innerWidth;
  const isTouch = 'ontouchstart' in window || nav.maxTouchPoints > 0;

  let osName = 'Desktop OS';
  if (/iPhone|iPod/i.test(ua)) {
    osName = 'iOS (iPhone)';
  } else if (/iPad/i.test(ua) || (platformHint === 'MacIntel' && nav.maxTouchPoints > 1)) {
    osName = 'iPadOS';
  } else if (/Android/i.test(ua)) {
    osName = 'Android';
  } else if (/Win/i.test(platformHint) || /Windows/i.test(ua)) {
    osName = 'Windows';
  } else if (/Mac/i.test(platformHint) || /Macintosh/i.test(ua)) {
    osName = 'macOS';
  } else if (/Linux/i.test(platformHint) || /Linux/i.test(ua)) {
    osName = 'Linux';
  }

  const uaMobile = Boolean(nav.userAgentData?.mobile) || /iPhone|iPod|Android.*Mobile|Windows Phone/i.test(ua);
  const isTablet = osName === 'iPadOS' || (/Android/i.test(ua) && !/Mobile/i.test(ua));

  let formFactor: 'Phone' | 'Tablet' | 'Desktop' = 'Desktop';
  if (uaMobile || viewportWidth < 640) {
    formFactor = 'Phone';
  } else if (isTablet || (isTouch && viewportWidth < 1024)) {
    formFactor = 'Tablet';
  }

  const isMobile = formFactor === 'Phone' || viewportWidth < 768;
  const supportsNativeShare = typeof nav.share === 'function';
  const supportsFileShare = typeof nav.canShare === 'function';

  return {
    osName,
    formFactor,
    isMobile,
    isTouch,
    supportsNativeShare,
    supportsFileShare,
    viewportWidth,
  };
}

export function useDeviceSystem(): DeviceSystemInfo {
  const [device, setDevice] = useState<DeviceSystemInfo>(() => detectDeviceSystem());

  useEffect(() => {
    const update = () => setDevice(detectDeviceSystem());
    window.addEventListener('resize', update);
    window.addEventListener('orientationchange', update);
    return () => {
      window.removeEventListener('resize', update);
      window.removeEventListener('orientationchange', update);
    };
  }, []);

  return device;
}
