import React, { useState, useEffect, useMemo, useRef } from 'react';
import './RiskRegisterPage.css';
import { 
    LayoutGrid, List, Plus, Edit, Trash2, X as CloseIcon, Info, Activity, 
    AlertTriangle, Clock, Eye, Upload, ChevronLeft, ChevronRight, ChevronsLeft, 
    ChevronsRight, FileDown, FileUp, PieChart, BarChart2 
} from 'lucide-react';
import jsPDF from 'jspdf';
import 'jspdf-autotable';

// --- MOCK DATA & CONFIGURATION ---
const initialRisksData = [
    {
        "Risk ID": "202506-T1",
        "Category": "Technology",
        "Risk": "Single Point of Failure in Auth Service",
        "Description": "The primary authentication service has no redundancy. A complete failure would result in a total platform outage for all customers.",
        "Likelihood": "Low",
        "Impact": "Very High",
        "Risk Score": "High",
        "Risk Strategy": "Mitigate",
        "Identified On": "2025-06-10",
        "Current Controls": "Basic monitoring on service uptime.",
        "Effectiveness": "Low",
        "Recommended Controls": "Implement a geo-redundant, failover authentication service. Conduct quarterly failure simulation drills.",
        "Residual Risk": "Medium",
        "Risk Owner": "CTO Office",
        "Current Status": "Open",
        "Target Resolution Date": "2025-12-31",
        "Review Frequency": "Quarterly",
        "Last Updated": "2025-06-10",
        "Updated By": "B. Sagar",
        "Notes / Recommendations": "Initial budget for failover service has been approved. Awaiting vendor selection."
    }
];

const riskCategories = ['Financial', 'Operational', 'Technology', 'Compliance', 'Strategic', 'Reputational', 'Business and Finance', 'Other'];
const riskStatuses = ['Open', 'In Progress', 'Mitigated', 'Closed', 'Accepted'];

const initialNewRiskState = {
    "Risk ID": "", "Category": "Technology", "Risk": "", "Description": "",
    "Likelihood": "Medium", "Impact": "Medium", "Risk Score": "Medium",
    "Risk Strategy": "Mitigate", "Identified On": new Date().toISOString().split('T')[0],
    "Current Controls": "", "Effectiveness": "Not Assessed", "Recommended Controls": "",
    "Residual Risk": "Medium", "Risk Owner": "", "Current Status": "Open",
    "Target Resolution Date": "", "Review Frequency": "Annually", "Last Updated": new Date().toISOString().split('T')[0],
    "Updated By": "", "Notes / Recommendations": ""
};

/**
 * Generates a risk ID based on the new format: `YYYYMM-ABBR<COUNT>`
 */
const generateRiskId = (newRisk, allRisks) => {
    const date = newRisk["Identified On"] ? new Date(newRisk["Identified On"]) : new Date();
    const validDate = isNaN(date.getTime()) ? new Date() : date;
    const year = validDate.getFullYear();
    const month = String(validDate.getMonth() + 1).padStart(2, '0');
    const category = newRisk["Category"] || "GENERIC";
    const categoryAbbr = category.split(' ').map(w => w[0]).join('').toUpperCase();
    const categoryRegex = new RegExp(`^\\d{6}-${categoryAbbr}(\\d+)$`);
    let maxCount = 0;
    allRisks.forEach(risk => {
        const match = risk["Risk ID"].match(categoryRegex);
        if (match) {
            const count = parseInt(match[1], 10);
            if (count > maxCount) maxCount = count;
        }
    });
    return `${year}${month}-${categoryAbbr}${maxCount + 1}`;
};

/**
 * A robust CSV parser that handles quoted fields, including those with commas and newlines.
 * This parser iterates character by character to maintain state.
 * @param {string} text - The raw text content of the CSV file.
 * @returns {Array<Object>} An array of objects representing the CSV rows.
 */
const parseCSV = (text) => {
    // Normalize line endings to LF and trim trailing whitespace/newlines
    text = text.replace(/\r\n/g, '\n').replace(/\r/g, '\n').trim();

    const result = [];
    let currentRow = [];
    let currentField = '';
    let inQuotedField = false;

    for (let i = 0; i < text.length; i++) {
        const char = text[i];

        if (inQuotedField) {
            if (char === '"') {
                // Check for escaped quote ("")
                if (i + 1 < text.length && text[i + 1] === '"') {
                    currentField += '"';
                    i++; // Skip the next quote
                } else {
                    inQuotedField = false;
                }
            } else {
                currentField += char;
            }
        } else {
            switch (char) {
                case ',':
                    currentRow.push(currentField);
                    currentField = '';
                    break;
                case '\n':
                    currentRow.push(currentField);
                    result.push(currentRow);
                    currentRow = [];
                    currentField = '';
                    break;
                case '"':
                    if (currentField.length === 0) {
                        inQuotedField = true;
                    } else {
                        // Treat quote as a literal character if not at the start of a field
                        currentField += char;
                    }
                    break;
                default:
                    currentField += char;
            }
        }
    }
    // Add the last field and row
    currentRow.push(currentField);
    result.push(currentRow);
    
    if (result.length < 2) {
        return [];
    }

    const header = result[0].map(h => h.trim());
    const dataRows = result.slice(1);

    return dataRows.map(row => {
        if (row.length > header.length) {
           // Handle cases where a comma in a non-quoted field splits it
           const newRow = row.slice(0, header.length -1);
           newRow.push(row.slice(header.length - 1).join(','));
           row = newRow;
        }

        const obj = {};
        header.forEach((key, index) => {
            obj[key] = row[index] || '';
        });
        return obj;
    }).filter(obj => obj && Object.values(obj).some(v => v)); // Filter out any empty rows
};


