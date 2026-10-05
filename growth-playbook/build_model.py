"""Builds Nigeria_Fintech_Growth_Unit_Economics.xlsx.

Run: python build_model.py  (then recalc with LibreOffice so cached values exist)
All defaults are illustrative 2026 benchmarks; replace blue inputs with company data.
"""
import re
from openpyxl import Workbook
from openpyxl.styles import Font, PatternFill, Alignment, Border, Side
from openpyxl.comments import Comment

FONT = "Arial"
BLUE = Font(name=FONT, color="0000FF")
BLACK = Font(name=FONT, color="000000")
GREEN = Font(name=FONT, color="008000")
BOLD = Font(name=FONT, bold=True)
TITLE = Font(name=FONT, bold=True, size=14)
HDR = Font(name=FONT, bold=True, color="FFFFFF")
HDR_FILL = PatternFill("solid", fgColor="1F3864")
SEC_FILL = PatternFill("solid", fgColor="D9E1F2")
KEY_FILL = PatternFill("solid", fgColor="FFFF00")
OUT_FILL = PatternFill("solid", fgColor="E2EFDA")
THIN = Border(bottom=Side(style="thin", color="BFBFBF"))

NGN = '"₦"#,##0;("₦"#,##0);"-"'
USD = '"$"#,##0.00;("$"#,##0.00);"-"'
PCT = '0.0%;(0.0%);"-"'
PCT2 = '0.00%;(0.00%);"-"'
NUM = '#,##0.0;(#,##0.0);"-"'
INT = '#,##0;(#,##0);"-"'
X = '0.0"x";(0.0"x");"-"'
MO = '0" mo"'

COH_FIRST, COH_LAST = 6, 42  # months 0..36


def build_sheet(wb, name, title, cur, rows, cohort_note):
    ws = wb.create_sheet(name)
    ws["A1"] = title
    ws["A1"].font = TITLE
    ws["A2"] = ("Blue = input (replace with your data). Yellow = key assumption. Black = formula. "
                "Green fill = output. Defaults are illustrative 2026 benchmarks, not audited data.")
    ws["A2"].font = Font(name=FONT, italic=True, color="595959")
    ws.column_dimensions["A"].width = 52
    ws.column_dimensions["B"].width = 16
    ws.column_dimensions["C"].width = 58
    ws.column_dimensions["D"].width = 3
    for col, w in zip("EFGHIJKL", [8, 12, 15, 15, 11, 15, 17, 17]):
        ws.column_dimensions[col].width = w

    # assign addresses
    addr = {}
    r = 4
    layout = []
    for row in rows:
        layout.append((r, row))
        if row[0] == "sec":
            r += 1
            continue
        addr[row[0]] = f"$B${r}"
        r += 1

    def sub(f):
        return re.sub(r"\{(\w+)\}", lambda m: addr[m.group(1)], f)

    for r, row in layout:
        if row[0] == "sec":
            ws.cell(r, 1, row[1]).font = BOLD
            for c in range(1, 4):
                ws.cell(r, c).fill = SEC_FILL
            continue
        key, label, val, fmt, note, kind = row
        ws.cell(r, 1, label).font = BLACK
        c = ws.cell(r, 2)
        if isinstance(val, str) and val.startswith("="):
            c.value = sub(val)
            c.font = BLACK
        else:
            c.value = val
            c.font = BLUE
        c.number_format = fmt
        if kind == "key":
            c.fill = KEY_FILL
        if kind == "out":
            c.fill = OUT_FILL
            c.font = Font(name=FONT, bold=True)
            ws.cell(r, 1).font = BOLD
        ws.cell(r, 3, note).font = Font(name=FONT, color="595959", size=9)
        ws.cell(r, 3).alignment = Alignment(wrap_text=True, vertical="top")
        for cc in range(1, 4):
            ws.cell(r, cc).border = THIN

    # cohort table
    money = NGN if cur == "NGN" else USD
    ws["E4"] = "Cohort view: one acquired customer, months since acquisition"
    ws["E4"].font = BOLD
    heads = ["Month", "Active share", "Contribution per active", "Expected contribution",
             "Discount factor", "Discounted contribution", "Cumulative (undiscounted)",
             "Cumulative (discounted)"]
    for i, h in enumerate(heads):
        c = ws.cell(5, 5 + i, h)
        c.font = HDR
        c.fill = HDR_FILL
        c.alignment = Alignment(wrap_text=True, horizontal="center")
    ws.row_dimensions[5].height = 42
    for m in range(37):
        r = COH_FIRST + m
        ws.cell(r, 5, m).font = BLACK
        ws.cell(r, 6, sub(f"=IF(E{r}=0,1,{{m1r}}*(1-{{churn}})^(E{r}-1))")).number_format = PCT
        ws.cell(r, 7, sub(f"=IF(E{r}=0,{{m0}},{{mc}}*(1+{{growth}})^(E{r}-1))")).number_format = money
        ws.cell(r, 8, f"=F{r}*G{r}").number_format = money
        ws.cell(r, 9, sub(f"=1/(1+{{disc}})^(E{r}/12)")).number_format = "0.000"
        ws.cell(r, 10, f"=H{r}*I{r}").number_format = money
        ws.cell(r, 11, f"=SUM(H${COH_FIRST}:H{r})").number_format = money
        ws.cell(r, 12, f"=SUM(J${COH_FIRST}:J{r})").number_format = money
        for cc in range(5, 13):
            ws.cell(r, cc).font = BLACK
    ws.cell(COH_LAST + 2, 5, cohort_note).font = Font(name=FONT, italic=True, color="595959", size=9)
    ws.freeze_panes = "A4"
    return ws, addr


