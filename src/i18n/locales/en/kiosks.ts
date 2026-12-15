import type { Messages } from '../types';
import type { kiosks as idKiosks } from '../id/kiosks';

export const kiosks: Messages<typeof idKiosks> = {
  description: 'A kiosk is a shared device at the gate or in a training room. Workers scan their QR card and type their PIN, do one thing (status, quiz, SOP), and the screen returns to the start. The device key is shown only once: type it on the device when it is first set up.',
  deviceName: 'Device name',
  placeholder: 'Main gate kiosk',
  register: 'Register device',
  keyIntro: 'Key for {{name}} ({{site}}). Copy it now, it will not be shown again.',
  openHint: 'Open <code>{{url}}</code> on the device, then paste this key once.',
  keyCopied: 'Key copied.',
  copyKey: 'Copy key',
  columns: { device: 'Device', lastUsed: 'Last used' },
  none: 'No kiosk devices yet.',
  never: 'Never',
  newKey: 'New key',
};
