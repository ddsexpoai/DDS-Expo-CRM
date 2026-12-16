'use client';

export default function AdminError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  const limit = /daily api limit/i.test(error.message);
  return (
    <div className="card mx-auto mt-10 max-w-lg p-6 text-center">
      <h2 className="text-base font-semibold">{limit ? "Monday's daily limit is used up" : 'Could not load this page'}</h2>
      <p className="mt-2 text-sm text-slate-600">
        {limit ? 'Monday allows 1,000 API calls a day on your plan. Pages load again after 5:30 am IST.' : error.message || 'Monday did not answer. Try again in a minute.'}
      </p>
      <button className="btn-primary mt-4" onClick={reset}>Try again</button>
    </div>
  );
}
