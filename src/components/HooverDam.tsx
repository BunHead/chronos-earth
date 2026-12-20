type Stage = 'tunnels' | 'cofferdams' | 'blocks' | 'dam' | 'lake';

// Original schematic, looking upstream. Keep the camera fixed across slides.
export default function HooverDam({ stage }: { stage: Stage }) {
  const complete = stage === 'dam' || stage === 'lake';
  return (
    <svg viewBox="0 0 360 168" focusable="false">
      <path fill="#ffdfae" d="M0 0H360V168H0Z" />
      <circle fill="#fff7ce" cx="211" cy="27" r="17" />
      <path fill="#cc8160" d="M0 47L96 14L150 49L190 36L221 51L300 12L360 55V168H0Z" />
      <path fill="#ad593e" d="M0 29L99 49L151 70L220 66L305 32L360 39V168H0Z" />
      <path fill="#20667b" d="M167 53L184 53L211 64L185 79L239 168H114L166 78L193 64Z" />
      {stage === 'lake' && <path fill="#45b8c6" d="M156 53L194 53L275 69V106H83V65Z" />}
      {!complete && stage !== 'tunnels' && (
        <g>
          <path fill="#e4ac71" d="M91 83H265V144H91Z" />
          {[77, 136].map(y => <path key={y} transform={`translate(86 ${y})`} fill="#844031"
            stroke="#ffca84" strokeWidth="3" d="M0 11L22 0H166L188 11Z" />)}
        </g>
      )}
      {stage === 'blocks' && (
        <g>
          {Array.from({ length: 10 }, (_, i) => (
            <rect key={i} x={80 + i * 20} y={92 + (i % 3) * 9} width="20" height="40"
              fill={i % 2 ? '#b4bbc1' : '#e5dfce'} stroke="#555668" />
          ))}
          <path stroke="#262438" strokeWidth="2" fill="none" d="M0 21L360 37M169 29V67" />
          <path fill="#323046" d="M159 66H179L175 82H163Z" />
        </g>
      )}
      {complete && (
        <g>
          <path fill="#e6dfcd" d="M60 87Q180 38 300 87L223 149Q180 135 137 149Z" />
          <path fill="#a0a6b2" d="M180 63Q240 63 300 87L223 149L180 142Z" />
          <path stroke="#fff9e7" strokeWidth="6" fill="none" d="M60 87Q180 38 300 87" />
        </g>
      )}
      {[false, true].map(right => (
        <g key={String(right)} transform={right ? 'translate(360) scale(-1 1)' : undefined}>
          <path fill="#77392f" d="M0 0L63 17L76 48L111 62L124 113L148 168H0Z" />
          <path fill="#c36a42" d="M0 0L63 17L76 48L111 62L124 113L84 66L58 59L39 23Z" />
          <path fill="#502c33" d="M0 48L43 69L61 116L116 130L148 168H0Z" />
          {!complete && [0, 30].map(x => (
            <path key={x} transform={`translate(${x} 0)`} fill="#191b29" stroke="#dda66f"
              strokeWidth="3" d="M53 150V137A10 10 0 0 1 73 137V150Z" />
          ))}
        </g>
      ))}
    </svg>
  );
}
