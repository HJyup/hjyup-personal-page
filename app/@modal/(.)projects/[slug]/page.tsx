import type { Metadata } from 'next';
import { notFound } from 'next/navigation';

import { ProjectPost } from '@/components/project-post';
import { findProject } from '@/lib/projects';

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const project = findProject((await params).slug);
  return project ? { title: `${project.name} · Danyil Butov` } : {};
}

/**
 * A project's post opened from its card on the home page. Next intercepts
 * the navigation and shows the post in the `@modal` slot, over the home page
 * that stays mounted, so closing it (or Back) returns to it as it was.
 */
export default async function ProjectModal({ params }: Props) {
  const { slug } = await params;
  if (!findProject(slug)) notFound();
  return <ProjectPost slug={slug} dismiss="back" />;
}
