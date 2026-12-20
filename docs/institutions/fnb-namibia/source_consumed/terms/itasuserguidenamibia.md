---
status: reference
owner: Platform lead
last_reviewed: 2026-11-17
doc_id: fnb_terms_itasuserguidenamibia
tier: tier_a_fees_legal
audience: personal
topic_code: fees_legal
bian_business_area: Reference Data
bian_service_domain: Product Management
handoff: FNB Contact Centre 061 299 2222 or nearest branch
surface_id:
  - surface.knowledge_answer
source_note: itasuserguidenamibia (extract consumed into the sandbox corpus)
crawled_at: 2026-11-17
currency_code: NAD
legal_basis: ETA_4_2019
chunk_hint: heading; FAQ Q+A together; tables whole; 300-500 tokens
embed: true
---
# itasuserguidenamibia

Source: `ITASUserGuideNamibia` (binary sha256-12 `bd84881357c6`, 7 pages), extracted with pdftotext in reading order. Full document text.

Namibia
Integrated Tax
Administration
System (ITAS)
Validation Rules

Integrated Tax Administration System (ITAS) Validation Rules
The Taxpayer Reference Number (TRN) Specifications outlined below are designed to facilitate the
referencing of Payments to the Government of the Republic of Namibia from Taxpayers. This TRN must
always be used for any tax payment made in respect of the Inland Revenue Department (IRD) to Bank
of Namibia where the Ministry of Finance bank account is held.
The validation rules for the TRN are provided hereunder and are to be implemented at each of the
commercial banks in Namibia. From the Ministry of Finance perspective, these changes will result in a
significant reduction in unknown payments and improve the automated reconciliation of unallocated
payments.
Important Note:
To allow for enough processing time, payments to the Inland Revenue Department that are created
using the reference detail fields on the Public Recipient List must be submitted and fully authorised
on Online Banking Enterprise™ by no later than 13h00 Monday to Friday and 08H30 on Saturdays.
No processing on Sundays and public holidays Transactions posted on Sundays and public holidays
will only be processed on the following Monday or business day if that Monday is a public
holiday. Failure to do so will result in payments not reflecting on time and this might lead to Penalty
Fees being incurred.
All payments are to be made to the following IRD accounts held at Bank of Namibia and must conform
to the reference validation requirements.
IRD Bank Account Name

Bank
Account
Number (Value)

Receiver of Revenue – Main Account

165001

Receiver of Revenue – VAT Account

165060

NOTE: The Receiver of Revenue Amnesty Account was closed on the 29th of November 2019 and is
therefore no longer available on Online Banking or Online Banking Enterprise™.
The Taxpayer Reference Number (TRN) comprises of five (5) parameters as illustrated in the
table below:
1. Payment Type
2. Inland Revenue Department (IRD) Registration Office Code
3. Taxpayer Identification Number (TIN)
4. Tax Type
5. Tax Period

ITAS Validation Rules

2

1. Payment Type
Description

Digits

Example

This represents the method used to make the tax payment.

1 Digit

1050709649913201805

Description

Digits

Example

This code represents the Regional Office of the IRD at which the
Taxpayer is registered.

2 Digits

In this example the Regional
Office is "Otjiwarongo
Regional Office" - "05":

All payment references must commence with a "1".
This field will always be "1".
Enter a "1" in the reference field.

2.

Inland Revenue Department (IRD) Registration Office Code

Please identify the correct registration office in the table below
and enter the corresponding 2-digit value in the reference field.
IRD Registration Office

3.

1050709649913201805

Value

Head Office

00

Large Taxpayer Office

01

Windhoek Regional Office

02

Oshakati Regional Office

03

Walvis Bay Regional Office

04

Otjiwarongo Regional Office

05

Keetmanshoop Regional Office

06

Rundu Regional Office

07

Katima Mulilo Regional Office

08

Taxpayer Identification Number (TIN)

Description

Digits

Example

This is the Taxpayer Identification Number (TIN) as registered at
the Inland Revenue Department.

8 Digits

In this example the "TIN" is
"070996499":

Enter the TIN in the reference field.

ITAS Validation Rules

1050709649913201805

3

4.

Tax Type

Description

Digits

Example

This is the 2-digit value that identifies the type of tax that is being
paid.

2 Digits

In this example the Tax Type
is "Tax on Royalties" - "13":

Identify the correct Tax Type Code in the table below and enter
the corresponding 2-digit value in the reference field.

Full list of Tax Type

Tax Type

Descriptions

Code

1050709649913201805

Value

Income Tax

ITX

11

Non-Resident Shareholders Tax

