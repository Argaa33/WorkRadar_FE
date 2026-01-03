"use client";
import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';

export default function Modal({ open, title, children, onClose }: { open: boolean; title?: string; children?: React.ReactNode; onClose: () => void }) {
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  if (!mounted) return null;
  if (!open) return null;
  if (typeof document === 'undefined') return null;

  const modal = (
    <div className="fixed inset-0 z-50 flex items-center justify-center">
      <div className="absolute inset-0 bg-black/40" onClick={onClose} />
      <div className="relative bg-white rounded-lg shadow-lg max-w-lg w-full p-4">
        {title && <div className="font-semibold mb-2">{title}</div>}
        <div>{children}</div>
        <div className="mt-4 flex justify-end">
          <button onClick={onClose} className="px-3 py-1 bg-gray-100 rounded">Close</button>
        </div>
      </div>
    </div>
  );

  return createPortal(modal, document.body);
}
