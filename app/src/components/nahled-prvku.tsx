import Svg, { G, Line, Path, Rect } from 'react-native-svg';

import { ZnakBoje } from '@/components/znak-boje';
import { useTheme } from '@/hooks/use-theme';
import type { Stopa, TypStavby } from '@/lib/stavba-prvku';

/**
 * Ikonka prvku na dlaždici průvodce: značky a kudy kolem nich loď jede.
 *
 * <b>Zadání (Filip, video 4. 12. 2026):</b> *„u těch dlaždic by mohly
 * pomoci nějaký ikonky, aby to nebylo tak úplně suchý. Tam je vždycky
 * jenom dlaždice a text."*
 *
 * <b>Opsané z webového náhledu prvku</b> (`web/app/nahled-prvku.tsx`) —
 * stejná schémata stop, takže ikonka na dlaždici říká totéž co náhled na
 * webu: po které ruce lodi značka zůstane. Levobok a pravobok jsou
 * zrcadlení, a to je právě ta jedna věc, kterou se dvě dlaždice liší.
 * Kreslí se schematicky, ne podle souřadnic.
 */
function mista(typ: TypStavby): { x: number; y: number; r: number }[] {
  if (typ.body.length === 1) return [{ x: 170, y: 100, r: 26 }];
  if (typ.id === 'Odskok')
    return [
      { x: 150, y: 96, r: 22 },
      { x: 200, y: 122, r: 16 },
    ];
  return [
    { x: 96, y: 100, r: 22 },
    { x: 244, y: 100, r: 22 },
  ];
}

function stopaPodle(stopa: Stopa): {
  d: string;
  hrot: string;
  vetve?: [string, string];
  hroty?: [string, string];
} | null {
  switch (stopa) {
    case 'otocLevobok':
      return { d: 'M 300 176 Q 228 146 222 100 Q 216 56 150 56', hrot: 'translate(150,56) rotate(-90)' };
    case 'otocPravobok':
      return { d: 'M 40 176 Q 112 146 118 100 Q 124 56 190 56', hrot: 'translate(190,56) rotate(90)' };
    case 'mineLevobok':
      return { d: 'M 300 176 Q 222 140 222 100 Q 222 62 300 26', hrot: 'translate(300,26) rotate(40)' };
    case 'minePravobok':
      return { d: 'M 40 176 Q 118 140 118 100 Q 118 62 40 26', hrot: 'translate(40,26) rotate(-40)' };
    case 'mezi':
      return { d: 'M 170 180 L 170 32', hrot: 'translate(170,32) rotate(0)' };
    case 'branaOtocna':
      return {
        d: 'M 170 180 L 170 118',
        hrot: '',
        vetve: ['M 170 118 Q 162 94 134 90 Q 100 86 96 48', 'M 170 118 Q 178 94 206 90 Q 240 86 244 48'],
        hroty: ['translate(96,48) rotate(0)', 'translate(244,48) rotate(0)'],
      };
    case 'dotek':
      return { d: 'M 106 180 Q 170 132 170 104 Q 170 132 234 180', hrot: 'translate(234,180) rotate(135)' };
    case 'startSipka':
      return { d: 'M 170 100 L 170 36', hrot: 'translate(170,32) rotate(0)' };
    case 'cilSipka':
      return { d: 'M 170 180 L 170 112', hrot: 'translate(170,108) rotate(0)' };
    default:
      return null;
  }
}

export function NahledPrvku({ typ, stopa, vyska = 56 }: { typ: TypStavby; stopa: Stopa; vyska?: number }) {
  const t = useTheme();
  const kde = mista(typ);
  const kresba = stopaPodle(stopa);

  return (
    <Svg width="100%" height={vyska} viewBox="0 0 340 200" accessible={false}>
      <Rect x={0} y={0} width={340} height={200} rx={18} fill={t.voda} opacity={0.12} />
      {kde.length === 2 ? (
        <Line
          x1={kde[0].x}
          y1={kde[0].y}
          x2={kde[1].x}
          y2={kde[1].y}
          stroke={t.tlumeny}
          strokeWidth={4}
          strokeDasharray="10 8"
        />
      ) : null}
      {kresba ? (
        <G>
          <Path d={kresba.d} fill="none" stroke={t.voda} strokeWidth={9} strokeLinecap="round" />
          {kresba.hrot ? (
            <G transform={kresba.hrot}>
              <Path d="M 0 -18 L 13 10 L -13 10 Z" fill={t.voda} />
            </G>
          ) : null}
          {kresba.vetve?.map((d, i) => (
            <Path key={i} d={d} fill="none" stroke={t.voda} strokeWidth={7} strokeDasharray="14 10" strokeLinecap="round" />
          ))}
          {kresba.hroty?.map((h, i) => (
            <G key={i} transform={h}>
              <Path d="M 0 -15 L 11 8 L -11 8 Z" fill={t.voda} />
            </G>
          ))}
        </G>
      ) : null}
      {kde.map((m, i) => (
        <ZnakBoje key={i} x={m.x} y={m.y} r={m.r} vychoziVypln="#c1121f" lem="#fff" silaLemu={4} />
      ))}
    </Svg>
  );
}
