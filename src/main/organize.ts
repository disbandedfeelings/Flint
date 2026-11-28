/** Map a file extension to its organize-by-type category. */
export function categorizeFile(name: string): string {
  const ext = name.includes('.') ? name.split('.').pop()!.toLowerCase() : '';
  if (/^(png|jpe?g|gif|bmp|webp|svg|ico|heic)$/.test(ext)) return 'Images';
  if (/^(pdf|docx?|xlsx?|pptx?|txt|md|csv|rtf|odt)$/.test(ext)) return 'Documents';
  if (/^(zip|7z|rar|tar|gz|bz2)$/.test(ext)) return 'Archives';
  if (/^(exe|msi|msix)$/.test(ext)) return 'Installers';
  if (/^(mp3|wav|flac|ogg|m4a)$/.test(ext)) return 'Audio';
  if (/^(mp4|mkv|avi|mov|webm)$/.test(ext)) return 'Video';
  return 'Other';
}

export const ORGANIZE_CATEGORIES = ['Images', 'Documents', 'Archives', 'Installers', 'Audio', 'Video', 'Other'] as const;
