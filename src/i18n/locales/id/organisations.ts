/** The Organisation tree: IUP holder, Contractors and Subcontractors. */
export const organisations = {
  subcontractorCount_other: '{{count}} subkontraktor',
  types: { IUP_HOLDER: 'Pemegang IUP', CONTRACTOR: 'Kontraktor', SUBCONTRACTOR: 'Subkontraktor' },
  descriptionAll: 'Pemegang IUP {{tenant}}, kontraktornya, dan subkontraktor di bawahnya.',
  descriptionOwn: 'Organisasimu dan subkontraktor di bawahnya.',
  addContractor: 'Tambah kontraktor',
  addSubcontractor: 'Tambah subkontraktor',
  type: 'Jenis',
  rename: 'Ubah nama',
  reactivated: '{{name}} diaktifkan lagi.',
  deactivate: {
    title: 'Nonaktifkan {{name}}?',
    body: 'Organisasi nonaktif tetap tercatat beserta riwayatnya, tapi tidak bisa diberi subkontraktor baru. Bisa diaktifkan lagi kapan saja.',
    done: '{{name}} dinonaktifkan.',
  },
  dialog: {
    addTitle: 'Tambah {{type}}',
    under: 'Di bawah {{parent}}.',
    unique: 'Nama harus unik di tenant ini.',
    placeholder: 'PT Contoh Kontraktor',
    added: '{{name}} ditambahkan.',
    renamed: 'Nama diubah menjadi {{name}}.',
  },
};