def outputs(cur):
    money = NGN if cur == "NGN" else USD
    K = f"$K${COH_FIRST}:$K${COH_LAST}"
    L = f"$L${COH_FIRST}:$L${COH_LAST}"
    E = f"$E${COH_FIRST}:$E${COH_LAST}"
    J = f"$J${COH_FIRST}:$J${COH_LAST}"
    return [
        ("sec", "E. RETENTION, HORIZON, DISCOUNTING"),
        ("m1r", "Month-1 retention (share of acquired still active in month 1)", None, PCT, "", "key"),
        ("churn", "Monthly churn after month 1", None, PCT, "", "key"),
        ("growth", "Monthly growth in contribution per surviving active", None, PCT, "Survivors deepen usage (balances, ticket sizes, frequency).", "in"),
        ("horizon", "LTV horizon (months, max 36)", None, INT, "Use 24 for consumer apps, 36 for merchants. Never 'lifetime'.", "in"),
        ("disc", "Annual discount rate", 0.25, PCT, "Cost of capital; Nigerian T-bill yields and inflation make 25%+ prudent.", "in"),
        ("target", "Target payback (months) used for max allowable CAC", None, INT, "Management's ceiling (see playbook thresholds).", "key"),
        ("sec", "F. OUTPUTS: WHAT YOU TELL MANAGEMENT"),
        ("ltv", f"LTV per acquired customer (discounted, horizon) ({cur})", f'=SUMIF({E},"<="&{{horizon}},{J})', money, "Sum of discounted expected contribution, cohort table.", "out"),
        ("ltvcac", "LTV : blended CAC", "=IFERROR({ltv}/{cac},0)", X, ">= 3.0x healthy; 1.5-3.0x watch; < 1.5x do not scale.", "out"),
        ("ltvpaid", "LTV : paid CAC", "=IFERROR({ltv}/{paidcac},0)", X, "Decides whether to add PAID budget specifically.", "out"),
        ("payback", "Payback on blended CAC (months, undiscounted)", f'=IF(COUNTIF({K},"<"&{{cac}})>36,"Beyond 36",COUNTIF({K},"<"&{{cac}}))', MO, "First month cumulative contribution >= CAC.", "out"),
        ("paybackpaid", "Payback on paid CAC (months)", f'=IF(COUNTIF({K},"<"&{{paidcac}})>36,"Beyond 36",COUNTIF({K},"<"&{{paidcac}}))', MO, "", "out"),
        ("dpayback", "Payback on blended CAC (discounted)", f'=IF(COUNTIF({L},"<"&{{cac}})>36,"Beyond 36",COUNTIF({L},"<"&{{cac}}))', MO, "", "out"),
        ("maxcac", f"Max allowable CAC at target payback ({cur})", f"=INDEX({K},{{target}}+1)", money, "Cumulative contribution by the target month. Never let MARGINAL CAC exceed this.", "out"),
        ("headroom", "CAC headroom (max allowable / blended CAC - 1)", "=IFERROR({maxcac}/{cac}-1,0)", PCT, "Positive = room to pay more for customers; negative = fix economics before scaling.", "out"),
        ("verdict", "Verdict", '=IF(AND({ltvcac}>=3,ISNUMBER({payback}),{payback}<={target}),"SCALE: economics support more budget",IF({ltvcac}>=1.5,"OPTIMISE: scale only best channels, fix weakest lever","DO NOT SCALE PAID: fix monetisation, retention or CAC first"))', "@", "", "out"),
    ]


def set_vals(rows, **vals):
    out = []
    for row in rows:
        if row[0] in vals and row[0] != "sec":
            row = (row[0], row[1], vals[row[0]], row[3], row[4], row[5])
        out.append(row)
    return out


wb = Workbook()
readme = wb.active
readme.title = "README"

