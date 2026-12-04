// The weekend pages are prerendered for the most recent weekends at build time (weekendParams).
import { weekendParams } from '@/lib/weekend-page';

export const generateStaticParams = weekendParams;

export default function WeekendLayout({ children }: LayoutProps<'/weekend/[monday]'>) {
  return children;
}
