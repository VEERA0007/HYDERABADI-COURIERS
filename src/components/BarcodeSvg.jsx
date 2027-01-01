function BarcodeSvg({ value, height = 44 }) {
  const bars = [];
  let x = 4;
  bars.push({ x, w: 2 });
  x += 4;
  bars.push({ x, w: 1 });
  x += 3;
  for (let i = 0; i < value.length; i++) {
    const code = value.charCodeAt(i);
    const pattern = [
      code % 3 + 1,
      (code >> 1) % 2 + 1,
      (code >> 2) % 3 + 1,
      (code >> 3) % 2 + 1
    ];
    for (let j = 0; j < pattern.length; j++) {
      const w = pattern[j];
      if (j % 2 === 0) {
        bars.push({ x, w });
      }
      x += w + 1.2;
    }
  }
  bars.push({ x, w: 1.5 });
  x += 3;
  bars.push({ x, w: 2.5 });
  x += 6;
  return <svg
    viewBox={`0 0 ${Math.ceil(x)} ${height}`}
    className="w-full max-w-[260px] h-auto block"
    role="img"
    aria-label={`Barcode ${value}`}
  >
      <rect width={Math.ceil(x)} height={height} fill="#FFFFFF" />
      {bars.map((bar, idx) => <rect key={idx} x={bar.x} y={2} width={bar.w} height={height - 4} fill="#0F172A" />)}
    </svg>;
}
export {
  BarcodeSvg
};