# ---------------------------------------------------------------- 1. RAILS
rails_rows = [
    ("sec", "A. ACQUISITION COST PER ONBOARDED MERCHANT / AGENT (₦)"),
    ("term", "POS terminal landed cost", 160000, NGN, "Android POS incl. duty, shipping, SIM, branding.", "in"),
    ("dep", "Merchant caution fee / deposit collected", 50000, NGN, "Refundable deposits still reduce your cash at risk.", "key"),
    ("bounty", "Field sales bounty per onboarded merchant", 7500, NGN, "Paid to sales agent / aggregator.", "in"),
    ("kyc", "KYC, BVN/NIN, CAC checks, site visit", 1500, NGN, "", "in"),
    ("btl", "BTL / market activation cost per onboarded", 3000, NGN, "Market storms, flyers, umbrellas, radio in local language.", "in"),
    ("logi", "Deployment logistics and training", 3000, NGN, "", "in"),
    ("act", "Activation rate (onboarded -> hits activation threshold in 30 days)", 0.75, PCT, "Activation = e.g. >= ₦1m TPV or 50 transactions in first 30 days.", "key"),
    ("recov", "Recovery rate of terminals from non-activated merchants", 0.40, PCT, "Share of idle terminals you physically retrieve and redeploy.", "in"),
    ("sec", "B. CAC"),
    ("onb", "Cost per onboarded merchant", "={term}-{dep}+{bounty}+{kyc}+{btl}+{logi}", NGN, "", "calc"),
    ("rec", "Less: value recovered from idle terminals per onboarded", "=(1-{act})*{recov}*({term}-{dep})", NGN, "", "calc"),
    ("cac", "CAC per ACTIVATED merchant (blended)", "=({onb}-{rec})/{act}", NGN, "Denominator is activated merchants, never terminals deployed.", "out"),
    ("paidcac", "Paid CAC (same as blended; field-led channel)", "={cac}", NGN, "", "calc"),
    ("sec", "C. MONTHLY ECONOMICS PER ACTIVE MERCHANT (₦)"),
    ("tpv", "TPV per active merchant per month", 15000000, NGN, "≈ ₦500k/day. Segment: high-traffic agents and retailers.", "key"),
    ("cardsh", "Card share of TPV", 0.50, PCT, "Card withdrawals and purchases.", "in"),
    ("cardrate", "Card gross revenue rate (MSC/withdrawal fee earned)", 0.005, PCT2, "", "in"),
    ("cardcost", "Card direct cost (issuer interchange, scheme, switch/PTSP)", 0.003, PCT2, "", "in"),
    ("ticket", "Average non-card ticket (transfers, bills)", 15000, NGN, "", "in"),
    ("nrev", "Revenue per non-card transaction", 25, NGN, "Transfer-in / bill / payout fees.", "in"),
    ("ncost", "Cost per non-card transaction (NIP, switching)", 8, NGN, "", "in"),
    ("bal", "Average merchant wallet balance", 150000, NGN, "", "in"),
    ("yield", "Annual yield on float", 0.12, PCT, "", "in"),
    ("gross", "Gross revenue per active per month", "={tpv}*{cardsh}*{cardrate}+{tpv}*(1-{cardsh})/{ticket}*{nrev}+{bal}*{yield}/12", NGN, "", "calc"),
    ("netrev", "Net revenue per active per month (after direct tx costs)", "={gross}-{tpv}*{cardsh}*{cardcost}-{tpv}*(1-{cardsh})/{ticket}*{ncost}", NGN, "", "calc"),
    ("take", "Effective net take rate on TPV", "=IFERROR({netrev}/{tpv},0)", PCT2, "Benchmark: 0.10% - 0.25% net for agency/merchant rails.", "calc"),
    ("data", "Terminal data/SIM per month", 1000, NGN, "", "in"),
    ("maint", "Maintenance, paper rolls, repairs", 1200, NGN, "", "in"),
    ("supp", "Support / relationship manager cost", 500, NGN, "", "in"),
    ("fraud", "Fraud and dispute losses (% of TPV)", 0.00005, PCT2, "0.5 bps.", "in"),
    ("rebate", "Ongoing volume incentives / rebates", 2000, NGN, "Retention incentives to stop churn to competitor terminals.", "in"),
    ("mc", "Contribution per active merchant per month (steady state)", "={netrev}-{data}-{maint}-{supp}-{fraud}*{tpv}-{rebate}", NGN, "", "out"),
    ("cm", "Contribution margin % of net revenue", "=IFERROR({mc}/{netrev},0)", PCT, "", "calc"),
    ("ramp", "Month-0 ramp (share of steady TPV in acquisition month)", 0.5, PCT, "", "in"),
    ("m0", "Month-0 contribution", "={ramp}*{mc}", NGN, "", "calc"),
]
rails_rows += set_vals(outputs("NGN"), m1r=0.92, churn=0.025, growth=0.01, horizon=36, target=12)
ws, A_RAILS = build_sheet(wb, "1_Rails", "1. Transaction rails: POS / agency banking merchant economics (Moniepoint/OPay-type)", "NGN", rails_rows,
                          "Month 0 = activation month. Active share is of activated merchants.")

