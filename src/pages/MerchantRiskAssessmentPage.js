import React, { useState, useRef } from 'react';
import './MerchantRiskAssessmentPage.css';
import { doRiskAssessment, getRiskAssessment, manualQualificationUpdate } from '../services/riskAssessmentService';
import { Download, Shield, Globe, Users, AlertTriangle, Check, Eye, Server, ChevronDown, ChevronUp, ExternalLink, FileText, TrendingUp, AlertCircle, Search, Rocket } from 'lucide-react';
import jsPDF from 'jspdf';
import html2canvas from 'html2canvas';

const InfoItem = ({ label, value, status }) => {
  const statusClass = status === 'ok' ? 'status-good' : status === 'bad' ? 'status-danger' : '';
  return (
    <div className="info-item">
      <span className="info-label">{label}</span>
      <span className={`info-value ${statusClass}`}>{String(value)}</span>
    </div>
  );
};

const mockAssessment = {
  domain_name: 'example.com',
  risk_score: 78,
  risk_level: 'High',
  description: 'Site lacks HTTPS and has poor SEO signals',
  created_at: '2025-06-10T14:00:00Z',
};

const ExpandableSection = ({ title, icon, children, defaultExpanded = false }) => {
    const [expanded, setExpanded] = useState(defaultExpanded);
    return (
        <div className="result-card">
            <button onClick={() => setExpanded(!expanded)} className="expandable-header">
                <div className="card-header">
                    <div className="card-icon">{icon}</div>
                    <h3 className="card-title">{title}</h3>
                </div>
                {expanded ? <ChevronUp className="w-5 h-5 text-gray-500" /> : <ChevronDown className="w-5 h-5 text-gray-500" />}
            </button>
            {expanded && <div className="result-card-content">{children}</div>}
        </div>
    );
};

const RiskBreakdownVisualizer = ({ breakdown }) => (
    <div className="breakdown-list">
        {Object.entries(breakdown || {}).filter(([key, value]) => typeof value === 'number' && value > 0).map(([key, value]) => (
            <div key={key} className="breakdown-item">
                <p className="label">{key.replace(/_/g, ' ')}</p>
                <p className="value">{value}</p>
            </div>
        ))}
    </div>
);

const SocialPresenceLinks = ({ socialData, domainName }) => {
  const getSocialUrl = (platform, presence, domainName) => {
    if (!presence) return null;
    
    const baseUrls = {
      linkedin: 'https://www.linkedin.com/search/results/companies/?keywords=',
      facebook: 'https://www.facebook.com/search/pages/?q=',
      instagram: 'https://www.instagram.com/explore/tags/',
      twitter: 'https://twitter.com/search?q=',
      youtube: 'https://www.youtube.com/results?search_query='
    };
    
    const searchTerm = domainName ? domainName.replace(/\.(com|org|net|io|co).*$/i, '') : platform;
    return baseUrls[platform] + encodeURIComponent(searchTerm);
  };

  const platforms = ['linkedin', 'facebook', 'instagram', 'twitter', 'youtube'];
  
  return (
    <div className="social-links-grid">
      {platforms.map(platform => {
        const presence = socialData?.social_presence?.[platform]?.presence;
        const actualLink = socialData?.social_presence?.[platform]?.link;
        const url = actualLink || getSocialUrl(platform, presence, domainName);
        
        return (
          <div key={platform} className="social-link-item">
            <InfoItem 
              label={platform.charAt(0).toUpperCase() + platform.slice(1)} 
              value={presence ? 'Found' : 'Not Found'} 
              status={presence ? 'ok' : 'bad'}
            />
            {url && (
              <a 
                href={url} 
                target="_blank" 
                rel="noopener noreferrer" 
                className="social-link"
                title={actualLink ? `Visit ${platform} page` : `Search ${platform} for ${domainName}`}
              >
                {actualLink ? 'Visit Page' : 'Search'} <ExternalLink className="icon-xs"/>
              </a>
            )}
          </div>
        );
      })}
    </div>
  );
};

