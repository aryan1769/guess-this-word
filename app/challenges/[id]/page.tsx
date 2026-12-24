
import { Suspense } from "react";
import ChallengeGame from "./ChallengeGame";

type PageProps = {
  params: Promise<{
    id: string;
  }>;
};

async function ChallengePageContent({ params }: PageProps) {
  const { id } = await params;

  return <ChallengeGame challengeId={id} />;
}

export default function ChallengePlayPage({ params }: PageProps) {
  return (
    <Suspense
      fallback={
        <main className="min-h-screen bg-[#090b0a] text-white flex items-center justify-center">
          <div className="text-center">
            <div className="mx-auto mb-4 h-10 w-10 animate-spin rounded-full border-4 border-[#252a27] border-t-[#b8f34a]" />
            <p className="text-sm text-gray-400">
              Loading your challenge...
            </p>
          </div>
        </main>
      }
    >
      <ChallengePageContent params={params} />
    </Suspense>
  );
}
