import type { Metadata } from 'next';

import { NewStoryPage } from '@/components/new-story-page';
import { PhotoGallery } from '@/components/photo-gallery';

export const metadata: Metadata = {
  title: 'Photo library · Danyil Butov',
};

/**
 * `/photos` reached straight from a link or a refresh: the home page with the
 * travel gallery open over it from the first paint. Closing it reveals the
 * home page underneath.
 */
export default function PhotosPage() {
  return (
    <>
      <NewStoryPage />
      <PhotoGallery dismiss="home" />
    </>
  );
}
