import type { Metadata } from 'next';

import { PhotoGallery } from '@/components/photo-gallery';

export const metadata: Metadata = {
  title: 'Photo library · Danyil Butov',
};

/**
 * `/photos` opened from "photography" on the home page. Next intercepts the
 * navigation and shows the gallery in the `@modal` slot, over the home page
 * that stays mounted, so closing it (or Back) returns to it as it was.
 */
export default function PhotosModal() {
  return <PhotoGallery dismiss="back" />;
}