# ---------------------------------------------------------------- 2. CROSS-BORDER
cb_rows = [
    ("sec", "A. PAID FUNNEL (diaspora sender, US$)"),
    ("fx", "FX assumption (₦ per US$1)", 1500, INT, "Only used to show naira equivalents.", "in"),
    ("cpi", "Cost per install (UK/US/CA)", 3.50, USD, "", "key"),
    ("c1", "Install -> signup", 0.45, PCT, "", "in"),
    ("c2", "Signup -> KYC passed", 0.70, PCT, "", "in"),
    ("c3", "KYC passed -> first transfer (FTU)", 0.55, PCT, "", "key"),
    ("kyc", "KYC/AML check cost per signup attempting KYC", 1.20, USD, "Doc + liveness + sanctions screening.", "in"),
    ("promo", "First-transfer promo (fee waiver + boosted rate) per FTU", 6.00, USD, "", "in"),
    ("sec", "B. CAC"),
    ("media", "Media cost per FTU", "={cpi}/({c1}*{c2}*{c3})", USD, "", "calc"),
    ("kycftu", "KYC cost per FTU", "={kyc}/({c2}*{c3})", USD, "You pay for every KYC attempt, including failures.", "calc"),
    ("paidcac", "Paid CAC per FTU", "={media}+{kycftu}+{promo}", USD, "", "out"),
    ("refsh", "Referral share of new FTUs", 0.30, PCT, "", "key"),
    ("refbonus", "Referral bonus paid per referred FTU (both sides)", 15.00, USD, "", "in"),
    ("orgsh", "Organic / community share of new FTUs", 0.15, PCT, "Paid share = 1 - referral - organic.", "in"),
    ("refcac", "Referral CAC per FTU", "={refbonus}+{kycftu}+{promo}", USD, "", "calc"),
    ("orgcac", "Organic CAC per FTU", "={kycftu}+{promo}", USD, "", "calc"),
    ("cac", "Blended CAC per FTU", "=(1-{refsh}-{orgsh})*{paidcac}+{refsh}*{refcac}+{orgsh}*{orgcac}", USD, "", "out"),
    ("cacngn", "Blended CAC in naira equivalent", "={cac}*{fx}", NGN, "", "calc"),
    ("sec", "C. MONTHLY ECONOMICS PER ACTIVE SENDER (US$)"),
    ("freq", "Transfers per active sender per month", 1.8, NUM, "", "key"),
    ("avg", "Average transfer value", 400, USD, "", "in"),
    ("spread", "FX spread earned (% of value)", 0.012, PCT2, "Margin vs. your liquidity cost of naira.", "key"),
    ("fee", "Flat fee per transfer", 0.50, USD, "", "in"),
    ("payin", "Pay-in cost (% of value; open banking cheaper than cards)", 0.0025, PCT2, "", "in"),
    ("payout", "Payout cost in Nigeria per transfer (NIP/partner)", 0.10, USD, "", "in"),
    ("liq", "Liquidity, treasury and FX hedging cost (% of value)", 0.003, PCT2, "Pre-funding naira and slippage on volatile days.", "in"),
    ("kyt", "Transaction monitoring / compliance per transfer", 0.15, USD, "", "in"),
    ("fraudr", "Fraud and chargeback losses (% of value)", 0.0006, PCT2, "", "in"),
    ("serv", "Support and servicing per active per month", 0.30, USD, "", "in"),
    ("revtx", "Revenue per transfer", "={avg}*{spread}+{fee}", USD, "", "calc"),
    ("ctx", "Contribution per transfer", "={revtx}-{avg}*({payin}+{liq}+{fraudr})-{payout}-{kyt}", USD, "", "calc"),
    ("netrev", "Revenue per active per month", "={revtx}*{freq}", USD, "", "calc"),
    ("take", "Effective take rate on send volume", "=IFERROR({revtx}/{avg},0)", PCT2, "", "calc"),
    ("mc", "Contribution per active sender per month", "={ctx}*{freq}-{serv}", USD, "", "out"),
    ("cm", "Contribution margin % of revenue", "=IFERROR({mc}/{netrev},0)", PCT, "", "calc"),
    ("m0", "Month-0 contribution (first transfer only; promo already in CAC)", "={ctx}-{serv}", USD, "", "calc"),
]
cb_rows += set_vals(outputs("USD"), m1r=0.60, churn=0.035, growth=0.015, horizon=24, target=12)
build_sheet(wb, "2_CrossBorder", "2. Cross-border payments: diaspora remittance sender economics (LemFi/Afriex/Grey-type)", "USD", cb_rows,
            "Month 0 = month of first transfer. Active share = senders transacting that month.")

# ---------------------------------------------------------------- 3. LENDER
ln_rows = [
    ("sec", "A. PAID FUNNEL (₦)"),
    ("cpi", "Cost per install (Android, Nigeria)", 600, NGN, "", "key"),
    ("c1", "Install -> completed application (KYC + application)", 0.40, PCT, "", "in"),
    ("c2", "Approval rate", 0.35, PCT, "Set by credit, not growth. Pushing this up raises losses.", "key"),
    ("c3", "Approved -> loan accepted and disbursed", 0.85, PCT, "", "in"),
    ("chk", "Checks per application (BVN, bureau, device/fraud SDK)", 400, NGN, "", "in"),
    ("sec", "B. CAC"),
    ("media", "Media cost per first-loan borrower", "={cpi}/({c1}*{c2}*{c3})", NGN, "", "calc"),
    ("chkb", "Check cost per first-loan borrower", "={chk}/({c2}*{c3})", NGN, "Rejected applicants still cost you bureau pulls.", "calc"),
    ("paidcac", "Paid CAC per first-loan borrower", "={media}+{chkb}", NGN, "", "out"),
    ("refsh", "Referral share of new borrowers", 0.25, PCT, "", "in"),
    ("refbonus", "Referral bonus per referred borrower (paid after repayment)", 1000, NGN, "Pay on REPAYMENT, never on disbursement.", "in"),
    ("orgsh", "Organic / CRM reactivation share", 0.15, PCT, "", "in"),
    ("cac", "Blended CAC per first-loan borrower", "=(1-{refsh}-{orgsh})*{paidcac}+{refsh}*({refbonus}+{chkb})+{orgsh}*{chkb}", NGN, "", "out"),
    ("sec", "C. FIRST LOAN ECONOMICS (₦)"),
    ("l1", "First loan size", 25000, NGN, "", "in"),
    ("p1", "Price per 30 days, first loan (interest + fees)", 0.15, PCT, "Within FCCPC disclosure rules; show APR honestly.", "in"),
    ("cof", "Cost of funds per month", 0.025, PCT, "≈ 30% per year debt funding.", "in"),
    ("loss1", "Net credit loss rate, first loan (after recoveries)", 0.10, PCT, "THE number. Re-run at 15% and 20%.", "key"),
    ("ops", "Disbursement + collection + servicing per loan", 400, NGN, "Payout, direct debit/GSI, SMS, collections calls.", "in"),
    ("m0", "Month-0 contribution (first loan)", "={l1}*({p1}-{cof}-{loss1})-{ops}", NGN, "", "out"),
    ("sec", "D. REPEAT BORROWER ECONOMICS (₦ per active borrower per month)"),
    ("l2", "Repeat loan size (average)", 60000, NGN, "Limits grow with good repayment.", "in"),
    ("p2", "Price per 30 days, repeat loans", 0.12, PCT, "Lower pricing rewards good borrowers.", "in"),
    ("loss2", "Net credit loss rate, repeat loans", 0.03, PCT, "", "key"),
    ("freq", "Loans per active borrower per month", 0.8, NUM, "", "in"),
    ("netrev", "Revenue per active borrower per month", "={freq}*{l2}*{p2}", NGN, "", "calc"),
    ("mc", "Contribution per active repeat borrower per month", "={freq}*({l2}*({p2}-{cof}-{loss2})-{ops})", NGN, "", "out"),
    ("cm", "Contribution margin % of revenue", "=IFERROR({mc}/{netrev},0)", PCT, "", "calc"),
]
ln_rows += set_vals(outputs("NGN"), m1r=0.55, churn=0.06, growth=0.02, horizon=24, target=6)
build_sheet(wb, "3_Lender", "3. Digital credit-led lender: borrower economics (FairMoney/Carbon-type)", "NGN", ln_rows,
            "Month 0 = first loan. M1 retention = share who repay and take a second loan.")

