import * as Notifications from 'expo-notifications';
import { useRouter } from 'expo-router';
import { useEffect } from 'react';

import { cilUpozorneni } from '@/lib/cil-upozorneni';

/**
 * Klepnutí na upozornění o přihlášce otevře úvod na řádku té regaty
 * (PL4-1). `push`, ne návrat na kořen: rozepsaná obrazovka pod tím zůstane
 * a gesto zpět se k ní vrátí. Po použití se odpověď smaže, jinak by ji
 * další start appky otevřel znovu.
 */
export function ZUpozorneni() {
  const router = useRouter();
  const odpoved = Notifications.useLastNotificationResponse();
  useEffect(() => {
    if (odpoved?.actionIdentifier !== Notifications.DEFAULT_ACTION_IDENTIFIER) return;
    const cil = cilUpozorneni(odpoved.notification.request.content.data);
    if (!cil) return;
    Notifications.clearLastNotificationResponse();
    router.push({ pathname: '/', params: cil });
  }, [odpoved, router]);
  return null;
}
