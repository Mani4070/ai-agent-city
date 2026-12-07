import Image from 'next/image';
import Link from 'next/link';
import creatorCity from '@/docs/assets/creator-city.svg';
import headquartersStyles from '@/docs/assets/headquarters-styles.svg';
import agentCreationFlow from '@/docs/assets/agent-creation-flow.svg';

const illustrations = [
  { image: creatorCity, alt: 'Creator City overview: headquarters, an agent office, and a growing team.' },
  { image: headquartersStyles, alt: 'Empire, Crown, and Twin headquarters building styles.' },
  { image: agentCreationFlow, alt: 'Agent creation flow from the dialog draft through host state to the city canvas.' },
];

export default function Home() {
  return (
    <main className="min-h-dvh bg-[#f7f8fa] px-4 py-6 sm:px-8 sm:py-10">
      <div className="mx-auto flex max-w-[1200px] flex-col gap-6 sm:gap-10">
        <header className="flex items-center justify-between">
          <span className="text-lg font-semibold text-[#303448]">Creator City</span>
          <nav className="flex items-center gap-3">
            <Link
              href="/sign-in"
              className="rounded-lg border border-[#e4dfea] bg-white px-4 py-2 text-sm font-medium text-[#41465b] transition hover:bg-[#f7f5fa]"
            >
              Sign in
            </Link>
            <Link
              href="/sign-up"
              className="rounded-lg bg-[#8260ac] px-4 py-2 text-sm font-medium text-white transition hover:bg-[#73529c]"
            >
              Sign up
            </Link>
          </nav>
        </header>
        {illustrations.map(({ image, alt }, index) => (
          <Image key={alt} src={image} alt={alt} unoptimized
            preload={index === 0} className="h-auto w-full rounded-2xl" />
        ))}
      </div>
    </main>
  );
}
