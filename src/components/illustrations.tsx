import React from "react";
import Svg, {
  Path,
  Rect,
  Circle,
  Line,
  G,
  Ellipse,
  Text as SvgText,
} from "react-native-svg";
import type { Subject } from "../domain/types";
import { SUBJECT_STYLE } from "../data";
export function Logo({ size = 38 }: { size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 44 44">
      <Rect width="44" height="44" rx="14" fill="#3A0CA3" />
      <Path
        d="M12 15l4-3m12 0 4 3M13 24q9 13 18 0"
        fill="none"
        stroke="#FFF275"
        strokeWidth="3.4"
        strokeLinecap="round"
      />
      <Circle cx="16" cy="20" r="1.8" fill="#FFF275" />
      <Circle cx="28" cy="20" r="1.8" fill="#FFF275" />
    </Svg>
  );
}
export function HeroArt() {
  return (
    <Svg width="100%" height="100%" viewBox="0 0 330 230">
      <G transform="rotate(-10 155 145)">
        <Rect x="75" y="116" width="193" height="58" rx="8" fill="#3A0CA3" />
        <Path d="M92 122h166v41H92z" fill="#F6F2DD" />
        <Path d="M100 137h150m-150 12h150" stroke="#D8D5BC" strokeWidth="2" />
        <Rect x="66" y="93" width="192" height="41" rx="5" fill="#BBA3EF" />
        <Rect x="80" y="100" width="166" height="26" rx="2" fill="#FFFAE8" />
        <Path d="M85 113h152" stroke="#DCCBA8" strokeWidth="2" />
      </G>
      <G transform="rotate(12 171 99)">
        <Rect
          x="112"
          y="25"
          width="110"
          height="132"
          rx="7"
          fill="#FEFBF2"
          stroke="#C6BA9D"
          strokeWidth="1.5"
        />
        <Path d="M127 25v132" stroke="#E79C85" strokeWidth="1.5" />
        <Path
          d="M138 54h66m-66 17h66m-66 17h66m-66 17h66m-66 17h44"
          stroke="#DBDDCC"
          strokeWidth="1.5"
        />
        <SvgText x="148" y="91" fontSize="28" fill="#3A0CA3" fontWeight="bold">
          a²+b²
        </SvgText>
        <Path
          d="M143 108q22 12 43-3"
          stroke="#3A0CA3"
          strokeWidth="2"
          fill="none"
        />
      </G>
      <G transform="rotate(26 243 99)">
        <Rect x="240" y="55" width="10" height="118" rx="3" fill="#3A0CA3" />
        <Path d="M240 169l5 15 5-15" fill="#E5C69B" />
        <Path d="m243 179 2 5 2-5" fill="#344737" />
      </G>
      <Path d="m51 60 4-12 5 12 12 4-12 5-5 12-4-12-12-5z" fill="#FFF275" />
      <Path d="m275 185 3-9 4 9 9 3-9 4-4 9-3-9-9-4z" fill="#3A0CA3" />
      <Path
        d="M267 34q23-4 15 14m-4-7 4 7 6-5"
        stroke="#3A0CA3"
        strokeWidth="2"
        fill="none"
        strokeLinecap="round"
      />
      <Circle
        cx="65"
        cy="183"
        r="5"
        stroke="#D78C70"
        strokeWidth="2"
        fill="none"
      />
      <Path d="m286 98 5 5m-5 0 5-5" stroke="#CA9E6E" strokeWidth="2" />
    </Svg>
  );
}
export function CoverArt({ subject }: { subject: Subject }) {
  const s = SUBJECT_STYLE[subject];
  return (
    <Svg
      width="100%"
      height="100%"
      viewBox="0 0 400 155"
      preserveAspectRatio="xMidYMid slice"
    >
      <Rect width="400" height="155" fill={s.color} />
      <Circle cx="348" cy="28" r="76" fill="white" opacity=".2" />
      <Circle cx="46" cy="167" r="60" fill="white" opacity=".2" />
      {subject === "Mathématiques" && (
        <>
          <Path
            d="M74 120h105M95 132V39"
            stroke={s.ink}
            opacity=".45"
            strokeWidth="1.5"
          />
          <Path
            d="M80 48q48 142 101-10"
            stroke={s.ink}
            strokeWidth="2.5"
            fill="none"
          />
          <Circle cx="151" cy="87" r="4" fill={s.ink} />
          <Path
            d="m123 123 58-62"
            stroke={s.ink}
            opacity=".5"
            strokeWidth="1.5"
            strokeDasharray="4 4"
          />
          <SvgText
            x="217"
            y="92"
            fontSize="35"
            fontFamily="Georgia"
            fontStyle="italic"
            fill={s.ink}
          >
            ƒ′(x) = ?
          </SvgText>
          <SvgText x="248" y="121" fontSize="12" fill={s.ink} opacity=".6">
            une formule, tout devient clair
          </SvgText>
        </>
      )}
      {subject === "Français" && (
        <>
          <Path
            d="M66 51q40-12 72 3v70q-33-14-72-3zm72 3q33-15 72-3v70q-38-13-72 3z"
            stroke={s.ink}
            strokeWidth="2"
            fill="white"
            opacity=".55"
          />
          <Path
            d="M80 70h41m-41 12h41m-41 12h29m46-24h37m-37 12h37m-37 12h25"
            stroke={s.ink}
            opacity=".4"
          />
          <SvgText
            x="251"
            y="105"
            fontSize="65"
            fontFamily="Georgia"
            fill={s.ink}
          >
            Aa
          </SvgText>
          <Path d="M249 116h75" stroke={s.ink} opacity=".5" strokeWidth="2" />
        </>
      )}
      {subject === "Physique-chimie" && (
        <>
          <G transform="rotate(-20 112 80)">
            <Ellipse
              cx="112"
              cy="80"
              rx="55"
              ry="21"
              stroke={s.ink}
              strokeWidth="1.5"
              fill="none"
            />
            <Ellipse
              cx="112"
              cy="80"
              rx="55"
              ry="21"
              transform="rotate(60 112 80)"
              stroke={s.ink}
              strokeWidth="1.5"
              fill="none"
            />
            <Ellipse
              cx="112"
              cy="80"
              rx="55"
              ry="21"
              transform="rotate(120 112 80)"
              stroke={s.ink}
              strokeWidth="1.5"
              fill="none"
            />
            <Circle cx="112" cy="80" r="7" fill={s.ink} />
          </G>
          <SvgText
            x="213"
            y="88"
            fontSize="32"
            fontFamily="Georgia"
            fill={s.ink}
          >
            E = ½mv²
          </SvgText>
          <Path d="M231 107h89" stroke={s.ink} strokeWidth="1" opacity=".4" />
        </>
      )}
      {subject === "Histoire-géo" && (
        <>
          <Path
            d="M61 65h113l-55-30zM71 70v43m22-43v43m24-43v43m24-43v43m23-43v43M58 119h122m-127 7h132"
            stroke={s.ink}
            strokeWidth="3"
            fill="none"
            opacity=".75"
          />
          <SvgText
            x="219"
            y="96"
            fontSize="43"
            fontFamily="Georgia"
            fill={s.ink}
          >
            1789
          </SvgText>
          <Path
            d="M220 108h111"
            stroke={s.ink}
            strokeWidth="1.5"
            opacity=".5"
          />
        </>
      )}
      {subject === "SVT" && (
        <>
          <Path
            d="M88 22c110 35-70 70 40 111M128 22c-110 35 70 70-40 111"
            stroke={s.ink}
            strokeWidth="2.5"
            fill="none"
          />
          <Path
            d="M93 36h30m-28 19h27m-35 25h44m-36 25h27m-28 18h28"
            stroke={s.ink}
            strokeWidth="1.3"
          />
          <SvgText
            x="219"
            y="94"
            fontSize="42"
            fontFamily="Georgia"
            fill={s.ink}
          >
            A · T · G · C
          </SvgText>
        </>
      )}
      {subject === "Philosophie" && (
        <>
          <Path
            d="M85 107c-40-63 61-100 73-37 4 26-16 26-16 42H97zM101 122h35m-29 9h23"
            stroke={s.ink}
            strokeWidth="2"
            fill="none"
          />
          <SvgText
            x="107"
            y="88"
            fontSize="33"
            fontFamily="Georgia"
            fill={s.ink}
          >
            ?
          </SvgText>
          <SvgText
            x="206"
            y="87"
            fontSize="26"
            fontFamily="Georgia"
            fontStyle="italic"
            fill={s.ink}
          >
            Penser libre.
          </SvgText>
          <Path
            d="M220 107q49-16 100 0"
            stroke={s.ink}
            strokeWidth="1.5"
            fill="none"
          />
        </>
      )}
    </Svg>
  );
}
