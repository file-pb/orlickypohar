import { useEffect, useRef } from 'react';
import { Text } from 'react-native';

import { Akce, Karta } from '@/components/ui';
import { useTheme } from '@/hooks/use-theme';
import { VETA_NEODPOVIDA, VETA_UCET_DRZI, dalsiPokusZa } from '@/lib/neodpovida';

/**
 * Karta „Server teď neodpovídá" s *Zkusit znovu* (48 pt, `Akce`).
 *
 * Stojí tam, kde by jinak bylo prázdno nebo „nikdo není přihlášený"
 * (Filipovo video, 11. 12. 2026). Rozhodnutí, kdy ji ukázat, je
 * v `lib/neodpovida.ts` (`coUkazat`), tady je jen obraz.
 */
export function ServerNeodpovidaKarta({
  onZkusZnovu,
  zkousi,
}: {
  onZkusZnovu: () => void;
  zkousi: boolean;
}) {
  const t = useTheme();
  return (
    <Karta>
      <Text style={{ color: t.text, fontWeight: '600' }}>{VETA_NEODPOVIDA}</Text>
      <Text style={{ color: t.tlumeny, marginTop: 6 }}>{VETA_UCET_DRZI}</Text>
      <Akce text="Zkusit znovu" onPress={onZkusZnovu} vypnuto={zkousi} pracuje={zkousi} />
    </Karta>
  );
}

/**
 * Samo zkusí znovu, dokud server neodpovídá: 5, 10, 20 s, pak po 30 s.
 * Jakmile `neodpovida` spadne (úspěch nebo jiná odpověď), počítadlo se
 * vynuluje. Ruční *Zkusit znovu* odpočet nezastaví — další pokus se
 * naplánuje znovu podle výsledku.
 */
export function useOpakovani(neodpovida: boolean, nacita: boolean, znovu: () => void) {
  const pokus = useRef(0);
  const znovuRef = useRef(znovu);
  znovuRef.current = znovu;

  useEffect(() => {
    if (!neodpovida) {
      pokus.current = 0;
      return;
    }
    if (nacita) return;
    const za = dalsiPokusZa(pokus.current);
    const casovac = setTimeout(() => {
      pokus.current += 1;
      znovuRef.current();
    }, za);
    return () => clearTimeout(casovac);
  }, [neodpovida, nacita]);
}
