import type { Messages } from '../types';
import type { id } from '../id';
import { auth } from './auth';
import { common } from './common';
import { compliance } from './compliance';
import { dashboard } from './dashboard';
import { errors } from './errors';
import { nav } from './nav';
import { status } from './status';
import { ui } from './ui';

export const en: Messages<typeof id> = { auth, common, compliance, dashboard, errors, nav, status, ui };
