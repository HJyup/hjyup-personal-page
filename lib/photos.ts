/**
 * A photo in a sheet's photo row: its file, its shape (width / height, so
 * the row can give it its own width), the line shown under it, and what it
 * shows, for screen readers.
 */
export type Photo = {
  src: string;
  ratio: number;
  caption: string;
  alt: string;
};

const EDINBURGH = 'Edinburgh, United Kingdom';
const LONDON = 'London, United Kingdom';

/** The photo library at `/photos`, from `public/photos`. */
export const PHOTOS: Photo[] = [
  {
    src: '/photos/london-skyline.webp',
    ratio: 4284 / 5712,
    caption: LONDON,
    alt: 'The London skyline',
  },
  {
    src: '/photos/scotland-village.webp',
    ratio: 5712 / 3213,
    caption: 'Scotland, United Kingdom',
    alt: 'A village in Scotland',
  },
  {
    src: '/photos/rocks-blanes.webp',
    ratio: 4284 / 5712,
    caption: 'Blanes, Spain',
    alt: 'Coast in Blanes',
  },
  {
    src: '/photos/malta-tower.webp',
    ratio: 5712 / 4284,
    caption: 'Malta',
    alt: 'A stone watchtower on the sandstone coast of Malta',
  },
  {
    src: '/photos/edinburgh-restaurant.webp',
    ratio: 2268 / 4032,
    caption: EDINBURGH,
    alt: 'A restaurant in Edinburgh',
  },
  {
    src: '/photos/malta-dogs.webp',
    ratio: 3024 / 4032,
    caption: 'Malta',
    alt: 'Dogs in Malta',
  },
  {
    src: '/photos/paris-buildings.webp',
    ratio: 2268 / 4032,
    caption: 'Paris, France',
    alt: 'Buildings in Paris',
  },
  {
    src: '/photos/edinburgh-dean-village.webp',
    ratio: 2268 / 4032,
    caption: EDINBURGH,
    alt: 'Dean Village',
  },
  {
    src: '/photos/london-st-pauls.webp',
    ratio: 3024 / 4032,
    caption: LONDON,
    alt: "St Paul's Cathedral at dusk",
  },
  {
    src: '/photos/tenerife-waves.webp',
    ratio: 3024 / 4032,
    caption: 'Tenerife, Spain',
    alt: 'Waves in Tenerife',
  },
  {
    src: '/photos/edinburgh-view.webp',
    ratio: 2268 / 4032,
    caption: EDINBURGH,
    alt: 'A view over Edinburgh',
  },
  {
    src: '/photos/edinburgh-castle.webp',
    ratio: 3213 / 5712,
    caption: EDINBURGH,
    alt: 'Edinburgh Castle',
  },
];

/**
 * The id of the "photography" link on the home page, which opens the photo
 * library, so focus can go back to it when the library closes. Here rather
 * than in the library, a client module, so the server-rendered page can
 * read it too.
 */
export const PHOTOS_LINK_ID = 'photos-link';
