import React, { useState, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import './L2L3AnalysisPage.css';

const L2L3AnalysisPage = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const [applicabilityData, setApplicabilityData] = useState(null);
  const [eligibilityData, setEligibilityData] = useState(null);
  const [processedData, setProcessedData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [applicabilityFile, setApplicabilityFile] = useState(null);
  const [eligibilityFile, setEligibilityFile] = useState(null);

  // Handle refresh from insights page
  useEffect(() => {
    if (location.state?.refreshData && location.state?.applicabilityData && location.state?.eligibilityData) {
      setApplicabilityData(location.state.applicabilityData);
      setEligibilityData(location.state.eligibilityData);
      // Auto-process after setting data
      setTimeout(() => {
        processDataWithData(location.state.applicabilityData, location.state.eligibilityData);
        // If returnToInsights flag is set, navigate back to insights after processing
        if (location.state.returnToInsights) {
          // Wait for processing to complete, then navigate
          setTimeout(() => {
            const processed = JSON.parse(localStorage.getItem('l2l3ProcessedData') || '[]');
            if (processed.length > 0) {
              navigate('/payments/l2l3-insights', { state: { processedData: processed } });
            }
          }, 2000);
        }
      }, 100);
    }
  }, [location.state, navigate]);

  // Improved CSV parsing function
  const parseCSV = (text) => {
    const lines = text.split(/\r?\n/).filter(line => line.trim());
    if (lines.length === 0) return { headers: [], rows: [] };

    // Parse header
    const headerLine = lines[0];
    const headers = [];
    let currentHeader = '';
    let inQuotes = false;
    
    for (let i = 0; i < headerLine.length; i++) {
      const char = headerLine[i];
      if (char === '"') {
        inQuotes = !inQuotes;
      } else if (char === ',' && !inQuotes) {
        headers.push(currentHeader.trim().replace(/^"|"$/g, ''));
        currentHeader = '';
      } else {
        currentHeader += char;
      }
    }
    headers.push(currentHeader.trim().replace(/^"|"$/g, ''));

    // Parse rows
    const rows = [];
    for (let lineIndex = 1; lineIndex < lines.length; lineIndex++) {
      const line = lines[lineIndex];
      if (!line.trim()) continue;

      const values = [];
      let currentValue = '';
      inQuotes = false;
      
      for (let i = 0; i < line.length; i++) {
        const char = line[i];
        if (char === '"') {
          if (inQuotes && line[i + 1] === '"') {
            // Escaped quote
            currentValue += '"';
            i++;
          } else {
            inQuotes = !inQuotes;
          }
        } else if (char === ',' && !inQuotes) {
          values.push(currentValue.trim().replace(/^"|"$/g, ''));
          currentValue = '';
        } else {
          currentValue += char;
        }
      }
      values.push(currentValue.trim().replace(/^"|"$/g, ''));

      // Create row object
      const row = {};
      headers.forEach((header, index) => {
        row[header] = values[index] || '';
      });
      rows.push(row);
    }

    return { headers, rows };
  };

  // Handle file upload
  const handleFileUpload = (file, type) => {
    // Store the file for refresh functionality
    if (type === 'applicability') {
      setApplicabilityFile(file);
    } else {
      setEligibilityFile(file);
    }

    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const text = e.target.result;
        const parsed = parseCSV(text);

        // Store parsed data (don't store raw text in localStorage to avoid quota issues)
        if (type === 'applicability') {
          setApplicabilityData(parsed);
        } else {
          setEligibilityData(parsed);
        }
        setError(null);
      } catch (err) {
        // Only show error for actual parsing errors, not localStorage issues
        if (!err.message.includes('Storage') && !err.message.includes('quota')) {
          setError(`Error parsing ${type} file: ${err.message}`);
        }
      }
    };
    reader.readAsText(file);
  };

  // Refresh function to re-read and re-process files
  const refreshData = () => {
    if (!applicabilityFile || !eligibilityFile) {
      setError('Cannot refresh: Please upload both files first.');
      return;
    }

    // Clear processed data
    setProcessedData(null);
    setError(null);

    // Re-read both files
    const readFile = (file, type) => {
      return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = (e) => {
          try {
            const text = e.target.result;
            const parsed = parseCSV(text);
            resolve(parsed);
          } catch (err) {
            reject(new Error(`Error parsing ${type} file: ${err.message}`));
          }
        };
        reader.onerror = () => reject(new Error(`Error reading ${type} file`));
        reader.readAsText(file);
      });
    };

    setLoading(true);

    Promise.all([
      readFile(applicabilityFile, 'applicability'),
      readFile(eligibilityFile, 'eligibility')
    ])
      .then(([applicabilityParsed, eligibilityParsed]) => {
        setApplicabilityData(applicabilityParsed);
        setEligibilityData(eligibilityParsed);
        setError(null);
        // Automatically process after refresh
        setTimeout(() => {
          processDataWithData(applicabilityParsed, eligibilityParsed);
        }, 100);
      })
      .catch((err) => {
        setError(err.message);
        setLoading(false);
      });
  };

  // Find column name with fuzzy matching (case-insensitive, handles spaces)
  const findColumnName = (headers, targetName) => {
    const normalizedTarget = targetName.toLowerCase().trim();
    for (const header of headers) {
      if (header.toLowerCase().trim() === normalizedTarget) {
        return header;
      }
    }
    // Try partial match
    for (const header of headers) {
      if (header.toLowerCase().includes(normalizedTarget) || normalizedTarget.includes(header.toLowerCase())) {
        return header;
      }
    }
    return null;
  };

  // VLOOKUP function matching Google Sheets behavior
  // VLOOKUP(lookup_value, table_array, col_index_num, range_lookup)
  // col_index_num is 1-based relative to the table_array range
  const vlookup = (lookupValue, lookupArray, headers, startColumnName, colIndexNum) => {
    if (!lookupValue || !lookupArray || lookupArray.length === 0) return '';
    
    // Find the index of the start column (lookup column)
    const startColIndex = headers.findIndex(h => {
      const normalizedH = h.toLowerCase().trim();
      const normalizedTarget = startColumnName.toLowerCase().trim();
      return normalizedH === normalizedTarget || 
             findColumnName([h], startColumnName) !== null;
    });
    
    if (startColIndex === -1) {
      console.warn(`VLOOKUP: Start column "${startColumnName}" not found in headers:`, headers);
      return '';
    }
    
    // Calculate the return column index (col_index_num is 1-based)
    // col_index_num = 1 means return the lookup column itself
    // col_index_num = 2 means return the next column after lookup column
    const returnColIndex = startColIndex + (colIndexNum - 1);
    
    if (returnColIndex < 0 || returnColIndex >= headers.length) {
      console.warn(`VLOOKUP: Return column index ${returnColIndex} out of range. Total columns: ${headers.length}`);
      return '';
    }
    
    const returnColumnName = headers[returnColIndex];
    const lookupColumnName = headers[startColIndex];
    
    // Find matching row
    for (let i = 0; i < lookupArray.length; i++) {
      const row = lookupArray[i];
      const lookupVal = String(row[lookupColumnName] || '').trim();
      const searchVal = String(lookupValue).trim();
      
      if (lookupVal === searchVal) {
        return row[returnColumnName] || '';
      }
    }
    return '';
  };

  // VLOOKUP with specific column names (fuzzy matching) - legacy function
  const vlookupByColumn = (lookupValue, lookupArray, headers, lookupColumn, returnColumn, returnColumnIndex = null) => {
    if (!lookupValue || !lookupArray || lookupArray.length === 0) return '';
    
    const actualLookupCol = findColumnName(headers, lookupColumn);
    if (!actualLookupCol) return '';
    
    // If returnColumnIndex is provided, use it (for duplicate column names)
    let actualReturnCol = null;
    if (returnColumnIndex !== null) {
      actualReturnCol = headers[returnColumnIndex];
    } else {
      actualReturnCol = findColumnName(headers, returnColumn);
    }
    
    if (!actualReturnCol) return '';
    
    for (let i = 0; i < lookupArray.length; i++) {
      const row = lookupArray[i];
      const lookupVal = String(row[actualLookupCol] || '').trim();
      const searchVal = String(lookupValue).trim();
      
      if (lookupVal === searchVal) {
        return row[actualReturnCol] || '';
      }
    }
    return '';
  };

  // Find all indices of a column name (for duplicate columns)
  const findAllColumnIndices = (headers, targetName) => {
    const indices = [];
    const normalizedTarget = targetName.toLowerCase().trim();
    headers.forEach((header, index) => {
      if (header.toLowerCase().trim() === normalizedTarget) {
        indices.push(index);
      }
    });
    return indices;
  };

  // Extract Interchange Name from ICSF using regex
  const extractInterchangeName = (icsfText) => {
    if (!icsfText) return '';
    const regex = /"t":"ic","n":"([^"]+)"/;
    const match = icsfText.match(regex);
    return match ? match[1] : '';
  };

  // Determine Applied Level from ICSF
  const getAppliedLevel = (icsfText) => {
    if (!icsfText) return '';
    const lowerText = String(icsfText).toLowerCase();
    
    if (/lvl3|data rate iii|level3|level 3|product 3|product3|prd3|prd 3/.test(lowerText)) {
      return 'Level 3';
    }
    if (/lvl2|data rate ii|level2|level 2|product 2|product2|prd2|prd 2/.test(lowerText)) {
      return 'Level 2';
    }
    if (/lvl1|data rate i|level1|level 1|product 1|product1|prd1|prd 1/.test(lowerText)) {
      return 'Level 1';
    }
    return '';
  };

  // Extract cb_transaction_id from Metadata JSON column
  const extractCbTransactionId = (metadataText) => {
    if (!metadataText) return '';
    
    try {
      // Try to parse as JSON
      const metadata = typeof metadataText === 'string' ? JSON.parse(metadataText) : metadataText;
      return metadata.cb_transaction_id || metadata.cbTransactionId || '';
    } catch (err) {
      // If not valid JSON, try regex extraction
      const regex = /"cb_transaction_id"\s*:\s*"([^"]+)"/;
      const match = String(metadataText).match(regex);
      if (match) return match[1];
      
      // Try without quotes
      const regex2 = /"cb_transaction_id"\s*:\s*([^,}\]]+)/;
      const match2 = String(metadataText).match(regex2);
      if (match2) return match2[1].trim().replace(/^"|"$/g, '');
      
      return '';
    }
  };

  // Extract cb_merchant_id from Metadata JSON column
  const extractCbMerchantId = (metadataText) => {
    if (!metadataText) return '';
    
    try {
      // Try to parse as JSON
      const metadata = typeof metadataText === 'string' ? JSON.parse(metadataText) : metadataText;
      return metadata.cb_merchant_id || metadata.cbMerchantId || '';
    } catch (err) {
      // If not valid JSON, try regex extraction
      const regex = /"cb_merchant_id"\s*:\s*"([^"]+)"/;
      const match = String(metadataText).match(regex);
      if (match) return match[1];
      
      // Try without quotes
      const regex2 = /"cb_merchant_id"\s*:\s*([^,}\]]+)/;
      const match2 = String(metadataText).match(regex2);
      if (match2) return match2[1].trim().replace(/^"|"$/g, '');
      
      return '';
    }
  };

  // Pre-process applicability data to extract Trn_id and Merchant ID from Metadata
  const preprocessApplicabilityData = (data) => {
    if (!data || !data.rows) return data;
    
    const metadataCol = findColumnName(data.headers, 'Metadata');
    if (!metadataCol) return data; // No Metadata column found
    
    // Add extracted Trn_id and Merchant ID as the first columns
    const processedHeaders = ['Trn_id', 'Merchant ID (from Metadata)', ...data.headers];
    
    // Add extracted Trn_id and Merchant ID to each row
    const processedRows = data.rows.map(row => {
      const metadataValue = row[metadataCol] || '';
      const extractedTrnId = extractCbTransactionId(metadataValue);
      const extractedMerchantId = extractCbMerchantId(metadataValue);
      return {
        'Trn_id': extractedTrnId, // First column (Column A)
        'Merchant ID (from Metadata)': extractedMerchantId, // Second column
        ...row // Rest of the columns
      };
    });
    
    return {
      headers: processedHeaders,
      rows: processedRows
    };
  };

  // Process the data (internal function that accepts data parameters)
  const processDataWithData = (appData, eligData) => {
    if (!appData || !eligData) {
      setError('Please upload both files before processing.');
      setLoading(false);
      return;
    }

    setLoading(true);
    setError(null);

    try {
      // Pre-process applicability data to extract Trn_id (CB Txn Id) from Metadata column
      const processedApplicabilityData = preprocessApplicabilityData(appData);
      
      // Global filter based on criteria:
      // 1. Global Card Brand is not null
      // 2. Record Type = 'Settled'
      // 3. ICSF details is not null/empty
      const filteredRows = processedApplicabilityData.rows.filter(row => {
        const globalCardBrand = String(row['Global Card Brand'] || '').trim();
        const recordType = String(row['Record Type'] || '').trim();
        const icsfDetails = String(row['ICSF details'] || '').trim();
        
        // Exclude if Global Card Brand is null/empty
        if (!globalCardBrand || globalCardBrand === '' || globalCardBrand === 'null') {
          return false;
        }
        
        // Include only rows where Record Type is 'Settled'
        if (recordType !== 'Settled') {
          return false;
        }
        
        // Exclude if ICSF details is null/empty
        if (!icsfDetails || icsfDetails === '' || icsfDetails === 'null') {
          return false;
        }
        
        return true;
      });
      
      // Create filtered data object
      const filteredApplicabilityData = {
        headers: processedApplicabilityData.headers,
        rows: filteredRows
      };
      
      // Create a map for quick lookup: CB Txn Id -> Applicability Data row (from filtered data)
      const cbTxnIdToApplicabilityRow = {};
      filteredApplicabilityData.rows.forEach(row => {
        const cbTxnId = String(row['Trn_id'] || '').trim();
        if (cbTxnId) {
          // Only store first occurrence of each distinct CB Txn Id
          if (!cbTxnIdToApplicabilityRow[cbTxnId]) {
            cbTxnIdToApplicabilityRow[cbTxnId] = row;
          }
        }
      });

      // Create a map for quick lookup: CB Txn Id -> Eligibility Data row (for eligibility level, etc.)
      const cbTxnIdToEligibilityRow = {};
      const eligibilityHeaders = eligData.headers;
      eligData.rows.forEach(row => {
        const cbTxnId = String(row.id || '').trim();
        if (cbTxnId) {
          cbTxnIdToEligibilityRow[cbTxnId] = row;
        }
      });

      // Create a map for quick lookup: Store (from Applicability) -> Eligibility Data row (for cb_site lookup)
      const storeToEligibilityRow = {};
      eligData.rows.forEach(row => {
        const merchantId = String(row.merchant_id || '').trim();
        if (merchantId) {
          // Store the row keyed by merchant_id (which matches Store from Applicability)
          if (!storeToEligibilityRow[merchantId]) {
            storeToEligibilityRow[merchantId] = row;
          }
        }
      });

      // Create a map for quick lookup: Adyen PSP Reference -> Applicability Data row
      // (for VLOOKUPs using PSP Reference for Payment Method and ICSF)
      // Use filtered data for this map
      const pspRefToApplicabilityRow = {};
      filteredApplicabilityData.rows.forEach(row => {
        const pspRef = String(row['Psp Reference'] || '').trim();
        if (pspRef) {
          // Store the first occurrence (VLOOKUP returns first match)
          if (!pspRefToApplicabilityRow[pspRef]) {
            pspRefToApplicabilityRow[pspRef] = row;
          }
        }
      });

      // Get all distinct CB Txn Ids from filtered data and process all of them
      const distinctCbTxnIds = Object.keys(cbTxnIdToApplicabilityRow);
      const rowsToProcess = distinctCbTxnIds.map(cbTxnId => cbTxnIdToApplicabilityRow[cbTxnId]);
      
      const processed = rowsToProcess.map((applicabilityRow) => {
        const applicabilityHeaders = filteredApplicabilityData.headers;

        // CB Txn Id - from Raw Applicability Data, extracted from Metadata column
        const cbTxnId = String(applicabilityRow['Trn_id'] || '').trim();

        // Get corresponding Eligibility Data row
        const eligibilityRow = cbTxnIdToEligibilityRow[cbTxnId] || {};

        // Get Store value from Raw Applicability Data (for the row with this CB Txn Id)
        const storeValue = String(applicabilityRow['Store'] || '').trim();

        // VLOOKUP: Store (from Applicability) → merchant_id (in Eligibility) → cb_site (from Eligibility)
        // Use Store value to find matching row in Eligibility Data where merchant_id = Store
        let cbSite = '';
        let region = '';
        let merchantIdFromEligibilityCol = '';
        
        if (storeValue) {
          // VLOOKUP: Find row in Eligibility Data where merchant_id = Store value
          const eligibilityRowByStore = storeToEligibilityRow[storeValue];
          if (eligibilityRowByStore) {
            // Get cb_site from the matched row
            cbSite = String(eligibilityRowByStore['cb_site'] || '').trim();
            region = String(eligibilityRowByStore['region'] || '').trim();
            merchantIdFromEligibilityCol = String(eligibilityRowByStore['merchant_id'] || '').trim();
          }
        }

        // Get Merchant ID - from Eligibility Data (merchant_id) or from Metadata (cb_merchant_id)
        // This is kept for backward compatibility, but cb_site will be used for grouping
        const merchantIdFromEligibility = eligibilityRow['merchant_id'] || '';
        const merchantIdFromMetadata = applicabilityRow['Merchant ID (from Metadata)'] || '';
        const merchantId = merchantIdFromEligibility || merchantIdFromMetadata;

        // Adyen PSP Reference - VLOOKUP CB Txn Id → Psp Reference in Raw Applicability Data
        // Since we're already on the row with this CB Txn Id, get it directly
        const adyenPspReference = applicabilityRow['Psp Reference'] || '';

        // Payment Method - VLOOKUP Adyen PSP Reference → Payment Method Variant in Raw Applicability Data
        // Find the row where Psp Reference matches (VLOOKUP behavior - first match)
        let paymentMethod = '';
        if (adyenPspReference) {
          // Try the map first
          let pspRefRow = pspRefToApplicabilityRow[adyenPspReference];
          // If not found in map, search directly in filtered data
          if (!pspRefRow) {
            const normalizedPspRef = String(adyenPspReference).trim();
            for (let i = 0; i < filteredApplicabilityData.rows.length; i++) {
              const row = filteredApplicabilityData.rows[i];
              const rowPspRef = String(row['Psp Reference'] || '').trim();
              if (rowPspRef === normalizedPspRef) {
                pspRefRow = row;
                break;
              }
            }
          }
          if (pspRefRow) {
            paymentMethod = pspRefRow['Payment Method Variant'] || '';
          }
        }

        // ICSF - VLOOKUP Adyen PSP Reference → ICSF details in Raw Applicability Data
        // Find the row where Psp Reference matches (VLOOKUP behavior - first match)
        let icsf = '';
        if (adyenPspReference) {
          // Try the map first
          let pspRefRow = pspRefToApplicabilityRow[adyenPspReference];
          // If not found in map, search directly in filtered data
          if (!pspRefRow) {
            const normalizedPspRef = String(adyenPspReference).trim();
            for (let i = 0; i < filteredApplicabilityData.rows.length; i++) {
              const row = filteredApplicabilityData.rows[i];
              const rowPspRef = String(row['Psp Reference'] || '').trim();
              if (rowPspRef === normalizedPspRef) {
                pspRefRow = row;
                break;
              }
            }
          }
          if (pspRefRow) {
            icsf = pspRefRow['ICSF details'] || '';
          }
        }
        
        // Interchange Name - Extract from ICSF using regex
        const interchangeName = extractInterchangeName(icsf);

        // Eligibility Level - VLOOKUP CB Txn Id → received_card_data in Raw Eligibility Data
        const eligibilityLevel = eligibilityRow['received_card_data'] || '';

        // Applied Level - Extract from ICSF using regex
        const appliedLevel = getAppliedLevel(icsf);

        // IC Fees - VLOOKUP CB Txn Id → Interchange (SC) in Raw Applicability Data
        // Since we're already on the row with this CB Txn Id, get it directly
        let icFees = '0';
        const interchangeCol = 'Interchange (SC)';
        if (applicabilityRow[interchangeCol] !== undefined && 
            applicabilityRow[interchangeCol] !== null && 
            applicabilityRow[interchangeCol] !== '') {
          icFees = String(applicabilityRow[interchangeCol]);
        }

        // Total Amount - VLOOKUP CB Txn Id → Main Amount in Raw Applicability Data
        const totalAmount = applicabilityRow['Main Amount'] || '0';

        // IC% - Safe division: IC Fees / Total Amount
        const icFeesNum = parseFloat(String(icFees).replace(/[^0-9.-]/g, '')) || 0;
        const totalAmountNum = parseFloat(String(totalAmount).replace(/[^0-9.-]/g, '')) || 0;
        const icPercent = totalAmountNum !== 0 ? (icFeesNum / totalAmountNum) * 100 : 0;

        // Refusal Reason - VLOOKUP CB Txn Id → refusal_reason in Raw Eligibility Data
        const refusalReason = eligibilityRow['refusal_reason'] || '';

        // Warning Reason - VLOOKUP CB Txn Id → warning_reasons in Raw Eligibility Data
        const warningReason = eligibilityRow['warning_reasons'] || '';

        // Extracted Interchange Name (same as Interchange Name)
        const extractedInterchangeName = interchangeName;

        // Global Card Brand - from Raw Applicability Data
        const globalCardBrand = applicabilityRow['Global Card Brand'] || '';

        return {
          'CB Txn Id': cbTxnId,
          'Merchant ID': merchantId, // Merchant ID from Eligibility Data or Metadata (for backward compatibility)
          'Store': storeValue, // Store value from Raw Applicability Data
          'Adyen PSP Reference': adyenPspReference,
          'Payment Method': paymentMethod,
          'Global Card Brand': globalCardBrand, // Add Global Card Brand
          'ICSF': icsf,
          'Interchange Name': interchangeName,
          'Eligibility Level': eligibilityLevel,
          'Applied Level': appliedLevel,
          'IC%': isNaN(icPercent) ? '' : icPercent.toFixed(4),
          'Refusal Reason': refusalReason,
          'Warning Reason': warningReason,
          'IC Fees': icFees,
          'Total Amount': totalAmount,
          'Extracted Interchange Name': extractedInterchangeName,
          'Region': region,
          'Merchant ID (from Eligibility)': merchantIdFromEligibilityCol,
          'cb_site': cbSite // cb_site from VLOOKUP: Store → merchant_id → cb_site
        };
      });

      setProcessedData(processed);
      
      // Store in localStorage for insights page
      localStorage.setItem('l2l3ProcessedData', JSON.stringify(processed));
      
      // Store raw file text for refresh functionality
      if (applicabilityFile && eligibilityFile) {
        const readFileText = (file) => {
          return new Promise((resolve) => {
            const reader = new FileReader();
            reader.onload = (e) => resolve(e.target.result);
            reader.onerror = () => resolve('');
            reader.readAsText(file);
          });
        };
        
        // Try to store file text in localStorage for insights page refresh (gracefully handle quota errors)
        Promise.all([
          readFileText(applicabilityFile),
          readFileText(eligibilityFile)
        ]).then(([applicabilityText, eligibilityText]) => {
          try {
            localStorage.setItem('l2l3ApplicabilityFileText', applicabilityText);
            localStorage.setItem('l2l3EligibilityFileText', eligibilityText);
          } catch (storageError) {
            // Silently handle localStorage quota errors - files are already in memory
            console.warn('Could not store file text in localStorage (quota exceeded). Files remain in memory for refresh.');
          }
        });
      }
      } catch (err) {
        // Only show error for actual processing errors, not localStorage issues
        if (!err.message.includes('Storage') && !err.message.includes('quota')) {
          setError(`Error processing data: ${err.message}`);
        }
      } finally {
      setLoading(false);
    }
  };

  // Process the data (public function that uses state)
  const processData = () => {
    if (!applicabilityData || !eligibilityData) {
      setError('Please upload both files before processing.');
      return;
    }
    processDataWithData(applicabilityData, eligibilityData);
  };

  // Download processed data as CSV
  const downloadCSV = () => {
    if (!processedData || processedData.length === 0) return;

    const headers = Object.keys(processedData[0]);
    const csvContent = [
      headers.join(','),
      ...processedData.map(row => 
        headers.map(header => {
          const value = row[header] || '';
          // Escape quotes and wrap in quotes if contains comma or quote
          if (value.includes(',') || value.includes('"') || value.includes('\n')) {
            return `"${String(value).replace(/"/g, '""')}"`;
          }
          return value;
        }).join(',')
      )
    ].join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    const url = URL.createObjectURL(blob);
    link.setAttribute('href', url);
    link.setAttribute('download', 'L2_L3_Analysis_Results.csv');
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="l2l3-analysis-page">
      <div className="page-header">
        <h1>L2/L3 Analysis</h1>
        <p>Upload Raw Applicability Data and Raw Eligibility Data files to generate analysis</p>
      </div>

      {error && (
        <div className="error-message">
          <span className="error-icon">⚠️</span>
          <span>{error}</span>
        </div>
      )}

      <div className="upload-section">
        <div className="upload-links-column">
          <div className="download-link-card">
            <h4>Download Raw Applicability Data</h4>
            <a 
              href="https://ca-live.adyen.com/ca/ca/reports/details.shtml?reportCode=S3B-UEx34QX5cMTpxQnVaOydtZnAoJUAmLElTJixlaXtNZSVNP1ks" 
              target="_blank" 
              rel="noopener noreferrer"
              className="download-link"
            >
              📥 Adyen Report
            </a>
          </div>
          
          <div className="download-link-card">
            <h4>Download Raw Eligibility Data</h4>
            <a 
              href="https://docs.google.com/spreadsheets/d/1mFajdI1X3tXgxOaZcGGpr7NOsrjhjk5vB1PAKfg2hi4/edit?pli=1&gid=1999582812#gid=1999582812" 
              target="_blank" 
              rel="noopener noreferrer"
              className="download-link"
            >
              📥 Google Sheets
            </a>
          </div>
        </div>

        <div className="upload-files-column">
          <div className="upload-card">
            <h3>Raw Applicability Data</h3>
            <input
              type="file"
              accept=".csv"
              onChange={(e) => {
                if (e.target.files[0]) {
                  handleFileUpload(e.target.files[0], 'applicability');
                }
              }}
              className="file-input"
            />
            {applicabilityData && (
              <div className="file-info">
                <span className="file-status success">✓ Uploaded</span>
                <span className="file-details">
                  {applicabilityData.rows.length} rows, {applicabilityData.headers.length} columns
                </span>
              </div>
            )}
          </div>

          <div className="upload-card">
            <h3>Raw Eligibility Data</h3>
            <input
              type="file"
              accept=".csv"
              onChange={(e) => {
                if (e.target.files[0]) {
                  handleFileUpload(e.target.files[0], 'eligibility');
                }
              }}
              className="file-input"
            />
            {eligibilityData && (
              <div className="file-info">
                <span className="file-status success">✓ Uploaded</span>
                <span className="file-details">
                  {eligibilityData.rows.length} rows, {eligibilityData.headers.length} columns
                </span>
              </div>
            )}
          </div>
        </div>
      </div>

      {applicabilityData && eligibilityData && (
        <div className="process-section">
          <button 
            onClick={processData} 
            className="process-button"
            disabled={loading}
          >
            {loading ? 'Processing...' : 'Process Data'}
          </button>
          <button 
            onClick={refreshData} 
            className="refresh-button"
            disabled={loading || !applicabilityFile || !eligibilityFile}
            title="Re-read files and refresh data"
          >
            {loading ? 'Refreshing...' : 'Refresh'}
          </button>
        </div>
      )}

      {processedData && processedData.length > 0 && (
        <div className="results-section">
          <div className="results-header">
            <h2>Processed Results Preview</h2>
            <div className="header-actions">
              <button 
                onClick={() => navigate('/payments/l2l3-insights', { state: { processedData } })}
                className="insights-button"
              >
                View Insights
              </button>
              <button onClick={downloadCSV} className="download-button">
                Download CSV
              </button>
            </div>
          </div>
          <div className="results-table-container">
            <table className="results-table">
              <thead>
                <tr>
                  <th>CB Txn Id</th>
                  <th>Merchant ID</th>
                  <th>cb_site</th>
                  <th>Adyen PSP Reference</th>
                  <th>Payment Method</th>
                  <th>Global Card Brand</th>
                  <th>ICSF</th>
                  <th>Interchange Name</th>
                  <th>Eligibility Level</th>
                  <th>Applied Level</th>
                  <th>IC%</th>
                  <th>Refusal Reason</th>
                  <th>Warning Reason</th>
                  <th>IC Fees</th>
                  <th>Total Amount</th>
                  <th>Extracted Interchange Name</th>
                </tr>
              </thead>
              <tbody>
                {processedData.slice(0, 100).map((row, index) => (
                  <tr key={index}>
                    <td>{row['CB Txn Id']}</td>
                    <td>{row['Merchant ID']}</td>
                    <td>{row['cb_site'] || 'N/A'}</td>
                    <td>{row['Adyen PSP Reference']}</td>
                    <td>{row['Payment Method']}</td>
                    <td>{row['Global Card Brand']}</td>
                    <td className="icsf-cell" title={row['ICSF']}>
                      {row['ICSF'].length > 50 ? row['ICSF'].substring(0, 50) + '...' : row['ICSF']}
                    </td>
                    <td>{row['Interchange Name']}</td>
                    <td>{row['Eligibility Level']}</td>
                    <td>{row['Applied Level']}</td>
                    <td>{row['IC%']}</td>
                    <td>{row['Refusal Reason']}</td>
                    <td>{row['Warning Reason']}</td>
                    <td>{row['IC Fees']}</td>
                    <td>{row['Total Amount']}</td>
                    <td>{row['Extracted Interchange Name']}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            {processedData.length > 100 && (
              <div className="results-footer">
                Showing first 100 rows of {processedData.length} total distinct transactions
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default L2L3AnalysisPage;

