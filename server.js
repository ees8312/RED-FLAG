require("dotenv").config();

const express = require("express");
const { GoogleGenAI } = require("@google/genai");

const multer = require("multer");

const upload = multer({ storage: multer.memoryStorage() });

const app = express();
const PORT = 3000;

// Gemini 연결
const ai = new GoogleGenAI({
    apiKey: process.env.GEMINI_API_KEY
});

app.use(express.json());
app.use(express.static(__dirname));

// RED FLAG AI 분석
app.post("/api/analyze", async (req, res) => {
    try {
        const message = req.body.message;

        if (!message) {
            return res.status(400).json({
                error: "분석할 메시지가 없습니다."
            });
        }

        const prompt = `
너는 RED FLAG의 스미싱 및 사기 메시지 탐지 AI 체키야.

아래 메시지를 분석해.

메시지:
${message}

반드시 아래 JSON 형식으로만 응답해.
설명, 마크다운, 코드블록은 절대 추가하지 마.

{
  "riskScore": 0,
  "riskLevel": "안전 또는 주의 또는 위험 또는 매우 위험",
  "scamType": "사기 유형",
  "suspiciousPhrases": ["의심 표현1", "의심 표현2"],
  "reason": "왜 위험한지 사용자가 이해하기 쉽게 2~3문장",
  "action": "사용자가 어떻게 대처해야 하는지 2~3문장"
}

riskScore는 반드시 0부터 100 사이의 숫자로 작성해.
`;

        const response = await ai.models.generateContent({
            model: "gemini-3.5-flash-lite",
            contents: prompt
        });

        // Gemini 응답에서 JSON만 추출
        let resultText = response.text.trim();

        resultText = resultText
            .replace(/```json/g, "")
            .replace(/```/g, "")
            .trim();

        const result = JSON.parse(resultText);

        res.json(result);

    } catch (error) {
        console.error(error);

        res.status(500).json({
            error: "Gemini 분석 중 오류가 발생했습니다."
        });
    }
});

// 이미지 분석
app.post("/api/analyze-image", upload.single("image"), async (req, res) => {
    try {
        if (!req.file) {
            return res.status(400).json({
                error: "분석할 이미지가 없습니다."
            });
        }

        const prompt = `
너는 RED FLAG의 스미싱 및 사기 메시지 탐지 AI 체키야.

업로드된 이미지는 문자, 카카오톡 또는 메시지 캡처 화면이야.

이미지에 있는 메시지 내용을 읽고
스미싱 또는 사기 가능성을 분석해.

반드시 아래 JSON 형식으로만 응답해.
설명, 마크다운, 코드블록은 절대 추가하지 마.

{
  "riskScore": 0,
  "riskLevel": "안전 또는 주의 또는 위험 또는 매우 위험",
  "scamType": "사기 유형",
  "suspiciousPhrases": ["의심 표현1", "의심 표현2"],
  "reason": "왜 위험한지 사용자가 이해하기 쉽게 2~3문장",
  "action": "사용자가 어떻게 대처해야 하는지 2~3문장"
}

riskScore는 반드시 0부터 100 사이의 숫자로 작성해.
`;

        const imageBase64 = req.file.buffer.toString("base64");

        const response = await ai.models.generateContent({
            model: "gemini-3.5-flash-lite",
            contents: [
                {
                    role: "user",
                    parts: [
                        {
                            text: prompt
                        },
                        {
                            inlineData: {
                                mimeType: req.file.mimetype,
                                data: imageBase64
                            }
                        }
                    ]
                }
            ]
        });

        let resultText = response.text.trim();

        resultText = resultText
            .replace(/```json/g, "")
            .replace(/```/g, "")
            .trim();

        const result = JSON.parse(resultText);

        res.json(result);

    } catch (error) {
        console.error(error);

        res.status(500).json({
            error: "이미지 분석 중 오류가 발생했습니다."
        });
    }
});
 
// 서버 실행
app.listen(PORT, () => {
    console.log(`RED FLAG 서버 실행 중: http://localhost:${PORT}`);
});