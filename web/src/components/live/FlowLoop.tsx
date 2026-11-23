import { BRAND } from '@/config/brand';

/**
 * Deck slide 5 as a live diagram: a call (the blue dot) leaves "Shail calls", a confirmed one flows to the
 * dashboard, a declined one frees the seat, the waitlist takes it, and the loop goes back to calling.
 * Pure SVG + SMIL, so it runs without JavaScript and pauses nothing on the main thread.
 */
export function FlowLoop() {
  const box = (x: number, y: number, w: number, h: number, k: string, label: string, tone: 'paper' | 'ink' | 'blue' | 'dash') => (
    <g>
      <rect x={x} y={y} width={w} height={h} fill={tone === 'ink' ? 'var(--ink)' : tone === 'blue' ? 'var(--blue)' : 'var(--paper)'}
        stroke={tone === 'blue' ? 'var(--blue)' : 'var(--ink)'} strokeDasharray={tone === 'dash' ? '5 4' : undefined} strokeWidth="1.2" />
      <text x={x + 14} y={y + 24} fontFamily="var(--font-mono)" fontSize="12" letterSpacing="0.5"
        fill={tone === 'ink' ? 'var(--paper)' : tone === 'blue' ? '#111' : 'var(--muted)'}>{k}</text>
      <text x={x + 14} y={y + 50} fontFamily="var(--font-sans)" fontSize="17" fill={tone === 'ink' ? 'var(--paper)' : tone === 'blue' ? '#111' : 'var(--ink)'}>{label}</text>
    </g>
  );
  const yes = 'M 400 150 C 440 150 440 75 480 75 L 600 75 C 700 75 760 100 800 150';
  const no = 'M 400 190 C 440 190 440 290 480 290 L 630 290 L 680 290 L 720 290 C 760 290 760 380 560 395 C 380 405 330 330 330 215';
  return (
    <svg viewBox="0 0 960 420" className="h-auto w-full" role="img" aria-label={`Flow: guest list, ${BRAND.agentName} calls, confirmed answers go to the dashboard, declined seats go to the waitlist, and ${BRAND.agentName} calls the next person`}>
      <defs>
        <marker id="arr" viewBox="0 0 10 10" refX="9" refY="5" markerUnits="userSpaceOnUse" markerWidth="12" markerHeight="12" orient="auto-start-reverse">
          <path d="M 0 0 L 10 5 L 0 10" fill="none" stroke="var(--ink)" strokeWidth="1.5" />
        </marker>
      </defs>
      {/* wires */}
      <path d="M 190 170 L 255 170" stroke="var(--ink)" strokeWidth="1.2" markerEnd="url(#arr)" fill="none" />
      <path d={yes} stroke="var(--ink)" strokeWidth="1.2" fill="none" />
      <path d="M 400 190 C 440 190 440 290 480 290" stroke="var(--ink)" strokeWidth="1.2" markerEnd="url(#arr)" fill="none" />
      <path d="M 630 290 L 675 290" stroke="var(--ink)" strokeWidth="1.2" markerEnd="url(#arr)" fill="none" />
      <path d="M 760 335 C 760 380 560 400 470 398 C 360 396 330 330 330 222" stroke="var(--blue)" strokeWidth="5" fill="none" markerEnd="url(#arr)" opacity="0.9" />
      <path d="M 330 130 L 330 80" stroke="var(--line)" strokeWidth="1.2" strokeDasharray="4 4" fill="none" />

      {box(40, 135, 150, 70, 'INPUT', 'Guest list', 'paper')}
      {box(260, 130, 140, 85, 'CALLING', `${BRAND.agentName} calls`, 'ink')}
      {box(260, 10, 170, 70, 'UNREACHABLE', 'Retry later', 'dash')}
      {box(480, 40, 170, 70, '● CONFIRMED', 'Food + size', 'paper')}
      {box(800, 135, 130, 70, 'OUTPUT', 'Dashboard', 'paper')}
      {box(480, 255, 150, 70, '○ DECLINED', 'Seat freed', 'dash')}
      {box(680, 255, 160, 80, 'WAITLIST #1', 'Next person', 'blue')}
      <text x="440" y="130" fontFamily="var(--font-mono)" fontSize="12" fill="var(--muted)">YES</text>
      <text x="408" y="262" fontFamily="var(--font-mono)" fontSize="12" fill="var(--muted)">NO</text>

      {/* travelling calls */}
      <circle r="7" fill="var(--ink)">
        <animateMotion dur="3.2s" repeatCount="indefinite" path={yes} keyPoints="0;1" keyTimes="0;1" calcMode="linear" />
      </circle>
      <circle r="7" fill="var(--blue)" stroke="var(--paper)" strokeWidth="2">
        <animateMotion dur="5.5s" begin="1.2s" repeatCount="indefinite" path={no} />
      </circle>
      {/* "calling" pulse */}
      <circle cx="384" cy="148" r="4" fill="var(--blue)">
        <animate attributeName="r" values="4;9;4" dur="1.4s" repeatCount="indefinite" />
        <animate attributeName="opacity" values="1;0.2;1" dur="1.4s" repeatCount="indefinite" />
      </circle>
    </svg>
  );
}
