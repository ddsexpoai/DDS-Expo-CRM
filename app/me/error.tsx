'use client';

export default function AdminError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  const limit = /daily api limit/i.test(error.message);
  return (
    <div className="card animate-enter mx-auto mt-10 max-w-lg p-7 text-center">
      <h2 className="font-display text-base font-semibold text-[#0b1f44]">{limit ? "Monday's daily limit is used up" : 'Could not load this page'}</h2>
      <p className="mt-2 text-sm text-[#54709e]">
        {limit ? 'Monday allows 1,000 API calls a day on your plan. Pages load again after 5:30 am IST.' : error.message || 'Monday did not answer. Try again in a minute.'}
      </p>
      <button className="btn-primary mt-5" onClick={reset}>Try again</button>
    </div>
  );
}
