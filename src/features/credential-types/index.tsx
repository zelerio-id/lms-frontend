import { Link } from '@tanstack/react-router';
import { ArrowLeft, ListPlus, Plus } from 'lucide-react';
import { useState } from 'react';
import { useCredentialTypes } from '@/api/credential-types';
import { ErrorBox } from '@/components/error-box';
import { Header } from '@/components/layout/header';
import { Main } from '@/components/layout/main';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { categoryLabel, durationText } from '@/lib/credential-types';
import { FlagBadges } from './components/flag-badges';
import { TemplatesDialog } from './components/templates-dialog';
import { TypeDialog } from './components/type-dialog';

/** A Tenant's Credential types with the Validity policy in force today. */
export function CredentialTypes({ tenantId }: { tenantId: string }) {
  const types = useCredentialTypes(tenantId);
  const [creating, setCreating] = useState(false);
  const [templates, setTemplates] = useState(false);
  const rows = types.data ?? [];

  return (
    <>
      <Header fixed>
        <h1 className="text-base font-medium">Jenis kredensial</h1>
      </Header>
      <Main>
        <Link
          to="/tenants/$tenantId"
          params={{ tenantId }}
          className="text-muted-foreground hover:text-foreground mb-4 inline-flex items-center gap-1 text-sm"
        >
          <ArrowLeft className="size-4" aria-hidden />
          Ringkasan tenant
        </Link>
        <div className="mb-6 flex flex-wrap items-end justify-between gap-2">
          <div>
            <h2 className="text-2xl font-bold tracking-tight">Jenis kredensial</h2>
            <p className="text-muted-foreground">Sertifikat, kartu, dan izin yang dipantau, beserta aturan masa berlakunya.</p>
          </div>
          <div className="flex gap-2">
            <Button size="sm" variant="outline" onClick={() => setTemplates(true)}>
              <ListPlus />
              Tambah dari template
            </Button>
            <Button size="sm" onClick={() => setCreating(true)}>
              <Plus />
              Tambah jenis
            </Button>
          </div>
        </div>
        <ErrorBox error={types.error} />
        <div className="rounded-md border">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Nama</TableHead>
                <TableHead>Kategori</TableHead>
                <TableHead>Aturan</TableHead>
                <TableHead>Ketentuan</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {types.isPending &&
                Array.from({ length: 4 }, (_, index) => (
                  <TableRow key={index}>
                    <TableCell colSpan={4}>
                      <Skeleton className="h-5 w-full" />
                    </TableCell>
                  </TableRow>
                ))}
              {!types.isPending && rows.length === 0 && (
                <TableRow>
                  <TableCell colSpan={4} className="text-muted-foreground h-20 text-center">
                    Belum ada jenis kredensial. Tambahkan dari template atau buat sendiri.
                  </TableCell>
                </TableRow>
              )}
              {rows.map((type) => (
                <TableRow key={type.id} className={type.active ? undefined : 'opacity-60'}>
                  <TableCell className="max-w-48 break-words whitespace-normal">
                    <Link
                      to="/tenants/$tenantId/credential-types/$typeId"
                      params={{ tenantId, typeId: type.id }}
                      className="font-medium hover:underline"
                    >
                      {type.name}
                    </Link>
                    {!type.active && <Badge variant="outline" className="ml-2">Nonaktif</Badge>}
                    {type.issuer && <div className="text-muted-foreground text-sm break-words">{type.issuer}</div>}
                  </TableCell>
                  <TableCell className="max-w-40 break-words whitespace-normal">{categoryLabel(type.category)}</TableCell>
                  <TableCell className="whitespace-normal">
                    {type.currentPolicy ? (
                      <>
                        {durationText(type.currentPolicy.durationMonths)}
                        <span className="text-muted-foreground"> · versi {type.currentPolicy.version}</span>
                      </>
                    ) : (
                      <Badge variant="destructive">Belum ada aturan</Badge>
                    )}
                  </TableCell>
                  <TableCell>
                    <FlagBadges {...type} />
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      </Main>
      <TypeDialog tenantId={tenantId} open={creating} onClose={() => setCreating(false)} />
      <TemplatesDialog tenantId={tenantId} open={templates} onClose={() => setTemplates(false)} />
    </>
  );
}
