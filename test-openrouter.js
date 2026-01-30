// test-openrouter.js
require("dotenv").config();
const fetch = require("node-fetch");

const API_KEY = process.env.OPENROUTER_API_KEY;

async function testOpenRouter() {
  console.log("Testing OpenRouter API...");
  console.log("API Key:", API_KEY ? "Present" : "Missing");
  
  if (!API_KEY) {
    console.error("ERROR: No OpenRouter API key found in .env file");
    return;
  }

  const url = "https://openrouter.ai/api/v1/models";
  
  try {
    console.log("\nMaking request to:", url);
    const response = await fetch(url, {
      headers: {
        "Authorization": `Bearer ${API_KEY}`
      }
    });
    
    console.log("Response status:", response.status);
    
    if (response.ok) {
      const data = await response.json();
      console.log("\n✅ SUCCESS! Available models:");
      data.data.forEach(model => {
        console.log(`- ${model.name} (${model.id})`);
        console.log(`  Context: ${model.context_length} tokens`);
        if (model.pricing) {
          console.log(`  Pricing: ${model.pricing.prompt || 'N/A'} per prompt token`);
        }
      });
    } else {
      const error = await response.text();
      console.log("\n❌ ERROR Response:", error);
    }
  } catch (err) {
    console.error("\n❌ Network error:", err.message);
  }
}

testOpenRouter();