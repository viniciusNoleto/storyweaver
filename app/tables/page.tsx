'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Icon } from '@iconify/react';
import * as yup from 'yup';
import { getTablesService, GET_TABLES_KEY } from '@/resources/table/services/getTables';
import { createTableService } from '@/resources/table/services/createTable';
import { deleteTableService } from '@/resources/table/services/deleteTable';
import { IconButton } from '@/components/vilgard/IconButton';
import { FormModal } from '@/components/form/Modal';
import { ErrorBanner } from '@/components/vilgard/ErrorBanner';
import { Form } from '@/components/form/Form';
import { FormTextInput } from '@/components/form/TextInput';
import { FormButton } from '@/components/form/Button';
import { useValidatedFormState } from '@/utils/state';

export default function TablesPage() {
  const [showNewForm, setShowNewForm] = useState(false);
  const [confirmDeleteCode, setConfirmDeleteCode] = useState<string | null>(null);
  const queryClient = useQueryClient();

  const { data } = useQuery({ queryKey: GET_TABLES_KEY, queryFn: getTablesService });

  const createTableSchema = useMemo(() => yup.object({
    name: yup.string().default('').optional(),
  }), []);

  const {
    field: newTableField,
    state: newTableState,
    setState: setNewTableState,
  } = useValidatedFormState(createTableSchema);

  const createMutation = useMutation({
    mutationFn: () => createTableService({ body: { name: newTableState.name.trim() || undefined } }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: GET_TABLES_KEY });
      setNewTableState(createTableSchema.getDefault());
      setShowNewForm(false);
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (code: string) => deleteTableService({ code }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: GET_TABLES_KEY });
      setConfirmDeleteCode(null);
    },
  });

  const tables = data?.data ?? [];
  const tableToDelete = tables.find((table) => table.code === confirmDeleteCode) ?? null;

  return (
    <div className="relative min-h-screen before:content-[''] before:fixed before:inset-0 before:-z-10 before:[background:linear-gradient(rgba(10,7,4,.78),rgba(10,7,4,.85)),url('/assets/table-bg.png')] before:bg-cover before:bg-center before:blur-[6px] before:scale-105">
      <header className="flex items-center justify-between gap-4 px-7 py-4 border-b border-vg-border bg-linear-to-b from-black/30 to-transparent sticky top-0 z-5 backdrop-blur-[6px]">
        <Link
          href="/"
          className="cursor-pointer border-none bg-transparent p-0.5 text-base text-vg-text-faint transition-colors duration-150 ease-in-out hover:text-vg-gold-light"
        >
          <Icon icon="mingcute:arrow-left-line" />
        </Link>

        <span className="flex items-center gap-2.5 font-display text-lg text-vg-gold-light">
          <Image
            src="/logo.png"
            alt=""
            width={24}
            height={24}
            className="w-6 h-6 rounded-md"
          />

          Suas Mesas
        </span>

        <FormButton
          variant="primary"
          leftIcon="lucide:plus"
          onClick={() => setShowNewForm((v) => !v)}
        >
          Nova mesa
        </FormButton>
      </header>

      <main className="max-w-350 min-h-[calc(100vh-68px)] mx-auto px-7 pt-6 pb-15 relative grid grid-cols-[repeat(auto-fill,minmax(280px,1fr))] content-start gap-4.5">
        {createMutation.isError ? (
          <ErrorBanner
            message={(createMutation.error as any)?.data?.message?.['pt-br'] ?? 'Não foi possível criar a mesa. Tente novamente.'}
            onDismiss={() => createMutation.reset()}
          />
        ) : null}

        {deleteMutation.isError ? (
          <ErrorBanner
            message={(deleteMutation.error as any)?.data?.message?.['pt-br'] ?? 'Não foi possível excluir a mesa. Tente novamente.'}
            onDismiss={() => deleteMutation.reset()}
          />
        ) : null}

        {showNewForm ? (
          <Form
            onSubmit={() => createMutation.mutate()}
            className="animate-fade-up bg-[linear-gradient(160deg,#2a1d13,#1f1610)] border border-dashed border-vg-gold-dim rounded-md p-4.5 flex flex-col gap-2.5"
          >
            <div className="flex justify-between items-center">
              <p className="font-display text-[13px] tracking-[.06em] uppercase text-vg-gold-light m-0">
                Nova mesa
              </p>

              <IconButton
                icon={<Icon icon="mingcute:close-line" />}
                onClick={() => setShowNewForm(false)}
              />
            </div>

            <FormTextInput
              placeholder="Nome da mesa"
              {...newTableField('name')}
              autoFocus
            />

            <FormButton
              type="submit"
              variant="primary"
              leftIcon="mingcute:check-line"
              loading={createMutation.isPending}
            >
              Criar mesa
            </FormButton>
          </Form>
        ) : null}

        {tables.map((table) => (
          <div
            key={table.code}
            className="animate-fade-up bg-[linear-gradient(160deg,#2a1d13,#1f1610)] border border-vg-border rounded-md shadow-[0_20px_50px_rgba(0,0,0,.55),inset_0_0_0_1px_rgba(201,162,39,.08)] p-4 flex flex-col gap-3 hover:border-vg-gold-dim"
          >
            <div className="flex justify-between items-start">
              <h3 className="text-lg text-vg-gold-light flex-1 min-w-0">
                {table.name ?? 'Mesa sem nome'}
              </h3>

              <IconButton
                icon={<Icon icon="bx:trash-alt" />}
                onClick={() => setConfirmDeleteCode(table.code)}
                title="Excluir mesa"
              />
            </div>

            <span className="text-[13px] font-medium text-vg-text-dim flex items-center gap-1.5">
              <Icon icon="mingcute:group-line" />

              {table.code}
            </span>

            <div className="flex gap-2 mt-auto">
              <FormButton
                link
                href={`/tables/${table.code}/master`}
                variant="primary"
                leftIcon="bx:crown"
                className="flex-1"
              >
                Mestrar
              </FormButton>

              <FormButton
                link
                href={`/tables/${table.code}/display`}
                target="_blank"
                rel="noreferrer"
                variant="ghost"
                leftIcon="mingcute:monitor-line"
                className="flex-1"
              >
                Exibir
              </FormButton>
            </div>
          </div>
        ))}
      </main>

      <FormModal
        open={!!confirmDeleteCode}
        onClose={() => setConfirmDeleteCode(null)}
      >
        <p className="flex items-center gap-1.5 font-display text-xs text-vg-gold-light m-0 leading-[1.3]">
          <Icon icon="bx:trash-alt" />

          {`Excluir ${tableToDelete?.name ?? 'esta mesa'}?`}
        </p>

        <p>
          Tem certeza? Esta ação não pode ser desfeita.
        </p>

        <div className="flex gap-2 justify-end">
          <FormButton
            variant="ghost"
            onClick={() => setConfirmDeleteCode(null)}
            disabled={deleteMutation.isPending}
          >
            Cancelar
          </FormButton>

          <FormButton
            variant="danger"
            onClick={() => confirmDeleteCode && deleteMutation.mutate(confirmDeleteCode)}
            disabled={deleteMutation.isPending}
          >
            Excluir
          </FormButton>
        </div>
      </FormModal>
    </div>
  );
}