export default function RiskRegisterPage() {
    // --- STATE MANAGEMENT ---
    const [allRisks, setAllRisks] = useState(() => {
        try {
            const savedRisks = localStorage.getItem('riskRegisterData');
            return savedRisks ? JSON.parse(savedRisks) : initialRisksData;
        } catch (error) {
            console.error("Failed to parse risks from localStorage", error);
            return initialRisksData;
        }
    });

    const [activeView, setActiveView] = useState('list');
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [editingRisk, setEditingRisk] = useState(null);
    const [viewingRisk, setViewingRisk] = useState(null);
    const [matrixCellRisks, setMatrixCellRisks] = useState(null);
    const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);

    const [searchTerm, setSearchTerm] = useState('');
    const [categoryFilter, setCategoryFilter] = useState('All');
    const [statusFilter, setStatusFilter] = useState('All');
    const [showAllColumns, setShowAllColumns] = useState(false);
    
    const [selectedRows, setSelectedRows] = useState(new Set());
    const [currentPage, setCurrentPage] = useState(1);
    const [rowsPerPage, setRowsPerPage] = useState(10);
    
    const [importConflicts, setImportConflicts] = useState([]);
    const fileInputRef = useRef(null);
    const [showExportOptions, setShowExportOptions] = useState(false);
    const exportRef = useRef(null);

    // --- EFFECTS ---
    useEffect(() => {
        localStorage.setItem('riskRegisterData', JSON.stringify(allRisks));
    }, [allRisks]);

    useEffect(() => {
        setCurrentPage(1);
    }, [searchTerm, categoryFilter, statusFilter, rowsPerPage]);

    useEffect(() => {
        const handleClickOutside = (event) => {
            if (exportRef.current && !exportRef.current.contains(event.target)) {
                setShowExportOptions(false);
            }
        };
        document.addEventListener("mousedown", handleClickOutside);
        return () => document.removeEventListener("mousedown", handleClickOutside);
    }, [exportRef]);

    // --- DATA DERIVATION & MEMOIZATION ---
    const filteredRisks = useMemo(() => {
        return allRisks.filter(risk => {
            const lowerSearchTerm = searchTerm.toLowerCase();
            const matchesSearch = searchTerm 
                ? (risk["Risk"]?.toLowerCase().includes(lowerSearchTerm) || 
                   risk["Risk ID"]?.toLowerCase().includes(lowerSearchTerm) || 
                   risk["Description"]?.toLowerCase().includes(lowerSearchTerm))
                : true;
            const matchesCategory = categoryFilter !== 'All' ? risk["Category"] === categoryFilter : true;
            const matchesStatus = statusFilter !== 'All' ? risk["Current Status"] === statusFilter : true;
            return matchesSearch && matchesCategory && matchesStatus;
        });
    }, [allRisks, searchTerm, categoryFilter, statusFilter]);

    const paginatedRisks = useMemo(() => {
        const startIndex = (currentPage - 1) * rowsPerPage;
        return filteredRisks.slice(startIndex, startIndex + rowsPerPage);
    }, [filteredRisks, currentPage, rowsPerPage]);

    const summaryMetrics = useMemo(() => ({
        totalRisks: allRisks.length,
        highRisks: allRisks.filter(r => r["Risk Score"] === 'High' || r["Risk Score"] === 'Very High').length,
        mediumRisks: allRisks.filter(r => r["Risk Score"] === 'Medium').length,
        openRisks: allRisks.filter(r => r["Current Status"] === 'Open').length,
        overdueActions: allRisks.filter(r => r["Target Resolution Date"] && new Date(r["Target Resolution Date"]) < new Date() && r["Current Status"] !== 'Closed').length,
    }), [allRisks]);
    
    const uniqueFilterOptions = useMemo(() => ({
        categories: [...new Set(allRisks.map(r => r["Category"]).filter(Boolean))].sort(),
        statuses: [...new Set(allRisks.map(r => r["Current Status"]).filter(Boolean))].sort(),
    }), [allRisks]);

    // --- MODAL & FORM HANDLERS ---
    const openModalForNew = () => { setEditingRisk({ ...initialNewRiskState }); setIsModalOpen(true); };
    const openModalForEdit = (risk) => { setEditingRisk(risk); setIsModalOpen(true); };
    const openModalForView = (risk) => { setViewingRisk(risk); };
    const closeModal = () => {
        setIsModalOpen(false); setEditingRisk(null); setViewingRisk(null);
        setMatrixCellRisks(null); setImportConflicts([]); setIsDeleteModalOpen(false);
    };

    const handleSaveRisk = (e) => {
        e.preventDefault();
        const riskToSave = { ...editingRisk };

        if (!riskToSave["Risk"] || !riskToSave["Risk Owner"]) {
            alert('Risk Title and Risk Owner are mandatory.');
            return;
        }

        riskToSave["Last Updated"] = new Date().toISOString().split('T')[0];
        if(!riskToSave["Updated By"]) riskToSave["Updated By"] = "System";

        if (riskToSave["Risk ID"] && allRisks.some(r => r['Risk ID'] === riskToSave['Risk ID'])) { // Editing
            setAllRisks(allRisks.map(r => (r["Risk ID"] === riskToSave["Risk ID"] ? riskToSave : r)));
        } else { // Creating
            const newRiskWithId = { ...riskToSave, "Risk ID": riskToSave["Risk ID"] || generateRiskId(riskToSave, allRisks) };
            setAllRisks([newRiskWithId, ...allRisks]);
        }
        closeModal();
    };

    const handleDelete = (riskId) => {
        if (window.confirm(`Are you sure you want to delete risk ${riskId}?`)) {
            setAllRisks(allRisks.filter(r => r["Risk ID"] !== riskId));
        }
    };
    
    const handleBulkDelete = (justification) => {
        console.log(`Bulk Deleting ${selectedRows.size} risks. Justification: ${justification}`);
        setAllRisks(allRisks.filter(risk => !selectedRows.has(risk["Risk ID"])));
        setSelectedRows(new Set());
        closeModal();
    };

    const handleSelectAll = (e) => setSelectedRows(e.target.checked ? new Set(paginatedRisks.map(r => r["Risk ID"])) : new Set());
    const handleSelectRow = (riskId) => {
        const newSelection = new Set(selectedRows);
        newSelection.has(riskId) ? newSelection.delete(riskId) : newSelection.add(riskId);
        setSelectedRows(newSelection);
    };

    const exportData = (format) => {
        const doc = new jsPDF({ orientation: 'landscape' });
        const columns = Object.keys(initialNewRiskState);
        const rows = filteredRisks.map(risk => columns.map(col => risk[col] || ''));

        if (format === 'pdf') {
            doc.text("Risk Register Report", 14, 16);
            doc.autoTable({ head: [columns], body: rows, startY: 20, styles: { fontSize: 5 } });
            doc.save('risk-register.pdf');
        } else if (format === 'csv') {
            const csvContent = [columns.join(','), ...rows.map(row => row.map(v => `"${String(v).replace(/"/g, '""')}"`).join(','))].join('\n');
            const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
            const link = document.createElement("a");
            link.href = URL.createObjectURL(blob);
            link.download = 'risk-register.csv';
            document.body.appendChild(link);
            link.click();
            document.body.removeChild(link);
        }
        setShowExportOptions(false);
    };

    const handleFileImport = (event) => {
        const file = event.target.files[0];
        if (!file) return;
        const reader = new FileReader();
        reader.onload = (e) => {
            try {
                const text = e.target.result;
                const importedRisks = parseCSV(text); // Use the new robust parser

                if (importedRisks.length === 0) {
                    throw new Error("CSV has no data rows or could not be parsed.");
                }

                const existingIds = new Set(allRisks.map(r => r['Risk ID']));
                const conflicts = importedRisks.filter(ir => ir['Risk ID'] && existingIds.has(ir['Risk ID']));
                const newRisks = importedRisks.filter(ir => !ir['Risk ID'] || !existingIds.has(ir['Risk ID']));

                if (conflicts.length > 0) {
                    setImportConflicts(conflicts.map(imported => ({
                        imported,
                        existing: allRisks.find(r => r['Risk ID'] === imported['Risk ID'])
                    })));
                } 
                
                if (newRisks.length > 0) {
                    setAllRisks(prev => [...prev, ...newRisks]);
                }

                if (conflicts.length === 0 && newRisks.length > 0) {
                    alert(`Successfully imported ${newRisks.length} new risks!`);
                } else if (newRisks.length > 0 || conflicts.length > 0) {
                     alert(`Import complete. ${newRisks.length} new risks added. Please resolve the ${conflicts.length} conflicts.`);
                } else if (conflicts.length === 0 && newRisks.length === 0) {
                     alert('No new risks found to import.');
                }
            } catch (error) { 
                alert(`Error processing CSV file: ${error.message}`); 
            }
        };
        reader.readAsText(file);
        event.target.value = '';
    };

    const handleConflictResolution = (resolutions) => {
        const risksToUpdate = [];
        importConflicts.forEach(conflict => {
            if (resolutions[conflict.existing['Risk ID']] === 'update') {
                risksToUpdate.push(conflict.imported);
            }
        });
        const updatedRisks = allRisks.map(risk => risksToUpdate.find(r => r['Risk ID'] === risk['Risk ID']) || risk);
        setAllRisks(updatedRisks);
        closeModal();
    };
    
    const renderListView = () => (
        <>
            <div className="filter-bar card">
                <div className="filter-item search-filter"><label>Search</label><input type="text" placeholder="Search ID, Title, or Description..." value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} /></div>
                <div className="filter-item"><label>Category</label><select value={categoryFilter} onChange={(e) => setCategoryFilter(e.target.value)}><option value="All">All Categories</option>{uniqueFilterOptions.categories.map(cat => <option key={cat} value={cat}>{cat}</option>)}</select></div>
                <div className="filter-item"><label>Status</label><select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}><option value="All">All Statuses</option>{uniqueFilterOptions.statuses.map(stat => <option key={stat} value={stat}>{stat}</option>)}</select></div>
            </div>
            
            <div className="risk-content-area card">
                <div className="table-header">
                    <div className="table-actions">
                        {selectedRows.size > 0 && (
                            <button onClick={() => setIsDeleteModalOpen(true)} className="action-button bulk-delete-button">
                                <Trash2 size={16} /> Delete Selected ({selectedRows.size})
                            </button>
                        )}
                    </div>
                    <button className="toggle-columns-btn" onClick={() => setShowAllColumns(!showAllColumns)}><Eye size={16}/> {showAllColumns ? 'Condensed View' : 'Detailed View'}</button>
                </div>
                <div className="table-responsive">
                    <table className="risk-register-table">
                        <thead>
                            <tr>
                                <th><input type="checkbox" onChange={handleSelectAll} checked={paginatedRisks.length > 0 && selectedRows.size === paginatedRisks.length} /></th>
                                <th>Risk ID</th>
                                <th>Risk</th>
                                {showAllColumns && <th>Description</th>}
                                <th>Category</th>
                                <th>Likelihood</th>
                                <th>Impact</th>
                                <th>Risk Score</th>
                                <th>Risk Owner</th>
                                <th>Current Status</th>
                                {showAllColumns && <>
                                    <th>Risk Strategy</th><th>Identified On</th><th>Current Controls</th><th>Effectiveness</th><th>Recommended Controls</th><th>Residual Risk</th>
                                    <th>Target Resolution Date</th><th>Review Frequency</th><th>Last Updated</th><th>Updated By</th><th>Notes / Recommendations</th>
                                </>}
                                <th>Actions</th>
                            </tr>
                        </thead>
                        <tbody>
                            {paginatedRisks.length > 0 ? (
                                paginatedRisks.map(risk => (
                                <tr key={risk["Risk ID"]} className={selectedRows.has(risk["Risk ID"]) ? 'selected-row' : ''}>
                                    <td><input type="checkbox" checked={selectedRows.has(risk["Risk ID"])} onChange={() => handleSelectRow(risk["Risk ID"])} /></td>
                                    <td><button className="id-link" onClick={() => openModalForView(risk)}>{risk["Risk ID"]}</button></td>
                                    <td className="risk-title-cell">{risk["Risk"]}</td>
                                    {showAllColumns && <td className="risk-title-cell">{risk["Description"]}</td>}
                                    <td>{risk["Category"]}</td>
                                    <td>{risk.Likelihood}</td>
                                    <td>{risk.Impact}</td>
                                    <td><span className={`risk-level-badge risk-level-${risk["Risk Score"]?.toLowerCase()}`}>{risk["Risk Score"]}</span></td>
                                    <td>{risk["Risk Owner"]}</td>
                                    <td><span className={`status-badge status-${risk["Current Status"]?.toLowerCase().replace(/ /g, '-')}`}>{risk["Current Status"]}</span></td>
                                    {showAllColumns && (<>
                                        <td>{risk["Risk Strategy"]}</td><td>{risk["Identified On"]}</td><td className="risk-title-cell">{risk["Current Controls"]}</td><td>{risk["Effectiveness"]}</td>
                                        <td className="risk-title-cell">{risk["Recommended Controls"]}</td><td>{risk["Residual Risk"]}</td><td>{risk["Target Resolution Date"]}</td><td>{risk["Review Frequency"]}</td>
                                        <td>{risk["Last Updated"]}</td><td>{risk["Updated By"]}</td><td className="risk-title-cell">{risk["Notes / Recommendations"]}</td>
                                    </>)}
                                    <td className="actions-cell">
                                        <button title="Edit" onClick={() => openModalForEdit(risk)} className="action-button edit-button"><Edit size={14}/></button>
                                        <button title="Delete" onClick={() => handleDelete(risk["Risk ID"])} className="action-button delete-button"><Trash2 size={14}/></button>
                                    </td>
                                </tr>
                                ))
                            ) : ( <tr><td colSpan={showAllColumns ? 22 : 10} className="no-data-message">No risks match the current filters.</td></tr> )}
                        </tbody>
                    </table>
                </div>
                <PaginationControls currentPage={currentPage} setCurrentPage={setCurrentPage} rowsPerPage={rowsPerPage} setRowsPerPage={setRowsPerPage} totalRows={filteredRisks.length} />
            </div>
        </>
    );

    const renderMatrixView = () => <RiskMatrix risks={allRisks} onCellClick={(risks) => setMatrixCellRisks(risks)} />;
    const renderSummaryView = () => <SummaryDashboard risks={allRisks} />;

    return (
        <div className="risk-register-page">
            <input type="file" accept=".csv" ref={fileInputRef} onChange={handleFileImport} style={{ display: 'none' }} />
            
            <header className="page-header-alt">
                <h2>Risk Register</h2>
                <div className="view-toggle">
                    <button onClick={() => setActiveView('summary')} className={activeView === 'summary' ? 'active' : ''}><PieChart size={16}/> Summary</button>
                    <button onClick={() => setActiveView('matrix')} className={activeView === 'matrix' ? 'active' : ''}><LayoutGrid size={16}/> Matrix</button>
                    <button onClick={() => setActiveView('list')} className={activeView === 'list' ? 'active' : ''}><List size={16}/> List</button>
                    <div className="header-actions">
                        <button onClick={() => fileInputRef.current.click()} className="action-button import-button"><FileUp size={16}/> Import</button>
                        <div className="export-dropdown-container" ref={exportRef}>
                            <button onClick={() => setShowExportOptions(prev => !prev)} className="action-button export-toggle-button"><FileDown size={16}/> Export</button>
                            {showExportOptions && (
                                <div className="export-options">
                                    <button onClick={() => exportData('csv')} className="export-option-button">CSV</button>
                                    <button onClick={() => exportData('pdf')} className="export-option-button">PDF</button>
                                </div>
                            )}
                        </div>
                        <button onClick={openModalForNew} className="action-button add-new-button"><Plus size={16}/> New Risk</button>
                    </div>
                </div>
            </header>
            
            <main>
                {activeView === 'list' && renderListView()}
                {activeView === 'matrix' && renderMatrixView()}
                {activeView === 'summary' && renderSummaryView()}
            </main>

            {isModalOpen && editingRisk && <RiskFormModal risk={editingRisk} onSave={handleSaveRisk} onClose={closeModal} />}
            {viewingRisk && <ViewRiskModal risk={viewingRisk} onClose={closeModal} onEdit={() => { closeModal(); openModalForEdit(viewingRisk); }} />}
            {matrixCellRisks && <MatrixCellModal risks={matrixCellRisks} onClose={closeModal} onView={openModalForView} onEdit={openModalForEdit}/>}
            {importConflicts.length > 0 && <ImportConflictModal conflicts={importConflicts} onResolve={handleConflictResolution} onClose={closeModal}/>}
            {isDeleteModalOpen && <BulkDeleteModal count={selectedRows.size} onConfirm={handleBulkDelete} onClose={closeModal} />}
        </div>
    );
}

