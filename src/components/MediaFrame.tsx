import React, { useEffect, useState } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { BookOpen, Maximize2, X } from 'lucide-react';

export function MediaFrame({
  src,
  alt,
  className = '',
  imgClassName = '',
  fallbackTitle,
  priority,
  fit = 'cover',
}: {
  src?: string | null;
  alt: string;
  className?: string;
  imgClassName?: string;
  fallbackTitle?: string;
  priority?: 'high';
  fit?: 'cover' | 'contain';
}) {
  const [failed, setFailed] = useState(false);

  if (!src || failed) {
    return (
      <div
        className={`bg-gradient-to-br from-[#144024] via-[#1B5E2E] to-[#0B180F] text-stone-100 flex flex-col items-center justify-center p-6 text-center ${className}`}
      >
        <BookOpen className="w-8 h-8 text-[#E5C158] mb-2" aria-hidden="true" />
        <p className="font-serif text-sm font-medium text-stone-200 max-w-xs">
          {fallbackTitle || alt}
        </p>
      </div>
    );
  }

  return (
    <div
      className={`overflow-hidden ${fit === 'contain' ? 'bg-[#0B180F]' : 'bg-stone-200'} ${className}`}
    >
      <img
        src={src}
        alt={alt}
        loading={priority === 'high' ? 'eager' : 'lazy'}
        fetchPriority={priority === 'high' ? 'high' : undefined}
        decoding={priority === 'high' ? 'sync' : 'async'}
        referrerPolicy="no-referrer"
        onError={() => setFailed(true)}
        className={`w-full h-full ${fit === 'contain' ? 'object-contain' : 'object-cover'} ${imgClassName}`}
      />
    </div>
  );
}

/**
 * Click-to-zoom viewer for official CADEFO program banners so every line of artwork stays legible.
 */
export function BannerPreview({
  src,
  alt,
  caption,
  priority,
  className = '',
}: {
  src: string;
  alt: string;
  caption?: string;
  priority?: 'high';
  className?: string;
}) {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open]);

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className={`group relative block w-full text-left rounded-2xl overflow-hidden border border-[#D4AF37]/40 bg-[#0B180F] shadow-sm cursor-zoom-in focus-visible:outline-[#D4AF37] ${className}`}
        aria-label={`View full-size banner: ${alt}`}
      >
        <div className="aspect-[3/2] w-full overflow-hidden bg-[#0B180F]">
          <img
            src={src}
            alt={alt}
            loading={priority === 'high' ? 'eager' : 'lazy'}
            fetchPriority={priority === 'high' ? 'high' : undefined}
            decoding={priority === 'high' ? 'sync' : 'async'}
            referrerPolicy="no-referrer"
            className="w-full h-full object-contain transition-transform duration-200 group-hover:scale-[1.015]"
          />
        </div>
        <div className="absolute bottom-2.5 right-2.5 inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-[#0B180F]/85 border border-[#D4AF37]/40 text-[#E5C158] text-xs font-medium backdrop-blur-sm opacity-90 group-hover:opacity-100">
          <Maximize2 className="w-3.5 h-3.5" aria-hidden="true" />
          <span className="whitespace-nowrap">View full size</span>
        </div>
      </button>
      {caption && (
        <p className="mt-2.5 text-xs text-stone-600 font-serif italic">{caption}</p>
      )}

      {open && (
        <div
          className="fixed inset-0 z-50 bg-black/90 p-4 sm:p-8 flex items-center justify-center"
          role="dialog"
          aria-modal="true"
          aria-label={alt}
          onClick={() => setOpen(false)}
        >
          <button
            type="button"
            onClick={() => setOpen(false)}
            aria-label="Close full-size banner"
            className="fixed top-4 right-4 w-11 h-11 rounded-full bg-[#144024] border border-[#D4AF37]/50 text-[#E5C158] flex items-center justify-center hover:bg-[#1B5E2E] cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
          <img
            src={src}
            alt={alt}
            onClick={(e) => e.stopPropagation()}
            className="max-w-full max-h-[88vh] w-auto h-auto rounded-xl border border-[#D4AF37]/40 shadow-2xl"
          />
        </div>
      )}
    </>
  );
}

export function Reveal({
  children,
  className = '',
  delay = 0,
}: {
  children: React.ReactNode;
  className?: string;
  delay?: number;
}) {
  const reduce = useReducedMotion();
  if (reduce) {
    return <div className={className}>{children}</div>;
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 14 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: '-40px' }}
      transition={{ duration: 0.35, delay, ease: [0.16, 1, 0.3, 1] }}
      className={className}
    >
      {children}
    </motion.div>
  );
}
