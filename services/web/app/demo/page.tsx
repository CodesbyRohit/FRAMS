import type { Metadata } from 'next';
import HandoffDemo from './handoff-demo';

export const metadata: Metadata = {
  title: 'Try a project handoff · ANIMA',
  description: 'Explore a fictional engineering handoff with decisions, evidence and release blockers. No account required.',
};

export default function DemoPage() {
  return <HandoffDemo />;
}
