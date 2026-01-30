require("dotenv").config();
const fetch = require("node-fetch");

const API_KEY = process.env.GEMINI_API_KEY;

async function testAPI() {
  console.log("Testing Gemini API...");
  console.log("API Key:", API_KEY ? "Present" : "Missing");
  
  if (!API_KEY) {
    console.error("ERROR: No API key found in .env file");
    console.log("Make sure you have a .env file with:");
    console.log("GEMINI_API_KEY=your_key_here");
    return;
  }

  // Try to list models
  const url = `https://generativelanguage.googleapis.com/v1beta/models?key=${API_KEY}`;
  
  try {
    console.log("\nMaking request to:", url);
    const response = await fetch(url);
    console.log("Response status:", response.status);
    
    if (response.ok) {
      const data = await response.json();
      console.log("\n✅ SUCCESS! Available models:");
      data.models.forEach(model => {
        console.log(`- ${model.name} (${model.displayName || 'N/A'})`);
      });
    } else {
      const error = await response.text();
      console.log("\n❌ ERROR Response:", error);
      
      // Try v1 instead of v1beta
      console.log("\nTrying v1 instead of v1beta...");
      const v1url = `https://generativelanguage.googleapis.com/v1/models?key=${API_KEY}`;
      const v1response = await fetch(v1url);
      console.log("v1 Response status:", v1response.status);
      
      if (v1response.ok) {
        const v1data = await v1response.json();
        console.log("\n✅ SUCCESS with v1! Available models:");
        v1data.models.forEach(model => {
          console.log(`- ${model.name} (${model.displayName || 'N/A'})`);
        });
      } else {
        const v1error = await v1response.text();
        console.log("\n❌ v1 also failed:", v1error);
      }
    }
  } catch (err) {
    console.error("\n❌ Network error:", err.message);
  }
}

testAPI();