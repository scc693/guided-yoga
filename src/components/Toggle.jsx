export default function Toggle({ on, onChange, color = '#6BBEDF' }) {
  return (
    <div onClick={() => onChange(!on)} style={{
      width: 42, height: 22, borderRadius: 11, cursor: 'pointer', position: 'relative', flexShrink: 0,
      background: on ? color : 'rgba(255,255,255,0.12)',
      transition: 'background 0.25s', boxShadow: on ? `0 0 8px ${color}55` : 'none',
    }}>
      <div style={{
        position: 'absolute', top: 3, left: on ? 20 : 3, width: 16, height: 16,
        borderRadius: '50%', background: '#fff', transition: 'left 0.22s',
        boxShadow: '0 1px 4px rgba(0,0,0,0.4)',
      }} />
    </div>
  );
}
