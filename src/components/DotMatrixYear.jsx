const DIGITS = {
  '0': ['0110', '1001', '1001', '1001', '0110'],
  '1': ['0100', '1100', '0100', '0100', '1110'],
  '2': ['1110', '0001', '0110', '1000', '1111'],
  '3': ['1110', '0001', '0110', '0001', '1110'],
  '4': ['1001', '1001', '1111', '0001', '0001'],
  '5': ['1111', '1000', '1110', '0001', '1110'],
  '6': ['0111', '1000', '1110', '1001', '0110'],
  '7': ['1111', '0001', '0010', '0100', '0100'],
  '8': ['0110', '1001', '0110', '1001', '0110'],
  '9': ['0110', '1001', '0111', '0001', '1110'],
};

export default function DotMatrixYear({ year = 2026, color = '#C42868' }) {
  const chars = String(year).split('');
  const dotR = 1.75;
  const gap = 5.4;
  const digitW = 4 * gap + 4;
  const totalW = chars.length * digitW;
  const totalH = 5 * gap;

  return (
    <svg
      width={totalW}
      height={totalH}
      viewBox={`0 0 ${totalW} ${totalH}`}
      aria-label={String(year)}
      role="img"
    >
      {chars.map((ch, ci) => {
        const grid = DIGITS[ch] || DIGITS['0'];
        const offsetX = ci * digitW;
        return grid.map((row, ri) =>
          row.split('').map((cell, col) =>
            cell === '1' ? (
              <circle
                key={`${ci}-${ri}-${col}`}
                cx={offsetX + col * gap + dotR + 1}
                cy={ri * gap + dotR + 1}
                r={dotR}
                fill={color}
              />
            ) : null
          )
        );
      })}
    </svg>
  );
}
