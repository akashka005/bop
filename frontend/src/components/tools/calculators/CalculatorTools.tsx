import React, { useMemo, useState } from "react";
import { Download } from "lucide-react";
import { downloadText, formatNumber } from "../../../lib/format";
import { Button } from "../../ui/Button";
export const PercentageCalculatorTool: React.FC = () => {
  const [p1, setP1] = useState(18);
  const [v1, setV1] = useState(450);

  const [a2, setA2] = useState(42);
  const [b2, setB2] = useState(210);

  const [from3, setFrom3] = useState(120);
  const [to3, setTo3] = useState(156);

  const [base4, setBase4] = useState(240);
  const [delta4, setDelta4] = useState(15);

  const res1 = (p1 / 100) * v1;
  const res2 = b2 !== 0 ? (a2 / b2) * 100 : 0;
  const res3 = from3 !== 0 ? ((to3 - from3) / Math.abs(from3)) * 100 : 0;
  const res4Inc = base4 * (1 + delta4 / 100);
  const res4Dec = base4 * (1 - delta4 / 100);

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
      <div className="p-5 rounded-[18px] bg-[#FAF9F6] border border-[#EAE8E1] space-y-4">
        <p className="text-[14px] font-semibold text-[#242522]">What is X% of Y?</p>
        <div className="flex items-center gap-2.5">
          <input
            type="number"
            value={p1}
            onChange={(e) => setP1(Number(e.target.value))}
            className="w-24 h-11 px-3 rounded-[10px] bg-[#FFFFFF] border border-[#DCD9D0] font-mono tabular-nums"
          />
          <span className="text-[#777871]">% of</span>
          <input
            type="number"
            value={v1}
            onChange={(e) => setV1(Number(e.target.value))}
            className="flex-1 h-11 px-3 rounded-[10px] bg-[#FFFFFF] border border-[#DCD9D0] font-mono tabular-nums"
          />
        </div>
        <div className="pt-2 border-t border-[#EAE8E1] flex items-baseline justify-between">
          <span className="text-[12.5px] font-mono text-[#777871]">({p1} / 100) × {v1}</span>
          <span className="font-mono text-[24px] font-semibold tabular-nums text-[#5579E8]">
            {formatNumber(res1, 4)}
          </span>
        </div>
      </div>

      <div className="p-5 rounded-[18px] bg-[#FAF9F6] border border-[#EAE8E1] space-y-4">
        <p className="text-[14px] font-semibold text-[#242522]">X is what percent of Y?</p>
        <div className="flex items-center gap-2.5">
          <input
            type="number"
            value={a2}
            onChange={(e) => setA2(Number(e.target.value))}
            className="flex-1 h-11 px-3 rounded-[10px] bg-[#FFFFFF] border border-[#DCD9D0] font-mono tabular-nums"
          />
          <span className="text-[#777871]">of</span>
          <input
            type="number"
            value={b2}
            onChange={(e) => setB2(Number(e.target.value))}
            className="flex-1 h-11 px-3 rounded-[10px] bg-[#FFFFFF] border border-[#DCD9D0] font-mono tabular-nums"
          />
        </div>
        <div className="pt-2 border-t border-[#EAE8E1] flex items-baseline justify-between">
          <span className="text-[12.5px] font-mono text-[#777871]">({a2} / {b2}) × 100</span>
          <span className="font-mono text-[24px] font-semibold tabular-nums text-[#55A98B]">
            {formatNumber(res2, 2)}%
          </span>
        </div>
      </div>

      <div className="p-5 rounded-[18px] bg-[#FAF9F6] border border-[#EAE8E1] space-y-4">
        <p className="text-[14px] font-semibold text-[#242522]">Percentage change (from → to)</p>
        <div className="flex items-center gap-2.5">
          <input
            type="number"
            value={from3}
            onChange={(e) => setFrom3(Number(e.target.value))}
            className="flex-1 h-11 px-3 rounded-[10px] bg-[#FFFFFF] border border-[#DCD9D0] font-mono tabular-nums"
          />
          <span className="text-[#777871]">→</span>
          <input
            type="number"
            value={to3}
            onChange={(e) => setTo3(Number(e.target.value))}
            className="flex-1 h-11 px-3 rounded-[10px] bg-[#FFFFFF] border border-[#DCD9D0] font-mono tabular-nums"
          />
        </div>
        <div className="pt-2 border-t border-[#EAE8E1] flex items-baseline justify-between">
          <span className="text-[12.5px] text-[#777871]">{res3 >= 0 ? "Increase" : "Decrease"}</span>
          <span className={`font-mono text-[24px] font-semibold tabular-nums ${res3 >= 0 ? "text-[#2E7E63]" : "text-[#C65B4C]"}`}>
            {res3 >= 0 ? "+" : ""}
            {formatNumber(res3, 2)}%
          </span>
        </div>
      </div>

      <div className="p-5 rounded-[18px] bg-[#FAF9F6] border border-[#EAE8E1] space-y-4">
        <p className="text-[14px] font-semibold text-[#242522]">Adjust value by percentage</p>
        <div className="flex items-center gap-2.5">
          <input
            type="number"
            value={base4}
            onChange={(e) => setBase4(Number(e.target.value))}
            className="flex-1 h-11 px-3 rounded-[10px] bg-[#FFFFFF] border border-[#DCD9D0] font-mono tabular-nums"
          />
          <span className="text-[#777871]">±</span>
          <input
            type="number"
            value={delta4}
            onChange={(e) => setDelta4(Number(e.target.value))}
            className="w-24 h-11 px-3 rounded-[10px] bg-[#FFFFFF] border border-[#DCD9D0] font-mono tabular-nums"
          />
          <span className="text-[#777871]">%</span>
        </div>
        <div className="pt-2 border-t border-[#EAE8E1] grid grid-cols-2 gap-3 font-mono tabular-nums">
          <div>
            <p className="text-[11.5px] font-sans text-[#777871]">+{delta4}%</p>
            <p className="text-[18px] font-semibold text-[#2E7E63]">{formatNumber(res4Inc, 2)}</p>
          </div>
          <div>
            <p className="text-[11.5px] font-sans text-[#777871]">−{delta4}%</p>
            <p className="text-[18px] font-semibold text-[#C65B4C]">{formatNumber(res4Dec, 2)}</p>
          </div>
        </div>
      </div>
    </div>
  );
};
export const EmiCalculatorTool: React.FC = () => {
  const [principal, setPrincipal] = useState(250000);
  const [annualRate, setAnnualRate] = useState(7.5);
  const [tenureYears, setTenureYears] = useState(15);

  const calc = useMemo(() => {
    const P = Math.max(0, principal);
    const months = Math.max(1, Math.round(tenureYears * 12));
    const r = annualRate / 12 / 100;
    const emi =
      r === 0 ? P / months : (P * r * Math.pow(1 + r, months)) / (Math.pow(1 + r, months) - 1);
    const totalPayment = emi * months;
    const totalInterest = Math.max(0, totalPayment - P);

    let balance = P;
    const yearly: Array<{ year: number; principalPaid: number; interestPaid: number; balance: number }> = [];
    for (let y = 1; y <= Math.ceil(months / 12); y++) {
      let yPrin = 0;
      let yInt = 0;
      for (let m = 0; m < 12 && (y - 1) * 12 + m < months; m++) {
        const interestM = balance * r;
        const principalM = Math.min(balance, emi - interestM);
        balance = Math.max(0, balance - principalM);
        yPrin += principalM;
        yInt += interestM;
      }
      yearly.push({ year: y, principalPaid: yPrin, interestPaid: yInt, balance });
    }

    return {
      emi,
      totalPayment,
      totalInterest,
      principalShare: totalPayment > 0 ? (P / totalPayment) * 100 : 100,
      yearly,
    };
  }, [principal, annualRate, tenureYears]);

  const exportCsv = () => {
    const rows = [
      "Year,Principal Paid,Interest Paid,Ending Balance",
      ...calc.yearly.map(
        (r) =>
          `${r.year},${r.principalPaid.toFixed(2)},${r.interestPaid.toFixed(2)},${r.balance.toFixed(2)}`
      ),
    ].join("\n");
    downloadText(rows, "bop-emi-schedule.csv", "text/csv;charset=utf-8");
  };

  return (
    <div className="space-y-7">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-7">
        <div className="lg:col-span-5 space-y-5">
          <div>
            <div className="flex justify-between text-[13.5px] font-medium mb-1.5">
              <span>Loan amount</span>
              <span className="font-mono tabular-nums">{formatNumber(principal, 0)}</span>
            </div>
            <input
              type="number"
              min={1000}
              step={1000}
              value={principal}
              onChange={(e) => setPrincipal(Math.max(0, Number(e.target.value)))}
              className="w-full h-11 px-3.5 rounded-[12px] bg-[#FAF9F6] border border-[#DCD9D0] font-mono tabular-nums"
            />
          </div>

          <div>
            <div className="flex justify-between text-[13.5px] font-medium mb-1.5">
              <span>Annual interest rate (%)</span>
              <span className="font-mono tabular-nums">{annualRate}%</span>
            </div>
            <input
              type="range"
              min={1}
              max={24}
              step={0.1}
              value={annualRate}
              onChange={(e) => setAnnualRate(Number(e.target.value))}
              className="w-full accent-[#5579E8]"
            />
          </div>

          <div>
            <div className="flex justify-between text-[13.5px] font-medium mb-1.5">
              <span>Loan tenure (years)</span>
              <span className="font-mono tabular-nums">{tenureYears} yrs ({tenureYears * 12} mo)</span>
            </div>
            <input
              type="range"
              min={1}
              max={35}
              step={1}
              value={tenureYears}
              onChange={(e) => setTenureYears(Number(e.target.value))}
              className="w-full accent-[#5579E8]"
            />
          </div>
        </div>

        <div className="lg:col-span-7 rounded-[18px] bg-[#FAF9F6] border border-[#EAE8E1] p-6 flex flex-col justify-between space-y-5">
          <div>
            <p className="text-[13px] text-[#777871]">Estimated monthly payment (EMI)</p>
            <p className="mt-1 font-mono text-[38px] font-semibold tabular-nums text-[#242522]">
              {formatNumber(calc.emi, 2)}
            </p>
          </div>

          <div className="space-y-2">
            <div className="h-3 rounded-full bg-[#EB897B]/35 overflow-hidden flex">
              <div
                className="h-full bg-[#5579E8] transition-all duration-300"
                style={{ width: `${calc.principalShare}%` }}
              />
            </div>
            <div className="flex justify-between text-[12.5px] text-[#777871] tabular-nums">
              <span>Principal ({calc.principalShare.toFixed(1)}%)</span>
              <span>Interest ({(100 - calc.principalShare).toFixed(1)}%)</span>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-4 pt-3 border-t border-[#EAE8E1] font-mono tabular-nums">
            <div>
              <p className="font-sans text-[12px] text-[#777871]">Principal</p>
              <p className="mt-0.5 text-[15px] font-semibold">{formatNumber(principal, 0)}</p>
            </div>
            <div>
              <p className="font-sans text-[12px] text-[#777871]">Total interest</p>
              <p className="mt-0.5 text-[15px] font-semibold text-[#C65B4C]">
                {formatNumber(calc.totalInterest, 0)}
              </p>
            </div>
            <div>
              <p className="font-sans text-[12px] text-[#777871]">Total payable</p>
              <p className="mt-0.5 text-[15px] font-semibold">{formatNumber(calc.totalPayment, 0)}</p>
            </div>
          </div>
        </div>
      </div>

      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="text-[15px] font-semibold text-[#242522]">Yearly amortization schedule</h3>
          <Button variant="secondary" size="sm" onClick={exportCsv}>
            <Download size={14} />
            Export CSV
          </Button>
        </div>
        <div className="overflow-x-auto rounded-[14px] border border-[#EAE8E1]">
          <table className="w-full text-[13px]">
            <thead className="bg-[#FAF9F6] border-b border-[#EAE8E1] text-[#777871]">
              <tr>
                <th className="px-4 py-2.5 text-left font-medium">Year</th>
                <th className="px-4 py-2.5 text-right font-medium">Principal paid</th>
                <th className="px-4 py-2.5 text-right font-medium">Interest paid</th>
                <th className="px-4 py-2.5 text-right font-medium">Ending balance</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EAE8E1] font-mono tabular-nums">
              {calc.yearly.map((row) => (
                <tr key={row.year}>
                  <td className="px-4 py-2.5 text-left text-[#242522]">Year {row.year}</td>
                  <td className="px-4 py-2.5 text-right text-[#3B5CC9]">{formatNumber(row.principalPaid, 2)}</td>
                  <td className="px-4 py-2.5 text-right text-[#C65B4C]">{formatNumber(row.interestPaid, 2)}</td>
                  <td className="px-4 py-2.5 text-right text-[#242522]">{formatNumber(row.balance, 2)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export const GstCalculatorTool: React.FC = () => {
  const [mode, setMode] = useState<"exclusive" | "inclusive">("exclusive");
  const [amount, setAmount] = useState(10000);
  const [rate, setRate] = useState(18);

  const calc = useMemo(() => {
    const a = Math.max(0, amount);
    const r = Math.max(0, rate);
    if (mode === "exclusive") {
      const gst = (a * r) / 100;
      return { net: a, gst, total: a + gst, half: gst / 2 };
    }
    const net = a / (1 + r / 100);
    const gst = a - net;
    return { net, gst, total: a, half: gst / 2 };
  }, [mode, amount, rate]);

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-7">
      <div className="lg:col-span-5 space-y-5">
        <div className="inline-flex p-1 rounded-[12px] bg-[#F4F2ED] border border-[#EAE8E1]">
          <button
            type="button"
            onClick={() => setMode("exclusive")}
            className={`px-4 py-2 rounded-[9px] text-[13.5px] font-medium cursor-pointer ${mode === "exclusive" ? "bg-[#FFFFFF] text-[#242522] shadow-xs" : "text-[#777871]"
              }`}
          >
            Add GST (Exclusive)
          </button>
          <button
            type="button"
            onClick={() => setMode("inclusive")}
            className={`px-4 py-2 rounded-[9px] text-[13.5px] font-medium cursor-pointer ${mode === "inclusive" ? "bg-[#FFFFFF] text-[#242522] shadow-xs" : "text-[#777871]"
              }`}
          >
            Remove GST (Inclusive)
          </button>
        </div>

        <div>
          <label className="block text-[13px] font-medium text-[#242522] mb-1.5">
            {mode === "exclusive" ? "Base amount (before tax)" : "Gross amount (tax included)"}
          </label>
          <input
            type="number"
            min={0}
            value={amount}
            onChange={(e) => setAmount(Math.max(0, Number(e.target.value)))}
            className="w-full h-11 px-3.5 rounded-[12px] bg-[#FAF9F6] border border-[#DCD9D0] font-mono tabular-nums text-[15px]"
          />
        </div>

        <div>
          <span className="block text-[13px] font-medium text-[#242522] mb-2">GST slab (%)</span>
          <div className="flex flex-wrap gap-2">
            {[5, 12, 18, 28].map((slab) => (
              <button
                key={slab}
                type="button"
                onClick={() => setRate(slab)}
                className={`h-10 px-4 rounded-[10px] border font-mono text-[13.5px] cursor-pointer ${rate === slab
                    ? "bg-[#242522] text-[#FAF9F6] border-[#242522]"
                    : "bg-[#FAF9F6] text-[#242522] border-[#EAE8E1]"
                  }`}
              >
                {slab}%
              </button>
            ))}
            <input
              type="number"
              min={0}
              max={100}
              step={0.5}
              value={rate}
              aria-label="Custom GST percentage"
              onChange={(e) => setRate(Math.max(0, Number(e.target.value)))}
              className="w-20 h-10 px-2.5 rounded-[10px] bg-[#FAF9F6] border border-[#DCD9D0] font-mono text-[13.5px] tabular-nums"
            />
          </div>
        </div>
      </div>

      <div className="lg:col-span-7 rounded-[18px] bg-[#FAF9F6] border border-[#EAE8E1] p-6 space-y-5">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 font-mono tabular-nums">
          <div className="p-4 rounded-[14px] bg-[#FFFFFF] border border-[#EAE8E1]">
            <p className="font-sans text-[12px] text-[#777871]">Net base amount</p>
            <p className="mt-1 text-[20px] font-semibold text-[#242522]">{formatNumber(calc.net, 2)}</p>
          </div>
          <div className="p-4 rounded-[14px] bg-[#FFFFFF] border border-[#EAE8E1]">
            <p className="font-sans text-[12px] text-[#777871]">Total GST ({rate}%)</p>
            <p className="mt-1 text-[20px] font-semibold text-[#5579E8]">{formatNumber(calc.gst, 2)}</p>
          </div>
          <div className="p-4 rounded-[14px] bg-[#FFFFFF] border border-[#EAE8E1]">
            <p className="font-sans text-[12px] text-[#777871]">Gross invoice total</p>
            <p className="mt-1 text-[20px] font-semibold text-[#2E7E63]">{formatNumber(calc.total, 2)}</p>
          </div>
        </div>

        <div className="pt-4 border-t border-[#EAE8E1] grid grid-cols-3 gap-4 text-[13px] font-mono tabular-nums">
          <div>
            <p className="font-sans text-[#777871]">CGST ({rate / 2}%)</p>
            <p className="mt-0.5 font-semibold text-[#242522]">{formatNumber(calc.half, 2)}</p>
          </div>
          <div>
            <p className="font-sans text-[#777871]">SGST ({rate / 2}%)</p>
            <p className="mt-0.5 font-semibold text-[#242522]">{formatNumber(calc.half, 2)}</p>
          </div>
          <div>
            <p className="font-sans text-[#777871]">IGST ({rate}%)</p>
            <p className="mt-0.5 font-semibold text-[#242522]">{formatNumber(calc.gst, 2)}</p>
          </div>
        </div>
      </div>
    </div>
  );
};

export const AgeCalculatorTool: React.FC = () => {
  const todayStr = new Date().toISOString().slice(0, 10);
  const [birthDate, setBirthDate] = useState("1996-06-15");
  const [targetDate, setTargetDate] = useState(todayStr);

  const result = useMemo(() => {
    const start = new Date(`${birthDate}T00:00:00`);
    const end = new Date(`${targetDate}T00:00:00`);
    if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime()) || end < start) {
      return null;
    }

    let years = end.getFullYear() - start.getFullYear();
    let months = end.getMonth() - start.getMonth();
    let days = end.getDate() - start.getDate();

    if (days < 0) {
      const prevMonthDays = new Date(end.getFullYear(), end.getMonth(), 0).getDate();
      days += prevMonthDays;
      months -= 1;
    }
    if (months < 0) {
      months += 12;
      years -= 1;
    }

    const diffMs = end.getTime() - start.getTime();
    const totalDays = Math.floor(diffMs / 86400000);
    const totalWeeks = Math.floor(totalDays / 7);
    const totalHours = totalDays * 24;

    const nextBday = new Date(end.getFullYear(), start.getMonth(), start.getDate());
    if (nextBday <= end) nextBday.setFullYear(end.getFullYear() + 1);
    const daysToNext = Math.ceil((nextBday.getTime() - end.getTime()) / 86400000);
    const bornDay = start.toLocaleDateString("en-US", { weekday: "long" });

    return { years, months, days, totalDays, totalWeeks, totalHours, daysToNext, bornDay };
  }, [birthDate, targetDate]);

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 max-w-[540px]">
        <div>
          <label className="block text-[13px] font-medium text-[#242522] mb-1.5">Date of birth</label>
          <input
            type="date"
            value={birthDate}
            onChange={(e) => setBirthDate(e.target.value)}
            className="w-full h-11 px-3.5 rounded-[12px] bg-[#FAF9F6] border border-[#DCD9D0] font-mono text-[14px]"
          />
        </div>
        <div>
          <label className="block text-[13px] font-medium text-[#242522] mb-1.5">Calculate as of</label>
          <input
            type="date"
            value={targetDate}
            onChange={(e) => setTargetDate(e.target.value)}
            className="w-full h-11 px-3.5 rounded-[12px] bg-[#FAF9F6] border border-[#DCD9D0] font-mono text-[14px]"
          />
        </div>
      </div>

      {!result ? (
        <p className="text-[14px] text-[#B94A3B]">Please ensure the target date is on or after the date of birth.</p>
      ) : (
        <div className="space-y-4">
          <div className="p-6 rounded-[18px] bg-[#FAF9F6] border border-[#EAE8E1] flex flex-col sm:flex-row sm:items-baseline justify-between gap-4">
            <div>
              <p className="text-[13px] text-[#777871]">Exact chronological age</p>
              <p className="mt-1 font-editorial text-[40px] leading-tight text-[#242522] tabular-nums">
                {result.years} years, {result.months} months, {result.days} days
              </p>
            </div>
            <p className="text-[13.5px] text-[#575852]">Born on a <strong className="text-[#242522]">{result.bornDay}</strong></p>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3.5 font-mono tabular-nums">
            {[
              { label: "Total days", val: result.totalDays.toLocaleString() },
              { label: "Total weeks", val: result.totalWeeks.toLocaleString() },
              { label: "Total hours", val: result.totalHours.toLocaleString() },
              { label: "Next birthday in", val: `${result.daysToNext} days` },
            ].map((m) => (
              <div key={m.label} className="p-4 rounded-[14px] bg-[#FAF9F6] border border-[#EAE8E1]">
                <p className="font-sans text-[12px] text-[#777871]">{m.label}</p>
                <p className="mt-1 text-[18px] font-semibold text-[#242522]">{m.val}</p>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

export const CompoundInterestCalculatorTool: React.FC = () => {
  const [initial, setInitial] = useState(10000);
  const [monthlyAdd, setMonthlyAdd] = useState(350);
  const [rate, setRate] = useState(8);
  const [years, setYears] = useState(15);
  const [compoundsPerYear, setCompoundsPerYear] = useState(12);

  const schedule = useMemo(() => {
    let balance = Math.max(0, initial);
    let contributed = Math.max(0, initial);
    const rAnnual = rate / 100;
    const rows: Array<{ year: number; contributed: number; interest: number; balance: number }> = [];

    for (let y = 1; y <= Math.max(1, years); y++) {
      for (let m = 1; m <= 12; m++) {
        balance += Math.max(0, monthlyAdd);
        contributed += Math.max(0, monthlyAdd);
        if (compoundsPerYear === 12) {
          balance *= 1 + rAnnual / 12;
        } else if (compoundsPerYear === 4 && m % 3 === 0) {
          balance *= 1 + rAnnual / 4;
        } else if (compoundsPerYear === 2 && m % 6 === 0) {
          balance *= 1 + rAnnual / 2;
        } else if (compoundsPerYear === 1 && m === 12) {
          balance *= 1 + rAnnual;
        }
      }
      rows.push({
        year: y,
        contributed,
        interest: Math.max(0, balance - contributed),
        balance,
      });
    }
    return rows;
  }, [initial, monthlyAdd, rate, years, compoundsPerYear]);

  const finalRow = schedule[schedule.length - 1] || { contributed: 0, interest: 0, balance: 0 };
  const maxBalance = Math.max(1, finalRow.balance);

  return (
    <div className="space-y-7">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-7">
        <div className="lg:col-span-5 space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-[12.5px] font-medium text-[#242522] mb-1">Initial deposit</label>
              <input
                type="number"
                min={0}
                value={initial}
                onChange={(e) => setInitial(Math.max(0, Number(e.target.value)))}
                className="w-full h-11 px-3 rounded-[10px] bg-[#FAF9F6] border border-[#DCD9D0] font-mono tabular-nums"
              />
            </div>
            <div>
              <label className="block text-[12.5px] font-medium text-[#242522] mb-1">Monthly addition</label>
              <input
                type="number"
                min={0}
                value={monthlyAdd}
                onChange={(e) => setMonthlyAdd(Math.max(0, Number(e.target.value)))}
                className="w-full h-11 px-3 rounded-[10px] bg-[#FAF9F6] border border-[#DCD9D0] font-mono tabular-nums"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-[12.5px] font-medium text-[#242522] mb-1">Annual rate (%)</label>
              <input
                type="number"
                min={0}
                max={40}
                step={0.25}
                value={rate}
                onChange={(e) => setRate(Math.max(0, Number(e.target.value)))}
                className="w-full h-11 px-3 rounded-[10px] bg-[#FAF9F6] border border-[#DCD9D0] font-mono tabular-nums"
              />
            </div>
            <div>
              <label className="block text-[12.5px] font-medium text-[#242522] mb-1">Years ({years})</label>
              <input
                type="number"
                min={1}
                max={50}
                value={years}
                onChange={(e) => setYears(Math.max(1, Math.min(50, Number(e.target.value) || 1)))}
                className="w-full h-11 px-3 rounded-[10px] bg-[#FAF9F6] border border-[#DCD9D0] font-mono tabular-nums"
              />
            </div>
          </div>

          <div>
            <label className="block text-[12.5px] font-medium text-[#242522] mb-1.5">Compounding frequency</label>
            <select
              value={compoundsPerYear}
              onChange={(e) => setCompoundsPerYear(Number(e.target.value))}
              className="w-full h-11 px-3 rounded-[10px] bg-[#FAF9F6] border border-[#DCD9D0] text-[14px]"
            >
              <option value={12}>Monthly</option>
              <option value={4}>Quarterly</option>
              <option value={2}>Semi-annually</option>
              <option value={1}>Annually</option>
            </select>
          </div>
        </div>

        <div className="lg:col-span-7 rounded-[18px] bg-[#FAF9F6] border border-[#EAE8E1] p-6 space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 font-mono tabular-nums">
            <div>
              <p className="font-sans text-[12px] text-[#777871]">Projected balance</p>
              <p className="mt-0.5 text-[24px] font-semibold text-[#242522]">
                {formatNumber(finalRow.balance, 0)}
              </p>
            </div>
            <div>
              <p className="font-sans text-[12px] text-[#777871]">Total contributed</p>
              <p className="mt-0.5 text-[18px] font-semibold text-[#5579E8]">
                {formatNumber(finalRow.contributed, 0)}
              </p>
            </div>
            <div>
              <p className="font-sans text-[12px] text-[#777871]">Compound interest</p>
              <p className="mt-0.5 text-[18px] font-semibold text-[#2E7E63]">
                +{formatNumber(finalRow.interest, 0)}
              </p>
            </div>
          </div>
          <div className="h-44 flex items-end gap-1.5 pt-4 border-t border-[#EAE8E1]" aria-label="Growth chart by year">
            {schedule.map((row) => {
              const totalPct = (row.balance / maxBalance) * 100;
              const contribPct = (row.contributed / row.balance) * 100;
              return (
                <div
                  key={row.year}
                  title={`Year ${row.year}: ${formatNumber(row.balance, 0)}`}
                  className="flex-1 h-full flex flex-col justify-end"
                >
                  <div
                    className="w-full rounded-t-[5px] overflow-hidden flex flex-col justify-end bg-[#55A98B]/80"
                    style={{ height: `${Math.max(4, totalPct)}%` }}
                  >
                    <div
                      className="w-full bg-[#5579E8]/85"
                      style={{ height: `${contribPct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
          <div className="flex items-center justify-between text-[12px] text-[#777871]">
            <span>Year 1</span>
            <div className="flex items-center gap-4">
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-[3px] bg-[#5579E8]" /> Contributions
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-[3px] bg-[#55A98B]" /> Interest earned
              </span>
            </div>
            <span>Year {years}</span>
          </div>
        </div>
      </div>
    </div>
  );
};