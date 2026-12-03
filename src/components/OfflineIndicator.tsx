import React from 'react';
import { WifiOff } from 'lucide-react';
import { TranslationStrings } from '../i18n/translations';
import { useOnlineStatus } from '../hooks/useOnlineStatus';

interface OfflineIndicatorProps {
  t: TranslationStrings;
}

export const OfflineIndicator: React.FC<OfflineIndicatorProps> = ({ t }) => {
  const isOnline = useOnlineStatus();

  if (isOnline) return null;

  return (
    <div className="fixed bottom-20 lg:bottom-6 start-4 z-40 flex items-center gap-2 rounded-xl bg-purple-950 text-purple-100 border border-purple-700 px-3.5 py-2 text-xs font-medium shadow-lg">
      <WifiOff className="w-4 h-4 text-purple-300 shrink-0" />
      <span>{t.offlineBanner}</span>
    </div>
  );
};