// --- SUB-COMPONENTS ---

const PaginationControls = ({ currentPage, setCurrentPage, rowsPerPage, setRowsPerPage, totalRows }) => {
    const totalPages = Math.ceil(totalRows / rowsPerPage);
    const startItem = totalRows > 0 ? (currentPage - 1) * rowsPerPage + 1 : 0;
    const endItem = Math.min(currentPage * rowsPerPage, totalRows);

    return (
        <div className="pagination-controls">
            <div className="rows-per-page-selector"><span>Rows:</span><select value={rowsPerPage} onChange={(e) => setRowsPerPage(Number(e.target.value))}>{[10, 20, 50, 100].map(size => <option key={size} value={size}>{size}</option>)}</select></div>
            <span className="pagination-info">
                Page {totalPages === 0 ? 0 : currentPage} of {totalPages} ({startItem > endItem ? 0 : startItem}-{endItem} of {totalRows})
            </span>
            <div className="pagination-buttons">
                <button onClick={() => setCurrentPage(1)} disabled={currentPage <= 1}><ChevronsLeft size={18} /></button>
                <button onClick={() => setCurrentPage(c => c - 1)} disabled={currentPage <= 1}><ChevronLeft size={18} /></button>
                <button onClick={() => setCurrentPage(c => c + 1)} disabled={currentPage >= totalPages}><ChevronRight size={18} /></button>
                <button onClick={() => setCurrentPage(totalPages)} disabled={currentPage >= totalPages}><ChevronsRight size={18} /></button>
            </div>
        </div>
    );
};

