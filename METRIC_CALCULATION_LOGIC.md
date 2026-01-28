# L2/L3 Insights - Metric Calculation Logic

This document describes how each metric is calculated in the L2/L3 Insights page.

## Data Sources

- **Processed Data**: Each row contains processed transaction data with columns:
  - `CB Txn Id`: Transaction ID extracted from Metadata
  - `Payment Method`: Payment method variant (e.g., "visa", "mc", "mastercard")
  - `Eligibility Level`: Card data level received (from Raw Eligibility Data)
  - `Applied Level`: Level actually applied (extracted from ICSF details)
  - `Interchange Name`: Interchange name extracted from ICSF details
  - `IC%`: Interchange percentage (IC Fees / Total Amount)
  - `Adyen PSP Reference`: PSP reference for the transaction
  - `Merchant ID`: Merchant identifier (from Eligibility Data or Metadata)

## Consolidated Metrics

### 1. **Total Card Txns**
- **Calculation**: `data.length`
- **Logic**: Total count of all processed transactions (distinct CB Txn Ids after filtering)

### 2. **Visa Split**
- **Calculation**: Count of transactions where `Payment Method` contains "visa" (case-insensitive)
- **Logic**: 
  ```javascript
  if (paymentMethod.includes('visa')) {
    visaSplit++;
  }
  ```

### 3. **MC Split**
- **Calculation**: Count of transactions where `Payment Method` contains "mc" or "mastercard" (case-insensitive)
- **Logic**:
  ```javascript
  if (paymentMethod.includes('mc') || paymentMethod.includes('mastercard')) {
    mcSplit++;
  }
  ```

### 4. **Visa Eligible L2**
- **Calculation**: Count of Visa transactions where `Eligibility Level` is L2
- **Logic**: 
  - Normalize eligibility level: checks if it contains "level 2", "l2", or equals "2"
  - Only counts if `paymentMethod.includes('visa')` AND `normEligibility === 'l2'`

### 5. **Visa Applicable L2**
- **Calculation**: Count of Visa transactions where `Applied Level` is L2
- **Logic**:
  - Normalize applied level: checks if it contains "level 2", "l2", or equals "2"
  - Only counts if `paymentMethod.includes('visa')` AND `normApplied === 'l2'`

### 6. **Visa Eligible L3**
- **Calculation**: Count of Visa transactions where `Eligibility Level` is L3
- **Logic**:
  - Normalize eligibility level: checks if it contains "level 3", "l3", or equals "3"
  - Only counts if `paymentMethod.includes('visa')` AND `normEligibility === 'l3'`

### 7. **Visa Applicable L3**
- **Calculation**: Count of Visa transactions where `Applied Level` is L3
- **Logic**:
  - Normalize applied level: checks if it contains "level 3", "l3", or equals "3"
  - Only counts if `paymentMethod.includes('visa')` AND `normApplied === 'l3'`

### 8. **Visa - L1**
- **Calculation**: Count of Visa transactions where `Applied Level` is L1
- **Logic**:
  - Normalize applied level: checks if it contains "level 1", "l1", or equals "1"
  - Only counts if `paymentMethod.includes('visa')` AND `normApplied === 'l1'`

### 9. **MC Eligible L2**
- **Calculation**: Count of Mastercard transactions where `Eligibility Level` is L2
- **Logic**:
  - Normalize eligibility level: checks if it contains "level 2", "l2", or equals "2"
  - Only counts if `paymentMethod.includes('mc') || paymentMethod.includes('mastercard')` AND `normEligibility === 'l2'`

### 10. **MC Applicable L2**
- **Calculation**: Count of Mastercard transactions where `Applied Level` is L2
- **Logic**:
  - Normalize applied level: checks if it contains "level 2", "l2", or equals "2"
  - Only counts if `paymentMethod.includes('mc') || paymentMethod.includes('mastercard')` AND `normApplied === 'l2'`

### 11. **MC Eligible L3**
- **Calculation**: Count of Mastercard transactions where `Eligibility Level` is L3
- **Logic**:
  - Normalize eligibility level: checks if it contains "level 3", "l3", or equals "3"
  - Only counts if `paymentMethod.includes('mc') || paymentMethod.includes('mastercard')` AND `normEligibility === 'l3'`