# ---------------------------------------------------------------- 4. DIGITAL BANK
bk_rows = [
    ("sec", "A. PAID FUNNEL (₦)"),
    ("cpi", "Cost per install (Android, Nigeria)", 700, NGN, "", "key"),
    ("c1", "Install -> signup", 0.50, PCT, "", "in"),
    ("c2", "Signup -> Tier-1 KYC (BVN/NIN) passed", 0.75, PCT, "", "in"),
    ("c3", "KYC -> funded & active (≥ ₦5k in, ≥ 3 debits in 30 days)", 0.45, PCT, "", "key"),
    ("kyc", "KYC cost per signup attempting", 150, NGN, "", "in"),
    ("fund", "Funding incentive per funded user", 500, NGN, "E.g. ₦500 on first ₦5,000 deposit.", "in"),
    ("card", "Debit card issuance + delivery cost", 2000, NGN, "", "in"),
    ("cardup", "Card uptake among new actives", 0.30, PCT, "", "in"),
    ("sec", "B. CAC"),
    ("media", "Media cost per funded active", "={cpi}/({c1}*{c2}*{c3})", NGN, "", "calc"),
    ("kycact", "KYC cost per funded active", "={kyc}/({c2}*{c3})", NGN, "", "calc"),
    ("onb", "Funding incentive + card cost per active", "={fund}+{card}*{cardup}", NGN, "", "calc"),
    ("paidcac", "Paid CAC per funded active", "={media}+{kycact}+{onb}", NGN, "", "out"),
    ("refsh", "Referral share of new actives", 0.35, PCT, "", "in"),
    ("refbonus", "Referral bonus per referred active", 1000, NGN, "Pay on funded + active, not on signup.", "in"),
    ("orgsh", "Organic share of new actives", 0.15, PCT, "", "in"),
    ("cac", "Blended CAC per funded active", "=(1-{refsh}-{orgsh})*{paidcac}+{refsh}*({refbonus}+{kycact}+{onb})+{orgsh}*({kycact}+{onb})", NGN, "", "out"),
    ("sec", "C. MONTHLY ECONOMICS PER ACTIVE ACCOUNT (₦)"),
    ("bal", "Average balance per active", 60000, NGN, "", "key"),
    ("deploy", "Share of deposits deployable (after reserves/liquidity)", 0.70, PCT, "", "in"),
    ("yield", "Annual yield on deployed funds", 0.18, PCT, "T-bills / placements.", "in"),
    ("savsh", "Share of balances in interest-bearing savings", 0.30, PCT, "", "in"),
    ("savr", "Annual interest paid on savings", 0.10, PCT, "", "in"),
    ("spend", "Card spend per active per month", 20000, NGN, "", "in"),
    ("ich", "Interchange earned on card spend", 0.004, PCT2, "", "in"),
    ("bills", "Airtime/data/bills per active per month", 12000, NGN, "", "in"),
    ("billc", "Commission on airtime/bills", 0.02, PCT, "", "in"),
    ("tx", "Outward transfers per active per month", 30, INT, "", "in"),
    ("free", "Free transfers per month", 25, INT, "The most expensive promise in Nigerian banking.", "key"),
    ("txfee", "Fee charged per transfer beyond free tier", 10, NGN, "", "in"),
    ("txcost", "Your average NIP cost per outward transfer", 15, NGN, "", "in"),
    ("credsh", "Share of actives using overdraft/loans", 0.06, PCT, "", "in"),
    ("credc", "Contribution per credit user per month (after losses, CoF)", 3000, NGN, "", "in"),
    ("serv", "SMS/notifications, support, card scheme fees, fraud", 270, NGN, "", "in"),
    ("nii", "Net interest income per active", "={bal}*{deploy}*{yield}/12-{bal}*{savsh}*{savr}/12", NGN, "", "calc"),
    ("fees", "Card, bills and transfer fee income per active", "={spend}*{ich}+{bills}*{billc}+MAX(0,{tx}-{free})*{txfee}", NGN, "", "calc"),
    ("netrev", "Revenue per active per month (NII + fees + credit)", "={nii}+{fees}+{credsh}*{credc}", NGN, "", "calc"),
    ("mc", "Contribution per active per month", "={netrev}-{tx}*{txcost}-{serv}", NGN, "", "out"),
    ("cm", "Contribution margin % of revenue", "=IFERROR({mc}/{netrev},0)", PCT, "", "calc"),
    ("ramp", "Month-0 ramp", 0.5, PCT, "", "in"),
    ("m0", "Month-0 contribution", "={ramp}*{mc}", NGN, "", "calc"),
]
bk_rows += set_vals(outputs("NGN"), m1r=0.60, churn=0.04, growth=0.03, horizon=24, target=12)
build_sheet(wb, "4_DigitalBank", "4. Digital bank: funded active account economics (Kuda-type)", "NGN", bk_rows,
            "Month 0 = month account is funded. Growth = balances and usage deepening among survivors.")

