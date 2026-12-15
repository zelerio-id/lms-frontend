import type { Messages } from '../types';
import type { id } from '../id';
import { actions } from './actions';
import { auth } from './auth';
import { cards } from './cards';
import { common } from './common';
import { compliance } from './compliance';
import { credentials } from './credentials';
import { dashboard } from './dashboard';
import { dispensations } from './dispensations';
import { errors } from './errors';
import { nav } from './nav';
import { persons } from './persons';
import { requirements } from './requirements';
import { status } from './status';
import { ui } from './ui';

export const en: Messages<typeof id> = { actions, auth, cards, common, compliance, credentials, dashboard, dispensations, errors, nav, persons, requirements, status, ui };
