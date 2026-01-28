import React from 'react';
import { Shield, Users, AlertTriangle, FileText, Server, Globe, Eye, TrendingUp } from 'lucide-react';
import './RiskSummaryTiles.css';

const RiskSummaryTiles = ({ assessmentData }) => {
  if (!assessmentData) return null;

  // Helper function to safely get nested values
  const safeGet = (obj, path, defaultValue = 'N/A') => {
    return path.split('.').reduce((current, key) => {
      return current && current[key] !== undefined ? current[key] : defaultValue;
    }, obj);
  };

  // Helper function to format boolean values
  const formatBool = (value, trueText = 'Yes', falseText = 'No') => {
    if (value === true) return trueText;
    if (value === false) return falseText;
    return 'N/A';
  };

  // Calculate risk scores for each tile
  const calculateTileScore = (category) => {
    const riskData = assessmentData.risk_assessment?.category_scores?.[category];
    if (riskData && riskData.max_score > 0) {
      return Math.round((1 - (riskData.score / riskData.max_score)) * 100);
    }
    return 0;
  };

  // Technical Risk Tile (Yellow) - 10 scrapers
  const technicalRisk = {
    title: 'Technical Risk',
    icon: <Server className="tile-icon" />,
    score: calculateTileScore('Technical Risk'),
    color: 'yellow',
    description: 'Security, SSL, infrastructure, and technical vulnerabilities',
    details: [
      {
        label: 'HTTPS Enabled',
        value: formatBool(safeGet(assessmentData, 'technical_risk.https_enabled.has_https'), 'Enabled', 'Disabled'),
        status: safeGet(assessmentData, 'technical_risk.https_enabled.has_https') ? 'good' : 'bad'
      },
      {
        label: 'SSL Certificate',
        value: formatBool(safeGet(assessmentData, 'technical_risk.ssl_certificate_verified.certificate_valid'), 'Valid', 'Invalid'),
        status: safeGet(assessmentData, 'technical_risk.ssl_certificate_verified.certificate_valid') ? 'good' : 'bad'
      },
      {
        label: 'Domain Age',
        value: safeGet(assessmentData, 'technical_risk.domain_age.domain_age_years') !== 'N/A' 
          ? `${Math.floor(safeGet(assessmentData, 'technical_risk.domain_age.domain_age_years', 0))} years`
          : 'N/A',
        status: safeGet(assessmentData, 'technical_risk.domain_age.domain_age_years', 0) > 5 ? 'good' : 'warning'
      },
      {
        label: 'Open Ports Risk',
        value: safeGet(assessmentData, 'technical_risk.open_ports.risk_assessment.risk_level', 'N/A'),
        status: safeGet(assessmentData, 'technical_risk.open_ports.risk_assessment.risk_level') === 'low' ? 'good' : 'warning'
      },
      {
        label: 'IP Blacklist',
        value: safeGet(assessmentData, 'technical_risk.ip_blacklist_check.blacklist_status') === 'clean' ? 'Clean' : 'Listed',
        status: safeGet(assessmentData, 'technical_risk.ip_blacklist_check.blacklist_status') === 'clean' ? 'good' : 'bad'
      },
      {
        label: 'Email Security (SPF/DKIM)',
        value: safeGet(assessmentData, 'technical_risk.spf_dkim_check.spf_record_analysis.exists') ? 'Configured' : 'Missing',
        status: safeGet(assessmentData, 'technical_risk.spf_dkim_check.spf_record_analysis.exists') ? 'good' : 'warning'
      }
    ]
  };

  // Business & Regulatory Risk Tile (Blue) - 9 scrapers 
  const businessRegulatory = {
    title: 'Business & Regulatory',
    icon: <FileText className="tile-icon" />,
    score: Math.round((calculateTileScore('Business Legitimacy') + calculateTileScore('Regulatory Risk')) / 2),
    color: 'blue',
    description: 'Reviews, LinkedIn presence, traffic, and business credibility',
    details: [
      {
        label: 'LinkedIn Presence',
        value: formatBool(safeGet(assessmentData, 'business_legitimacy.linkedin_business_page.linkedin_presence')),
        status: safeGet(assessmentData, 'business_legitimacy.linkedin_business_page.linkedin_presence') ? 'good' : 'bad'
      },
      {
        label: 'Business Reviews',
        value: safeGet(assessmentData, 'business_legitimacy.business_reviews.overall_sentiment', 'N/A'),
        status: safeGet(assessmentData, 'business_legitimacy.business_reviews.overall_sentiment') === 'positive' ? 'good' : 'warning'
      },
      {
        label: 'Website Quality',
        value: safeGet(assessmentData, 'business_legitimacy.business_website_quality.quality_analysis.overall_quality', 'N/A'),
        status: ['excellent', 'good'].includes(safeGet(assessmentData, 'business_legitimacy.business_website_quality.quality_analysis.overall_quality')) ? 'good' : 'warning'
      },
      {
        label: 'Careers Page',
        value: formatBool(safeGet(assessmentData, 'business_legitimacy.careers_page_presence.careers_page_found')),
        status: safeGet(assessmentData, 'business_legitimacy.careers_page_presence.careers_page_found') ? 'good' : 'warning'
      },
      {
        label: 'Business Address',
        value: formatBool(safeGet(assessmentData, 'business_legitimacy.business_address_on_website.address_found')),
        status: safeGet(assessmentData, 'business_legitimacy.business_address_on_website.address_found') ? 'good' : 'warning'
      },
      {
        label: 'Company Registration',
        value: safeGet(assessmentData, 'regulatory_risk.company_registration.registration_analysis.registration_status', 'N/A'),
        status: safeGet(assessmentData, 'regulatory_risk.company_registration.registration_analysis.registration_verified') ? 'good' : 'warning'
      }
    ]
  };

  // KYC & Identity Risk Tile (Pink/Red) - 8 scrapers
  const kycIdentity = {
    title: 'KYC & Identity Risk', 
    icon: <Users className="tile-icon" />,
    score: calculateTileScore('KYC & Identity Risk'),
    color: 'pink',
    description: 'Director verification, media mentions, and identity checks',
    details: [
      {
        label: 'Director Names Public',
        value: formatBool(safeGet(assessmentData, 'kyc_identity_risk.director_names_public.directors_found')),
        status: safeGet(assessmentData, 'kyc_identity_risk.director_names_public.directors_found') ? 'good' : 'warning'
      },
      {
        label: 'LinkedIn Directors',
        value: safeGet(assessmentData, 'kyc_identity_risk.linkedin_directors.directors_with_linkedin', 0) > 0 ? 'Found' : 'None',
        status: safeGet(assessmentData, 'kyc_identity_risk.linkedin_directors.directors_with_linkedin', 0) > 0 ? 'good' : 'warning'
      },
      {
        label: 'Media Mentions',
        value: safeGet(assessmentData, 'kyc_identity_risk.media_mentions.total_mentions', 0) > 0 ? 'Found' : 'None',
        status: safeGet(assessmentData, 'kyc_identity_risk.media_mentions.total_mentions', 0) > 0 ? 'good' : 'warning'
      },
      {
        label: 'Social Media Activity',
        value: safeGet(assessmentData, 'kyc_identity_risk.social_media_activity.platforms_detected', []).length + ' platforms',
        status: safeGet(assessmentData, 'kyc_identity_risk.social_media_activity.platforms_detected', []).length > 3 ? 'good' : 'warning'
      }
    ]
  };

  // Industry & Legal Risk Tile (Green) - 8 scrapers
  const industryLegal = {
    title: 'Industry & Legal Risk',
    icon: <Shield className="tile-icon" />,
    score: Math.round((calculateTileScore('Industry Risk') + calculateTileScore('Legal & Compliance') + calculateTileScore('Reputational')) / 3),
    color: 'green', 
    description: 'Privacy policy, terms of service, and legal compliance',
    details: [
      {
        label: 'Privacy Policy',
        value: formatBool(safeGet(assessmentData, 'legal_and_compliance.privacy_policy.compliance_summary.privacy_policy_present')),
        status: safeGet(assessmentData, 'legal_and_compliance.privacy_policy.compliance_summary.privacy_policy_present') ? 'good' : 'bad'
      },
      {
        label: 'Terms & Conditions',
        value: formatBool(safeGet(assessmentData, 'legal_and_compliance.terms_and_conditions.terms_page_found')),
        status: safeGet(assessmentData, 'legal_and_compliance.terms_and_conditions.terms_page_found') ? 'good' : 'bad'
      },
      {
        label: 'Industry Classification',
        value: safeGet(assessmentData, 'industry_risk.industry_type_classification.primary_industry', 'N/A').replace(/\*\*/g, ''),
        status: 'neutral'
      },
      {
        label: 'Content Safety',
        value: safeGet(assessmentData, 'industry_risk.content_type_flagging.content_type_classification', 'N/A'),
        status: safeGet(assessmentData, 'industry_risk.content_type_flagging.content_type_classification') === 'SAFE' ? 'good' : 'warning'
      },
      {
        label: 'Breach History',
        value: safeGet(assessmentData, 'reputational.breach_history_12_months.breach_summary.total_breaches_12_months', 0) === 0 ? 'Clean' : 'Issues Found',
        status: safeGet(assessmentData, 'reputational.breach_history_12_months.breach_summary.total_breaches_12_months', 0) === 0 ? 'good' : 'bad'
      },
      {
        label: 'Malware Check',
        value: formatBool(!safeGet(assessmentData, 'reputational.urlhaus.malware_urls_found'), 'Clean', 'Issues'),
        status: !safeGet(assessmentData, 'reputational.urlhaus.malware_urls_found') ? 'good' : 'bad'
      }
    ]
  };

  const tiles = [technicalRisk, businessRegulatory, kycIdentity, industryLegal];

  return (
    <div className="risk-summary-tiles">
      {tiles.map((tile, index) => (
        <div key={index} className={`risk-tile risk-tile-${tile.color}`}>
          <div className="risk-tile-header">
            <div className="risk-tile-icon">
              {tile.icon}
            </div>
            <div className="risk-tile-info">
              <h3 className="risk-tile-title">{tile.title}</h3>
              <p className="risk-tile-description">{tile.description}</p>
            </div>
            <div className="risk-tile-score">
              <span className="score-number">{tile.score}</span>
              <span className="score-label">SCORE</span>
            </div>
          </div>
          <div className="risk-tile-details">
            {tile.details.map((detail, detailIndex) => (
              <div key={detailIndex} className="risk-detail-item">
                <span className="detail-label">{detail.label}</span>
                <span className={`detail-value status-${detail.status}`}>
                  {detail.value}
                </span>
              </div>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
};

export default RiskSummaryTiles;