NRST

12

Tax on Royalties

TOR

13

Employee Tax

ETX

14

Value Added Tax

VAT

15

Value Added Tax Import Account

VIA

16

Withholding Tax on Interest

WTI

17

Withholding Tax on Services

WTS

18

Withholding Tax on Unit Trusts

WTU

19

VAT Import on Services

VIA

50

Transfer Duty

TFD

51

Stamp Duty

STD

52

Land Tax

LAT

53

Company Annual Duty

CAD

54

Lloyds Tax

LTX

55

Licence Duty

LID

56

Important Note:
There are two types of Tax Payments:
1.

Tax Account Payments

2.

Tax Period Payments
a.

Tax Type 11 – Income Tax

b. All other Tax Types
The table below summarises the Tax Type Codes and their respective values for both Tax Account and Tax
Period payments to the Inland Revenue Department's Main Account and VAT Account respectively.

ITAS Validation Rules

4

It is imperative that you enter the correct 2-digit value for the respective payment type (Tax Account or Tax
Period) when making payments to the Inland Revenue Department:

Main Account: 165001
Option 1:

5.

VAT Account: 165060

Option 2:

Option 2:

Option 1:

Tax Account Payment Tax Period Payment

Tax Account Payment Tax Period Payment

Code

Code

Value

Code

Value

Value

Code

Value

ITX

11

ITX

11

VAT

15

VAT

15

NRST

12

NRST

12

VIA

16

VIA

16

TOR

13

TOR

13

VIS

50

ETX

14

ETX

14

WTI

17

WTI

17

WTS

18

WTS

18

WTU

19

WTU

19

TFD

51

STD

52

LAT

53

CAD

54

LTX

55

LID

56

Tax Period

Description

Digits

Example

This field represents the tax period for which the payment is
made.

6 Digits

Refer to the examples
below for each type of Tax
Period Payment.

Different tax types have different tax periods.
Tax Payment Type

Tax Period =

Tax Account Payment

999999

Tax Period Payment

ccyymm

Income Tax Payment

ccyy+2-digit Tax Period Value

ITAS Validation Rules

5

Tax Account Payment

6 Digits

Tax Account Payments are noted as “999999”

In this example, we are
using an Account
Payment for May 2018:
1050709649913999999

Tax Period Payment – General Taxes:
For all Tax Period Payments, except for tax type 11 (Income
Tax), the Tax Period will be populated "ccyy" and "month
number".
Tax Types

Month

6 Digits

In this example, we are
using a Tax Period
Payment for May 2018:
1050709649913201805

Tax Period
Value

Non-Resident Shareholders Tax
Tax on Royalties
Employee Tax
Value Added Tax
Value Added Tax Import Account
Withholding Tax on Interest
Withholding Tax on Services
Withholding Tax on Unit Trusts

January

01

February

02

March

03

April

04

May

05

June

06

July

07

August

08

September

09

October

10

November

11

December

12

Tax Period Payment - Tax Type 11 (Income Tax):
All period payments for Tax Type 11 (Income Tax), will be
populated "ccyy" and the 2-digit value from the "Tax Period
Value" table below.
Tax Type

Description

Income Tax First Provisional Period Payment

Tax Period
Value
01

Second Provisional Period Payment

02

Final Income Tax Payment

00

ITAS Validation Rules

6

6 Digits

In this example, we are
using a Tax Period Payment
for a Tax Type of 11
(Income Tax), "Final
Income Tax" - "00", for the
Tax Period of May 2018.
1050709649911201800

Tax Period Summary:
A 'ccyy' value ranges from 1970 to <current YEAR + 1 Year>
A month is recorded as 2 digits; i.e. January would be recorded as “01”.
Tax Type

Position 1 - 4

Position 5 - 6

Example

Tax Account
Payment

9999

99

Account Payments
= “9999”

Account Payments
= “99”

In this example, we are using an
Account Payment for May 2018:

A valid century and
year.
“ccyy”
e.g. 2018

A valid month with
leading zeroes.
“mm”
e.g. "05" for May

In this example, we are using a Tax
Period Payment for Tax on Royalties for
May 2018:

A valid century and
year.
“ccyy”
e.g. 2018

2-digit Tax Period
Value

In this example, we are using a Tax
Period Payment for a Tax Type of 11
(Income Tax), "Final Income Tax" - "00",
for the Tax Period of May 2018.

Tax Period
Payment – General
Taxes

Tax Period
Payment - Income
Tax Payment

1050709649913999999

1050709649913201805

1050709649911201800

ITAS Validation Rules

7