const AdyenReferenceCard = () => (
  <div className="adyen-reference-card">
    <div className="adyen-reference-header">
      <AlertTriangle className="icon" />
      <h3>Quick Reference</h3>
    </div>
    <p style={{ fontSize: '0.875rem', color: '#92400e', marginBottom: '1rem', lineHeight: '1.5' }}>
      Check Adyen's list of prohibited and restricted items before processing merchant applications.
    </p>
    <a 
      href="https://www.adyen.com/legal/list-restricted-prohibited" 
      target="_blank" 
      rel="noopener noreferrer" 
      className="adyen-reference-link"
    >
      View Prohibited Items List <ExternalLink className="icon" />
    </a>
  </div>
);

// const WebPreview = ({ domain }) => {
//   if (!domain) return null;
  
//   // Ensure the domain has http:// or https:// prefix
//   const formattedUrl = domain.startsWith('http') ? domain : `https://${domain}`;
  
//   return (
//     <div className="web-preview-container">
//       <h3 className="web-preview-title">Website Preview</h3>
//       <div className="web-preview-frame-container">
//         <iframe 
//           src={`https://render-tron.appspot.com/screenshot/${formattedUrl}?width=600&height=400`}
//           title={`Preview of ${domain}`}
//           className="web-preview-iframe"
//           sandbox="allow-same-origin allow-scripts"
//         />
//         <div className="web-preview-overlay">
//           <a 
//             href={formattedUrl} 
//             target="_blank" 
//             rel="noopener noreferrer" 
//             className="web-preview-link"
//           >
//             Visit Website <ExternalLink className="icon-xs" />
//           </a>
//         </div>
//       </div>
//     </div>
//   );
// };

