/** A photo in a sheet's photo row: its file and the line shown under it. */
export type Photo = { src: string; caption: string };

/** A placeholder photo from Lorem Picsum, until the real ones are in. */
export const picsum = (id: number) =>
  `https://picsum.photos/id/${id}/1600/1200`;

/** The photo library at `/photos`. Placeholders for now. */
export const PHOTOS: Photo[] = [
  10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 1015, 1016, 1018, 1036, 1039, 1043,
].map((id, i) => ({
  src: picsum(id),
  caption: `Location ${String(i + 1).padStart(2, '0')}`,
}));

/**
 * The id of the "photography" link on the home page, which opens the photo
 * library, so focus can go back to it when the library closes. Here rather
 * than in the library, a client module, so the server-rendered page can
 * read it too.
 */
export const PHOTOS_LINK_ID = 'photos-link';
