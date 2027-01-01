"use client";
import { Controller } from "react-hook-form";
import { MdArrowBack, MdDeleteOutline } from "react-icons/md";
import { useRouter } from "next/navigation";

//components
import useComponents from "@/share/components";

export default function BudgetCreate(props: any) {
  const router = useRouter();
  const { Typography, Button, Input, FormControl, Select, AutoComplete } =
    useComponents();

  const {
    handleSubmit,
    onSubmit,
    control,
    title,
    currencyOptions = [],
    handleDelete,
    periodsOptions = [],
    listCategories = [],
    isLoading,
    baseBadgeCode,
    selectedBadgeCode,
    showFxHint,
    isLoadingFx,
    autoFxRate,
    autoFxSource,
    autoFxDate,
    autoFxEstimated,
    isManualFx,
    handleManualFxChange,
    handleResetToAutoFx,
  } = props;

  return (
    <div>
      <div>
        <div className="flex items-center justify-between w-full">
          <div className="flex items-center space-x-2">
            <button
              onClick={() => router.back()}
              aria-label="Volver atrás"
              className="p-1.5 rounded-full hover:bg-wf-surface-container-low focus-visible:ring-2 focus-visible:ring-wf-primary outline-none transition-colors cursor-pointer flex items-center justify-center"
            >
              <MdArrowBack className="text-xl" />
            </button>
            <Typography variant="h1">{title}</Typography>
          </div>
          <div>
            {handleDelete && (
              <Button
                disabled={isLoading}
                onClick={handleDelete}
                className="flex items-center space-x-2 bg-red-500 hover:bg-red-300 p-2 rounded shadow-sm text-white"
              >
                <MdDeleteOutline />
                <Typography className="text-white">Eliminar</Typography>
              </Button>
            )}
          </div>
        </div>
      </div>

      <div className="mt-6 bg-white w-full px-6 py-4 max-w-[640px] mx-auto">
        <form
          id="form-investment"
          key={1}
          onSubmit={handleSubmit(onSubmit)}
          className="w-full"
        >
          <Controller
            name={"categoryId"}
            control={control}
            render={({ field: { onChange, value }, fieldState }) => (
              <FormControl fieldState={fieldState} withLabel={true}>
                <AutoComplete
                  label="Categoría"
                  placeholder="Seleciona una opcion"
                  handleOnChange={(e: any) => {
                    onChange(e);
                  }}
                  options={listCategories}
                  iserror={!!fieldState.error}
                  value={value}
                />
              </FormControl>
            )}
          />
          <Controller
            name={"amount"}
            control={control}
            render={({ field: { onChange, value }, fieldState }) => (
              <FormControl fieldState={fieldState} withLabel={true}>
                <Input
                  type="number"
                  placeholder="Monto"
                  label="Monto"
                  id="amount"
                  step="0.01"
                  onChange={(e) => {
                    onChange(e);
                  }}
                  iserror={!!fieldState.error}
                  value={value}
                />
              </FormControl>
            )}
          />
          <Controller
            name={"badgeId"}
            control={control}
            render={({ field: { onChange, value }, fieldState }) => (
              <FormControl fieldState={fieldState} withLabel={true}>
                <AutoComplete
                  label="Moneda"
                  placeholder="Seleciona una opcion"
                  id="badgeId"
                  handleOnChange={(e: any) => {
                    onChange(e);
                  }}
                  options={currencyOptions}
                  iserror={!!fieldState.error}
                  value={value}
                />
              </FormControl>
            )}
          />
          <Controller
            name={"periodId"}
            control={control}
            render={({ field: { onChange, value }, fieldState }) => (
              <FormControl fieldState={fieldState} withLabel={true}>
                <Select
                  label="Periodo"
                  placeholder="Seleciona una opcion"
                  id="periodId"
                  onChange={(e) => {
                    onChange(e);
                  }}
                  options={periodsOptions}
                  iserror={!!fieldState.error}
                  value={value}
                />
              </FormControl>
            )}
          />
          <Controller
            name={"year"}
            control={control}
            render={({ field: { onChange, value }, fieldState }) => (
              <FormControl fieldState={fieldState} withLabel={true}>
                <Input
                  type="number"
                  min="2000"
                  step="1"
                  placeholder="Año"
                  label="Año"
                  id="year"
                  onChange={(e) => {
                    onChange(e);
                  }}
                  iserror={!!fieldState.error}
                  value={value}
                />
              </FormControl>
            )}
          />
          {showFxHint && (
            <div className="mb-4 rounded-xl border border-amber-500/30 bg-amber-500/10 p-3 text-xs text-amber-800 space-y-2">
              <div className="flex items-start justify-between gap-2">
                <div>
                  {isLoadingFx ? (
                    <span className="font-medium">
                      Consultando tasa de cambio automática hacia {baseBadgeCode}...
                    </span>
                  ) : autoFxRate !== null ? (
                    <span>
                      Tasa automática: <strong>1 {selectedBadgeCode} = {autoFxRate} {baseBadgeCode}</strong>
                      {autoFxSource ? ` (${autoFxSource}${autoFxDate ? ` · ${autoFxDate.slice(0, 10)}` : ""})` : ""}
                      {autoFxEstimated ? " · estimada" : ""}. Puedes ajustarla manualmente si lo prefieres.
                    </span>
                  ) : (
                    <span>
                      No se encontró tasa automática hacia {baseBadgeCode}. Puedes ingresar una tasa manual opcional.
                    </span>
                  )}
                </div>
                {isManualFx && autoFxRate !== null && (
                  <button
                    type="button"
                    onClick={handleResetToAutoFx}
                    className="text-[11px] font-semibold underline text-amber-900 whitespace-nowrap cursor-pointer"
                  >
                    Usar automática
                  </button>
                )}
              </div>
              <Controller
                name={"fxRateUsed"}
                control={control}
                render={({ field: { onChange, value }, fieldState }) => (
                  <FormControl fieldState={fieldState} withLabel={false}>
                    <Input
                      type="number"
                      step="0.00000001"
                      placeholder={`Tasa FX hacia ${baseBadgeCode}`}
                      label={`Tasa FX → ${baseBadgeCode}${isManualFx ? " (manual)" : " (automática)"}`}
                      id="fxRateUsed"
                      onChange={(e) => {
                        handleManualFxChange?.();
                        onChange(e);
                      }}
                      iserror={!!fieldState.error}
                      value={value ?? ""}
                    />
                  </FormControl>
                )}
              />
            </div>
          )}
          <Controller
            name={"isConsolidated"}
            control={control}
            render={({ field: { onChange, value } }) => (
              <label
                htmlFor="isConsolidated"
                className="flex items-start justify-between gap-4 rounded-xl border border-slate-200 bg-slate-50 p-4 mb-4 cursor-pointer"
              >
                <div>
                  <span className="block text-sm font-semibold text-slate-900">
                    Incluir en presupuesto global
                  </span>
                  <span className="block text-xs text-slate-600 mt-0.5">
                    Desactívalo para bolsas aisladas (ej. viajes o cuentas secundarias) excluidas del consolidado en divisa base.
                  </span>
                </div>
                <input
                  id="isConsolidated"
                  type="checkbox"
                  checked={value !== false}
                  onChange={(e) => onChange(e.target.checked)}
                  className="mt-1 h-4 w-4 accent-emerald-600 rounded cursor-pointer"
                />
              </label>
            )}
          />
          <div className="text-center">
            <Button
              type="submit"
              className="mt-8 col-span-2 w-full lg:w-[350px]"
              disabled={isLoading}
            >
              Guardar
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
