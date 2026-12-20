import type { Metadata } from 'next';
import { notFound } from 'next/navigation';

import { NewStoryPage } from '@/components/new-story-page';
import { ProjectPost } from '@/components/project-post';
import { findProject, PROJECTS } from '@/lib/projects';

type Props = { params: Promise<{ slug: string }> };

/** One page per project, built ahead of time; any other slug is a 404. */
export function generateStaticParams() {
  return PROJECTS.map(project => ({ slug: project.slug }));
}
export const dynamicParams = false;

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const project = findProject((await params).slug);
  return project ? { title: `${project.name} · Danyil Butov` } : {};
}

/**
 * A project's post reached straight from its URL or a refresh: the home page
 * with the post open over it from the first paint. Closing it reveals the
 * home page underneath.
 */
export default async function ProjectPage({ params }: Props) {
  const { slug } = await params;
  if (!findProject(slug)) notFound();
  return (
    <>
      <NewStoryPage />
      <ProjectPost slug={slug} dismiss="home" />
    </>
  );
}
