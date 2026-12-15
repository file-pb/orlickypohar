import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';

import { useTheme } from '@/hooks/use-theme';
import type { VeleniTelefonu } from '@/hooks/use-veleni';
import { pismoNaVyplni } from '@/lib/kontrast';
import { ROLE_V_PORADI, TICHO_MS, dobaTicha } from '@/lib/veleni';

const hhmm = (kdy: number) =>
  new Date(kdy).toLocaleTimeString('cs-CZ', { hour: '2-digit', minute: '2-digit' });
const hhmmss = (iso: string) =>
  new Date(iso).toLocaleTimeString('cs-CZ', { hour: '2-digit', minute: '2-digit', second: '2-digit' });

/** Křestní jméno do pilulky a vět; celé je v pořadí. */
const prvniJmeno = (jmeno: string) => jmeno.split(' ')[0];

/**
 * Text pilulky (ST3-8): kdo velí a kolikátý jsem. U regaty s jediným
 * telefonem pořadí nic neříká, tak se nepíše.
 *
 * Zástupci na dva řádky: na jednom by pilulka stlačila název regaty na „I…"
 * (simulátor, 15. 12. 2026). Výšku drží dotykový terč, řádek hlavičky neroste.
 */
export function textPilulky(v: VeleniTelefonu, ted: number): string {
  if (!v.zname || !v.ja) return '';
  const misto = v.poradi.findIndex((c) => c.uzivatelId === v.ja!.uzivatelId) + 1;
  if (v.velim) return v.poradi.length > 1 ? `velíš ty · ${misto}.` : 'velíš ty';
  const kdo = v.kdo(ted);
  return kdo ? `velí ${prvniJmeno(kdo.jmeno)}\nty jsi ${misto}.` : 'nevelí nikdo';
}

/** Pořadí velení po klepnutí na pilulku. Nic nenastavuje, jen ukazuje (ST3-8). */
export function PoradiVeleniOkno({
  v,
  ted,
  visible,
  zavri,
}: {
  v: VeleniTelefonu;
  ted: number;
  visible: boolean;
  zavri: () => void;
}) {
  const t = useTheme();
  const velitel = v.kdo(ted)?.uzivatelId;
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={zavri}>
      <View style={s.clona}>
        <View style={[s.okno, { backgroundColor: t.papir }]}>
          <Text style={{ color: t.text, fontSize: 18, fontWeight: '800' }}>Pořadí velení</Text>
          {v.poradi.length === 0 ? (
            <Text style={{ color: t.tlumeny, fontSize: 15, lineHeight: 21 }}>
              Pořadí zatím nedorazilo. Telefon se ho zeptá, jakmile chytí signál.
            </Text>
          ) : null}
          {v.poradi.map((c, i) => {
            const ticho = ted - c.posledniZnameni;
            const mlci = ticho >= TICHO_MS && c.uzivatelId !== v.ja?.uzivatelId;
            return (
              <View key={c.uzivatelId} style={s.radek}>
                <View style={{ flex: 1 }}>
                  <Text style={{ color: t.text, fontSize: 15, fontWeight: '700' }}>
                    {i + 1}. {c.jmeno}
                  </Text>
                  <Text style={{ color: t.tlumeny, fontSize: 13 }}>
                    {ROLE_V_PORADI[c.vrstva]}
                    {c.uzivatelId === velitel
                      ? ' · velí'
                      : c.vrstva === 'Pomocnik'
                        ? ` · od ${hhmm(c.odV)}`
                        : ''}
                  </Text>
                </View>
                <Text style={{ color: mlci ? t.vystraha : t.tlumeny, fontSize: 13 }}>
                  {mlci ? `neozývá se ${dobaTicha(ticho)}` : 'jede'}
                </Text>
              </View>
            );
          })}
          <Text style={{ color: t.tlumeny, fontSize: 13, lineHeight: 19 }}>
            Pořadí: role, při stejné roli kdo byl k regatě přidán dřív. Troubí jen telefon, který
            velí. Kdyby appka selhala úplně, jeď na stopky a papír; časy se dopíšou na webu.
          </Text>
          <Tlacitko text="Zavřít" onPress={zavri} />
        </View>
      </View>
    </Modal>
  );
}

