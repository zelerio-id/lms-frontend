import { Link } from '@tanstack/react-router';
import { useActions, type ActionCredential } from '@/api/actions';
import { ErrorBox } from '@/components/error-box';
import { Header } from '@/components/layout/header';
import { Main } from '@/components/layout/main';
import { Deadline, Figure, SectionTitle } from '@/components/data-parts';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { formatDay } from '@/lib/credentials';

const AWAITING_LABELS = { VERIFICATION: 'Menunggu verifikasi', ENDORSEMENT: 'Menunggu pengesahan' } as const;

function PersonLink({ tenantId, person }: { tenantId: string; person: ActionCredential['person'] }) {
  return (
    <Link to="/tenants/$tenantId/persons/$personId" params={{ tenantId, personId: person.id }} className="font-medium hover:underline">
      {person.name}
      <span className="text-muted-foreground ml-2 font-mono text-sm font-normal">{person.workerId}</span>
    </Link>
  );
}

function Section({ title, hint, total, shown, children }: { title: string; hint?: string; total: number; shown: number; children: React.ReactNode }) {
  return (
    <section className="mb-10">
      <SectionTitle title={title} count={total} />
      {hint && <p className="text-muted-foreground mb-1 text-base">{hint}</p>}
      <div>{children}</div>
      {total > shown && <p className="text-muted-foreground mt-1 text-sm">Menampilkan {shown} dari {total}.</p>}
    </section>
  );
}