### 12. **MC Applicable L3**
- **Calculation**: Count of Mastercard transactions where `Applied Level` is L3
- **Logic**:
  - Normalize applied level: checks if it contains "level 3", "l3", or equals "3"
  - Only counts if `paymentMethod.includes('mc') || paymentMethod.includes('mastercard')` AND `normApplied === 'l3'`

### 13. **MC - L1**
- **Calculation**: Count of Mastercard transactions where `Applied Level` is L1
- **Logic**:
  - Normalize applied level: checks if it contains "level 1", "l1", or equals "1"
  - Only counts if `paymentMethod.includes('mc') || paymentMethod.includes('mastercard')` AND `normApplied === 'l1'`

### 14. **Visa Downgrades**
- **Calculation**: Count of Visa transactions where `Interchange Name` contains non-qualified indicators
- **Logic**:
  ```javascript
  if (paymentMethod.includes('visa')) {
    const interchangeName = String(row['Interchange Name'] || '').toUpperCase();
    if (interchangeName.includes('NON-QUALIFIED') || 
        interchangeName.includes('NON QUAL') || 
        interchangeName.includes('NON QL')) {
      visaDowngrades++;
    }
  }
  ```
- **Note**: This identifies Visa transactions with non-qualified interchange rates

### 15. **Count of PSP Reference**
- **Calculation**: Count of unique `Adyen PSP Reference` values
- **Logic**:
  ```javascript
  // Uses a Set to track unique PSP References
  if (pspRef) {
    consolidated.countPspReference.add(pspRef);
  }
  // Final count = consolidated.countPspReference.size
  ```

### 16. **Average of IC%**
- **Calculation**: Average of all non-zero `IC%` values
- **Logic**:
  ```javascript
  // Sum all valid IC% values
  if (!isNaN(icPercent) && icPercent !== 0) {
    consolidated.totalICPercent += icPercent;
    consolidated.validICPercentCount++;
  }
  
  // Calculate average
  averageICPercent = consolidated.validICPercentCount > 0 
    ? (consolidated.totalICPercent / consolidated.validICPercentCount).toFixed(4)
    : '0.0000';
  ```
- **Note**: Only includes transactions where IC% > 0 in the average calculation

## Merchant-Level Metrics

All merchant-level metrics use the same calculation logic as consolidated metrics, but are:
1. **Grouped by Merchant ID**: Transactions are grouped using:
   - Primary: `Merchant ID` from processed data (from Eligibility Data `merchant_id` or Metadata `cb_merchant_id`)
   - Fallback: `Adyen PSP Reference` if Merchant ID is not available

2. **Calculated per Merchant**: Each metric is calculated separately for each merchant group

3. **Average IC% per Merchant**: Same logic as consolidated, but calculated per merchant group

## Level Normalization Logic

The `normalizeLevel` function converts various level formats to a standard format:

```javascript
const normalizeLevel = (level) => {
  if (!level) return '';
  const normalized = level.toLowerCase().trim();
  if (normalized.includes('level 3') || normalized.includes('l3') || normalized === '3') return 'l3';
  if (normalized.includes('level 2') || normalized.includes('l2') || normalized === '2') return 'l2';
  if (normalized.includes('level 1') || normalized.includes('l1') || normalized === '1') return 'l1';
  return '';
};
```

This handles variations like:
- "Level 3", "L3", "3", "level3", "LEVEL 3", etc. → `'l3'`
- "Level 2", "L2", "2", "level2", "LEVEL 2", etc. → `'l2'`
- "Level 1", "L1", "1", "level1", "LEVEL 1", etc. → `'l1'`

## Data Filtering (Applied Before Metrics Calculation)

Before calculating metrics, the data is filtered to include only:
1. **Record Type = 'Settled'**: Only settled transactions
2. **Payment Method exclusion**: Excludes 'ach', 'balanceplatform', 'googlewallet'
3. **ICSF details not null**: Excludes rows where ICSF details is null/empty

These filters are applied during data processing in `L2L3AnalysisPage.js`, so the metrics are calculated on the filtered dataset.