# capture addresses of each sheet (rebuild map cheaply)
def addrmap(rows):
    a, r = {}, 4
    for row in rows:
        if row[0] != "sec":
            a[row[0]] = f"$B${r}"
        r += 1
    return a

MAPS = {
    "1_Rails": addrmap(rails_rows),
    "2_CrossBorder": addrmap(cb_rows),
    "3_Lender": addrmap(ln_rows),
    "4_DigitalBank": addrmap(bk_rows),
}
SHEETS = list(MAPS)
LABELS = ["Rails (₦)", "Cross-border (US$)", "Lender (₦)", "Digital bank (₦)"]
FMTS = [NGN, USD, NGN, NGN]

# ---------------------------------------------------------------- BUDGET TEST
bt = wb.create_sheet("5_Budget_Test")
bt["A1"] = "5. Is the budget enough, and is it profitable to scale?"
bt["A1"].font = TITLE
bt["A2"] = ("Enter current and proposed monthly acquisition spend. CAC rises as spend grows (saturation). "
            "Model: average CAC = current CAC x (proposed / current spend)^b, b = log2(1 + CAC rise per doubling).")
bt["A2"].font = Font(name=FONT, italic=True, color="595959")
bt.column_dimensions["A"].width = 60
for col in "BCDE":
    bt.column_dimensions[col].width = 20
bt.column_dimensions["F"].width = 60
for i, lab in enumerate(LABELS):
    c = bt.cell(4, 2 + i, lab)
    c.font = HDR
    c.fill = HDR_FILL
    c.alignment = Alignment(horizontal="center", wrap_text=True)
bt.cell(4, 1, "Line").font = HDR
bt.cell(4, 1).fill = HDR_FILL
bt.cell(4, 6, "How to read it").font = HDR
bt.cell(4, 6).fill = HDR_FILL

cur_spend = [30000000, 40000, 25000000, 30000000]
prop_spend = [90000000, 120000, 75000000, 60000000]
rise = [0.15, 0.25, 0.20, 0.25]

brow = {}
lines = [
    ("cspend", "Current monthly acquisition spend", cur_spend, "in", "Last 3 months average, all channels."),
    ("pspend", "Proposed monthly acquisition spend", prop_spend, "key", "The budget management is asking about."),
    ("rise", "CAC increase for each doubling of spend", rise, "key", "Measure from your own spend tests; 15-30% is typical in Nigerian paid social/search."),
    ("ccac", "Current blended CAC (from category tab)", "link:cac", "link", ""),
    ("ltv", "LTV per customer (from category tab)", "link:ltv", "link", ""),
    ("maxcac", "Max allowable CAC at target payback (from category tab)", "link:maxcac", "link", ""),
    ("b", "Saturation exponent b", "=LOG(1+{rise},2)", "calc", ""),
    ("acac", "Projected AVERAGE CAC at proposed spend", "={ccac}*({pspend}/{cspend})^{b}", "calc", ""),
    ("mcac", "Projected MARGINAL CAC at proposed spend", "={acac}/(1-{b})", "calc", "Cost of the LAST customer bought. This is what you compare to LTV."),
    ("cust", "New customers per month at proposed spend", "={pspend}/{acac}", "int", ""),
    ("ltvm", "LTV : marginal CAC", "=IFERROR({ltv}/{mcac},0)", "x", "< 1.0x means the last naira destroys value."),
    ("ltva", "LTV : average CAC", "=IFERROR({ltv}/{acac},0)", "x", ""),
    ("smax", "Max efficient monthly spend (marginal CAC = max allowable CAC)", "=IF({maxcac}*(1-{b})<={ccac},0,{cspend}*({maxcac}*(1-{b})/{ccac})^(1/{b}))", "money", "Above this, extra spend pays back slower than target. 0 = even current spend breaches target."),
    ("gap", "Proposed spend vs max efficient spend", "={pspend}-{smax}", "money", "Positive = over-spending; negative = budget is short of what economics allow."),
    ("val", "24-month value created per month of spend (customers x (LTV - avg CAC))", "={cust}*({ltv}-{acac})", "money", ""),
    ("trough", "Peak cash needed for a 12-month programme", "=-MIN({cashcol})", "money", "From the cash table below: the deepest point of cumulative cash."),
    ("be", "Month cumulative programme cash turns positive", '=IF(COUNT({becol})=0,"Beyond 24",MIN({becol}))', "mo", ""),
    ("verdict", "Verdict", '=IF({ltvm}>=3,"SCALE to proposed budget",IF({ltvm}>=1.5,IF({gap}>0,"PARTLY: cap spend near max efficient level","SCALE cautiously, monitor marginal CAC weekly"),"DO NOT SCALE: proposed spend destroys value at the margin"))', "text", ""),
]
r = 5
for key, *_ in lines:
    brow[key] = r
    r += 1