const riskMatrixConfig = {
  impact: ['1 - Negligible', '2 - Minor', '3 - Moderate', '4 - Major', '5 - Extreme'],
  likelihood: ['1 - Rare', '2 - Unlikely', '3 - Possible', '4 - Likely', '5 - Almost Certain']
};

// --- Also update RiskMatrix component mapping logic:

const RiskMatrix = ({ risks, onCellClick }) => {
  const impactOrder = riskMatrixConfig.impact;
  const likelihoodOrder = [...riskMatrixConfig.likelihood].reverse();

  const matrixData = useMemo(() => {
    const grid = Array(5).fill(null).map(() => Array(5).fill(null).map(() => []));
    risks.forEach(risk => {
      const impactIndex = impactOrder.indexOf(risk.Impact);
      const likelihoodIndex = likelihoodOrder.indexOf(risk.Likelihood);
      if (impactIndex !== -1 && likelihoodIndex !== -1) {
        grid[likelihoodIndex][impactIndex].push(risk);
      }
    });
    return grid;
  }, [risks]);

  const getCellClass = (i, j) => {
    const level = i + j;
    if (level >= 6) return 'cell-high';
    if (level >= 3) return 'cell-medium';
    return 'cell-low';
  };

  return (
    <div className="risk-matrix-container card">
      <h3>Risk Matrix View</h3>
      <div className="risk-matrix">
        <div className="matrix-y-axis-label"><span>Likelihood</span></div>
        <div className="matrix-y-axis">
          {likelihoodOrder.map(l => <div key={l}>{l}</div>)}
        </div>
        <div className="matrix-grid">
          {matrixData.map((row, i) =>
            row.map((cellRisks, j) => (
              <button
                key={`${i}-${j}`}
                className={`matrix-cell ${getCellClass(i, j)} ${cellRisks.length === 0 ? 'cell-empty' : ''}`}
                onClick={() => cellRisks.length > 0 && onCellClick(cellRisks)}
                disabled={cellRisks.length === 0}
              >
                {cellRisks.length > 0 && (
                  <span className="risk-count" title={`${cellRisks.length} risk(s)`}>{cellRisks.length}</span>
                )}
              </button>
            ))
          )}
        </div>
        <div className="matrix-x-axis-label"><span>Impact</span></div>
        <div className="matrix-x-axis">
          {impactOrder.map(i => <div key={i}>{i}</div>)}
        </div>
      </div>
    </div>
  );
};




