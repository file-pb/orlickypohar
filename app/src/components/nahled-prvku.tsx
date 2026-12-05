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
function mista(typ: TypStavby, stopa: Stopa | null = null): { x: number; y: number; r: number }[] {
  if (typ.body.length === 1) return [{ x: 170, y: 100, r: 26 }];
  // <b>Odskoková leží na straně, kam se z otočné odskakuje</b> (Filip,
  // video 4. 12. 2026: *„odskok po levoboku… ta větší bojka by měla být
  // vpravo, a odskok je doleva"*). Po pravoboku vpravo, po levoboku
  // zrcadlově vlevo — dřív stála vpravo u obou.
  if (typ.id === 'Odskok')
    return stopa === 'otocLevobok'
      ? [
          { x: 190, y: 96, r: 22 },
          { x: 140, y: 122, r: 12 },
        ]
      : [
          { x: 150, y: 96, r: 22 },
          { x: 200, y: 122, r: 12 },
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
      return { d: 'M 222 190 L 222 100 Q 222 42 170 42 Q 118 42 118 100 L 118 150', hrot: 'translate(118,158) rotate(180)' };
    case 'otocPravobok':
      return { d: 'M 118 190 L 118 100 Q 118 42 170 42 Q 222 42 222 100 L 222 150', hrot: 'translate(222,158) rotate(180)' };
    case 'mineLevobok':
      return { d: 'M 228 188 Q 250 40 90 55', hrot: 'translate(90,55) rotate(-95)' };
    case 'minePravobok':
      return { d: 'M 112 188 Q 90 40 250 55', hrot: 'translate(250,55) rotate(95)' };
    case 'mezi':
      return { d: 'M 170 180 L 170 32', hrot: 'translate(170,32) rotate(0)' };
    case 'branaOtocna':
      return {
        d: 'M 170 180 L 170 118',
        hrot: '',
        vetve: ['M 170 118 Q 150 48 96 46 Q 46 46 48 108', 'M 170 118 Q 190 48 244 46 Q 294 46 292 108'],
        hroty: ['translate(48,116) rotate(180)', 'translate(292,116) rotate(180)'],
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
  const kde = mista(typ, stopa);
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