CASH0 = r + 3  # header row of cash table
months = 24
for key, label, val, kind, note in lines:
    rr = brow[key]
    bt.cell(rr, 1, label).font = BOLD if kind in ("text",) or key in ("mcac", "ltvm", "smax", "verdict") else BLACK
    bt.cell(rr, 6, note).font = Font(name=FONT, color="595959", size=9)
    for i, sheet in enumerate(SHEETS):
        col = 2 + i
        L = chr(ord("A") + col - 1)
        c = bt.cell(rr, col)
        refs = {k: f"{L}{brow[k]}" for k in brow}
        refs["cashcol"] = f"{chr(ord('B') + 2*i)}{CASH0+1}:{chr(ord('B') + 2*i)}{CASH0+months}"
        refs["becol"] = f"{chr(ord('C') + 2*i)}{CASH0+1}:{chr(ord('C') + 2*i)}{CASH0+months}"
        if isinstance(val, list):
            c.value = val[i]
            c.font = BLUE
            if kind == "key":
                c.fill = KEY_FILL
        elif val.startswith("link:"):
            c.value = f"='{sheet}'!{MAPS[sheet][val[5:]]}"
            c.font = GREEN
        else:
            c.value = re.sub(r"\{(\w+)\}", lambda m: refs[m.group(1)], val)
            c.font = BLACK
        fmt = {"in": FMTS[i], "key": FMTS[i], "link": FMTS[i], "money": FMTS[i], "int": INT, "x": X, "mo": MO, "text": "@"}.get(kind, FMTS[i])
        if key == "rise":
            fmt = PCT
        if key == "b":
            fmt = "0.000"
        if key in ("acac", "mcac"):
            fmt = FMTS[i]
        c.number_format = fmt
        if key in ("mcac", "ltvm", "smax", "gap", "trough", "be", "verdict", "cust", "val"):
            c.fill = OUT_FILL
        c.alignment = Alignment(wrap_text=True)

# cash table
bt.cell(CASH0 - 1, 1, "12-month programme cash flow: spend the proposed budget for 12 months, collect contribution from every monthly cohort").font = BOLD
bt.cell(CASH0, 1, "Month").font = HDR
bt.cell(CASH0, 1).fill = HDR_FILL
for i, lab in enumerate(LABELS):
    c1 = bt.cell(CASH0, 2 + 2 * i, f"{lab} cumulative cash")
    c2 = bt.cell(CASH0, 3 + 2 * i, f"{lab} breakeven flag")
    for c in (c1, c2):
        c.font = HDR
        c.fill = HDR_FILL
        c.alignment = Alignment(wrap_text=True, horizontal="center")
bt.row_dimensions[CASH0].height = 45
for col in "GHIJ":
    bt.column_dimensions[col].width = 18
for t in range(1, months + 1):
    rr = CASH0 + t
    bt.cell(rr, 1, t).font = BLACK
    for i, sheet in enumerate(SHEETS):
        L = chr(ord("A") + 1 + i)  # budget col of this category
        cc = 2 + 2 * i
        cashL = chr(ord("A") + cc - 1)
        Kr = f"'{sheet}'!$K${COH_FIRST}:$K${COH_LAST}"
        spend = f"IF($A{rr}<=12,{L}${brow['pspend']},0)"
        # contributions in month t come from cohorts acquired in months max(1,t-11)..min(t,12), ages 0..t-1 capped
        # sum of H(age) for ages (t-min(t,12)) .. (t-1) = K(t-1) - K(t-1-min(t,12))
        contrib = (f"{L}${brow['cust']}*(INDEX({Kr},$A{rr})"
                   f"-IF($A{rr}>12,INDEX({Kr},$A{rr}-12),0))")
        prev = f"{cashL}{rr-1}" if t > 1 else "0"
        bt.cell(rr, cc, f"={prev}-{spend}+{contrib}").number_format = FMTS[i]
        flagL = chr(ord("A") + cc)
        prevflag = f"{cashL}{rr-1}" if t > 1 else "-1"
        bt.cell(rr, cc + 1, f'=IF(AND({cashL}{rr}>=0,{prevflag}<0),$A{rr},"")')
bt.cell(CASH0 + months + 2, 1, ("Cohort contribution uses the category tab's cumulative undiscounted contribution (column K). "
                                "Month t collects ages 0..t-1 from every live cohort. Spend stops after month 12.")).font = Font(name=FONT, italic=True, color="595959", size=9)
bt.freeze_panes = "B5"

# ---------------------------------------------------------------- SUMMARY
sm = wb.create_sheet("6_Summary", 1)
sm["A1"] = "Summary: unit economics by category (default inputs)"
sm["A1"].font = TITLE
sm.column_dimensions["A"].width = 46
for col in "BCDE":
    sm.column_dimensions[col].width = 22
for i, lab in enumerate(LABELS):
    c = sm.cell(3, 2 + i, lab)
    c.font = HDR
    c.fill = HDR_FILL
    c.alignment = Alignment(horizontal="center", wrap_text=True)
