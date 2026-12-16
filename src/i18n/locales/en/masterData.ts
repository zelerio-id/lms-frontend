import type { Messages } from '../types';
import type { masterData as idMasterData } from '../id/masterData';

export const masterData: Messages<typeof idMasterData> = {
  sites: {
    description: 'Mine locations with their time zones, and the areas inside each site.',
    add: 'Add site',
    addArea: 'Add area',
    editSite: 'Edit site',
    editArea: 'Edit area',
    timeZone: 'Time zone',
    none: 'No sites yet.',
    area: 'Area',
    areaCount_one: '{{count}} area',
    areaCount_other: '{{count}} areas',
    areaIn: '{{area}} in {{site}}',
    footnote: 'Sites and areas are never deleted, only deactivated. A site can be deactivated once all its areas are inactive.',
    siteHint: 'The time zone is used to work out credential validity dates at this site.',
    areaHint: 'In {{site}}. The name must be unique in this site.',
    sitePlaceholder: 'North Site',
    areaPlaceholder: 'Pit 1',
    saved: '{{name}} saved.',
  },
  positions: {
    search: 'Search positions',
    families: { operators: 'Operators and drivers', technical: 'Mechanical and technical', supervision: 'Supervision and safety', other: 'Other' },
    description: 'Job roles that decide which credentials are required, for example haul truck operator.',
    add: 'Add position',
    edit: 'Edit position',
    none: 'No positions yet.',
    placeholder: 'Haul Truck Operator',
    footnote: 'Positions are never deleted, only deactivated, so old records keep their reference.',
  },
  unitClasses: {
    description: 'Categories of mining equipment that can have their own requirements, for example HD 785 or a 40–100 tonne excavator.',
    add: 'Add unit class',
    edit: 'Edit unit class',
    none: 'No unit classes yet.',
    placeholder: 'HD 785',
    footnote: 'Unit classes are never deleted, only deactivated, so old records keep their reference.',
  },
  toggled: { off: '{{name}} deactivated.', on: '{{name}} reactivated.' },
  dialog: { unique: 'The name must be unique in this tenant.', timeZonePlaceholder: 'Choose a time zone', added: '{{name}} added.', renamed: 'Renamed to {{name}}.' },
};
