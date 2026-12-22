// /robots.txt : règles et raisons dans lib/robots.ts.
import type { MetadataRoute } from 'next';
import { REGLES_ROBOTS } from '../lib/robots.ts';

export default function robots(): MetadataRoute.Robots {
  return { rules: REGLES_ROBOTS };
}
