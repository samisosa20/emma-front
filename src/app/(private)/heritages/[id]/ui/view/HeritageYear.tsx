import Link from "next/link";
import { useRouter, useParams } from "next/navigation";
import { MdArrowBack } from "react-icons/md";

//components
import useComponents from "@/share/components";
import useComponentsLayout from "@/app/(private)/components";
import MobileCardSlider from "@/app/(private)/components/MobileCardSlider";

// Helpers
import { getCurrencyFormatter } from "@/share/helpers";
import type {
  GetApiHeritages200,
  GetApiHeritages200ContentItem,
} from "@@@/domain/models";

const HeritageYear = (props: { data: GetApiHeritages200 }) => {
  const { data } = props;
  const router = useRouter();
  const param = useParams();
  const { Typography } = useComponents();
  const { Cards, CurrencyBadgeFlag } = useComponentsLayout();

  const consolidated = data?.consolidated;
  const baseBadge = consolidated?.baseBadge;
  const filteredBalances =
    data?.balances?.filter(
      (b) =>
        b.amount !== null &&
        b.amount !== undefined &&
        Math.abs(Number(b.amount)) > 0.0001,
    ) ?? [];

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 w-full">
        <div>
          <div className="flex items-center space-x-2">
            <button
              onClick={() => router.back()}
              aria-label="Volver atrás"
              className="p-1.5 rounded-full hover:bg-wf-surface-container-low focus-visible:ring-2 focus-visible:ring-wf-primary outline-none transition-colors cursor-pointer flex items-center justify-center"
            >
              <MdArrowBack className="text-xl" />
            </button>
            <Typography
              className="font-wf-headline-lg text-wf-headline-lg text-wf-on-surface cursor-pointer"
              variant="h1"
            >{`${param.id}`}</Typography>
          </div>
          <Typography className="font-wf-body-regular text-wf-body-regular text-wf-on-surface-variant mt-wf-unit">
            Detalle patrimonio
            {baseBadge?.code ? ` consolidado en ${baseBadge.code}` : ""}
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
            <span className="material-symbols-outlined text-sm">add</span>
            Crear Patrimonio
          </Link>
        </div>
      </div>

      {consolidated && baseBadge && (
        <div className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-[11px] font-mono uppercase tracking-wider text-slate-400">
              Resumen consolidado ({baseBadge.code}) ·{" "}
              {consolidated.hasEstimatedRates
                ? "Tasa estimada"
                : "Tasa de cierre"}{" "}
              {consolidated.fxAsOfDate}
            </span>
          </div>

          <MobileCardSlider gridClassName="md:grid md:grid-cols-2 lg:grid-cols-4 md:overflow-visible md:pb-0">
            <div className="min-w-[85%] sm:min-w-[60%] md:min-w-0 snap-center rounded-2xl bg-slate-900/80 border border-emerald-500/30 p-4 shadow-sm">
              <div className="flex items-center justify-between mb-2">
                <span className="text-[11px] font-mono uppercase text-slate-400">
                  Patrimonio Neto
                </span>
                <CurrencyBadgeFlag badge={baseBadge} />
              </div>
              <Typography
                className={`text-xl font-bold font-mono ${
                  Number(consolidated.totalNetWorthBase ?? 0) >= 0
                    ? "text-emerald-400"
                    : "text-rose-400"
                }`}
              >
                <span className="opacity-70 text-xs mr-1">
                  {baseBadge.symbol}
                </span>
                {getCurrencyFormatter(
                  baseBadge.code,
                  Number(consolidated.totalNetWorthBase ?? 0),
                )}
              </Typography>
            </div>

            <div className="min-w-[85%] sm:min-w-[60%] md:min-w-0 snap-center rounded-2xl bg-slate-900/70 border border-slate-800 p-4 shadow-sm">
              <div className="text-[11px] font-mono uppercase text-slate-400 mb-2">
                Cuentas
              </div>
              <Typography className="text-xl font-bold font-mono text-slate-100">
                <span className="opacity-70 text-xs mr-1">
                  {baseBadge.symbol}
                </span>
                {getCurrencyFormatter(
                  baseBadge.code,
                  Number(consolidated.balancesTotalBase ?? 0),
                )}
              </Typography>
            </div>

            <div className="min-w-[85%] sm:min-w-[60%] md:min-w-0 snap-center rounded-2xl bg-slate-900/70 border border-slate-800 p-4 shadow-sm">
              <div className="text-[11px] font-mono uppercase text-slate-400 mb-2">
                Inversiones
              </div>
              <Typography className="text-xl font-bold font-mono text-slate-100">
                <span className="opacity-70 text-xs mr-1">
                  {baseBadge.symbol}
                </span>
                {getCurrencyFormatter(
                  baseBadge.code,
                  Number(consolidated.investmentsTotalBase ?? 0),
                )}
              </Typography>
            </div>

            <div className="min-w-[85%] sm:min-w-[60%] md:min-w-0 snap-center rounded-2xl bg-slate-900/70 border border-slate-800 p-4 shadow-sm">
              <div className="text-[11px] font-mono uppercase text-slate-400 mb-2">
                Activos Comercial
              </div>
              <Typography className="text-xl font-bold font-mono text-slate-100">
                <span className="opacity-70 text-xs mr-1">
                  {baseBadge.symbol}
                </span>
                {getCurrencyFormatter(
                  baseBadge.code,
                  Number(consolidated.heritagesComercialTotalBase ?? 0),
                )}
              </Typography>
              <div className="text-[10px] font-mono text-slate-400 mt-1">
                Legal: {baseBadge.symbol}
                {getCurrencyFormatter(
                  baseBadge.code,
                  Number(consolidated.heritagesLegalTotalBase ?? 0),
                )}
              </div>
            </div>
          </MobileCardSlider>

          {consolidated.missingFxBadges &&
            consolidated.missingFxBadges.length > 0 && (
              <div className="rounded-xl bg-amber-500/10 border border-amber-500/30 px-4 py-2.5 text-xs font-mono text-amber-300">
                No se encontró tasa FX para:{" "}
                {consolidated.missingFxBadges.join(", ")}. Esos montos no se
                incluyeron en el total consolidado.
              </div>
            )}
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {filteredBalances.length > 0 && (
          <div>
            <Cards title="balance" data={filteredBalances} />
          </div>
        )}
        {data && data.investments?.length > 0 && (
          <div>
            <Cards title="Inversiones" data={data.investments} />
          </div>
        )}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {data &&
          data.content.map((heritage: GetApiHeritages200ContentItem) => (
            <Link href={`/heritages/${heritage.id}/edit`} key={heritage.id}>
              <div className="bg-wf-on-primary backdrop-blur-md shadow-[0_4px_12px_rgba(4,12,33,0.05)] rounded-xl p-wf-lg border border-white/50 w-full">
                <div className="flex items-center justify-between mb-wf-md">
                  <Typography
                    variant="h2"
                    className="font-semibold text-wf-primary uppercase tracking-wider text-[11px]"
                  >
                    {heritage.name}
                  </Typography>
                  <CurrencyBadgeFlag badge={heritage.badge} />
                </div>
                <div className="flex items-center justify-between">
                  <Typography className="font-wf-body-regular text-sm text-wf-on-surface">
                    Comercial
                  </Typography>
                  <Typography
                    className={`font-wf-body-regular font-bold text-sm ${
                      heritage.comercialAmount < 0
                        ? "text-wf-error"
                        : "text-wf-secondary"
                    }`}
                  >
                    <span className="opacity-70 text-[10px] mr-1">
                      {heritage.badge?.symbol}
                    </span>
                    {getCurrencyFormatter(
                      heritage.badge?.code,
                      heritage.comercialAmount,
                    )}
                  </Typography>
                </div>
                <div className="flex items-center justify-between">
                  <Typography className="font-wf-body-regular text-sm text-wf-on-surface">
                    Legal
                  </Typography>
                  <Typography
                    className={`font-wf-body-regular font-bold text-sm ${
                      heritage.legalAmount < 0
                        ? "text-wf-error"
                        : "text-wf-secondary"
                    }`}
                  >
                    <span className="opacity-70 text-[10px] mr-1">
                      {heritage.badge?.symbol}
                    </span>
                    {getCurrencyFormatter(
                      heritage.badge?.code,
                      heritage.legalAmount,
                    )}
                  </Typography>
                </div>
              </div>
            </Link>
          ))}
      </div>
    </div>
  );
};

export default HeritageYear;
