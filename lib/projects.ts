import { type Photo, picsum } from '@/lib/photos';

/**
 * A project: its card on the home page and its post at
 * `/projects/<slug>`. Photos, links and the post itself are placeholders
 * for now.
 */
export type Project = {
  slug: string;
  name: string;
  /** The few grey words on the card, and the start of the post's intro. */
  description: string;
  /** The rest of the post's intro, after the description. */
  summary: string;
  links: { label: string; href: string }[];
  /** At least three; the post opens on the middle one. */
  photos: Photo[];
  sections: { heading: string; paragraphs: string[] }[];
};

const SUMMARY =
  'Lorem ipsum dolor sit amet, consectetur adipiscing elit. Sed do eiusmod tempor incididunt ut labore et dolore magna aliqua.';

const CAPTIONS = [
  'Lorem ipsum dolor',
  'Sit amet consectetur',
  'Adipiscing elit',
  'Sed do eiusmod',
  'Tempor incididunt',
];

const photos = (ids: number[]): Photo[] =>
  ids.map((id, i) => ({ src: picsum(id), caption: CAPTIONS[i] }));

/** Placeholder links, until each project has its own. */
const LINKS = [
  { label: 'Website', href: 'https://example.com' },
  { label: 'GitHub', href: 'https://github.com/HJyup' },
];

/** The same placeholder post for every project, to see how one reads. */
const SECTIONS: Project['sections'] = [
  {
    heading: 'The problem',
    paragraphs: [
      'Lorem ipsum dolor sit amet, consectetur adipiscing elit. Integer posuere erat a ante venenatis dapibus posuere velit aliquet. Maecenas faucibus mollis interdum. Donec ullamcorper nulla non metus auctor fringilla.',
      'Cras mattis consectetur purus sit amet fermentum. Aenean lacinia bibendum nulla sed consectetur. Nullam quis risus eget urna mollis ornare vel eu leo.',
    ],
  },
  {
    heading: 'How it works',
    paragraphs: [
      'Vestibulum id ligula porta felis euismod semper. Curabitur blandit tempus porttitor. Etiam porta sem malesuada magna mollis euismod. Morbi leo risus, porta ac consectetur ac, vestibulum at eros. Praesent commodo cursus magna, vel scelerisque nisl consectetur et.',
      'Fusce dapibus, tellus ac cursus commodo, tortor mauris condimentum nibh, ut fermentum massa justo sit amet risus. Nulla vitae elit libero, a pharetra augue.',
    ],
  },
  {
    heading: 'What I learned',
    paragraphs: [
      'Donec sed odio dui. Duis mollis, est non commodo luctus, nisi erat porttitor ligula, eget lacinia odio sem nec elit. Sed posuere consectetur est at lobortis. Aenean eu leo quam. Pellentesque ornare sem lacinia quam venenatis vestibulum.',
    ],
  },
];

export const PROJECTS: Project[] = [
  {
    slug: 'patchdock',
    name: 'Patchdock',
    description: 'Agent pipelines with environment control',
    summary: SUMMARY,
    links: LINKS,
    photos: photos([0, 1, 2, 3, 4]),
    sections: SECTIONS,
  },
  {
    slug: 'harbor',
    name: 'Harbor',
    description: 'Every note, diagram, and chat unified',
    summary: SUMMARY,
    links: LINKS,
    photos: photos([5, 6, 7]),
    sections: SECTIONS,
  },
  {
    slug: 'hardware',
    name: 'Hardware',
    description: 'Automate key finding at home',
    summary: SUMMARY,
    links: LINKS,
    photos: photos([8, 9, 48]),
    sections: SECTIONS,
  },
  {
    slug: 'rally',
    name: 'Rally',
    description: 'Find tennis game effortlessly',
    summary: SUMMARY,
    links: LINKS,
    photos: photos([60, 119, 180]),
    sections: SECTIONS,
  },
  {
    slug: 'project-share',
    name: 'Project Share',
    description: 'Stage for students to share their projects',
    summary: SUMMARY,
    links: LINKS,
    photos: photos([201, 26, 160]),
    sections: SECTIONS,
  },
];

export const findProject = (slug: string) =>
  PROJECTS.find(project => project.slug === slug);

/** The id of a project's card link, so focus can go back to it on close. */
export const projectLinkId = (slug: string) => `project-${slug}`;