sm.cell(3, 1, "Metric").font = HDR
sm.cell(3, 1).fill = HDR_FILL
smrows = [("Paid CAC", "paidcac", None), ("Blended CAC", "cac", None),
          ("Net revenue per active per month", "netrev", None),
          ("Contribution per active per month", "mc", None), ("Contribution margin %", "cm", PCT),
          ("Month-1 retention", "m1r", PCT), ("Monthly churn", "churn", PCT),
          ("LTV (discounted, horizon)", "ltv", None), ("LTV : blended CAC", "ltvcac", X), ("LTV : paid CAC", "ltvpaid", X),
          ("Payback, blended (months)", "payback", MO), ("Payback, paid (months)", "paybackpaid", MO),
          ("Target payback (months)", "target", MO), ("Max allowable CAC", "maxcac", None),
          ("CAC headroom", "headroom", PCT), ("Verdict", "verdict", "@")]
for j, (lab, key, fmt) in enumerate(smrows):
    rr = 4 + j
    sm.cell(rr, 1, lab).font = BOLD if key in ("ltvcac", "payback", "verdict") else BLACK
    for i, sheet in enumerate(SHEETS):
        c = sm.cell(rr, 2 + i, f"='{sheet}'!{MAPS[sheet][key]}")
        c.font = GREEN
        c.number_format = fmt or FMTS[i]
        c.alignment = Alignment(wrap_text=True)
sm.row_dimensions[4 + len(smrows) - 1].height = 48
sm.cell(5 + len(smrows), 1, "Budget test (from 5_Budget_Test)").font = BOLD
for j, (lab, key, fmt) in enumerate([("Proposed monthly spend", "pspend", None), ("Marginal CAC at proposed spend", "mcac", None),
                                     ("LTV : marginal CAC", "ltvm", X), ("Max efficient monthly spend", "smax", None),
                                     ("Peak cash for 12-month programme", "trough", None), ("Budget verdict", "verdict", "@")]):
    rr = 6 + len(smrows) + j
    sm.cell(rr, 1, lab)
    for i in range(4):
        L = chr(ord("B") + i)
        c = sm.cell(rr, 2 + i, f"='5_Budget_Test'!{L}{brow[key]}")
        c.font = GREEN
        c.number_format = fmt or FMTS[i]
        c.alignment = Alignment(wrap_text=True)
sm.row_dimensions[6 + len(smrows) + 5].height = 48

# ---------------------------------------------------------------- README
readme.column_dimensions["A"].width = 120
text = [
    ("Nigeria Fintech Growth: Acquisition Unit Economics Model", TITLE),
    ("Companion to the Nigerian Fintech Growth Playbook. Built for a new Head of Growth to answer: is the budget enough, and is it profitable to scale?", None),
    ("", None),
    ("TABS", BOLD),
    ("6_Summary - side-by-side outputs for all four categories and the budget verdicts.", None),
    ("1_Rails - POS / agency banking merchant (Moniepoint/OPay-type). Revenue = net take rate on TPV + float.", None),
    ("2_CrossBorder - diaspora remittance sender (LemFi/Afriex/Grey-type), in US$. Revenue = FX spread + fees.", None),
    ("3_Lender - digital credit-led lender (FairMoney/Carbon-type). Revenue = interest/fees - losses - cost of funds.", None),
    ("4_DigitalBank - funded active account (Kuda-type). Revenue = float NII + card/bills fees + credit - free transfers.", None),
    ("5_Budget_Test - proposed budget vs saturation: marginal CAC, max efficient spend, 12-month programme cash need.", None),
    ("", None),
    ("HOW TO USE", BOLD),
    ("1. Replace every BLUE number with your company's last-90-day actuals. Yellow cells are the levers that move the answer most.", None),
    ("2. Each category tab: A/B = funnel and CAC, C/D = monthly contribution, E = retention, F = outputs. The cohort table (columns E-L) shows one customer month by month.", None),
    ("3. Replace the retention curve with real cohort data once you have 6+ months: overwrite column F of the cohort table.", None),
    ("4. In 5_Budget_Test, enter current spend, the proposed budget, and how much CAC rose last time you doubled spend.", None),
    ("5. Present the Verdict rows, the max efficient spend and the peak cash need to management. Always show a downside case (e.g. +25% CAC, -10pt retention).", None),
    ("", None),
    ("COLOUR CODE: blue text = input; yellow fill = key assumption; black = formula; green text = link to another tab; green fill = output.", None),
    ("Defaults are illustrative 2026 Nigerian-market benchmarks from operating experience, not audited or company-specific data. FX assumed at ₦1,500 per US$1.", None),
    ("Payback = first month where cumulative undiscounted contribution per acquired customer >= CAC. LTV is discounted at the annual rate on each tab.", None),
]
for i, (t, f) in enumerate(text):
    c = readme.cell(1 + i, 1, t)
    c.font = f or Font(name=FONT)
    c.alignment = Alignment(wrap_text=True)

for wsx in wb.worksheets:
    for row in wsx.iter_rows():
        for c in row:
            if c.font and c.font.name != FONT:
                f = c.font
                c.font = Font(name=FONT, bold=f.bold, italic=f.italic, color=f.color, size=f.size)

from openpyxl.workbook.properties import CalcProperties
wb.calculation = CalcProperties(fullCalcOnLoad=True)
wb.save("Nigeria_Fintech_Growth_Unit_Economics.xlsx")
print("saved")
