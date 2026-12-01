import { Outlet } from 'react-router-dom';
import { Card } from '../../components/ui/Card.jsx';
import { DisclaimerBanner } from '../../components/ui/DisclaimerBanner.jsx';

/**
 * AuthLayout — unauthenticated frame (login, register, verify, password reset).
 * Centered card on the app background; the paper-trading disclaimer is always present.
 */
export function AuthLayout() {
  return (
    <div className="flex min-h-screen flex-col bg-app text-ink">
      <div className="flex flex-1 items-center justify-center px-4 py-10">
        <div className="w-full max-w-md">
          <div className="mb-6 text-center">
            <p className="text-lg font-semibold tracking-tight text-ink">To Gather</p>
            <p className="mt-1 text-[10px] uppercase tracking-widest text-muted">
              Paper trading simulator · stocks and ETFs
            </p>
          </div>
          <Card className="p-5 sm:p-6">
            <Outlet />
          </Card>
        </div>
      </div>
      <DisclaimerBanner />
    </div>
  );
}

export default AuthLayout;