const AssessmentResultDisplay = ({ result }) => {
  if (!result) return null;
  const riskScoreStyles = { low_risk: "risk-low", med_risk: "risk-medium", high_risk: "risk-high" };
  const getStatusBadge = (statusText = "N/A") => { 
    const lowerStatus = statusText.toLowerCase(); 
    let styles = 'status-badge '; 
    if (lowerStatus.includes('problem')) styles += 'status-problem'; 
    else if (lowerStatus.includes('warning')) styles += 'status-warning'; 
    return <span className={styles}>{statusText}</span>; 
  };
  const generateTextReport = (data) => { 
    alert('Generating downloadable report (dummy function)...'); 
    console.log("Data for report:", data); 
  };
  
  // Check if risk score is available
  const hasRiskScore = result.risk_score !== undefined && result.risk_score !== null;
  
  return (
    <div className="results-panel">
        {!hasRiskScore && (
          <div className="risk-check-notification">
            <AlertCircle className="icon" />
            <span>Risk check is in progress. Please check back later for complete results.</span>
          </div>
        )}
        
        <div className="results-header-card">
            <div className="results-header-main">
                <div className="header-info">
                    <h2>
                      <a 
                        href={`https://${result.domain_name}`} 
                        target="_blank" 
                        rel="noopener noreferrer" 
                        className="domain-name-link"
                      >
                        <span className="domain-name">{result.domain_name}</span>
                        <ExternalLink className="icon-xs" />
                      </a>
                    </h2>
                    <p className="page-title">{result.https_check?.page_title}</p>
                    <p className="timestamp">Assessment generated on {new Date(result.created_at).toLocaleString()}</p>
                </div>
                <button onClick={() => generateTextReport(result)} className="pdf-download-btn">
                    <Download /> Export PDF
                </button>
            </div>
            <div className="results-header-grid">
                {hasRiskScore ? (
                  <>
                    <div className={`risk-summary-card ${riskScoreStyles[result.risk_category]}`}>
                        <p className="score">{result.risk_score}</p>
                        <p className="category">{result.risk_category?.replace('_', ' ')}</p>
                    </div>
                    <div className="breakdown-card">
                        <h3>Risk Factor Breakdown</h3>
                        <RiskBreakdownVisualizer breakdown={result.risk_breakdown} />
                    </div>
                  </>
                ) : (
                  <div className="risk-summary-card risk-pending">
                    <p className="score">--</p>
                    <p className="category">Pending</p>
                  </div>
                )}
            </div>
        </div>
        
        {/* <WebPreview domain={result.domain_name} /> */}
        
        <div className="results-grid-main">
            <ExpandableSection title="Security & Privacy" icon={<Shield className="icon" />} defaultExpanded={true}>
              <div className="info-grid">
                <InfoItem label="HTTPS Enabled" value={result.https_check?.has_https ? 'Yes' : 'No'} status={result.https_check?.has_https ? 'ok' : 'bad'} />
                <InfoItem label="HTTPS Status" value={result.https_check?.status || 'N/A'} />
                <InfoItem label="Protocol" value={result.https_check?.protocol || 'N/A'} />
                <InfoItem label="Google Safe Browsing" value={result.google_safe_browsing?.["Current Status"] || 'N/A'} status={result.google_safe_browsing?.["Current Status"]?.includes('No unsafe') ? 'ok' : 'bad'} />
                <InfoItem label="Privacy Policy" value={result.privacy_and_terms?.privacy_policy_present ? 'Found' : 'Missing'} status={result.privacy_and_terms?.privacy_policy_present ? 'ok' : 'bad'} />
                <InfoItem label="Terms of Service" value={result.privacy_and_terms?.terms_of_service_present ? 'Found' : 'Missing'} status={result.privacy_and_terms?.terms_of_service_present ? 'ok' : 'bad'} />
                <InfoItem label="Legal Accessible" value={result.privacy_and_terms?.is_accessible ? 'Yes' : 'No'} status={result.privacy_and_terms?.is_accessible ? 'ok' : 'bad'} />
                <InfoItem label="Valid SSL" value={result.privacy_and_terms?.ssl_valid ? 'Yes' : 'No'} status={result.privacy_and_terms?.ssl_valid ? 'ok' : 'bad'} />
                <InfoItem label="SSL SHA256 Fingerprint" value={result.ssl_sha_256_fingerprint?.has_sha256 ? 'Present' : 'Not Present'} status={result.ssl_sha_256_fingerprint?.has_sha256 ? 'ok' : 'bad'}/>
                <InfoItem label="Has Ads" value={result.popup_and_ads?.has_ads ? 'Yes' : 'No'} status={result.popup_and_ads?.has_ads ? 'bad' : 'ok'} />
                <InfoItem label="Has Popups" value={result.popup_and_ads?.has_popups ? 'Yes' : 'No'} status={result.popup_and_ads?.has_popups ? 'bad' : 'ok'} />
              </div>
              {result.ssl_sha_256_fingerprint?.sha256_fingerprint && (
                <div className="mt-4">
                  <h4 className="section-subtitle">SSL Certificate Details</h4>
                  <div className="fingerprint-display">
                    <span className="fingerprint-label">SHA256 Fingerprint:</span>
                    <code className="fingerprint-value">{result.ssl_sha_256_fingerprint.sha256_fingerprint}</code>
                  </div>
                </div>
              )}
            </ExpandableSection>

            <ExpandableSection title="Domain & Business Info" icon={<Globe className="icon" />} defaultExpanded={true}>
              <div className="info-grid">
                  <InfoItem label="Domain Name" value={result.whois?.domain_name || result.domain_name} />
                  <InfoItem label="Registrar" value={result.whois?.registrar || 'N/A'}/>
                  <InfoItem label="Registered On" value={result.whois?.creation_date ? new Date(result.whois.creation_date).toLocaleDateString() : 'N/A'}/>
                  <InfoItem label="Updated On" value={result.whois?.updated_date ? new Date(result.whois.updated_date).toLocaleDateString() : 'N/A'}/>
                  <InfoItem label="Expires On" value={result.whois?.expiration_date ? new Date(result.whois.expiration_date).toLocaleDateString() : 'N/A'}/>
                  <InfoItem label="Domain Status" value={result.godaddy_whois?.domain_status || 'N/A'}/>
                  <InfoItem label="Registry Domain ID" value={result.godaddy_whois?.registry_domain_id || 'N/A'}/>
                  <InfoItem label="Country Code" value={result.merchant_business?.country_code || 'N/A'}/>
                  <InfoItem label="Country Supported" value={result.merchant_business?.country_supported ? 'Yes' : 'No'} status={result.merchant_business?.country_supported ? 'ok' : 'bad'}/>
              </div>
              {result.whois?.name_servers?.length > 0 && (
                <div className="mt-4">
                  <h4 className="section-subtitle">Name Servers</h4>
                  <div className="name-servers-list">
                    {result.whois.name_servers.map((ns, i) => (
                      <span key={i} className="name-server-item">{ns}</span>
                    ))}
                  </div>
                </div>
              )}
            </ExpandableSection>

            <ExpandableSection title="MCC & Business Classification" icon={<FileText className="icon" />} defaultExpanded={true}>
              <div className="info-grid">
                <InfoItem label="MCC Code" value={result.mcc_details?.mcc_code || 'N/A'}/>
                <InfoItem label="MCC Description" value={result.mcc_details?.description || 'N/A'}/>
                <InfoItem label="MCC Restricted" value={result.mcc_details?.mcc_restricted ? 'Yes' : 'No'} status={result.mcc_details?.mcc_restricted ? 'bad' : 'ok'}/>
                <InfoItem label="MCC Confidence" value={`${(result.mcc_details?.confidence * 100 || 0).toFixed(0)}%`}/>
                <InfoItem label="SIC Code" value={result.salesforce_request?.CB_SIC_Code__c || 'N/A'}/>
                <InfoItem label="Annual Revenue" value={result.salesforce_request?.Annual_Revenue__c || 'N/A'}/>
                <InfoItem label="Payment Method" value={result.salesforce_request?.CB_Pay_Method__c || 'N/A'}/>
              </div>
              {result.mcc_details?.["reason of confidence Score"] && (
                <div className="mt-4">
                  <h4 className="section-subtitle">MCC Classification Reasoning</h4>
                  <div className="reasoning-text">
                    {result.mcc_details["reason of confidence Score"]}
                  </div>
                </div>
              )}
              {result.salesforce_request?.Description && (
                <div className="mt-4">
                  <h4 className="section-subtitle">Business Description</h4>
                  <div className="business-description">
                    {result.salesforce_request.Description}
                  </div>
                </div>
              )}
            </ExpandableSection>

            <ExpandableSection title="Web & Social Presence" icon={<Users className="icon" />} defaultExpanded={true}>
                <SocialPresenceLinks socialData={result.social_presence} domainName={result.domain_name} />
                
                {result.social_presence?.linkedin_company_details && (
                  <div className="mt-4">
                    <h4 className="section-subtitle">LinkedIn Company Details</h4>
                    <div className="linkedin-details">
                      <InfoItem label="Website" value={result.social_presence.linkedin_company_details.website || 'N/A'} />
                      {result.social_presence.linkedin_company_details.about_us && (
                        <div className="about-us-section">
                          <span className="info-label">About Us</span>
                          <div className="about-us-text">{result.social_presence.linkedin_company_details.about_us}</div>
                        </div>
                      )}
                    </div>
                  </div>
                )}

                {result.social_presence?.employees?.length > 0 && (
                    <div className="mt-4">
                        <h4 className="section-subtitle">Employee Profiles Found ({result.social_presence.employees.length})</h4>
                        <div className="employee-profiles-grid">
                            {result.social_presence.employees.map((emp, i) => (
                                <a href={emp.profile_link} key={i} target="_blank" rel="noopener noreferrer" className="social-link">
                                    Employee Profile {i+1} <ExternalLink className="icon-xs"/>
                                </a>
                            ))}
                        </div>
                    </div>
                )}
            </ExpandableSection>

            <ExpandableSection title="Traffic & Performance" icon={<TrendingUp className="icon" />}>
              <div className="info-grid">
                <InfoItem label="Page Size (KB)" value={result.page_size?.["Page Size (KB)"] || 'N/A'} />
                <InfoItem label="Page Size (Bytes)" value={result.page_size?.["Page Size (Bytes)"] || 'N/A'} />
                <InfoItem label="Page URL" value={result.page_size?.["Page URL"] || 'N/A'} />
                <InfoItem label="Last Month Traffic" value={result.traffic_vol?.last_month_traffic || 'N/A'} />
                <InfoItem label="Previous Month Traffic" value={result.traffic_vol?.previous_month_traffic || 'N/A'} />
                <InfoItem label="Year Ago Traffic" value={result.traffic_vol?.year_ago_traffic || 'N/A'} />
                <InfoItem label="Tranco Rank" value={result.tranco_list?.["Tranco Rank"] || 'Error retrieving data'} />
              </div>
            </ExpandableSection>

            <ExpandableSection title="Security Scans & Blacklists" icon={<AlertCircle className="icon" />}>
              <div className="info-grid">
                <InfoItem label="URLVoid Blacklisted" value={`${result.urlvoid?.blacklist_tests?.blacklisted || 0}`} status={result.urlvoid?.blacklist_tests?.blacklisted > 0 ? 'bad' : 'ok'}/>
                <InfoItem label="URLVoid Not Listed" value={`${result.urlvoid?.blacklist_tests?.not_listed || 0}`} />
                <InfoItem label="URLVoid Total Tests" value={`${result.urlvoid?.blacklist_tests?.total_tests || 0}`} />
                <InfoItem label="Combined List Blacklisted" value={`${result.urlvoid?.combinedlist_tests?.blacklisted || 0}`} status={result.urlvoid?.combinedlist_tests?.blacklisted > 0 ? 'bad' : 'ok'}/>
                <InfoItem label="Combined List Total" value={`${result.urlvoid?.combinedlist_tests?.total_tests || 0}`} />
                <InfoItem label="Whitelist Tests" value={`${result.urlvoid?.whitelist_tests?.not_listed || 0}/${result.urlvoid?.whitelist_tests?.total_tests || 0}`} />
                <InfoItem label="Informational Tests" value={`${result.urlvoid?.informationallist_tests?.not_listed || 0}/${result.urlvoid?.informationallist_tests?.total_tests || 0}`} />
              </div>
            </ExpandableSection>

            <div className="full-width-card">
              <ExpandableSection title="Technical Infrastructure" icon={<Server className="icon" />}>
                <div className="infrastructure-sections">
                  <div className="mxtoolbox-section">
                    <h4 className="section-subtitle">MXToolbox Analysis</h4>
                    <div className="info-grid">
                      <InfoItem label="Blacklist Passed" value={`${result.mxtoolbox?.Blacklist?.Passed || 0}`} status="ok" />
                      <InfoItem label="Blacklist Errors" value={`${result.mxtoolbox?.Blacklist?.Errors || 0}`} status={result.mxtoolbox?.Blacklist?.Errors > 0 ? 'bad' : 'ok'} />
                      <InfoItem label="Blacklist Warnings" value={`${result.mxtoolbox?.Blacklist?.Warnings || 0}`} status={result.mxtoolbox?.Blacklist?.Warnings > 0 ? 'bad' : 'ok'} />
                      <InfoItem label="Overall Passed" value={`${result.mxtoolbox?.Problems?.Passed || 0}`} status="ok" />
                      <InfoItem label="Overall Errors" value={`${result.mxtoolbox?.Problems?.Errors || 0}`} status={result.mxtoolbox?.Problems?.Errors > 0 ? 'bad' : 'ok'} />
                      <InfoItem label="Overall Warnings" value={`${result.mxtoolbox?.Problems?.Warnings || 0}`} status={result.mxtoolbox?.Problems?.Warnings > 0 ? 'bad' : 'ok'} />
                    </div>
                  </div>

                  {result.mxtoolbox?.["Problem Table"]?.length > 0 && (
                    <div className="problems-section">
                      <h4 className="section-subtitle">Infrastructure Issues</h4>
                      <div className="problem-table-container">
                        <table className="problem-table">
                            <thead>
                                <tr>
                                    <th>Category</th>
                                    <th>Host</th>
                                    <th>Result</th>
                                    <th>Status</th>
                                </tr>
                            </thead>
                            <tbody>
                                {result.mxtoolbox["Problem Table"].map((p, i) => (
                                    <tr key={i}>
                                        <td className="category-cell">{p.Category}</td>
                                        <td className="host-cell">{p.Host}</td>
                                        <td className="result-cell">{p.Result}</td>
                                        <td>{getStatusBadge(p.Status)}</td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                      </div>
                    </div>
                  )}

                  <div className="metadata-section">
                    <h4 className="section-subtitle">Assessment Metadata</h4>
                    <div className="info-grid">
                      <InfoItem label="Version" value={result.version || 'N/A'} />
                      <InfoItem label="Created At" value={result.created_at ? new Date(result.created_at).toLocaleString() : 'N/A'} />
                      <InfoItem label="Updated At" value={result.updated_at ? new Date(result.updated_at).toLocaleString() : 'N/A'} />
                      <InfoItem label="Salesforce ID" value={result.salesforce_request?.Id || 'N/A'} />
                    </div>
                  </div>
                </div>
              </ExpandableSection>
            </div>
        </div>
    </div>
  );
};

export default function MerchantRiskAssessmentPage() {
  const [formData, setFormData] = useState({ Website: '', Id: '', BillingCountryCode: 'US' });
  const [assessmentResult, setAssessmentResult] = useState(null);
  const [isFetching, setIsFetching] = useState(false);
  const [isInitiating, setIsInitiating] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [manualUpdateStatus, setManualUpdateStatus] = useState('Qualified');
  const [isUpdating, setIsUpdating] = useState(false);
  const [updateMessage, setUpdateMessage] = useState('');
  const [assessment] = useState(mockAssessment);
  const reportRef = useRef();
  const handleInputChange = (e) => setFormData({ ...formData, [e.target.name]: e.target.value });
  
  const handleFetchAssessment = async (e) => { 
    e.preventDefault(); 
    if (!formData.Website) {
      setError("Please provide a website to fetch.");
      return;
    }
    setIsFetching(true); 
    setError(''); 
    setMessage(''); 
    setAssessmentResult(null); 
    setUpdateMessage(''); 
    try { 
      const existingResult = await getRiskAssessment(formData.Website); 
      setAssessmentResult(existingResult); 
      setMessage(`Successfully fetched assessment for ${formData.Website}.`); 
    } catch (getErr) {
      setError(`Failed to fetch assessment. It may not exist. You can initiate a new one below. Error: ${getErr.message}`);
    } finally { 
      setIsFetching(false); 
    } 
  };

  const handleInitiateAssessment = async (e) => {
    e.preventDefault();
    if (!formData.Id || !formData.Website) { 
      setError("Website and Salesforce ID are required to start a new assessment."); 
      return; 
    }
    setIsInitiating(true);
    setError(''); 
    setMessage(''); 
    setAssessmentResult(null); 
    setUpdateMessage('');
    try { 
      const newAssessmentData = { ...formData, Annual_Revenue__c: "0" }; 
      const newAssessmentResult = await doRiskAssessment(newAssessmentData); 
      setMessage(`New assessment for ${newAssessmentResult.website} is now '${newAssessmentResult.status}'. Check back later for full results.`); 
    } catch (doErr) { 
      setError(doErr.message); 
    } finally {
      setIsInitiating(false);
    }
  };

  const handleManualUpdate = async (e) => {
    e.preventDefault();
    if (!assessmentResult) { 
      setUpdateMessage({ type: 'error', text: 'No assessment loaded to update.' }); 
      return; 
    }
    setIsUpdating(true); 
    setUpdateMessage('');
    try {
      const response = await manualQualificationUpdate(assessmentResult.domain_name, manualUpdateStatus);
      setUpdateMessage({ type: 'success', text: response.message });
    } catch (err) { 
      setUpdateMessage({ type: 'error', text: err.message }); 
    } finally { 
      setIsUpdating(false); 
    }
  };

  const isLoading = isFetching || isInitiating;

  return (
    <div className="risk-assessment-page">
      <div className="page-header">
        <h1>Merchant Underwriting & Risk Assessment</h1>
      </div>
      <div className="main-content">
        <div className="left-panel">
            <div className="assessment-form-card">
                <div className="form-header">
                    <div className="form-header-icon">
                        <Shield/>
                    </div>
                    <div>
                        <h2>Assessment Hub</h2>
                        <p>Fetch or initiate new risk scans.</p>
                    </div>
                </div>
                <div className="form-content">
                    <form onSubmit={(e) => e.preventDefault()}>
                        <div className="form-group">
                            <label htmlFor="Website">Website*</label>
                            <input 
                                name="Website" 
                                type="text" 
                                value={formData.Website} 
                                onChange={handleInputChange} 
                                placeholder="e.g., chargebee.com" 
                                required 
                            />
                        </div>
                        <button onClick={handleFetchAssessment} disabled={isLoading} className="action-button full-width-button" style={{marginTop: '0.5rem'}}>
                            {isFetching ? (
                                <>
                                    <div className="animate-spin"></div>
                                    <span>Fetching...</span>
                                </>
                            ) : (
                                <><Search className="w-5 h-5"/><span>Fetch Assessment</span></>
                            )}
                        </button>
                        <div className="section-divider">
                            <span>For New Assessments</span>
                        </div>
                        <div className="form-group">
                            <label htmlFor="Id">Salesforce ID</label>
                            <input 
                                name="Id" 
                                type="text" 
                                value={formData.Id} 
                                onChange={handleInputChange} 
                                placeholder="e.g., 006TS..." 
                            />
                        </div>
                        <div className="form-group">
                            <label htmlFor="BillingCountryCode">Billing Country Code</label>
                            <input 
                                name="BillingCountryCode" 
                                type="text" 
                                value={formData.BillingCountryCode} 
                                onChange={handleInputChange} 
                                placeholder="e.g., US" 
                            />
                        </div>
                        <button onClick={handleInitiateAssessment} disabled={isLoading} className="action-button full-width-button">
                            {isInitiating ? (
                                <>
                                    <div className="animate-spin"></div>
                                    <span>Initiating...</span>
                                </>
                            ) : (
                                <><Rocket className="w-5 h-5"/><span>Initiate New Assessment</span></>
                            )}
                        </button>
                    </form>
                    {error && <div className="api-response error"><strong>Error:</strong> {error}</div>}
                    {message && <div className="api-response success"><strong>Status:</strong> {message}</div>}
                </div>
            </div>
            
            {assessmentResult && !isLoading && (
                 <div className="manual-qualification-card">
                    <div className="qualification-header">
                        <Check className="icon"/>
                        <h3>Manual Qualification Decision</h3>
                    </div>
                    <form onSubmit={handleManualUpdate} className="qualification-form">
                        <div className="form-group">
                            <label htmlFor="manualStatus">Set Status for {assessmentResult.domain_name}</label>
                            <select 
                                id="manualStatus" 
                                value={manualUpdateStatus} 
                                onChange={e => setManualUpdateStatus(e.target.value)}
                            >
                                <option>Qualified</option>
                                <option>Not Qualified</option>
                            </select>
                        </div>
                        <button type="submit" disabled={isUpdating} className="action-button">
                            {isUpdating ? 'Saving...' : 'Save'}
                        </button>
                    </form>
                    {updateMessage && (
                        <div className={`api-response ${updateMessage.type}`}>
                            <strong>{updateMessage.type.toUpperCase()}:</strong> {updateMessage.text}
                        </div>
                    )}
                 </div>
            )}

            <AdyenReferenceCard />
        </div>
        <div className="right-panel">
            {isLoading ? (
                <div className="results-placeholder">
                  <div style={{textAlign: 'center'}}>
                    <div className="animate-spin" style={{margin: '0 auto 1.5rem auto', width: '2rem', height: '2rem'}}></div>
                    <h3>{isFetching ? 'Fetching Assessment...' : 'Initiating Scan...'}</h3>
                    <p>Please wait a moment.</p>
                  </div>
                </div>
            ) : assessmentResult ? (
                <AssessmentResultDisplay result={assessmentResult} />
            ) : (
                <div className="results-placeholder">
                    <div>
                        <div className="placeholder-icon">
                            <Eye className="icon"/>
                        </div>
                        <h3>Results Panel</h3>
                        <p>Assessment results will appear here.</p>
                    </div>
                </div>
            )}
        </div>
      </div>
    </div>
  );
}