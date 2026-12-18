import React, { useState } from 'react';
import type { ImageSlotSpec } from '../types/booking';
import { LotusLogo } from './LotusLogo';

interface ImageSlotProps {
  slot: ImageSlotSpec;
  className?: string;
  imgClassName?: string;
  loading?: 'lazy' | 'eager';
}

const ASPECT_CLASSES: Record<ImageSlotSpec['aspectRatio'], string> = {
  '16/9': 'aspect-video',
  '4/3': 'aspect-[4/3]',
  '3/2': 'aspect-[3/2]',
  '1/1': 'aspect-square',
};

export const ImageSlot: React.FC<ImageSlotProps> = ({
  slot,
  className = '',
  imgClassName = '',
  loading = 'lazy',
}) => {
  const [failed, setFailed] = useState(false);

  return (
    <div
      className={`relative w-full overflow-hidden rounded-xl border border-[#DCE3DF] bg-[#EDF2EF] ${ASPECT_CLASSES[slot.aspectRatio]} ${className}`}
      data-image-slot={slot.id}
      data-recommended-size={slot.recommendedSize}
    >
      {!failed ? (
        <img
          src={slot.src}
          alt={slot.alt}
          loading={loading}
          referrerPolicy="no-referrer"
          onError={() => setFailed(true)}
          className={`h-full w-full object-cover ${imgClassName}`}
        />
      ) : (
        <div className="flex h-full w-full flex-col items-center justify-center gap-3 bg-gradient-to-br from-[#F1F5F3] to-[#E2EAE5] p-6 text-center">
          <LotusLogo className="h-9 w-9 opacity-80" />
          <p className="text-sm font-medium text-[#17211E]">{slot.label}</p>
          <p className="text-xs text-[#4B5954] tabular-nums">{slot.recommendedSize}</p>
        </div>
      )}
    </div>
  );
};
