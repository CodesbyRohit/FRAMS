import type { Metadata } from 'next';
import Workspace from './workspace';

export const metadata: Metadata = {
  title: 'Handoff workspace · ANIMA',
  description: 'Prepare a source-linked engineering handoff from local notes.',
};

export default function HandoffPage() {
  return <Workspace />;
}
