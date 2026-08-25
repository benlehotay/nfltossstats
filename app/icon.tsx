import { ImageResponse } from 'next/og';

export const runtime = 'edge';
export const size = { width: 32, height: 32 };
export const contentType = 'image/png';

export default async function Icon() {
  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          background: 'radial-gradient(circle at 35% 30%, #fde68a 0%, #f59e0b 60%, #b45309 100%)',
          borderRadius: '50%',
        }}
      >
        <div style={{ fontSize: 20, fontWeight: 900, color: '#78350f', lineHeight: 1 }}>T</div>
      </div>
    ),
    { ...size }
  );
}
