import { useCallback, useEffect, useState } from 'react';
import { Text } from 'react-native';

import { QrPozvanky } from '@/components/qr-pozvanky';
import { Akce, Karta, Sekce } from '@/components/ui';
import { useTheme } from '@/hooks/use-theme';
import {
  jeVydaneQr,
  kdyKratce,
  stavKormidelnika,
  vydejQrPosadce,
  type KlicNaRegatu,
  type QrKormidelnika,
  type StavKormidelnika,
} from '@/lib/klic';
import { QR_NA_REGATU_PRO_POSADKU, UKAZAT_QR_PRO_POSADKU, vetaQrProPosadku } from '@/lib/slovnik-kapitana';

/**
 * <b>QR na regatu pro posádku z telefonu kormidelníka</b> (konzilium
 * půjčovní lodi, bod 2 a 9). Telefon, který dostal první QR na regatu
 * od stolu, vydá zbytku posádky další — kolik a do kdy řekne server
 * (`GET /klice/qr-na-regatu`), meze hlídá taky on.
 *
 * Ukáže se jen telefonu, kterému server vydávat dovolí, nebo který o sobě
 * ví, že je kormidelník (pak i s větou, proč už to nejde). Ostatním
 * telefonům na regatě se nic nemění. Odmítnutí — strop, konec regaty —
 * píše větou ze serveru, appka si vlastní nevymýšlí.
 */
export function QrProPosadku({ naRegatu }: { naRegatu: KlicNaRegatu }) {
  const t = useTheme();
  const [stav, setStav] = useState<StavKormidelnika | null>(null);
  const [vydane, setVydane] = useState<QrKormidelnika | null>(null);
  const [delam, setDelam] = useState(false);
  const [chyba, setChyba] = useState<string | null>(null);

  const nacti = useCallback(async () => {
    try {
      setStav(await stavKormidelnika());
    } catch {
      // Bez spojení se nedá říct, kolik zbývá; tlačítko by slibovalo naprázdno.
      setStav(null);
    }
  }, []);

  useEffect(() => {
    void nacti();
  }, [nacti, naRegatu.platiDo]);

  async function vydej() {
    setDelam(true);
    setChyba(null);
    try {
      const v = await vydejQrPosadce();
      if (v === null) {
        setChyba('QR na regatu v tomhle telefonu už neplatí.');
        setStav(null);
        return;
      }
      if (jeVydaneQr(v)) {
        setVydane(v);
        setStav({ smi: v.zbyva > 0, strop: v.strop, zbyva: v.zbyva, vydavatDo: v.vydavatDo, chyba: null });
      } else {
        setStav(v);
        setChyba(v.chyba);
      }
    } catch (e) {
      setChyba(e instanceof Error ? e.message : 'Nedaří se spojit s API.');
    } finally {
      setDelam(false);
    }
  }

  // Telefon, který vydávat nesmí a ani o sobě neví, že je kormidelník,
  // nic neuvidí — klíč soukromé lodi ani klíč od kormidelníka.
  if (!stav || (!stav.smi && !naRegatu.kormidelnik)) return null;

  const veta =
    stav.smi && stav.vydavatDo ? vetaQrProPosadku(stav.zbyva, kdyKratce(stav.vydavatDo)) : stav.chyba;

  return (
    <>
      <Sekce>{QR_NA_REGATU_PRO_POSADKU}</Sekce>
      {vydane ? (
        <QrPozvanky
          pozvanka={vydane.pozvanka}
          lod={naRegatu.lodNazev}
          cisloPlachty={naRegatu.cisloPlachty}
          dalsi={
            stav.smi
              ? { text: delam ? 'Připravuji…' : 'Další QR na regatu', onPress: () => void vydej(), pracuje: delam }
              : null
          }
          onHotovo={() => {
            setVydane(null);
            void nacti();
          }}
        />
      ) : null}
      <Karta>
        {veta ? <Text style={{ color: t.text }}>{veta}</Text> : null}
        {!vydane && stav.smi ? (
          <Akce
            text={delam ? 'Připravuji…' : UKAZAT_QR_PRO_POSADKU}
            onPress={() => void vydej()}
            pracuje={delam}
          />
        ) : null}
        {chyba && chyba !== veta ? <Text style={{ color: t.text, marginTop: 8 }}>{chyba}</Text> : null}
      </Karta>
    </>
  );
}
