# Sprint 1 integration handoff

This document coordinates Furkan's implementation and integration contribution
with the architect's API design. It describes planned behavior for the first
release. The API, UI, authentication stub, and exchange-rate stub are not
implemented by this contribution.

## Responsibility boundary

The application owns subscription persistence, ownership checks, lifecycle
rules, monthly-equivalent calculations, and UI/API localization. Token
verification and fixed exchange rates are consumed through documented local
stub boundaries. Payment transactions, identity-provider implementation,
notifications, and live-rate retrieval remain outside this release.

```mermaid
flowchart LR
    User[User] -->|Subscription data, locale, base currency| System[Subscription Tracking System]
    System -->|Owned records and monthly summary| User
    System -->|Bearer token verification| Auth[Local authentication stub]
    Auth -->|Verified user identity| System
    System -->|Currency pair lookup| FX[Fixed exchange-rate stub]
    FX -->|Versioned mock rate| System
```

## Client and API responsibilities

| Concern | Client | API |
| --- | --- | --- |
| Identity | Send `Authorization: Bearer <token>` | Verify the stub token and derive identity from `sub` |
| Ownership | Never send a user ID as resource ownership | Scope every list, read, write, and total to the authenticated user |
| Subscription input | Send numeric price, original currency, cycle, and offset-aware timestamp | Validate the complete request and assign ACTIVE on creation |
| Language | Persist UI locale in local storage and send `Accept-Language` | Localize error title/detail; keep error code stable |
| Base currency | Send `baseCurrency` on summary requests | Default to TRY and convert each ACTIVE monthly equivalent |
| Refresh | Refetch the summary after successful create, update, or delete | Calculate from the current stored subscriptions |
| Display | Format numeric amounts using `Intl.NumberFormat` for the selected locale/currency | Return JSON numbers, never localized price strings |

The UI locale and base currency are independent. A Turkish interface may display
a USD total, and a TRY dashboard may include subscriptions priced in USD or EUR.
The contract accepts `tr-TR` and `en-US`; when the header is omitted it uses
English. Unsupported locale values return 400 in this draft. Full HTTP
language negotiation is a future design decision.

## Currency display

Use `Intl.NumberFormat` with the selected UI locale and the amount's currency.
For subscription rows, use the subscription's original currency; for dashboard
totals, use the summary's returned `baseCurrency`. Changing language does not
change currency or convert the amount.

Use this reference formatter when implementing the UI:

```js
function formatMoney(amount, locale, currency) {
  return new Intl.NumberFormat(locale, {
    style: "currency",
    currency,
    currencyDisplay: "symbol",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(amount);
}
```

| UI locale | Amount currency | Numeric amount | Formatted display |
| --- | --- | ---: | --- |
| `tr-TR` | `TRY` | `1250` | `₺1.250,00` |
| `en-US` | `USD` | `9.99` | `$9.99` |
| `tr-TR` | `USD` | `9.99` | `$9,99` |
| `en-US` | `TRY` | `1250` | `TRY 1,250.00` |

Use `₺1.250,00` consistently for the Turkish TRY example in the report and UI
documentation. Let the formatter determine symbol placement, separators, and
spacing, including non-breaking spaces; do not manually prepend or append a
currency symbol. The mixed-locale examples above show why one symbol position
must not be hard-coded for every locale/currency pair.

Formatting is a display step. API requests and responses keep numeric amounts;
the monthly-equivalent calculation and final-sum rounding below remain the
source of the dashboard value. See the
[Intl.NumberFormat reference](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Intl/NumberFormat/NumberFormat)
for the formatting options.

## Monthly equivalent and mock rates

For each ACTIVE subscription:

```text
monthlyOriginal = price                 when billingCycle = MONTHLY
monthlyOriginal = price / 12            when billingCycle = YEARLY
monthlyBase = monthlyOriginal * tryPerUnit[original] / tryPerUnit[base]
totalMonthlyExpense = roundHalfUp(sum(monthlyBase), 2)
```

Exclude PAUSED and CANCELLED subscriptions. The active count is the number of
ACTIVE records, including a free subscription. Use decimal arithmetic, keep
precision during division/conversion, and round the final sum once. The
renewal month does not restrict the monthly-equivalent calculation.

The fixture [monthly-summary.json](../../api/examples/monthly-summary.json) uses
these synthetic rates, identified as `sprint-1-fixed-v2`:

| Currency | TRY per one unit |
| --- | ---: |
| TRY | 1 |
| USD | 50 |
| EUR | 56 |

These exchange rates are deterministic test fixtures and must not be interpreted
as real market exchange rates.

USD 15.99 per month contributes TRY 799.50. TRY 1200 per year contributes TRY
100 per month. Their consolidated monthly equivalent is TRY 899.50, USD 17.99,
or EUR 16.06, with two ACTIVE subscriptions. The fixture's PAUSED and CANCELLED
records contribute nothing.

## Authentication stub boundary

The local stub is documented in [auth-stub.md](auth-stub.md): fixed opaque test
tokens for two users, no issuer, no signing, and tokens copied from the
documented table. The API must verify tokens rather than trust decoded claims
without verification. Base currency does not come from a required token claim;
it is an explicit summary query parameter.

A missing or invalid token returns 401 and a Bearer challenge. A missing record
and a foreign user's record both return the same 404 problem representation.
Secrets and real personal credentials must not be committed.

## Error and lifecycle behavior

| Situation | HTTP | Stable code |
| --- | ---: | --- |
| Invalid request body or field | 400 | `INVALID_INPUT` |
| Unsupported currency | 400 | `INVALID_CURRENCY` |
| Missing or invalid authentication | 401 | `UNAUTHORIZED` |
| Missing or foreign subscription | 404 | `SUBSCRIPTION_NOT_FOUND` |
| Duplicate subscription name for the same user | 409 | `DUPLICATE_SUBSCRIPTION` |

Use `application/problem+json`. The API error `status` must equal the HTTP
status. Supported-language errors include `Content-Language`. The code remains
the same in Turkish and English. DELETE returns 204 without a body; PATCH to
CANCELLED keeps the record. PATCH is partial, accepts at least one supported
field, and does not use null to clear required data.

## Handoff to later implementation

The report's initial implementation order is subscription creation, then the
monthly summary. This document supplies the contract and calculation examples
for that work. Actual duplicate detection, user isolation, currency conversion,
and UI behavior require backend/UI integration tests when those components
exist; the current contract checks do not prove those runtime behaviors.
