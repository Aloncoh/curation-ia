// /membres/<nom>/abonnements : liste rendue par components/ListeAbonnements.tsx.
import type { Metadata } from 'next';
import { ListeAbonnements } from '../../../../components/ListeAbonnements.tsx';

export const metadata: Metadata = { robots: { index: false } };

export default async function Page({ params }: { params: Promise<{ identifiant: string }> }) {
  return <ListeAbonnements identifiant={(await params).identifiant} sens="abonnements" />;
}