const SummaryDashboard = ({ risks }) => {
    const chartData = useMemo(() => {
        const data = { byCategory: {}, byOwner: {}, byLikelihood: {}, byImpact: {}, byLevel: {} };
        risks.forEach(risk => {
            data.byCategory[risk['Category']] = (data.byCategory[risk['Category']] || 0) + 1;
            data.byOwner[risk['Risk Owner']] = (data.byOwner[risk['Risk Owner']] || 0) + 1;
            data.byLikelihood[risk.Likelihood] = (data.byLikelihood[risk.Likelihood] || 0) + 1;
            data.byImpact[risk.Impact] = (data.byImpact[risk.Impact] || 0) + 1;
            data.byLevel[risk['Risk Score']] = (data.byLevel[risk['Risk Score']] || 0) + 1;
        });
        data.byCategory = Object.entries(data.byCategory).sort((a, b) => b[1] - a[1]);
        data.byOwner = Object.entries(data.byOwner).sort((a, b) => b[1] - a[1]);
        return data;
    }, [risks]);

    return (
        <div className="summary-dashboard"><div className="dashboard-grid">
            <BarChartWidget title="Risks by Category" data={chartData.byCategory} /><BarChartWidget title="Risks by Owner" data={chartData.byOwner} />
            <DonutChartWidget title="Risks by Likelihood" data={chartData.byLikelihood} total={risks.length} /><DonutChartWidget title="Risks by Impact" data={chartData.byImpact} total={risks.length} />
            <DonutChartWidget title="Risks by Level" data={chartData.byLevel} total={risks.length} />
        </div></div>
    );
};

