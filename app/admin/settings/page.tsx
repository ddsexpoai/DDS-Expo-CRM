import { LiveUpdateButtons, TestEmailButton } from '@/components/crm/settings-forms';
import { Card, PageTitle } from '@/components/ui';
import { emailSettings } from '@/lib/email';
import { isMock } from '@/lib/monday';
import { listWebhooks } from '@/lib/ops';

export const dynamic = 'force-dynamic';

function Row({ ok, label, detail }: { ok: boolean; label: string; detail: string }) {
  return (
    <li className="flex items-start gap-2.5 py-2">
      <span className={`mt-0.5 inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-xs font-bold ${ok ? 'bg-emerald-100 text-emerald-700' : 'bg-amber-100 text-amber-800'}`}>{ok ? '✓' : '!'}</span>
      <span><span className="font-medium text-[#0f2557]">{label}</span><span className="block text-xs text-[#5d77a3]">{detail}</span></span>
    </li>
  );
}

export default async function SettingsPage() {
  const e = emailSettings();
  let hooks = 0;
  let hookError = '';
  try {
    hooks = (await listWebhooks()).length;
  } catch (err) {
    hookError = err instanceof Error ? err.message : 'Could not ask Monday.';
  }
  const mask = (m: string) => m.replace(/^(.).*(@.*)$/, '$1•••$2');
  const ready = !!e.to.length && !!e.key;
  return (
    <div className="max-w-4xl space-y-6">
      <PageTitle title="Settings" sub="Daily reminder email, live updates from Monday, and what the app is connected to" />
      <Card title="Daily reminder email">
        <ul className="mb-4 divide-y divide-[#edf3fc] text-sm">
          <Row ok={!!e.to.length} label="ADMIN_EMAIL" detail={e.to.length ? `Sends to ${e.to.map(mask).join(', ')}` : 'Add ADMIN_EMAIL in Vercel → Settings → Environment Variables (several addresses: separate with commas).'} />
          <Row ok={!!e.key} label="RESEND_API_KEY" detail={e.key ? 'Email service key is set.' : 'Create a free account at resend.com with the same admin email, make an API key, and add it as RESEND_API_KEY.'} />
          <Row ok={!!process.env.CRON_SECRET} label="CRON_SECRET" detail={process.env.CRON_SECRET ? 'The morning schedule is protected.' : 'Add any long random text as CRON_SECRET so only Vercel’s schedule can trigger the email.'} />
        </ul>
        <p className="mb-3 text-sm text-[#4b648f]">The email goes out every morning at about 8:30 am IST with everything overdue, due today, tomorrow and later this week, and how much work is waiting for approval. After changing settings in Vercel, redeploy once.</p>
        <TestEmailButton ready={ready} />
      </Card>
      <Card title="Live updates from Monday">
        <p className="mb-3 text-sm text-[#4b648f]">
          {isMock()
            ? 'The app is in sample-data mode, so it is not connected to Monday.'
            : hookError
              ? `Could not check: ${hookError}`
              : hooks
                ? `Connected: Monday tells the app about changes through ${hooks} live updates, so edits made in Monday show here within seconds.`
                : 'Not connected yet. Without it, changes made directly in Monday show in the app within 10 minutes (or press Refresh from Monday).'}
        </p>
        <p className="mb-3 text-xs text-[#5d77a3]">Connect this from the deployed app (for example dds-expo-crm.vercel.app), not from your computer. It costs about 50 Monday API calls once; the updates themselves don't count toward the daily limit.</p>
        {!isMock() && <LiveUpdateButtons connected={hooks > 0} />}
      </Card>
      <Card title="Connected to">
        <ul className="divide-y divide-[#edf3fc] text-sm">
          <Row ok={!isMock()} label="Monday" detail={isMock() ? 'Sample data (MONDAY_API_TOKEN is not set or MOCK_DATA=1).' : 'Reading and writing the DDS CRM 2.0 boards.'} />
          <Row ok={!!process.env.ADMIN_PASSWORD} label="Admin password" detail={process.env.ADMIN_PASSWORD ? 'Set.' : 'ADMIN_PASSWORD is not set.'} />
          <Row ok={(process.env.AUTH_SECRET || '').length >= 32} label="AUTH_SECRET" detail="Signs sign-ins and scrambles PINs. Never change it, or every PIN must be set again." />
        </ul>
      </Card>
    </div>
  );
}
