import Link from "next/link";

//components
import useComponents from "@/share/components";
import useComponentsLayout from "../../../components";

// Helpers
import { getCurrencyFormatter, driverHeritage } from "@/share/helpers";
import { GetApiHeritagesYear200Item } from "@@@/domain/models";

export default function Heritages(props: {
  data: GetApiHeritagesYear200Item[];
}) {
  const { data } = props;
  const { Typography, TitleHelp } = useComponents();
  const { CurrencyBadgeFlag } = useComponentsLayout();
  const baseBadge = data?.find((item) => item.consolidated?.baseBadge)
    ?.consolidated?.baseBadge;

  return (
    <div className="space-y-wf-gutter">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-wf-md mb-wf-lg">
        <div className="flex flex-col gap-wf-xs">
          <TitleHelp
            title="Patrimonio"
            onClick={driverHeritage}
            className="text-wf-primary font-wf-headline-lg"
          />
          <Typography className="text-wf-on-surface-variant font-wf-body-regular">
            Evolución de tu riqueza neta consolidada
            {baseBadge?.code ? ` en ${baseBadge.code}` : ""} año tras año.
          </Typography>
        </div>
        <div className="flex flex-wrap items-center gap-2 sm:gap-3">
          {baseBadge && (
            <div className="flex items-center gap-2 rounded-xl bg-slate-900/70 border border-slate-800 px-3 py-2">
              <span className="text-[11px] font-mono uppercase text-slate-400 whitespace-nowrap">
                Divisa base
              </span>
              <CurrencyBadgeFlag badge={baseBadge} />
              <Link
                href="/profile"
                className="text-[10px] font-mono text-slate-400 hover:text-emerald-400 underline whitespace-nowrap ml-1"
              >
                Cambiar en perfil
              </Link>
            </div>
          )}
          <Link
            href={"/heritages/create"}
            className="flex items-center gap-2 bg-wf-primary text-wf-on-primary py-2 px-5 rounded-full font-wf-label-caps text-[12px] uppercase tracking-wider hover:bg-wf-primary-container transition-colors shadow-sm"
          >
            <span className="material-symbols-outlined text-[20px]">add</span>
            Crear Patrimonio
          </Link>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-wf-gutter">
        {data &&
          data.map((heritage) => {
            const consolidated = heritage.consolidated;
            const nativeBalances =
              heritage.balances?.filter(
                (balance) =>
                  balance.amount !== null &&
                  balance.amount !== undefined &&
                  Math.abs(Number(balance.amount)) > 0.0001,
              ) ?? [];

            return (
              <Link
                href={`/heritages/${heritage.year}`}
                key={heritage.year}
                className="group w-full min-w-0"
              >
                <div className="bg-wf-surface-container-lowest backdrop-blur-md rounded-xl p-4 sm:p-5 shadow-[0_4px_12px_rgba(4,12,33,0.05)] border border-wf-outline-variant/30 transition-all hover:shadow-lg hover:border-wf-primary/30 group-hover:-translate-y-1 w-full min-w-0 h-full flex flex-col">
                  <div className="flex justify-between items-center mb-3 border-b border-wf-surface-variant/30 pb-2">
                    <Typography className="text-xl sm:text-2xl font-bold text-wf-primary">
                      {heritage.year}
                    </Typography>
                    <div className="w-8 h-8 rounded-full bg-wf-surface-container flex items-center justify-center text-wf-surface-tint group-hover:bg-wf-primary group-hover:text-wf-on-primary transition-colors">
                      <span className="material-symbols-outlined text-[18px]">
                        history
                      </span>
                    </div>
                  </div>

                  {consolidated?.baseBadge && (
                    <div className="mb-3 p-3 rounded-lg bg-slate-900/60 border border-slate-800/80">
                      <div className="flex items-center justify-between gap-2 mb-1">
                        <span className="text-[10px] font-mono uppercase tracking-wider text-slate-400">
                          Total consolidado
                        </span>
                        <CurrencyBadgeFlag badge={consolidated.baseBadge} />
                      </div>
                      <Typography
                        className={`text-xl font-bold font-mono ${
                          Number(consolidated.totalBase ?? 0) >= 0
                            ? "text-emerald-400"
                            : "text-rose-400"
                        }`}
                      >
                        <span className="opacity-70 text-xs mr-1">
                          {consolidated.baseBadge.symbol}
                        </span>
                        {getCurrencyFormatter(
                          consolidated.baseBadge.code,
                          Number(consolidated.totalBase ?? 0),
                        )}
                      </Typography>
                      <div className="flex items-center justify-between gap-2 mt-1.5 text-[10px] font-mono text-slate-400">
                        <span>
                          {consolidated.hasEstimatedRates
                            ? "Tasa estimada"
                            : "Tasa de cierre"}{" "}
                          · {consolidated.fxAsOfDate}
                        </span>
                      </div>
                      {consolidated.missingFxBadges &&
                        consolidated.missingFxBadges.length > 0 && (
                          <div className="mt-2 px-2 py-1 rounded bg-amber-500/10 border border-amber-500/30 text-amber-300 text-[10px] font-mono">
                            Sin tasa FX:{" "}
                            {consolidated.missingFxBadges.join(", ")}
                          </div>
                        )}
                    </div>
                  )}

                  <div className="space-y-1.5 mt-auto">
                    {nativeBalances.length > 0 && (
                      <div className="text-[10px] font-mono uppercase tracking-wider text-slate-400 px-1 pt-1">
                        Desglose nativo
                      </div>
                    )}
                    {nativeBalances.map((balance, i) => (
                      <div
                        className="flex items-center justify-between p-1.5 sm:px-2 rounded-lg hover:bg-wf-surface-container-low/50 transition-colors"
                        key={i}
                      >
                        <CurrencyBadgeFlag badge={balance} />
                        <Typography
                          className={`font-wf-body-regular font-bold text-xs sm:text-sm ${
                            Number(balance.amount) > 0
                              ? "text-wf-secondary"
                              : "text-wf-error"
                          }`}
                        >
                          <span className="opacity-70 text-[10px] mr-1">
                            {balance.symbol}
                          </span>
                          {getCurrencyFormatter(
                            balance.code,
                            Number(balance.amount),
                          )}
                        </Typography>
                      </div>
                    ))}
                  </div>
                </div>
              </Link>
            );
          })}
      </div>

      {data && data.length === 0 && (
        <div className="bg-wf-surface-container-lowest backdrop-blur-md rounded-xl p-6 sm:p-wf-xl shadow-[0_4px_12px_rgba(4,12,33,0.05)] border border-wf-outline-variant/30 text-center">
          <span className="material-symbols-outlined text-wf-surface-tint text-5xl mb-wf-md block">
            account_balance
          </span>
          <Typography className="text-wf-on-surface-variant italic font-wf-body-regular">
            Aún no has registrado datos de patrimonio.
          </Typography>
        </div>
      )}
    </div>
  );
}
