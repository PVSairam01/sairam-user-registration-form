const { GoogleGenerativeAI } = require('@google/generative-ai');
require('dotenv').config();

async function systemInstruction(courseName, subsectionName) {
    console.log("prompt start");
    const genAI = new GoogleGenerativeAI(process.env.API_KEY);
    console.log(process.env.API_KEY);
    const model = genAI.getGenerativeModel({
        model: "gemini-1.5-flash",
        systemInstruction: "You are a tutor who explains content clearly. emphasize more on explaination of concepts for each heading or section. Include complete executable code examples(<pre><code>) with clear explanations of code and bootstrap tables if necessary.Generate content in the following parsable JSON format: " +
            `{
                content: "<div><h2>Bubble Sort Introduction</h2><p> generated course content in html format with codes and outputs.....",
                metaTags: '[{"name": "charset", "content": "UTF-8"}, all relevant meta tags in this format] -> string format',
            }`,
    });

    const prompt = subsectionName+" of "+courseName+" course";

    const result = await model.generateContent(prompt);
    const response = result.response;
    const text = await response.text();
    console.log("prompt end");
    return text;
}

module.exports = { systemInstruction };