/**
 * <b>Zástupce: velitel se neozývá</b> (ST3-5). Klepnutí je zástupcovo „vím, že
 * nejede": server vybitý telefon od telefonu bez signálu nerozezná.
 */
export function NabidkaVeleni({
  v,
  ted,
  prevezmi,
}: {
  v: VeleniTelefonu;
  ted: number;
  prevezmi: () => void;
}) {
  const t = useTheme();
  const n = v.nabidka(ted);
  if (!n) return null;
  const jmeno = n.jmeno ? prvniJmeno(n.jmeno) : null;
  return (
    <View style={[s.karta, { backgroundColor: t.papir, borderColor: t.vystraha }]}>
      <Text style={{ color: t.text, fontSize: 15, lineHeight: 21 }}>
        {jmeno ? (
          <>
            <Text style={{ fontWeight: '800' }}>
              {jmeno} se neozývá {dobaTicha(n.ticho)}.
            </Text>{' '}
            Jeho telefon možná jen nemá signál a dál velí, troubí a zapisuje. Převezmi, jen když
            víš, že nejede (vybitý, ve vodě).
          </>
        ) : (
          <>
            <Text style={{ fontWeight: '800' }}>Rozhodčí ani pořadatel se tu ještě neozvali.</Text>{' '}
            Převezmi, jen když start řídíš ty.
          </>
        )}
      </Text>
      <Tlacitko
        text={jmeno ? `Velím já — ${jmeno} nejede` : 'Velím já'}
        onPress={prevezmi}
        hlavni
      />
    </View>
  );
}

/** <b>Velitel po návratu</b> (ST3-7): co mezitím zástupce udělal a co z toho neplatí. */
export function MezitimVelel({ v }: { v: VeleniTelefonu }) {
  const t = useTheme();
  const m = v.mezitim;
  if (!m || !v.velim) return null;
  const prebito = m.ukony.some((u) => u.prebito);
  return (
    <View style={[s.karta, { backgroundColor: t.papir, borderColor: t.linka }]}>
      <Text style={{ color: t.text, fontSize: 16, fontWeight: '800' }}>Mezitím velení: {m.kdo}</Text>
      {m.ukony.length === 0 ? (
        <Text style={{ color: t.tlumeny, fontSize: 15 }}>Nic se nezapsalo.</Text>
      ) : null}
      {m.ukony.map((u, i) => (
        <Text key={`${u.kdyV}-${i}`} style={{ color: t.text, fontSize: 15, lineHeight: 21 }}>
          <Text style={{ fontVariant: ['tabular-nums'] }}>{hhmmss(u.kdyV)}</Text> · {u.veta}
          {u.prebito ? <Text style={{ color: t.tlumeny }}> · přebito</Text> : null}
        </Text>
      ))}
      {prebito ? (
        <Text style={{ color: t.text, fontSize: 15, lineHeight: 21 }}>
          {m.moje.length > 0
            ? `Tvoje razítka z výpadku platí: ${m.moje.map((u) => `${hhmmss(u.kdyV)} ${u.veta}`).join(', ')}.`
            : 'Tvoje procedura běžela dál a platí tvůj čas.'}
        </Text>
      ) : null}
      <Tlacitko text="Rozumím" onPress={v.precteno} />
    </View>
  );
}

function Tlacitko({ text, onPress, hlavni }: { text: string; onPress: () => void; hlavni?: boolean }) {
  const t = useTheme();
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      style={({ pressed }) => [
        s.tlacitko,
        hlavni ? { backgroundColor: t.voda } : { borderWidth: 1, borderColor: t.linka },
        { opacity: pressed ? 0.6 : 1 },
      ]}>
      <Text style={{ color: hlavni ? pismoNaVyplni(t, t.voda) : t.text, fontWeight: '700', fontSize: 15 }}>
        {text}
      </Text>
    </Pressable>
  );
}

const s = StyleSheet.create({
  clona: { flex: 1, backgroundColor: 'rgba(0,0,0,0.45)', justifyContent: 'center', padding: 24 },
  okno: { borderRadius: 14, padding: 20, gap: 12 },
  radek: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  karta: { borderWidth: 1, borderRadius: 12, padding: 14, gap: 10, marginBottom: 12 },
  tlacitko: {
    minHeight: 48,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 12,
  },
});
