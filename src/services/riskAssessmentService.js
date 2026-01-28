// This file now calls our LOCAL backend proxy server

const PROXY_URL = 'http://localhost:53755/api/proxy'; // The URL of our local proxy server

const callApiProxy = async (targetApi, requestBody) => {
  try {
    const response = await fetch(PROXY_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        targetApi: targetApi,
        requestBody: requestBody
      }),
    });

    const result = await response.json();

    if (!response.ok) {
      // If the proxy returns an error from the production API, handle it
      throw new Error(result.message || result.error || 'An API error occurred');
    }

    return result;

  } catch (error) {
    console.error(`Error calling proxy for ${targetApi}:`, error);
    // Re-throw the error so the component can catch it and display it
    throw error;
  }
};

// --- These functions remain the same, they just use the new proxy caller ---

// API 1: Do Risk Assessment
export const doRiskAssessment = async (requestData) => {
  console.log("Calling local proxy for: doRiskAssessment with data:", requestData);
  return callApiProxy('do-assessment', requestData);
};

// API 2: Get Risk Assessment
export const getRiskAssessment = async (website) => {
  console.log("Calling local proxy for: getRiskAssessment for website:", website);
  const requestBody = { website: website };
  return callApiProxy('get-assessment', requestBody);
};

// API 3: Manual Qualification Update
export const manualQualificationUpdate = async (website, qualification_status) => {
  console.log("Calling local proxy for: manualQualificationUpdate for website:", website, "with status:", qualification_status);
  const requestBody = { website: website, qualification_status: qualification_status };
  return callApiProxy('manual-update', requestBody);
};