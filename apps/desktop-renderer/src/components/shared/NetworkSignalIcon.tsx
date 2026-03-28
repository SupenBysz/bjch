type NetworkSignalTone = 'excellent' | 'good' | 'normal' | 'slow' | 'poor' | 'offline' | 'measuring';

export function NetworkSignalIcon({
  bars,
  tone,
  showOffline = false,
  animated = false,
  size = 16,
  title
}: {
  bars: number;
  tone: NetworkSignalTone;
  showOffline?: boolean;
  animated?: boolean;
  size?: number;
  title?: string;
}) {
  const baseColor = '#d7dce3';
  const activeColor =
    tone === 'excellent'
      ? '#17835c'
      : tone === 'good'
        ? '#4fb68a'
        : tone === 'normal'
          ? '#c89a2b'
          : tone === 'slow'
            ? '#d97a1e'
            : tone === 'poor' || tone === 'offline'
              ? '#c94b49'
              : '#8ba3bd';
  const heights = [8, 12, 17, 22, 27];
  const xPositions = [0, 5, 10, 15, 20];

  return (
    <svg
      className={`network-signal network-signal--${tone}${animated ? ' network-signal--animated' : ''}`}
      width={size}
      height={size}
      viewBox="0 0 28 32"
      role="img"
      aria-hidden={title ? undefined : true}
      aria-label={title}
    >
      {title ? <title>{title}</title> : null}
      {heights.map((height, index) => {
        const active = index < bars && !showOffline;
        const fill = active ? activeColor : baseColor;
        return (
          <rect
            key={xPositions[index]}
            className={animated && index === Math.max(0, Math.min(4, bars - 1)) ? 'network-signal__bar network-signal__bar--pulse' : 'network-signal__bar'}
            x={xPositions[index]}
            y={30 - height}
            width="4"
            height={height}
            rx="1.5"
            fill={fill}
          />
        );
      })}
      {showOffline ? (
        <g className="network-signal__offline" stroke={activeColor} strokeWidth="3" strokeLinecap="round">
          <path d="M18.5 8 L27 16.5" />
          <path d="M27 8 L18.5 16.5" />
        </g>
      ) : null}
    </svg>
  );
}

export type { NetworkSignalTone };
