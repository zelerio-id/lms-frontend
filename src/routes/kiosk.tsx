import { createFileRoute } from '@tanstack/react-router';
import { KioskScreen } from '@/features/kiosk';

/** A shared device's screen (ADR 0009). Public and outside the signed-in layout; the device key is what opens it. */
export const Route = createFileRoute('/kiosk')({
  component: KioskScreen,
});
