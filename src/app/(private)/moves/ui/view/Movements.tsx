"use client";
import { memo, useState } from "react";
import Link from "next/link";
import { Controller, Control, FieldErrors } from "react-hook-form";
import * as z from "zod";

//components
import useComponents from "@/share/components";
import { authClient } from "@/share/lib/auth-client";
import { MovementOption } from "../model/movements.models";
import { MovementSchema, movementSchema } from "@/share/validation";

interface MovementsProps {
  handleSubmit: (
    callback: (data: MovementSchema) => void,
  ) => (e?: React.BaseSyntheticEvent) => Promise<void>;
  onSubmit: (data: MovementSchema) => void;
  control: Control<z.input<typeof movementSchema>, unknown, MovementSchema>;
  title?: string;
  listAccounts: MovementOption[];
  listCategories: MovementOption[];
  listEvents: MovementOption[];
  listInvestments: MovementOption[];
  handleDelete?: () => void;
  typeWatch: string;
  accountEndWatch?: MovementOption;
  accountWatch?: MovementOption;
  investmentWatch?: MovementOption | null;
  isSubmitting?: boolean;
  errors?: FieldErrors<MovementSchema>;
}

/**
 * ⚡ Bolt Optimization: Static helper functions moved outside component.
 * 🎯 Problem: Re-allocated on every render cycle.
 * 📊 Impact: Saves allocation overhead and ensures stable behavior.
 */
const formatValue = (val: string) => {
  if (!val) return "";
  const parts = val.split(".");
  parts[0] = parts[0].replace(/\B(?=(\d{3})+(?!\d))/g, ",");
  return parts.join(".");
};

const cleanValue = (val: string) => {
  return val.replace(/,/g, "");
};

/**
 * ⚡ Bolt Optimization: Memoization of Movements View
 * 🎯 Problem: Complex form with many controlled inputs re-renders on every keystroke
 *    due to parent view model's watch() calls.
 * 📊 Impact: Prevents full reconciliation of the form unless props change.
 */
