'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useSession } from 'next-auth/react';
import { Button } from '@/components/ui/button';
import { AuthGateModal } from '@/components/shop/auth-gate';

/**
 * "Proceed to checkout" that gates on sign-in. Signed-in shoppers go straight
 * to /checkout; guests get the login/register popup first and are forwarded to
 * checkout once authenticated.
 */
export function CheckoutButton() {
  const { status } = useSession();
  const router = useRouter();
  const [gateOpen, setGateOpen] = useState(false);

  function proceed() {
    if (status === 'authenticated') router.push('/checkout');
    else setGateOpen(true);
  }

  return (
    <>
      <Button size="lg" variant="primary" className="mt-6 w-full" onClick={proceed}>
        Proceed to checkout
      </Button>
      <AuthGateModal open={gateOpen} onClose={() => setGateOpen(false)} callbackUrl="/checkout" />
    </>
  );
}
