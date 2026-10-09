import { createFileRoute } from '@tanstack/react-router';
import { GridlineWorkspace } from '@/components/gridline-workspace';

export const Route = createFileRoute('/app')({
  head: () => ({ meta: [
    { title: 'GridlineEditor | Browser workspace' },
    { name: 'description', content: 'Open files, edit code and review a theme workflow in the GridlineEditor browser workspace.' },
    { property: 'og:title', content: 'GridlineEditor | Browser workspace' },
    { property: 'og:description', content: 'Explore the Gridline editor, file workspace and plan-first review flow.' },
    { property: 'og:type', content: 'website' },
    { name: 'twitter:card', content: 'summary_large_image' },
  ] }),
  component: GridlineWorkspace,
});