const BarChartWidget = ({ title, data }) => {
    const maxValue = Math.max(...data.map(d => d[1]), 1);
    return (
        <div className="chart-widget card">
            <h4 className="chart-title">{title}</h4>
            <div className="bar-chart">{data.length > 0 ? data.map(([label, value]) => (
                <div className="bar-item" key={label}><div className="bar-label" title={label}>{label}</div>
                    <div className="bar-wrapper"><div className="bar" style={{ width: `${(value / maxValue) * 100}%` }}></div></div>
                    <div className="bar-value">{value}</div>
                </div>)) : <p className='no-data-message'>No data</p>}
            </div>
        </div>
    );
};

const DonutChartWidget = ({ title, data, total }) => {
    const colors = ['#3b82f6', '#f59e0b', '#ef4444', '#22c55e', '#8b5cf6', '#ec4899'];
    let cumulativePercent = 0;
    const gradients = Object.entries(data).map(([key, value], index) => {
        const percent = (value / total) * 100;
        const color = colors[index % colors.length];
        const start = cumulativePercent;
        cumulativePercent += percent;
        return `${color} ${start}% ${cumulativePercent}%`;
    }).join(', ');

    return (
        <div className="chart-widget card">
            <h4 className="chart-title">{title}</h4>
            <div className="donut-chart-container">{total > 0 ? (<>
                <div className="donut-chart" style={{ background: `conic-gradient(${gradients})` }}><div className="donut-hole">{total}</div></div>
                <div className="donut-legend">{Object.entries(data).map(([key, value], index) => (
                    <div className="legend-item" key={key}><span className="legend-dot" style={{ backgroundColor: colors[index % colors.length] }}></span>
                    <span>{key}: {value} ({(value / total * 100).toFixed(1)}%)</span></div>))}
                </div></>) : <p className='no-data-message'>No data</p>}
            </div>
        </div>
    );
};

