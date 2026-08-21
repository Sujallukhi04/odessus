'use client';

import React from 'react';

export default function Error({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <div style={{ padding: '2rem', fontFamily: 'system-ui, sans-serif' }}>
      <h2>An error occurred!</h2>
      <p style={{ color: '#dc2626' }}>{error.message}</p>
      <button
        onClick={() => reset()}
        style={{ padding: '0.5rem 1rem', cursor: 'pointer', borderRadius: '4px' }}
      >
        Try again
      </button>
    </div>
  );
}
