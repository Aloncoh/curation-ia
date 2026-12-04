// « Reels » est remplacé par la rubrique « Vidéos » (demande de l'utilisateur du 2026-12-04) : l'ancienne adresse y mène.
import { redirect } from 'next/navigation';

export default function Page(): never {
  redirect('/videos');
}
