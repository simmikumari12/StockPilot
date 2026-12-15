import { Logo } from '@/components/shared/logo'

export default function OnboardingLayout({ children }: { children: React.ReactNode }) {
  return <main className="flex min-h-dvh items-center justify-center bg-background px-4 py-8 sm:py-12"><div className="w-full max-w-[480px]"><div className="mb-7 flex justify-center"><Logo /></div>{children}</div></main>
}
