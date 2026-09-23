'use client';

import { useState } from 'react';
import Image from 'next/image';
import { useMutation } from '@tanstack/react-query';
import { FileButton } from '@mantine/core';
import { Icon } from '@iconify/react';
import { uploadCharacterImageService } from '../services/uploadCharacterImage';

export function ImageUploadInput({ value, onChange }: { value: string; onChange: (url: string) => void }) {
  const [isDragging, setIsDragging] = useState(false);

  const uploadMutation = useMutation({
    mutationFn: (file: File) => uploadCharacterImageService({ file }),
    onSuccess: (res) => onChange(res.data.url),
  });

  function handleFile(file: File | null) {
    if (file) uploadMutation.mutate(file);
  }

  return (
    <div className="flex justify-center my-1.5">
      <FileButton
        onChange={handleFile}
        accept="image/*"
      >
        {(fileButtonProps) => (
          <div
            {...fileButtonProps}
            className={`w-40 h-57.25 rounded-lg overflow-hidden border-2 border-vg-gold-dim shrink-0 shadow-[0_0_16px_rgba(201,162,39,.2)] flex items-center justify-center group relative cursor-pointer ${isDragging ? 'opacity-70' : 'opacity-100'}`}
            onDragOver={(e) => { e.preventDefault(); setIsDragging(true); }}
            onDragLeave={() => setIsDragging(false)}
            onDrop={(e) => {
              e.preventDefault();
              setIsDragging(false);
              handleFile(e.dataTransfer.files[0] ?? null);
            }}
          >
            {value ? (
              <>
                <Image
                  src={value}
                  alt="Retrato"
                  fill
                  unoptimized
                  sizes="160px"
                  className="object-cover"
                />

                <div className="absolute inset-0 flex items-center justify-center opacity-0 backdrop-blur-sm bg-black/30 transition-opacity duration-200 group-hover:opacity-100">
                  <Icon
                    icon="mingcute:edit-line"
                    width={28}
                    height={28}
                    className="text-gold-light"
                  />
                </div>
              </>
            ) : (
              <span className="text-vg-text-dim font-medium text-xs">
                Foto
              </span>
            )}
          </div>
        )}
      </FileButton>
    </div>
  );
}
