"use client";
import { Controller } from "react-hook-form";
import { useRouter } from "next/navigation";

//components
import useComponents from "@/share/components";

export default function PaymentsCreate(props: any) {
  const router = useRouter();
  const { Button, Input, FormControl, AutoComplete, Switch } = useComponents();

  const {
    handleSubmit,
    onSubmit,
    control,
    title,
    handleDelete,
    listAccounts,
    listCategories,
    listInvestments,
    isSubmitting,
    watch,
    errors: _errors,
  } = props;

  const accountWatch = watch("account");
  const investmentWatch = watch("investment");
  const currencyCode = accountWatch?.label?.split("-")?.[1]?.trim() || "USD";

  return (
    <div className="flex-1 flex items-center justify-center w-full min-w-0">
      <div className="bg-wf-surface-container-lowest backdrop-blur-md w-full max-w-2xl rounded-xl p-4 sm:p-6 md:p-8 shadow-[0_4px_12px_rgba(4,12,33,0.05)] border border-wf-outline-variant/30">
        <div className="mb-4 sm:mb-wf-lg flex justify-between items-start">
          <div className="flex items-center gap-3 sm:gap-4">
            <div className="w-10 h-10 sm:w-12 sm:h-12 rounded-full bg-wf-surface-container flex items-center justify-center shadow-sm text-wf-primary flex-shrink-0">
              <span className="material-symbols-outlined text-2xl sm:text-3xl">
                published_with_changes
              </span>
            </div>
            <div>
              <h2 className="font-wf-headline-lg text-xl sm:text-2xl text-wf-primary mb-1">
                {title}
              </h2>
              <p className="font-wf-body-regular text-xs sm:text-sm text-wf-on-surface-variant">
                Configura una transacción automatizada.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => router.back()}
            className="text-wf-outline hover:text-wf-primary transition-colors p-1"
          >
            <span className="material-symbols-outlined text-2xl">close</span>
          </button>
        </div>

        <form
          onSubmit={handleSubmit(onSubmit, (err: any) => {
            console.log("Form Validation Errors:", err);
          })}
          className="space-y-wf-lg"
        >
          {/* Amount Input (Movements Style) */}
          <div className="flex flex-col items-center gap-wf-xs py-wf-md">
            <span className="font-wf-label-caps text-xs text-wf-on-surface-variant uppercase">
              Monto
            </span>
            <div className="flex items-baseline gap-wf-xs">
              <span className="font-wf-currency-display text-2xl text-wf-on-surface-variant">
                {currencyCode === "USD"
                  ? "$"
                  : currencyCode === "EUR"
                    ? "€"
                    : "$"}
              </span>
              <Controller
                name="amount"
                control={control}
                render={({
                  field: { value, onChange, ...field },
                  fieldState,
                }) => {
                  // Format value for display with thousands separators
                  const formatDisplay = (val: any) => {
                    if (val === undefined || val === null || val === "")
                      return "";
                    const str = val.toString();
                    if (str === "-" || str === "." || str === "-.") return str;

                    const [integer, decimal] = str.split(".");
                    const formattedInteger = integer.replace(
                      /\B(?=(\d{3})+(?!\d))/g,
                      ",",
                    );
                    return decimal !== undefined
                      ? `${formattedInteger}.${decimal}`
                      : formattedInteger;
                  };

                  return (
                    <div className="flex flex-col items-center">
                      <Input
                        {...field}
                        value={formatDisplay(value)}
                        type="text"
                        placeholder="0.00"
                        className={`w-full max-w-md bg-transparent border-none text-center font-wf-currency-display text-5xl font-semibold text-wf-primary focus:ring-0 placeholder:text-wf-surface-tint p-0 m-0 leading-none outline-none ${fieldState.error ? "text-wf-error" : ""}`}
                        onFocus={(e) => (e.target as HTMLInputElement).select()}
                        onChange={(e) => {
                          // Strip thousands separators (commas) and handle decimal (dot)
                          const raw = (
                            e.target as HTMLInputElement
                          ).value.replace(/,/g, "");
                          // Allow empty string, optional negative sign, and numbers with at most one dot and two decimals
                          if (raw === "" || /^-?\d*\.?\d{0,2}$/.test(raw)) {
                            onChange(raw);
                          }
                        }}
                        iserror={!!fieldState.error}
                      />
                      {fieldState.error && (
                        <span className="text-red-500 text-sm mt-2 font-wf-body-regular block text-center">
                          {fieldState.error.message}
                        </span>
                      )}
                    </div>
                  );
                }}
              />
            </div>
          </div>

          {/* Source & Category Row */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-wf-gutter">
            <Controller
              name="account"
              control={control}
              render={({ field: { onChange, value }, fieldState }) => (
                <FormControl fieldState={fieldState} withLabel={false}>
                  <label className="font-wf-label-caps text-[12px] text-wf-on-surface-variant uppercase tracking-wider block mb-1">
                    Cuenta de Origen
                  </label>
                  <AutoComplete
                    placeholder="Selecciona cuenta..."
                    handleOnChange={onChange}
                    options={listAccounts}
                    iserror={!!fieldState.error}
                    value={value}
                  />
                </FormControl>
              )}
            />
            <Controller
              name="category"
              control={control}
              render={({ field: { onChange, value }, fieldState }) => (
                <FormControl fieldState={fieldState} withLabel={false}>
                  <label className="font-wf-label-caps text-[12px] text-wf-on-surface-variant uppercase tracking-wider block mb-1">
                    Categoría
                  </label>
                  <AutoComplete
                    placeholder="Selecciona categoría..."
                    handleOnChange={onChange}
                    options={listCategories}
                    iserror={!!fieldState.error}
                    value={value}
                  />
                </FormControl>
              )}
            />
          </div>

          {/* Investment & Withdrawal Group */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-wf-gutter items-center">
            <Controller
              name="investment"
              control={control}
              render={({ field: { onChange, value }, fieldState }) => (
                <FormControl fieldState={fieldState} withLabel={false}>
                  <label className="font-wf-label-caps text-[12px] text-wf-on-surface-variant uppercase tracking-wider block mb-1">
                    Inversión Asociada{" "}
                    <span className="text-wf-outline font-normal lowercase">
                      (Opcional)
                    </span>
                  </label>
                  <AutoComplete
                    placeholder="Selecciona inversión (opcional)..."
                    handleOnChange={onChange}
                    options={listInvestments}
                    iserror={!!fieldState.error}
                    value={value}
                    isClearable
                  />
                </FormControl>
              )}
            />

            {/* Investment Switch */}
            {!!investmentWatch && (
              <div className="pt-2 md:pt-4">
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
          </div>

          {/* Day & Description Row */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-wf-gutter">
            <Controller
              name="specificDay"
              control={control}
              render={({ field, fieldState }) => (
                <FormControl fieldState={fieldState} withLabel={false}>
                  <label className="font-wf-label-caps text-[12px] text-wf-on-surface-variant uppercase tracking-wider block mb-1">
                    Día del Mes
                  </label>
                  <Input
                    {...field}
                    type="number"
                    min="1"
                    max="31"
                    placeholder="Día 1"
                    className="w-full bg-white border border-wf-outline-variant text-wf-on-surface rounded-lg px-wf-md py-3 font-wf-body-regular focus:outline-none focus:border-wf-primary transition-all shadow-sm"
                    iserror={!!fieldState.error}
                  />
                </FormControl>
              )}
            />
            <Controller
              name="description"
              control={control}
              render={({ field, fieldState }) => (
                <FormControl fieldState={fieldState} withLabel={false}>
                  <label className="font-wf-label-caps text-[12px] text-wf-on-surface-variant uppercase tracking-wider block mb-1">
                    Descripción{" "}
                    <span className="text-wf-outline font-normal lowercase">
                      (Opcional)
                    </span>
                  </label>
                  <Input
                    {...field}
                    type="text"
                    placeholder="ej., Pago Mensual de Arriendo"
                    className="w-full bg-white border border-wf-outline-variant text-wf-on-surface rounded-lg px-wf-md py-3 font-wf-body-regular focus:outline-none focus:border-wf-primary transition-all shadow-sm"
                    iserror={!!fieldState.error}
                  />
                </FormControl>
              )}
            />
          </div>

          {/* Dates Group */}
          <div className="p-wf-md bg-wf-surface-container-low rounded-xl border border-wf-outline-variant/30 grid grid-cols-1 md:grid-cols-2 gap-wf-gutter">
            <Controller
              name="startDate"
              control={control}
              render={({ field, fieldState }) => (
                <FormControl fieldState={fieldState} withLabel={false}>
                  <label className="font-wf-label-caps text-[12px] text-wf-on-surface-variant uppercase tracking-wider block mb-1">
                    Fecha de Inicio
                  </label>
                  <Input
                    {...field}
                    type="date"
                    className="w-full bg-white border border-wf-outline-variant text-wf-on-surface rounded-lg px-wf-md py-3 font-wf-body-regular focus:outline-none focus:border-wf-primary transition-all shadow-sm"
                    iserror={!!fieldState.error}
                  />
                </FormControl>
              )}
            />
            <Controller
              name="endDate"
              control={control}
              render={({ field, fieldState }) => (
                <FormControl fieldState={fieldState} withLabel={false}>
                  <label className="font-wf-label-caps text-[12px] text-wf-on-surface-variant uppercase tracking-wider block mb-1">
                    Fecha Final{" "}
                    <span className="text-wf-outline font-normal lowercase">
                      (Opcional)
                    </span>
                  </label>
                  <Input
                    {...field}
                    type="date"
                    className="w-full bg-white border border-wf-outline-variant text-wf-on-surface rounded-lg px-wf-md py-3 font-wf-body-regular focus:outline-none focus:border-wf-primary transition-all shadow-sm"
                    iserror={!!fieldState.error}
                  />
                </FormControl>
              )}
            />
          </div>

          {/* Actions */}
          <div className="pt-4 sm:pt-wf-md border-t border-wf-surface-variant/30 flex flex-col-reverse sm:flex-row justify-between items-stretch sm:items-center gap-3 mt-6 sm:mt-wf-xl">
            {handleDelete ? (
              <button
                type="button"
                onClick={handleDelete}
                className="px-6 py-2.5 rounded-lg border border-wf-error text-wf-error font-wf-body-regular hover:bg-wf-error-container/20 transition-colors flex items-center justify-center space-x-2 w-full sm:w-auto"
              >
                <span className="material-symbols-outlined text-[18px]">
                  delete
                </span>
                <span>Eliminar</span>
              </button>
            ) : (
              <div />
            )}
            <div className="flex space-x-3 w-full sm:w-auto">
              <button
                type="button"
                onClick={() => router.back()}
                className="flex-1 sm:flex-initial px-6 py-2.5 rounded-lg border border-wf-outline text-wf-on-surface font-wf-body-regular hover:bg-wf-surface-container-highest transition-colors"
              >
                Cancelar
              </button>
              <Button
                type="submit"
                disabled={isSubmitting}
                className="flex-1 sm:flex-initial px-8 py-2.5 rounded-lg bg-wf-primary text-wf-on-primary font-wf-body-regular hover:bg-wf-primary-container shadow-sm transition-all hover:shadow-md flex items-center justify-center gap-2 h-auto"
              >
                <span className="material-symbols-outlined text-xl">
                  check_circle
                </span>
                Guardar
              </Button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
