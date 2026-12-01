'use client';

import { useEffect, useRef, useState } from 'react';
import { cn } from '@/lib/utils';

interface HeroVideoProps {
  mp4Src: string;
  webmSrc?: string;
  posterSrc?: string;
  className?: string;
  priority?: boolean;
}

export function HeroVideo({
  mp4Src,
  webmSrc,
  posterSrc,
  className,
  priority = true,
}: HeroVideoProps) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [shouldLoadVideo, setShouldLoadVideo] = useState(false);
  const [videoLoaded, setVideoLoaded] = useState(false);
  const [prefersReducedMotion, setPrefersReducedMotion] = useState(false);
  const [isDataConstrained, setIsDataConstrained] = useState(false);

  // Check reduced motion preference
  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    setPrefersReducedMotion(mq.matches);

    const handler = (e: MediaQueryListEvent) => setPrefersReducedMotion(e.matches);
    mq.addEventListener('change', handler);
    return () => mq.removeEventListener('change', handler);
  }, []);

  // Video plays on every device, mobile included — except when the visitor
  // asked to save data or is on a 2G/3G link: the hero file is ~10 MB.
  useEffect(() => {
    const connection = (navigator as Navigator & {
      connection?: { saveData?: boolean; effectiveType?: string };
    }).connection;
    const constrained = Boolean(connection?.saveData) || /(^|-)(2g|3g)$/.test(connection?.effectiveType ?? '');
    setIsDataConstrained(constrained);
  }, []);

  // Conditional video loading
  useEffect(() => {
    if (!prefersReducedMotion && !isDataConstrained) {
      // Small delay to prioritize LCP
      const timer = setTimeout(() => setShouldLoadVideo(true), priority ? 50 : 500);
      return () => clearTimeout(timer);
    }
  }, [prefersReducedMotion, isDataConstrained, priority]);

  // Handle video load and autoplay
  useEffect(() => {
    const video = videoRef.current;
    if (!video || !shouldLoadVideo) return;

    const handleCanPlay = () => {
      setVideoLoaded(true);
      video.play().catch(() => {
        // Autoplay blocked - poster will show
        console.log('Video autoplay was blocked');
      });
    };

    video.addEventListener('canplay', handleCanPlay);

    // Try to play if already loaded
    if (video.readyState >= 3) {
      handleCanPlay();
    }

    return () => {
      video.removeEventListener('canplay', handleCanPlay);
    };
  }, [shouldLoadVideo]);

  // Show static poster for reduced motion, constrained data, or while loading
  const showPoster = prefersReducedMotion || isDataConstrained || !videoLoaded;

  return (
    <div className={cn('absolute inset-0 overflow-hidden', className)}>
      {/* Poster/fallback - always rendered as base layer */}
      <div
        className={cn(
          'absolute inset-0 bg-cover bg-center bg-no-repeat transition-opacity duration-500 bg-primary',
          videoLoaded && !prefersReducedMotion && !isDataConstrained
            ? 'opacity-0'
            : 'opacity-100'
        )}
        style={posterSrc ? { backgroundImage: `url(${posterSrc})` } : undefined}
        role="img"
        aria-label="Hero background"
      />

      {/* Video element - only loaded when appropriate */}
      {shouldLoadVideo && (
        <video
          ref={videoRef}
          className={cn(
            'absolute inset-0 w-full h-full object-cover transition-opacity duration-500',
            videoLoaded ? 'opacity-100' : 'opacity-0'
          )}
          autoPlay
          muted
          playsInline // Critical for iOS Safari
          poster={posterSrc || undefined}
          preload="auto"
        >
          {/* WebM first for smaller file size (if provided) */}
          {webmSrc && <source src={webmSrc} type="video/webm" />}
          <source src={mp4Src} type="video/mp4" />
        </video>
      )}

      {/* Dark overlay for text readability */}
      <div className="absolute inset-0 bg-black/30" />
    </div>
  );
}