// --- MODAL COMPONENTS ---

const RiskFormModal = ({ risk, onSave, onClose }) => {
    const [currentRisk, setCurrentRisk] = useState(risk);
    const handleChange = (e) => setCurrentRisk(prev => ({ ...prev, [e.target.name]: e.target.value }));

    return (
        <div className="modal-overlay"><div className="modal-content risk-modal wide">
            <div className="modal-header"><h3>{risk["Risk ID"] ? 'Edit Risk' : 'Add New Risk'}</h3><button onClick={onClose} className="close-modal-btn"><CloseIcon size={20} /></button></div>
            <form onSubmit={(e) => { e.preventDefault(); onSave(currentRisk); }} className="risk-form">
                <div className="form-group full-width"><label>Risk*</label><input name="Risk" value={currentRisk["Risk"]} onChange={handleChange} required /></div>
                <div className="form-group full-width"><label>Description</label><textarea name="Description" value={currentRisk["Description"]} onChange={handleChange} rows="3" /></div>
                
                <div className="form-group"><label>Category</label><select name="Category" value={currentRisk["Category"]} onChange={handleChange}>{riskCategories.map(c => <option key={c} value={c}>{c}</option>)}</select></div>
                <div className="form-group"><label>Risk Owner*</label><input name="Risk Owner" value={currentRisk["Risk Owner"]} onChange={handleChange} required /></div>
                <div className="form-group"><label>Identified On</label><input type="date" name="Identified On" value={currentRisk["Identified On"]} onChange={handleChange} /></div>

                <div className="form-group"><label>Likelihood</label><select name="Likelihood" value={currentRisk["Likelihood"]} onChange={handleChange}>{riskMatrixConfig.likelihood.map(l => <option key={l} value={l}>{l}</option>)}</select></div>
                <div className="form-group"><label>Impact</label><select name="Impact" value={currentRisk["Impact"]} onChange={handleChange}>{riskMatrixConfig.impact.map(i => <option key={i} value={i}>{i}</option>)}</select></div>
                <div className="form-group"><label>Risk Score</label><input name="Risk Score" value={currentRisk["Risk Score"]} onChange={handleChange} /></div>
                
                <div className="form-group full-width"><label>Current Controls</label><textarea name="Current Controls" value={currentRisk["Current Controls"]} onChange={handleChange} rows="2" /></div>
                <div className="form-group full-width"><label>Recommended Controls</label><textarea name="Recommended Controls" value={currentRisk["Recommended Controls"]} onChange={handleChange} rows="2" /></div>
                
                <div className="form-group"><label>Effectiveness</label><input name="Effectiveness" value={currentRisk["Effectiveness"]} onChange={handleChange} /></div>
                <div className="form-group"><label>Residual Risk</label><input name="Residual Risk" value={currentRisk["Residual Risk"]} onChange={handleChange} /></div>
                <div className="form-group"><label>Risk Strategy</label><input name="Risk Strategy" value={currentRisk["Risk Strategy"]} onChange={handleChange} /></div>

                <div className="form-group"><label>Current Status</label><select name="Current Status" value={currentRisk["Current Status"]} onChange={handleChange}>{riskStatuses.map(s => <option key={s} value={s}>{s}</option>)}</select></div>
                <div className="form-group"><label>Target Resolution Date</label><input type="date" name="Target Resolution Date" value={currentRisk["Target Resolution Date"]} onChange={handleChange} /></div>
                <div className="form-group"><label>Review Frequency</label><input name="Review Frequency" value={currentRisk["Review Frequency"]} onChange={handleChange} /></div>

                <div className="form-group full-width"><label>Notes / Recommendations</label><textarea name="Notes / Recommendations" value={currentRisk["Notes / Recommendations"]} onChange={handleChange} rows="2" /></div>
                
                <div className="form-group"><label>Last Updated</label><input type="date" name="Last Updated" value={currentRisk["Last Updated"]} onChange={handleChange} readOnly /></div>
                <div className="form-group"><label>Updated By</label><input name="Updated By" value={currentRisk["Updated By"]} onChange={handleChange} /></div>

                <div className="modal-actions full-width"><button type="submit" className="action-button approve-button">Save Changes</button><button type="button" onClick={onClose} className="action-button cancel-button">Cancel</button></div>
            </form>
        </div></div>
    );
};

