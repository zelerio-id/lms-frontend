import type { Messages } from '../types';
import type { organisations as idOrganisations } from '../id/organisations';

export const organisations: Messages<typeof idOrganisations> = {
  subcontractorCount_one: '{{count}} subcontractor',
  subcontractorCount_other: '{{count}} subcontractors',
  types: { IUP_HOLDER: 'IUP holder', CONTRACTOR: 'Contractor', SUBCONTRACTOR: 'Subcontractor' },
  descriptionAll: 'The IUP holder {{tenant}}, its contractors, and the subcontractors below them.',
  descriptionOwn: 'Your organisation and the subcontractors below it.',
  addContractor: 'Add contractor',
  addSubcontractor: 'Add subcontractor',
  type: 'Type',
  rename: 'Rename',
  reactivated: '{{name}} reactivated.',
  deactivate: {
    title: 'Deactivate {{name}}?',
    body: 'An inactive organisation stays on record with its history, but cannot get new subcontractors. It can be reactivated at any time.',
    done: '{{name}} deactivated.',
  },
  dialog: {
    addTitle: 'Add {{type}}',
    under: 'Under {{parent}}.',
    unique: 'The name must be unique in this tenant.',
    placeholder: 'Example Contractor Ltd',
    added: '{{name}} added.',
    renamed: 'Renamed to {{name}}.',
  },
};
