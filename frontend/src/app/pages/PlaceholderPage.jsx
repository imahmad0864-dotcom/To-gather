import { Link } from 'react-router-dom';
import { Card } from '../../components/ui/Card.jsx';
import { DisclaimerBanner } from '../../components/ui/DisclaimerBanner.jsx';

/**
 * PlaceholderPage — every FE-001 route resolves to this until its feature ticket
 * implements the real page. It states the page name and the owning ticket, and shows
 * no numbers of any kind (no invented metrics, prices or user data).
 */
export function PlaceholderPage({ title, ticket }) {
  return (
    <div className="mx-auto w-full max-w-6xl">
      <Card glow className="p-6 sm:p-8">
        <p className="text-[10px] font-semibold uppercase tracking-widest text-muted">Scaffold</p>
        <h2 className="mt-2 text-xl font-semibold text-ink">{title}</h2>
        <p className="mt-2 text-sm text-muted">Scaffold — implemented in {ticket}</p>
        <p className="mt-4 max-w-2xl text-xs leading-relaxed text-muted">
          This route is wired into the shell, router and design system so the feature ticket can
          drop in real data-loading views. No trading values are shown until the API for this page
          exists.
        </p>
      </Card>
    </div>
  );
}

/**
 * NotFoundPage — `*` route. Rendered outside the app shell, so it carries the disclaimer
 * itself to keep it on every route.
 */
export function NotFoundPage() {
  return (
    <div className="flex min-h-screen flex-col bg-app text-ink">
      <div className="flex flex-1 items-center justify-center px-4 py-10">
        <Card className="w-full max-w-md p-6 text-center">
          <p className="text-[10px] font-semibold uppercase tracking-widest text-muted">
            Error 404
          </p>
          <h1 className="mt-2 text-xl font-semibold text-ink">Page not found</h1>
          <p className="mt-2 text-sm text-muted">This page does not exist, or it may have moved.</p>
          <Link
            to="/dashboard"
            className="mt-5 inline-flex h-10 items-center justify-center rounded-md bg-bullish px-4 text-sm font-semibold text-app hover:brightness-110 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-bullish"
          >
            Go to dashboard
          </Link>
        </Card>
      </div>
      <DisclaimerBanner />
    </div>
  );
}

export default PlaceholderPage;
