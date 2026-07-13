const express = require('express');
const fs = require('fs');
const { GoogleGenAI } = require('@google/genai');
const { OpenAI } = require('openai');

const app = express();
app.use(express.json());
app.use(express.static('public'));

const aiGoogle = new GoogleGenAI({ apiKey: process.env.GEMINI_KEY });
const aiGroq = new OpenAI({ 
    apiKey: process.env.GROQ_KEY, 
    baseURL: "https://groq.com" 
});

const SYSTEM_PROMPT = `Create a single-file, fully interactive web application using HTML and Tailwind CSS CDN. Include embedded styling or script tags if functionality is needed. Return ONLY raw HTML code. Do not include markdown formatting or \`\`\`html tags.`;

app.post('/generate', async (req, res) => {
    const { prompt, provider } = req.body;
    let generatedCode = '';

    try {
        if (provider === 'groq') {
            const response = await aiGroq.chat.completions.create({
                model: "llama-3.3-70b-versatile",
                messages: [
                    { role: "system", content: SYSTEM_PROMPT },
                    { role: "user", content: prompt }
                ]
            });
            generatedCode = response.choices.message.content;
        } else {
            const response = await aiGoogle.models.generateContent({
                model: 'gemini-2.5-flash',
                contents: `${SYSTEM_PROMPT}\n\nUser request: ${prompt}`,
            });
            generatedCode = response.text;
        }

        generatedCode = generatedCode.replace(/```html|```/g, '').trim();
        fs.writeFileSync('./public/generated-app.html', generatedCode);
        res.json({ success: true, url: '/generated-app.html' });
    } catch (error) {
        res.status(500).json({ success: false, error: error.message });
    }
});

app.listen(3000, () => console.log('Multi-engine server running on http://localhost:3000'));
