require('dotenv').config();
const express = require('express');
const path = require('path');
const fs = require('fs');
const cors = require('cors');

const { generateExplanation } = require('./ask_gemini');

const app = express();
const PORT = process.env.PORT || 3000;

// 미들웨어
app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, '..', 'frontend')));

// JSON 로드
let questionsData = [];
const dataPath = path.join(process.cwd(), 'data', 'questions.json');
if (fs.existsSync(dataPath)) {
    questionsData = JSON.parse(fs.readFileSync(dataPath, 'utf8'));
} else {
    console.warn("⚠️ 기출문제 파일(data/questions.json)이 없습니다.");
}

// 1. 전체 문제 제공 엔드포인트
app.get('/api/questions', (req, res) => {
    res.json(questionsData);
});

// 2. 특정 문제 해설 생성 엔드포인트 (Gemini)
app.get('/api/explain', async (req, res) => {
    const qid = parseInt(req.query.id);
    if (isNaN(qid)) {
        return res.status(400).json({ error: "잘못된 문제 번호입니다." });
    }

    const questionObj = questionsData.find(q => q.id === qid);
    if (!questionObj) {
        return res.status(404).json({ error: "문제를 찾을 수 없습니다." });
    }

    try {
        const explanation = await generateExplanation(questionObj);
        res.json({ explanation });
    } catch (e) {
        res.status(500).json({ error: "서버 내부 오류", msg: e.message });
    }
});

// Vercel 환경에서는 listen을 호출하지 않고 app을 내보냅니다.
if (process.env.NODE_ENV !== 'production' || !process.env.VERCEL) {
    app.listen(PORT, () => {
        console.log(`========================================`);
        console.log(`🚀 CBT + AI 플랫폼 개발 서버 가동!!`);
        console.log(`👉 http://localhost:${PORT}`);
        console.log(`========================================`);
    });
}

module.exports = app;
