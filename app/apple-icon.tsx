import { ImageResponse } from 'next/og';

export const runtime = 'edge';
export const size = { width: 180, height: 180 };
export const contentType = 'image/png';

export default async function AppleIcon() {
  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          background: '#0a0e27',
        }}
      >
        <div
          style={{
            width: '78%',
            height: '78%',
            borderRadius: '50%',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            background: 'radial-gradient(circle at 35% 30%, #fde68a 0%, #f59e0b 60%, #b45309 100%)',
            boxShadow: '0 0 24px rgba(245, 158, 11, 0.35)',
          }}
        >
          <div style={{ fontSize: 96, fontWeight: 900, color: '#78350f', lineHeight: 1 }}>T</div>
        </div>
      </div>
    ),
    { ...size }
  );
}