const ViewRiskModal = ({ risk, onClose, onEdit }) => (
    <div className="modal-overlay"><div className="modal-content risk-modal wide">
        <div className="modal-header"><h3>Risk Details: {risk["Risk ID"]}</h3><button onClick={onClose} className="close-modal-btn"><CloseIcon size={20} /></button></div>
        <div className="view-modal-content">{Object.entries(risk).map(([key, value]) => (<div className="view-item" key={key}><strong className="view-label">{key}</strong><div className="view-value">{String(value)}</div></div>))}</div>
        <div className="modal-actions"><button type="button" onClick={() => { onClose(); onEdit(risk); }} className="action-button edit-button">Edit</button><button type="button" onClick={onClose} className="action-button cancel-button">Close</button></div>
    </div></div>
);

const MatrixCellModal = ({ risks, onClose, onView, onEdit }) => (
    <div className="modal-overlay"><div className="modal-content risk-modal" style={{ maxWidth: '800px' }}>
        <div className="modal-header"><h3>Risks in this Cell ({risks.length})</h3><button onClick={onClose} className="close-modal-btn"><CloseIcon size={20} /></button></div>
        <ul className="risk-list-in-modal">{risks.map(risk => (
            <li key={risk["Risk ID"]}>
                 <span className={`risk-dot-indicator risk-dot-${risk["Risk Score"]?.toLowerCase()}`}></span>
                 <div className="risk-info">
                    <span className="risk-id">{risk["Risk ID"]}</span>
                    <span className="risk-title">{risk["Risk"]}</span>
                 </div>
                 <div className="risk-actions">
                    <button className="action-button" onClick={() => { onClose(); onView(risk); }}><Eye size={12}/> View</button>
                    <button className="action-button edit-button" onClick={() => { onClose(); onEdit(risk); }}><Edit size={12}/> Edit</button>
                 </div>
            </li>))}
        </ul>
    </div></div>
);

const ImportConflictModal = ({ conflicts, onResolve, onClose }) => {
    const [resolutions, setResolutions] = useState({});
    const handleResolutionChange = (id, choice) => setResolutions(prev => ({ ...prev, [id]: choice }));
    return (
        <div className="modal-overlay"><div className="modal-content risk-modal" style={{ maxWidth: '900px' }}>
            <div className="modal-header"><h3>Resolve Import Conflicts</h3><p>The following {conflicts.length} Risk IDs already exist. Choose to update with the imported data or keep the original.</p></div>
            <div className="conflict-list">{conflicts.map(({ existing, imported }) => (
                <div key={existing['Risk ID']} className="conflict-item">
                    <h4>Conflict on Risk ID: {existing['Risk ID']} ({existing['Risk']})</h4>
                    <div className="conflict-choices">
                        <label><input type="radio" name={`conflict-${existing['Risk ID']}`} defaultChecked onChange={() => handleResolutionChange(existing['Risk ID'], 'keep')} /> Keep Existing</label>
                        <label><input type="radio" name={`conflict-${existing['Risk ID']}`} onChange={() => handleResolutionChange(existing['Risk ID'], 'update')} /> Update with Imported</label>
                    </div>
                </div>))}
            </div>
            <div className="modal-actions"><button onClick={() => onResolve(resolutions)} className="action-button approve-button">Apply Selections</button><button type="button" onClick={onClose} className="action-button cancel-button">Cancel Import</button></div>
        </div></div>
    );
};

const BulkDeleteModal = ({ count, onConfirm, onClose }) => {
    const [justification, setJustification] = useState('');
    const handleConfirm = () => {
        if (justification.trim()) {
            onConfirm(justification);
        } else {
            alert('A justification is required to delete risks.');
        }
    };

    return (
        <div className="modal-overlay"><div className="modal-content risk-modal">
            <div className="modal-header"><h3>Confirm Bulk Deletion</h3><button onClick={onClose} className="close-modal-btn"><CloseIcon size={20} /></button></div>
            <div className="form-group">
                <p>You are about to permanently delete <strong>{count}</strong> risk(s). This action cannot be undone. Please provide a justification below.</p>
                <label>Justification*</label>
                <textarea value={justification} onChange={(e) => setJustification(e.target.value)} rows="4"
                    placeholder="e.g., 'Duplicate entries from legacy system import on YYYY-MM-DD.'" required />
            </div>
            <div className="modal-actions">
                <button onClick={handleConfirm} className="action-button delete-button" disabled={!justification.trim()}>Delete {count} Risks</button>
                <button type="button" onClick={onClose} className="action-button cancel-button">Cancel</button>
            </div>
        </div></div>
    );
};
export { ImportConflictModal, BulkDeleteModal };