function CredentialTable({ tenantId, items, showAwaiting }: { tenantId: string; items: ActionCredential[]; showAwaiting?: boolean }) {
  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>Pekerja</TableHead>
          <TableHead>Organisasi</TableHead>
          <TableHead>Kredensial</TableHead>
          <TableHead className="text-right">{showAwaiting ? 'Menunggu' : 'Masa berlaku'}</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {items.length === 0 && (
          <TableRow>
            <TableCell colSpan={4} className="text-muted-foreground h-16 text-center">
              Tidak ada.
            </TableCell>
          </TableRow>
        )}
        {items.map((item) => (
          <TableRow key={item.credentialId}>
            <TableCell>
              <PersonLink tenantId={tenantId} person={item.person} />
            </TableCell>
            <TableCell className="whitespace-normal">{item.organisation.name}</TableCell>
            <TableCell className="whitespace-normal">
              {item.credentialType.name}
              {item.course && (
                <Link to="/tenants/$tenantId/courses/$courseId" params={{ tenantId, courseId: item.course.id }} className="text-muted-foreground block text-sm underline">
                  Kursus: {item.course.title}
                </Link>
              )}
            </TableCell>
            <TableCell className="text-right whitespace-nowrap">
              {showAwaiting && item.awaiting ? (
                <Badge variant="outline">{AWAITING_LABELS[item.awaiting]}</Badge>
              ) : item.expiryDate ? (
                <Deadline date={item.expiryDate} />
              ) : (
                '–'
              )}
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}

/** "Perlu tindakan": the same lists the daily digest email carries, for the user's own scope. */
export function ActionsPage({ tenantId }: { tenantId: string }) {
  const actions = useActions(tenantId);
  const data = actions.data;
  const waiting = data ? [data.pending.total > 0 && `${data.pending.total} kredensial`, data.dispensations.total > 0 && `${data.dispensations.total} dispensasi`, data.sops.total > 0 && `${data.sops.total} SOP lewat batas`].filter(Boolean) : [];
  const empty = data && data.expiring.total + data.expired.total + data.pending.total + data.dispensations.total + data.sops.total === 0;

  return (
    <>
      <Header fixed>
        <h1 className="text-lg font-semibold">Perlu tindakan</h1>
      </Header>
      <Main>
        <div className="mb-6">
          <h2 className="text-2xl font-semibold tracking-tight">Perlu tindakan</h2>
          <p className="text-muted-foreground">
            Kredensial yang segera atau sudah kedaluwarsa dan yang menunggu proses. Daftar yang sama dikirim lewat email tiap pagi, hanya bila ada isinya.
          </p>
        </div>
        <ErrorBox error={actions.error} />
        {actions.isPending && <Skeleton className="h-32 w-full" />}
        {empty && <p className="text-muted-foreground border-2 p-6 text-center">Tidak ada yang perlu ditindaklanjuti hari ini.</p>}
        {data && !empty && (
          <>
            <div className="mb-8">
              <p className="text-3xl leading-tight font-semibold">
                {data.expired.total > 0 ? (
                  <>
                    <span className="text-destructive">{data.expired.total}</span> kredensial sudah kedaluwarsa
                    {data.expiring.total > 0 ? `, ${data.expiring.total} segera kedaluwarsa.` : '.'}
                  </>
                ) : data.expiring.total > 0 ? (
                  `${data.expiring.total} kredensial segera kedaluwarsa.`
                ) : (
                  'Tidak ada kredensial kedaluwarsa.'
                )}
              </p>
              {waiting.length > 0 && <p className="text-muted-foreground mt-1 text-lg">Menunggu proses: {waiting.join(', ')}.</p>}
            </div>
            {data.byOrganisation && data.byOrganisation.length > 0 && (
              <Section title="Ringkasan per kontraktor" total={data.byOrganisation.length} shown={data.byOrganisation.length}>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Organisasi</TableHead>
                      <TableHead className="text-right">Sudah kedaluwarsa</TableHead>
                      <TableHead className="text-right">Segera kedaluwarsa</TableHead>
                      <TableHead className="text-right">Menunggu</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {data.byOrganisation.map((row) => (
                      <TableRow key={row.organisation.id}>
                        <TableCell>{row.organisation.name}</TableCell>
                        <TableCell className="text-right tabular-nums">
                          <Figure value={row.expired} alert />
                        </TableCell>
                        <TableCell className="text-right tabular-nums">
                          <Figure value={row.expiring} />
                        </TableCell>
                        <TableCell className="text-right tabular-nums">
                          <Figure value={row.pending} />
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </Section>
            )}
            <Section title="Sudah kedaluwarsa" total={data.expired.total} shown={data.expired.items.length}>
              <CredentialTable tenantId={tenantId} items={data.expired.items} />
            </Section>
            <Section
              title="Segera kedaluwarsa"
              hint="Masuk ambang pengingat dari aturan masa berlaku tiap kredensial."
              total={data.expiring.total}
              shown={data.expiring.items.length}
            >
              <CredentialTable tenantId={tenantId} items={data.expiring.items} />
            </Section>
            <Section title="Menunggu verifikasi atau pengesahan" total={data.pending.total} shown={data.pending.items.length}>
              <CredentialTable tenantId={tenantId} items={data.pending.items} showAwaiting />
            </Section>
            <Section title="SOP belum diakui (lewat batas)" total={data.sops.total} shown={data.sops.items.length}>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Pekerja</TableHead>
                    <TableHead>SOP</TableHead>
                    <TableHead>Batas</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {data.sops.items.length === 0 && (
                    <TableRow>
                      <TableCell colSpan={3} className="text-muted-foreground h-16 text-center">
                        Tidak ada.
                      </TableCell>
                    </TableRow>
                  )}
                  {data.sops.items.map((item) => (
                    <TableRow key={`${item.sopId}-${item.person.id}`}>
                      <TableCell>
                        <PersonLink tenantId={tenantId} person={item.person} />
                      </TableCell>
                      <TableCell className="whitespace-normal">
                        {item.title} v{item.version}
                      </TableCell>
                      <TableCell className="whitespace-nowrap">
                        <Deadline date={item.dueDate} />
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </Section>
            <Section title="Dispensasi menunggu keputusan" total={data.dispensations.total} shown={data.dispensations.items.length}>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Pekerja</TableHead>
                    <TableHead>Kredensial</TableHead>
                    <TableHead>Site</TableHead>
                    <TableHead>Periode</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {data.dispensations.items.length === 0 && (
                    <TableRow>
                      <TableCell colSpan={4} className="text-muted-foreground h-16 text-center">
                        Tidak ada.
                      </TableCell>
                    </TableRow>
                  )}
                  {data.dispensations.items.map((item) => (
                    <TableRow key={item.id}>
                      <TableCell>
                        <PersonLink tenantId={tenantId} person={item.person} />
                      </TableCell>
                      <TableCell className="whitespace-normal">{item.credentialType.name}</TableCell>
                      <TableCell>{item.site.name}</TableCell>
                      <TableCell className="whitespace-nowrap">
                        {formatDay(item.startDate)} – {formatDay(item.endDate)}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
              <p className="text-muted-foreground p-2 text-sm">
                Keputusan diambil di halaman{' '}
                <Link to="/tenants/$tenantId/dispensations" params={{ tenantId }} className="underline">
                  Dispensasi
                </Link>
                .
              </p>
            </Section>
          </>
        )}
      </Main>
    </>
  );
}