const Movements = memo(
  ({
    handleSubmit,
    onSubmit,
    control,
    listAccounts,
    listCategories,
    listEvents,
    listInvestments,
    handleDelete,
    typeWatch,
    accountEndWatch,
    accountWatch,
    investmentWatch,
    isSubmitting,
  }: MovementsProps) => {
    const { Button, AutoComplete, Switch, Input, Textarea, Modal, Typography } =
      useComponents();
    const { data: session } = authClient.useSession();
    const defaultBadgeCode =
      session?.badges?.find((b) => b.id === session?.user?.badgeId)?.code ??
      "USD";

    const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);

    const isEdit = !!handleDelete;

    return (
      <main className="flex-1 flex flex-col items-center relative w-full min-w-0">
        <div className="w-full max-w-2xl bg-slate-900/60 backdrop-blur-xl rounded-2xl shadow-[0_8px_30px_rgba(0,0,0,0.35)] border border-slate-800/80 flex flex-col overflow-hidden">
          {/* Header */}
          <div className="px-5 sm:px-6 py-4 border-b border-slate-800/80 flex items-center justify-between bg-slate-950/40">
            <h1 className="font-wf-headline-md text-slate-100 text-lg sm:text-xl md:text-2xl font-bold tracking-tight">
              {isEdit ? "Editar Transacción" : "Nueva Transacción"}
            </h1>

            {!isEdit && (
              <Link
                href="/moves/import"
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold bg-slate-900 border border-slate-800 text-slate-300 hover:text-emerald-400 hover:border-emerald-500/40 transition-all active:scale-95 shadow-xs"
              >
                <span className="material-symbols-outlined text-base">upload_file</span>
                <span className="hidden sm:inline">Importar Excel/CSV</span>
              </Link>
            )}
          </div>

          <form
            onSubmit={handleSubmit(onSubmit)}
            className="flex flex-col flex-1 w-full"
          >
            {/* Content Area */}
            <div className="p-4 sm:p-6 flex flex-col gap-4 sm:gap-6">
              {/* Type Toggle */}
              <div
                role="group"
                aria-label="Tipo de transacción"
                className="bg-slate-950/80 border border-slate-800/80 rounded-xl p-1 flex gap-1"
              >
                <Controller
                  name="type"
                  control={control}
                  render={({ field: { onChange, value } }) => (
                    <>
                      <button
                        type="button"
                        aria-pressed={value === "-1"}
                        disabled={isEdit && value === "0"}
                        onClick={() => onChange("-1")}
                        className={`flex-1 py-2 rounded-lg font-mono text-xs uppercase font-semibold transition-all ${
                          value === "-1"
                            ? "bg-rose-500/15 text-rose-400 border border-rose-500/30 shadow-xs"
                            : "text-slate-400 hover:text-slate-200 hover:bg-slate-900/60"
                        }`}
                      >
                        Egreso
                      </button>
                      <button
                        type="button"
                        aria-pressed={value === "1"}
                        disabled={isEdit && value === "0"}
                        onClick={() => onChange("1")}
                        className={`flex-1 py-2 rounded-lg font-mono text-xs uppercase font-semibold transition-all ${
                          value === "1"
                            ? "bg-emerald-500/15 text-emerald-400 border border-emerald-500/30 shadow-xs"
                            : "text-slate-400 hover:text-slate-200 hover:bg-slate-900/60"
                        }`}
                      >
                        Ingreso
                      </button>
                      <button
                        type="button"
                        aria-pressed={value === "0"}
                        disabled={isEdit && value !== "0"}
                        onClick={() => onChange("0")}
                        className={`flex-1 py-2 rounded-lg font-mono text-xs uppercase font-semibold transition-all ${
                          value === "0"
                            ? "bg-cyan-500/15 text-cyan-400 border border-cyan-500/30 shadow-xs"
                            : "text-slate-400 hover:text-slate-200 hover:bg-slate-900/60"
                        }`}
                      >
                        Transferencia
                      </button>
                    </>
                  )}
                />
              </div>

              {/* Amount Input */}
              <div className="flex flex-col items-center gap-1 py-4">
                <label
                  htmlFor="amount"
                  className="font-mono text-xs text-slate-400 uppercase font-bold tracking-widest cursor-pointer"
                >
                  Monto
                </label>
                <div className="flex items-baseline gap-1">
                  <span
                    aria-hidden="true"
                    className="font-mono text-2xl text-slate-500 font-bold"
                  >
                    $
                  </span>
                  <Controller
                    name="amount"
                    control={control}
                    render={({ field: { onChange, value }, fieldState }) => (
                      <Input
                        id="amount"
                        type="text"
                        inputMode="decimal"
                        placeholder="0.00"
                        className={`w-full max-w-md bg-transparent border-none text-center font-mono text-5xl font-bold text-emerald-400 focus:ring-0 placeholder:text-slate-600 p-0 m-0 leading-none outline-none ${fieldState.error ? "text-rose-400" : ""}`}
                        onChange={(e) => {
                          const val = cleanValue(
                            (e.target as HTMLInputElement).value,
                          );
                          if (/^\d*\.?\d{0,2}$/.test(val)) {
                            onChange(val);
                          }
                        }}
                        value={formatValue(value ?? "")}
                        iserror={!!fieldState.error}
                      />
                    )}
                  />
                </div>
                <div className="mt-1">
                  <span className="text-slate-500 font-mono text-xs tracking-widest">
                    {accountWatch?.badgeCode ?? defaultBadgeCode}
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-wf-gutter">
                {/* Account Selection */}
                <div className="flex flex-col gap-wf-xs">
                  <label
                    htmlFor="account-select"
                    className="font-wf-label-caps text-xs text-wf-on-surface-variant uppercase"
                  >
                    {typeWatch !== "0" ? "Cuenta" : "Cuenta Saliente"}
                  </label>
                  <div className="relative">
                    <Controller
                      name="account"
                      control={control}
                      render={({ field: { onChange, value }, fieldState }) => (
                        <AutoComplete
                          placeholder="Selecciona cuenta"
                          handleOnChange={onChange}
                          instanceId="account-select"
                          options={listAccounts}
                          iserror={!!fieldState.error}
                          value={value}
                        />
                      )}
                    />
                  </div>
                </div>

                {/* Destination Account Selection (Transfer only) */}
                {typeWatch === "0" && (
                  <div className="flex flex-col gap-wf-xs">
                    <label
                      htmlFor="destination-account-select"
                      className="font-wf-label-caps text-xs text-wf-on-surface-variant uppercase"
                    >
                      Cuenta Destino
                    </label>
                    <div className="relative">
                      <Controller
                        name="accountEnd"
                        control={control}
                        render={({
                          field: { onChange, value },
                          fieldState,
                        }) => (
                          <AutoComplete
                            placeholder="Selecciona destino"
                            handleOnChange={onChange}
                            instanceId="destination-account-select"
                            options={listAccounts}
                            iserror={!!fieldState.error}
                            value={value}
                          />
                        )}
                      />
                    </div>
                  </div>
                )}

                {/* Category Selection (Non-transfer only) */}
                {typeWatch !== "0" && (
                  <div className="flex flex-col gap-wf-xs">
                    <label
                      htmlFor="category-select"
                      className="font-wf-label-caps text-xs text-wf-on-surface-variant uppercase"
                    >
                      Categoría
                    </label>
                    <Controller
                      name="category"
                      control={control}
                      render={({ field: { onChange, value }, fieldState }) => (
                        <AutoComplete
                          placeholder="Selecciona categoría"
                          handleOnChange={onChange}
                          instanceId="category-select"
                          options={listCategories}
                          iserror={!!fieldState.error}
                          value={value}
                        />
                      )}
                    />
                  </div>
                )}

                {/* Equivalent Amount (Transfer only, if cross-currency) */}
                {typeWatch === "0" &&
                  accountEndWatch &&
                  accountWatch &&
                  accountEndWatch.badgeId !== accountWatch.badgeId && (
                    <div className="flex flex-col gap-wf-xs">
                      <label
                        htmlFor="amount-received"
                        className="font-wf-label-caps text-xs text-wf-on-surface-variant uppercase flex items-center gap-1"
                      >
                        Monto Recibido{" "}
                        <span className="text-wf-outline font-wf-body-regular text-[11px] normal-case tracking-normal">
                          (Opcional)
                        </span>
                      </label>
                      <div className="relative">
                        <span className="absolute left-wf-md top-1/2 -translate-y-1/2 text-wf-on-surface-variant">
                          ~
                        </span>
                        <Controller
                          name="amountEnd"
                          control={control}
                          render={({
                            field: { onChange, value },
                            fieldState,
                          }) => (
                            <Input
                              id="amount-received"
                              type="text"
                              inputMode="decimal"
                              className="w-full bg-wf-surface-container-lowest pl-wf-xl pr-wf-md py-wf-md rounded-lg border border-wf-outline-variant focus:border-wf-primary focus:ring-1 focus:ring-wf-primary font-wf-body-regular text-wf-on-surface outline-none transition-colors placeholder:text-wf-outline"
                              placeholder="Monto equivalente"
                              onChange={(e) => {
                                const val = cleanValue(
                                  (e.target as HTMLInputElement).value,
                                );
                                if (/^\d*\.?\d{0,2}$/.test(val)) {
                                  onChange(val);
                                }
                              }}
                              value={formatValue(value ?? "")}
                              iserror={!!fieldState.error}
                            />
                          )}
                        />
                      </div>
                    </div>
                  )}

                {/* Date & Time */}
                <div className="flex flex-col gap-wf-xs">
                  <label
                    htmlFor="date-purchase"
                    className="font-wf-label-caps text-xs text-wf-on-surface-variant uppercase"
                  >
                    Fecha
                  </label>
                  <Controller
                    name="datePurchase"
                    control={control}
                    render={({ field: { onChange, value }, fieldState }) => (
                      <Input
                        id="date-purchase"
                        type="datetime-local"
                        className="w-full bg-wf-surface-container-lowest text-wf-on-surface border border-wf-outline-variant rounded-lg py-wf-sm px-wf-md focus:border-wf-primary focus:ring-1 focus:ring-wf-primary outline-none transition-colors"
                        onChange={onChange}
                        value={value ?? ""}
                        iserror={!!fieldState.error}
                      />
                    )}
                  />
                </div>

                {/* Event & Investment (Non-transfer only) */}
                {typeWatch !== "0" && (
                  <>
                    <div className="flex flex-col gap-wf-xs">
                      <label
                        htmlFor="event-select"
                        className="font-wf-label-caps text-xs text-wf-on-surface-variant uppercase"
                      >
                        Evento
                      </label>
                      <Controller
                        name="event"
                        control={control}
                        render={({
                          field: { onChange, value },
                          fieldState,
                        }) => (
                          <AutoComplete
                            placeholder="Opcional"
                            handleOnChange={onChange}
                            instanceId="event-select"
                            options={listEvents}
                            iserror={!!fieldState.error}
                            value={value}
                          />
                        )}
                      />
                    </div>
                    <div className="flex flex-col gap-wf-xs">
                      <label
                        htmlFor="investment-select"
                        className="font-wf-label-caps text-xs text-wf-on-surface-variant uppercase"
                      >
                        Inversión
                      </label>
                      <Controller
                        name="investment"
                        control={control}
                        render={({
                          field: { onChange, value },
                          fieldState,
                        }) => (
                          <AutoComplete
                            placeholder="Opcional"
                            handleOnChange={onChange}
                            instanceId="investment-select"
                            options={listInvestments}
                            iserror={!!fieldState.error}
                            value={value}
                          />
                        )}
                      />
                    </div>
                  </>
                )}

                {/* Investment Switch */}
                {typeWatch !== "0" && !!investmentWatch && (
                  <div className="md:col-span-2">
                    <Controller
                      name="addWithdrawal"
                      control={control}
                      render={({ field: { onChange, value } }) => (
                        <Switch
                          id="addWithdrawal"
                          label="¿Es un retiro o una adición/reinversión?"
                          name="addWithdrawal"
                          handleCheckboxChange={onChange}
                          isChecked={!!value}
                        />
                      )}
                    />
                  </div>
                )}

                {/* Description */}
                <div className="md:col-span-2">
                  <Controller
                    name="description"
                    control={control}
                    render={({ field: { onChange, value }, fieldState }) => (
                      <Textarea
                        id="description"
                        label="Descripción"
                        className="font-wf-body-regular placeholder:text-wf-outline resize-none"
                        placeholder="Agrega una nota..."
                        rows={2}
                        onChange={onChange}
                        value={value ?? ""}
                        iserror={!!fieldState.error}
                      />
                    )}
                  />
                </div>
              </div>
            </div>

            {/* Footer Actions */}
            <div className="p-4 sm:p-6 border-t border-slate-800/80 bg-slate-950/40 flex flex-col-reverse sm:flex-row justify-end gap-3 sm:gap-4">
              {isEdit && (
                <Button
                  variant="outlined"
                  type="button"
                  className="border-rose-500/40 text-rose-400 hover:bg-rose-500/10 w-full sm:w-auto rounded-xl"
                  onClick={() => setIsDeleteModalOpen(true)}
                  disabled={isSubmitting}
                >
                  Eliminar
                </Button>
              )}
              <Button
                variant="contained"
                type="submit"
                className="bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-400 hover:to-teal-400 text-slate-950 font-bold shadow-lg shadow-emerald-500/20 active:scale-[0.98] transition-all w-full sm:w-auto rounded-xl"
                disabled={isSubmitting}
              >
                {isSubmitting
                  ? "Guardando..."
                  : isEdit
                    ? "Guardar"
                    : "Crear Transacción"}
              </Button>
            </div>
          </form>
        </div>

        <Modal
          title="Confirmar Eliminación"
          isOpen={isDeleteModalOpen}
          onClose={() => setIsDeleteModalOpen(false)}
        >
          <div className="flex flex-col gap-4 p-4">
            <Typography className="text-slate-300">
              ¿Estás seguro de que deseas eliminar esta transacción? Esta acción
              no se puede deshacer.
            </Typography>
            <div className="flex gap-3 justify-end mt-4">
              <Button
                variant="outlined"
                onClick={() => setIsDeleteModalOpen(false)}
                className="border-slate-700 text-slate-300 hover:bg-slate-800"
              >
                Cancelar
              </Button>
              <Button
                onClick={handleDelete}
                className="bg-rose-500 hover:bg-rose-600 text-white font-bold shadow-md shadow-rose-500/25"
                loading={isSubmitting}
              >
                Eliminar
              </Button>
            </div>
          </div>
        </Modal>
      </main>
    );
  },
);

export default Movements;
